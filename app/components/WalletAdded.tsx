import { useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { Check, Copy } from "lucide-react";
import { Avatar } from "./Avatar";
import { setAdded } from "../utils/added";
import { useWallet } from "../wallet/context";
import { useProfile } from "../wallet/useProfile";

export function WalletAdded({ address, imported }: { address: string; imported: boolean }) {
  const wallet = useWallet();
  const { name, photo } = useProfile(address);
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard.writeText(address).then(() => setCopied(true)).catch(() => setCopied(false));

  // Placed on the body so it covers the whole phone screen, above the header and bottom bar.
  return createPortal(
    <div className="wallet-added">
      <div className="wallet-added-body">
        <h2>Wallet {imported ? "imported" : "created"}<br />successfully</h2>
        <span className="wallet-added-avatar">
          <Avatar photo={photo} />
          <i><Check size={18} /></i>
        </span>
        <strong>{name || "My wallet"}</strong>
        <button type="button" className="wallet-added-address" onClick={copy} aria-label="Copy wallet address">
          {copied ? "Copied" : `Wallet address: ${address.slice(0, 6)}…${address.slice(-4)}`}{copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <button type="button" className="primary-button" onClick={() => { setAdded(); navigate("/wallet"); }}>View wallet</button>
      {/* Wait until the new wallet is the selected one, so the right key is shown. */}
      <button type="button" className="secondary-button" disabled={wallet.address !== address} onClick={wallet.exportKey}>Back up private key</button>
    </div>,
    document.body
  );
}
