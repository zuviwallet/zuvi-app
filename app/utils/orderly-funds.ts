// Moves real USDC between the selected wallet (on Base) and its Orderly trading account.
import { encodeAbiParameters, erc20Abi, keccak256, parseAbi, toBytes, encodeFunctionData, type Address, type Hex, type WalletClient } from "viem";
import { base } from "viem/chains";
import { publicClient } from "./chains";
import { BROKER_ID, withAccount } from "./orderly";

// Orderly's vault on Base. Never take this address from a server response.
const VAULT: Address = "0x816f722424B49Cf1275cc86DA9840Fbd5a6167e9";
export const USDC: Address = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

const vaultAbi = parseAbi([
  "struct Deposit { bytes32 accountId; bytes32 brokerHash; bytes32 tokenHash; uint128 tokenAmount; }",
  "function getDepositFee(address receiver, Deposit data) view returns (uint256)",
  "function deposit(Deposit data) payable"
]);

const brokerHash = keccak256(toBytes(BROKER_ID));
const accountId = (address: Address) =>
  keccak256(encodeAbiParameters([{ type: "address" }, { type: "bytes32" }], [address, brokerHash]));

export async function walletUsdc(address: Address) {
  return publicClient(base.id).readContract({ address: USDC, abi: erc20Abi, functionName: "balanceOf", args: [address] });
}

type Send = (tx: { chainId: number; to: Address; value?: bigint; data?: Hex }) => Promise<Hex>;

async function confirm(hash: Hex) {
  const receipt = await publicClient(base.id).waitForTransactionReceipt({ hash, timeout: 120_000 })
    .catch(() => { throw new Error("Sent but not confirmed yet. Check History before retrying."); });
  if (receipt.status !== "success") throw new Error("The transaction failed on Base.");
}

/** Approves exactly this amount if needed, then deposits it. */
export async function deposit(address: Address, amount: bigint, send: Send, step: (text: string) => void) {
  const chain = publicClient(base.id);
  const data = { accountId: accountId(address), brokerHash, tokenHash: keccak256(toBytes("USDC")), tokenAmount: amount };
  const fee = () => chain.readContract({ address: VAULT, abi: vaultAbi, functionName: "getDepositFee", args: [address, data] });
  const allowance = () => chain.readContract({ address: USDC, abi: erc20Abi, functionName: "allowance", args: [address, VAULT] });

  if (await walletUsdc(address) < amount) throw new Error("Not enough USDC on Base.");
  if (await chain.getBalance({ address }) <= await fee()) throw new Error("You need some ETH on Base for the deposit and gas fees.");

  if (await allowance() < amount) {
    step("Approve USDC…");
    await confirm(await send({ chainId: base.id, to: USDC, data: encodeFunctionData({ abi: erc20Abi, functionName: "approve", args: [VAULT, amount] }) }));
    // Some servers take a moment to see the approval.
    for (let i = 0; i < 10 && await allowance() < amount; i++) await new Promise((r) => setTimeout(r, 1500));
  }

  step("Confirm the deposit…");
  const value = await fee();
  // A dry run, so a deposit that would fail is never sent.
  await chain.simulateContract({ account: address, address: VAULT, abi: vaultAbi, functionName: "deposit", args: [data], value });
  const hash = await send({ chainId: base.id, to: VAULT, value, data: encodeFunctionData({ abi: vaultAbi, functionName: "deposit", args: [data] }) });
  step("Waiting for Base…");
  await confirm(hash);
}

/** The USDC held in the Orderly account. Open positions can make less of it withdrawable. */
export const tradingBalance = (address: Address, client: WalletClient) =>
  withAccount(address, client, async (account) => {
    const url = "/v1/client/holding";
    const headers = await account.signer.sign({ method: "GET", url });
    const response = await fetch(`https://api.orderly.org${url}`, {
      headers: { ...headers, "orderly-account-id": account.stateValue.accountId! } as unknown as HeadersInit
    });
    const body = await response.json() as { success: boolean; data?: { holding?: { token: string; holding: number }[] } };
    if (!response.ok || !body.success || !body.data?.holding) throw new Error("Could not load your trading balance.");
    return body.data.holding.find((h) => h.token === "USDC")?.holding ?? 0;
  });

/** The wallet signs the request. USDC can only be sent back to the same wallet, on Base. */
export const withdraw = (address: Address, client: WalletClient, amount: string) =>
  withAccount(address, client, async (account) => {
    await account.assetsManager.withdraw({ chainId: base.id, token: "USDC", amount, decimals: 6, allowCrossChainWithdraw: false });
  });
