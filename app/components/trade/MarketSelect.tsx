import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { change, coinName, price, type Market } from "../../utils/orderly-market";

export function MarketSelect({ markets, value, onChange }: { markets: Market[]; value: Market; onChange(symbol: string): void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = markets.filter((m) => coinName(m.symbol).toLowerCase().includes(q));
  const row = (m: Market) => <>
    <span><strong>{coinName(m.symbol)}-PERP</strong><small>USDC</small></span>
    <span className="asset-amount trade-quote">{price(m["24h_close"])}
      <small className={change(m) < 0 ? "trade-down" : "trade-up"}>{change(m) >= 0 ? "+" : ""}{change(m).toFixed(2)}%</small></span>
  </>;

  return (
    <div className="asset-select">
      <button type="button" className="asset-row asset-current" aria-expanded={open} onClick={() => { setOpen(!open); setQuery(""); }}>
        {row(value)}<ChevronDown size={16} />
      </button>
      {open && <div className="asset-menu">
        <input className="text-input" placeholder="Search market" aria-label="Search markets" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="asset-options">
          {shown.map((m) => (
            <button key={m.symbol} type="button" className="asset-row" aria-pressed={m.symbol === value.symbol}
              onClick={() => { onChange(m.symbol); setOpen(false); }}>{row(m)}</button>
          ))}
          {shown.length === 0 && <p className="note">No match.</p>}
        </div>
      </div>}
    </div>
  );
}
