import { Spinner } from "../Spinner";
import { coinName, price, useOrderBook, type Level } from "../../utils/orderly-market";

const size = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 4 });

export function OrderBook({ symbol }: { symbol: string }) {
  const book = useOrderBook(symbol);
  const most = book ? Math.max(1e-12, ...[...book.asks, ...book.bids].map(([, s]) => s)) : 1;
  const rows = (levels: Level[], side: "trade-up" | "trade-down") => levels.map(([p, s]) => (
    <div key={p} className="trade-level">
      <i className={side} style={{ width: `${(s / most) * 100}%` }} />
      <span className={side}>{price(p)}</span><span>{size(s)}</span>
    </div>
  ));

  return (
    <div className="swap-box trade-panel">
      <div className="trade-scale"><span>Price (USDC)</span><span>Size ({coinName(symbol)})</span></div>
      {book ? <>
        {rows([...book.asks].reverse(), "trade-down")}
        <div className="trade-spread">{book.asks[0] && book.bids[0] ? `Spread ${price(book.asks[0][0] - book.bids[0][0])}` : "--"}</div>
        {rows(book.bids, "trade-up")}
      </> : <Spinner label="Connecting to order book" />}
    </div>
  );
}
