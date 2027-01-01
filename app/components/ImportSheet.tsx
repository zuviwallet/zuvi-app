import { Spinner } from "./Spinner";
import { useState } from "react";
import { Sheet } from "./Sheet";
import { setAdded } from "../utils/added";
import { useWallet } from "../wallet/context";
import { safeReason } from "../utils/safe-error";

export function ImportSheet({ onClose }: { onClose(): void }) {
  const wallet = useWallet();
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  const valid = /^(0x)?[0-9a-fA-F]{64}$/.test(key.trim());

  async function submit() {
    if (!valid || busy) return;
    const privateKey = key.trim();
    setKey("");
    setBusy(true);
    setFailed(undefined);
    try {
      setAdded({ step: "importing" });
      // Keep the animation up long enough to be seen.
      const [address] = await Promise.all([wallet.importKey(privateKey), new Promise((done) => setTimeout(done, 1500))]);
      onClose();
      setAdded({ step: "done", address, imported: true });
    } catch (error) {
      setAdded();
      // Never show or log the raw error: it may contain the key.
      setFailed(safeReason(error, privateKey));
    } finally { setBusy(false); }
  }

  return (
    <Sheet title="Import wallet" onClose={onClose}>
      <label className="field" htmlFor="import-key">Private key</label>
      <input id="import-key" type="password" className="text-input" autoComplete="off" spellCheck={false} value={key} disabled={busy} onChange={(e) => setKey(e.target.value)} />
      <p className="note">Only import a key you own. Zuvi support will never ask for it.</p>
      {failed !== undefined && <p className="error" role="alert">Import failed. {failed || "Check the key and try again."}</p>}
      <button type="button" className="primary-button" disabled={!valid || busy} onClick={submit}>{busy ? <Spinner label="Importing" /> : "Import wallet"}</button>
    </Sheet>
  );
}
