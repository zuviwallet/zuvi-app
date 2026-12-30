import { useState } from "react";
import { Star, X } from "lucide-react";
import { CoinIcon } from "./CoinIcon";
import { change, coinName, compact, price, useRuleList, type Market } from "../../utils/orderly-market";

const TABS = ["Favourites", "All", "New listings", "Recent"] as const;
const COLUMNS = [["symbol", "Symbol"], ["last", "Last"], ["change", "24h %"], ["volume", "24h Vol"], ["interest", "Open interest"]] as const;
type Column = (typeof COLUMNS)[number][0];
const NEW_FOR = 30 * 24 * 60 * 60 * 1000;

// Kept on this device only. Storage can be blocked, so every use is guarded.
function saved(key: string): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(list) ? list.filter((s): s is string => typeof s === "string") : [];
  } catch { return []; }
}
function save(key: string, list: string[]) {
  try { localStorage.setItem(key, JSON.stringify(list)); } catch { /* storage blocked */ }
}

const interest = (m: Market) => (m.open_interest ?? 0) * m.mark_price;

export function MarketList({ markets, current, onSelect, onClose, funding }: { markets: Market[]; current?: string; onSelect(symbol: string): void; onClose?(): void; funding?: boolean }) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]>("All");
  const [sort, setSort] = useState<{ by: Column; down: boolean }>({ by: "volume", down: true });
  const [favourites, setFavourites] = useState(() => saved("zuvi-fav-markets"));
  const recent = saved("zuvi-recent-markets");
  const rules = useRuleList();
  const rule = (symbol: string) => rules?.find((r) => r.symbol === symbol);

  const value: Record<Column, (m: Market) => number | string> = {
    symbol: (m) => coinName(m.symbol), last: (m) => m["24h_close"], change, volume: (m) => m["24h_amount"], interest
  };
  const q = query.trim().toLowerCase();
  const shown = markets
    .filter((m) => coinName(m.symbol).toLowerCase().includes(q))
    .filter((m) => tab === "All" ? true
      : tab === "Favourites" ? favourites.includes(m.symbol)
      : tab === "Recent" ? recent.includes(m.symbol)
      : Date.now() - (rule(m.symbol)?.created_time ?? 0) < NEW_FOR)
    .sort((a, b) => {
      const x = value[sort.by](a), y = value[sort.by](b);
      const order = typeof x === "string" ? x.localeCompare(y as string) : x - (y as number);
      return sort.down ? -order : order;
    });

  function star(symbol: string) {
    const next = favourites.includes(symbol) ? favourites.filter((s) => s !== symbol) : [...favourites, symbol];
    setFavourites(next);
    save("zuvi-fav-markets", next);
  }
  function select(symbol: string) {
    save("zuvi-recent-markets", [symbol, ...recent.filter((s) => s !== symbol)].slice(0, 10));
    onSelect(symbol);
  }

  return (
    <div className="market-picker" data-funding={funding || undefined}>
      <div className="market-search">
        <input className="text-input" placeholder="Search market" aria-label="Search markets" value={query} onChange={(e) => setQuery(e.target.value)} />
        {onClose && <button type="button" className="icon-button" aria-label="Close market list" onClick={onClose}><X size={16} /></button>}
      </div>
      <div className="market-tabs" role="group" aria-label="Market groups">
        {TABS.map((t) => (
          <button key={t} type="button" aria-pressed={t === tab} aria-label={t} onClick={() => setTab(t)}>
            {t === "Favourites" ? <Star size={14} fill="currentColor" /> : t}
          </button>
        ))}
      </div>
      <div className="market-row market-columns">
        <span className="market-star" />
        <div>
          {COLUMNS.map(([id, label]) => (
            <button key={id} type="button" className={`col-${id}`} aria-label={`Sort by ${label}`}
              onClick={() => setSort({ by: id, down: sort.by === id ? !sort.down : id !== "symbol" })}>
              {label}{sort.by === id ? (sort.down ? " ↓" : " ↑") : ""}
            </button>
          ))}
          {funding && <span className="col-funding">Funding</span>}
        </div>
      </div>
      <div className="market-rows">
        {shown.map((m) => {
          const imr = rule(m.symbol)?.base_imr;
          const fav = favourites.includes(m.symbol);
          return (
            <div key={m.symbol} className="market-row" data-current={m.symbol === current || undefined}>
              <button type="button" className="market-star" aria-pressed={fav} aria-label={`Favourite ${coinName(m.symbol)}`} onClick={() => star(m.symbol)}>
                <Star size={14} fill={fav ? "currentColor" : "none"} />
              </button>
              <button type="button" onClick={() => select(m.symbol)}>
                <span className="col-symbol"><CoinIcon symbol={m.symbol} /><strong>{coinName(m.symbol)}</strong>{imr ? <em>{Math.floor(1 / imr)}x</em> : null}</span>
                <span className="col-last">{price(m["24h_close"])}</span>
                <span className={`col-change ${change(m) < 0 ? "trade-down" : "trade-up"}`}>{change(m) >= 0 ? "+" : ""}{change(m).toFixed(2)}%</span>
                <span className="col-volume">{compact(m["24h_amount"])}</span>
                <span className="col-interest">{m.open_interest === undefined ? "--" : compact(interest(m))}</span>
                {funding && <span className="col-funding">{(m.est_funding_rate * 100).toFixed(4)}%</span>}
              </button>
            </div>
          );
        })}
        {shown.length === 0 && <p className="note">{tab === "Favourites" && !q ? "Tap a star to add a favourite." : "No match."}</p>}
      </div>
    </div>
  );
}
