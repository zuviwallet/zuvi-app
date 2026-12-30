import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CoinIcon } from "./CoinIcon";
import { MarketList } from "./MarketList";
import { change, coinName, price, type Market } from "../../utils/orderly-market";

export function MarketSelect({ markets, value, onChange }: { markets: Market[]; value: Market; onChange(symbol: string): void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);

  return (
    <div className="asset-select market-select" ref={box}>
      <button type="button" className="asset-row asset-current" aria-expanded={open} onClick={() => setOpen(!open)}>
        <CoinIcon symbol={value.symbol} />
        <span><strong>{coinName(value.symbol)}-PERP</strong><small>USDC</small></span>
        <span className="asset-amount trade-quote">{price(value["24h_close"])}
          <small className={change(value) < 0 ? "trade-down" : "trade-up"}>{change(value) >= 0 ? "+" : ""}{change(value).toFixed(2)}%</small></span>
        <ChevronDown size={16} />
      </button>
      {open && <div className="asset-menu market-menu">
        <MarketList markets={markets} current={value.symbol} onClose={() => setOpen(false)}
          onSelect={(symbol) => { onChange(symbol); setOpen(false); }} />
      </div>}
    </div>
  );
}
