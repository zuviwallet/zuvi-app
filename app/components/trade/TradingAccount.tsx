import { useEffect, useState } from "react";
import { ConnectButton } from "../ConnectPrompt";
import { Funds } from "./Funds";
import { Trading } from "./Trading";
import type { Market } from "../../utils/orderly-market";
import { useWallet } from "../../wallet/context";
import { errorMessage } from "../../utils/amount";
import { SIGNING_CHAIN, enableTrading, isTradingEnabled } from "../../utils/orderly";

export function TradingAccount({ market, stale, recordsSlot, portfolio }: { market?: Market; stale: boolean; recordsSlot: HTMLElement | null; portfolio?: boolean }) {
  const wallet = useWallet();
  const { address, authenticated } = wallet;
  const [state, setState] = useState<{ address: string; enabled: boolean }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  // Never show one wallet's status for another.
  const enabled = state && state.address === address ? state.enabled : undefined;

  useEffect(() => {
    if (!address) return;
    let active = true;
    setMessage("");
    wallet.getWalletClient(SIGNING_CHAIN)
      .then((client) => isTradingEnabled(address, client))
      .then((on) => { if (active) setState({ address, enabled: on }); })
      .catch((error) => { if (active) setMessage(errorMessage(error)); });
    return () => { active = false; };
  }, [address, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  async function enable() {
    if (!address) return;
    setBusy(true); setMessage("");
    try {
      await enableTrading(address, await wallet.getWalletClient(SIGNING_CHAIN));
      setState({ address, enabled: true });
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  if (!authenticated) return <ConnectButton />;
  return (
    <>
      {address && <div className="swap-group">
        <div className="swap-row"><span>Trading · {address.slice(0, 6)}…{address.slice(-4)}</span><strong>{enabled === undefined ? "Checking…" : enabled ? "Enabled" : "Not enabled"}</strong></div>
      </div>}
      {address && enabled && market && <Trading key={address} address={address} market={market} stale={stale} recordsSlot={recordsSlot} portfolio={portfolio} />}
      {address && enabled && portfolio && <Funds key={address} address={address} />}
      {enabled === false && <>
        <button type="button" className="primary-button swap-cta" disabled={busy} onClick={() => void enable()}>{busy ? "Check your wallet…" : "Enable trading"}</button>
        <p className="note">You sign to create your trading account and approve a key for this device. Signing costs no gas. The key can trade but cannot withdraw, and lasts 30 days.</p>
      </>}
      {message && <p className="note" role="status">{message}</p>}
      {enabled === undefined && message && <button type="button" className="primary-button swap-cta" onClick={() => setAttempt((n) => n + 1)}>Try again</button>}
    </>
  );
}
