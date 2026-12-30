import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Check, Copy } from "lucide-react";
import { Sheet } from "./Sheet";
import { CHAINS } from "../utils/chains";
import type { Address } from "viem";

export function ReceiveSheet({ address, onClose }: { address: Address; onClose(): void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try { await navigator.clipboard.writeText(address); setCopied(true); } catch { setCopied(false); }
  }
  return (
    <Sheet title="Receive" onClose={onClose}>
      <div className="send-qr"><QRCodeSVG value={address} size={184} marginSize={2} /></div>
      <p className="send-address">{address}</p>
      <button type="button" className="btn primary block" onClick={copy}>{copied ? <Check size={20} /> : <Copy size={20} />} {copied ? "Copied" : "Copy address"}</button>
      <p className="notice">Only send on {CHAINS.map((c) => c.name).join(", ")}. Funds sent from Tron, Solana or Bitcoin will be lost.</p>
    </Sheet>
  );
}
