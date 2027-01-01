import { ArrowDown, Plus, Wallet } from "lucide-react";

export function WalletProgress({ importing }: { importing: boolean }) {
  const Mark = importing ? ArrowDown : Plus;
  return (
    <div className="wallet-added" role="status">
      <div className="wallet-added-body">
        <div className={importing ? "wallet-art importing" : "wallet-art"} aria-hidden="true">
          <span className="wallet-ring" /><span className="wallet-ring" /><span className="wallet-ring" />
          <span className="wallet-orbit"><i /><i /></span>
          <span className="wallet-coin"><Mark size={22} /></span>
          <span className="wallet-tile"><Wallet size={52} strokeWidth={1.75} /></span>
        </div>
        <h2>{importing ? "Importing" : "Creating"} wallet…</h2>
        <p>{importing ? "Bringing your wallet into Zuvi." : "Setting up your new address."}</p>
        <span className="wallet-track" aria-hidden="true"><i /></span>
      </div>
    </div>
  );
}
