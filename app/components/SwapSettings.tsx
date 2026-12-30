import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { isAddress, type Address } from "viem";
import { Sheet } from "./Sheet";

export const MAX_SLIPPAGE = 5; // percent

interface Props {
  slippage?: number;          // percent chosen by the user; undefined means Smart
  onSlippage(value?: number): void;
  applied?: number;           // percent used by the current quote
  minReceived: string;
  owner?: Address;
  recipient?: Address;        // only set when it is not the user's own wallet
  onRecipient(value?: Address): void;
  provider: string;
  fee: string;
  onClose(): void;
}

const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function SwapSettings(props: Props) {
  const { slippage, applied, owner, recipient, onClose } = props;
  const [view, setView] = useState<"main" | "slippage" | "recipient">("main");
  const [custom, setCustom] = useState(slippage !== undefined);
  const [percent, setPercent] = useState(slippage?.toString() ?? "0.5");
  const [to, setTo] = useState<string>(recipient ?? "");

  const value = Number(percent);
  const validPercent = value > 0 && value <= MAX_SLIPPAGE;
  const validAddress = to.trim() === "" || isAddress(to.trim());
  const smart = `Smart${slippage === undefined && applied !== undefined ? ` (${applied}%)` : ""}`;
  const back = <button type="button" className="link-btn swap-back" onClick={() => setView("main")}><ChevronLeft size={20} />Back</button>;

  if (view === "slippage") return (
    <Sheet title="Slippage" onClose={onClose}>
      {back}
      <button type="button" className="row" aria-pressed={!custom} onClick={() => setCustom(false)}>
        <span className="row-main">{smart}<small>Uses the recommended slippage for this pair.</small></span>
      </button>
      <button type="button" className="row" aria-pressed={custom} onClick={() => setCustom(true)}>
        <span className="row-main">Custom<small>Higher slippage makes success more likely, but you may receive less.</small></span>
      </button>
      {custom && <>
        <input className="input" inputMode="decimal" aria-label="Slippage percent" value={percent} onChange={(e) => setPercent(e.target.value)} />
        {!validPercent ? <p className="notice error">Enter a number above 0 and up to {MAX_SLIPPAGE}.</p>
          : value > 1 && <p className="notice error">High slippage: you could receive noticeably less.</p>}
      </>}
      <button type="button" className="btn primary block" disabled={custom && !validPercent}
        onClick={() => { props.onSlippage(custom ? value : undefined); setView("main"); }}>Confirm</button>
    </Sheet>
  );

  if (view === "recipient") return (
    <Sheet title="Receiving address" onClose={onClose}>
      {back}
      <input className="input" aria-label="Receiving address" placeholder="Leave empty for my wallet" value={to} onChange={(e) => setTo(e.target.value)} />
      {!validAddress && <p className="notice error">Enter a valid 0x address.</p>}
      <p className="notice error">Funds sent to a wrong address cannot be recovered.</p>
      <button type="button" className="btn primary block" disabled={!validAddress} onClick={() => {
        const next = to.trim();
        props.onRecipient(next && next.toLowerCase() !== owner?.toLowerCase() ? next as Address : undefined);
        setView("main");
      }}>Confirm</button>
    </Sheet>
  );

  const receiving = recipient ?? owner;
  return (
    <Sheet title="Settings" onClose={onClose}>
      <div className="list">
        <button type="button" className="row" onClick={() => setView("slippage")}>
          <span className="row-main">Slippage</span>
          <span className="row-end swap-end">{slippage === undefined ? smart : `${slippage}%`}<ChevronRight size={20} /></span>
        </button>
        <div className="row"><span className="row-main">Min amount received</span><span className="row-end swap-end">{props.minReceived}</span></div>
      </div>
      <div className="list">
        <button type="button" className="row" disabled={!owner} onClick={() => setView("recipient")}>
          <span className="row-main">Receiving address</span>
          <span className="row-end swap-end">{receiving ? short(receiving) : "--"}<ChevronRight size={20} /></span>
        </button>
        <div className="row"><span className="row-main">Provider</span><span className="row-end swap-end">{props.provider}</span></div>
      </div>
      <div className="list">
        <div className="row"><span className="row-main">TX fee (estimate)</span><span className="row-end swap-end">{props.fee}</span></div>
      </div>
    </Sheet>
  );
}
