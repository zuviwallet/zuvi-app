// Orderly (perpetuals) account for the selected Privy wallet. Mainnet: orders placed with it use real money.
import { Account, DefaultConfigStore, LocalStorageStore } from "@orderly.network/core";
import { DefaultEVMWalletAdapter } from "@orderly.network/default-evm-adapter";
import { EthersProvider } from "@orderly.network/web3-provider-ethers";
import { AccountStatusEnum, ChainNamespace } from "@orderly.network/types";
import type { Address, WalletClient } from "viem";
import { base } from "viem/chains";

export const BROKER_ID = "vorqexa";
const KEY_DAYS = 30;

export const SIGNING_CHAIN = base.id;

let account: Account | undefined;
function getAccount() {
  account ??= new Account(
    new DefaultConfigStore({ brokerId: BROKER_ID, brokerName: "Zuvi", networkId: "mainnet", env: "prod" }),
    new LocalStorageStore("mainnet"),
    [new DefaultEVMWalletAdapter(new EthersProvider())]
  );
  return account;
}

// One account object is shared, so wallet changes must not overlap.
let queue: Promise<unknown> = Promise.resolve();
function inTurn<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}

async function select(address: Address, client: WalletClient) {
  const current = getAccount();
  // Re-read from Orderly every time, so a removed key is never shown as active.
  await current.disconnect();
  await current.setAddress(address, {
    provider: { request: client.request },
    chain: { id: SIGNING_CHAIN, namespace: ChainNamespace.evm },
    wallet: { name: "privy" }
  });
  return current;
}

const enabled = (current: Account) => current.stateValue.status === AccountStatusEnum.EnableTrading;

export const isTradingEnabled = (address: Address, client: WalletClient) =>
  inTurn(async () => enabled(await select(address, client)));

/** Runs a task against the selected wallet's enabled account. */
export const withAccount = <T>(address: Address, client: WalletClient, task: (account: Account) => Promise<T>, reuse = false) =>
  inTurn(async () => {
    // Order calls reuse an already selected account. Anything the wallet signs selects it afresh.
    const kept = getAccount();
    const current = reuse && kept.stateValue.address === address && enabled(kept) ? kept : await select(address, client);
    if (!enabled(current)) throw new Error("Enable trading again.");
    return task(current);
  });

/** Asks the wallet to sign: once to register (first time only), then to approve a trading key. No gas. */
export const enableTrading = (address: Address, client: WalletClient) =>
  inTurn(async () => {
    const current = await select(address, client);
    if (enabled(current)) return;
    if (current.stateValue.status === AccountStatusEnum.NotSignedIn) await current.createAccount();
    // The default key scope is "read,trading". It cannot withdraw.
    await current.createOrderlyKey(KEY_DAYS);
  });
