import { useState } from "react";
import { Sheet } from "./Sheet";
import { Spinner } from "./Spinner";
import { useWallet } from "../wallet/context";

export function NewWalletSheet({ onClose }: { onClose(): void }) {
  const wallet = useWallet();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      await wallet.createNewWallet();
      onClose();
    } catch {
      setFailed(true);
    } finally { setBusy(false); }
  }

  return (
    <Sheet title="Create new wallet" onClose={onClose}>
      <p className="note">This adds a wallet with its own address to your account. You can hide it later, but it cannot be permanently deleted.</p>
      {failed && <p className="error" role="alert">Could not create the wallet. Refresh the page and check your wallets before trying again.</p>}
      <button type="button" className="primary-button" disabled={busy} onClick={submit}>{busy ? <Spinner label="Creating" /> : "Create wallet"}</button>
    </Sheet>
  );
}
