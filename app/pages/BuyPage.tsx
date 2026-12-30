// Buying uses Privy's card onramp; the providers are switched on in the Privy dashboard. Selling is not available yet.
import { PageHeader } from "../components/ZuviCards";
import { useState } from "react";
import { AssetSelect } from "../components/AssetSelect";
import { ConnectButton } from "../components/ConnectPrompt";
import { GasHelp } from "../components/GasHelp";
import { useWallet } from "../wallet/context";
import { useBalances } from "../wallet/useBalances";
import { NATIVE, TOKENS, getChain, tokenKey } from "../utils/chains";
import { base, arbitrum, mainnet, polygon } from "viem/chains";
import { errorMessage } from "../utils/amount";

// The coins Privy's docs list for its Stripe onramp. What a user is offered can differ by country and provider.
const LISTED: Record<string, number[]> = {
  USDC: [base.id, mainnet.id, arbitrum.id, polygon.id],
  USDT: [mainnet.id]
};
const COINS = TOKENS.filter((t) => LISTED[t.symbol]?.includes(t.chainId));

export function BuyPage() {
  const { address, authenticated, buyCrypto } = useWallet();
  const { balances, loading } = useBalances(address);
  const [coin, setCoin] = useState(COINS[0]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const gas = TOKENS.find((t) => t.chainId === coin.chainId && t.address === NATIVE)!;
  const needsGas = authenticated && !loading && balances[tokenKey(gas)] === 0n;

  async function buy() {
    setBusy(true); setMessage("");
    try {
      await buyCrypto({ chainId: coin.chainId, asset: coin.address });
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="swap-page">
      <PageHeader title="Buy" />

      <div className="card swap-panel">
        <span className="label">You get</span>
        <AssetSelect tokens={COINS} balances={balances} value={coin} disabled={busy}
          onChange={(t) => { setCoin(t); setMessage(""); }} />
      </div>

      <div className="card swap-details">
        {address && <div className="swap-item"><span>Goes to</span><strong>{address.slice(0, 6)}…{address.slice(-4)}</strong></div>}
        <div className="swap-item"><span>Pay with</span><strong>Card</strong></div>
        <div className="swap-item"><span>Price and fees</span><strong>Shown before you pay</strong></div>
      </div>

      {needsGas && <GasHelp chainId={coin.chainId} />}

      {authenticated
        ? <button type="button" className="btn primary block" disabled={busy} onClick={() => void buy()}>{busy ? "Opening…" : `Buy ${coin.symbol} on ${getChain(coin.chainId).name}`}</button>
        : <ConnectButton />}
      {message && <p className="notice error" role="status">{message}</p>}

      <p className="hint">The payment provider may ask to verify your identity. Availability depends on your country. Selling is coming soon.</p>
    </section>
  );
}
