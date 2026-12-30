import { useState } from "react";
import { change, coinName, compact, price, type Market } from "../../utils/orderly-market";

export function Markets({ markets, onSelect }: { markets: Market[]; onSelect(symbol: string): void }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const shown = markets.filter((m) => coinName(m.symbol).toLowerCase().includes(q));

  return (
    <>
      <input className="text-input" placeholder="Search market" aria-label="Search markets" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="market-list">
        {shown.map((m) => (
          <button key={m.symbol} type="button" className="asset-row" onClick={() => onSelect(m.symbol)}>
            <span><strong>{coinName(m.symbol)}-PERP</strong><small>Vol {compact(m["24h_amount"])} USDC</small></span>
            <span className="asset-amount trade-quote">{price(m["24h_close"])}
              <small className={change(m) < 0 ? "trade-down" : "trade-up"}>{change(m) >= 0 ? "+" : ""}{change(m).toFixed(2)}%</small></span>
          </button>
        ))}
        {shown.length === 0 && <p className="note">No match.</p>}
      </div>
    </>
  );
}
