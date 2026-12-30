import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { Address } from "viem";
import { useWallet } from "../../wallet/context";
import { errorMessage } from "../../utils/amount";
import { SIGNING_CHAIN } from "../../utils/orderly";
import { coinName, price, useRules, type Market } from "../../utils/orderly-market";
import {
  Rejected, cancelOrder, loadTrading, orderProblem, placeOrder, setLeverage, toQuantity, type Order, type Position
} from "../../utils/orderly-trade";

const LEVERAGES = [1, 2, 3, 5, 10, 20];
const number = (v: number, places = 2) => v.toLocaleString("en-US", { maximumFractionDigits: places });

function explain(error: unknown) {
  if (error instanceof Rejected) return error.message;
  return `${errorMessage(error)} Check positions and open orders before retrying.`;
}

/** Mounted once per wallet (keyed by address), so nothing carries over between wallets. */
export function Trading({ address, market, stale, recordsSlot, portfolio }: { address: Address; market: Market; stale: boolean; recordsSlot: HTMLElement | null; portfolio?: boolean }) {
  const wallet = useWallet();
  const symbol = market.symbol;
  const rules = useRules(symbol);
  const [data, setData] = useState<Awaited<ReturnType<typeof loadTrading>> & { symbol: string }>();
  const [failed, setFailed] = useState(false);
  const [round, setRound] = useState(0);
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [type, setType] = useState<"MARKET" | "LIMIT">("MARKET");
  const [size, setSize] = useState("");
  const [limit, setLimit] = useState("");
  const [armed, setArmed] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const who = useCallback(async () => ({ address, client: await wallet.getWalletClient(SIGNING_CHAIN) }), [address]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      try {
        const next = await loadTrading(await who(), symbol);
        if (active) { setData({ ...next, symbol }); setFailed(false); }
      } catch {
        if (active) setFailed(true);
      }
      if (active) timer = setTimeout(load, 6000);
    };
    void load();
    return () => { active = false; clearTimeout(timer); };
  }, [who, symbol, round]);

  // A half-filled order never carries over to another market.
  useEffect(() => { setSize(""); setLimit(""); setArmed(""); setMessage(""); }, [symbol]);

  const current = data?.symbol === symbol ? data : undefined;
  const isLimit = type === "LIMIT";
  const at = isLimit ? Number(limit) : market.mark_price;
  const usdc = Number(size);
  const quantity = rules ? toQuantity(usdc, at, rules) : 0;
  const problem = rules && usdc > 0 && at > 0 ? orderProblem(quantity, at, rules, isLimit) : "";
  const ready = Boolean(rules && current && usdc > 0 && at > 0 && !problem && !failed && !(stale && !isLimit));
  const coin = coinName(symbol);
  const action = `${side === "BUY" ? "Long" : "Short"} ${quantity} ${coin}`;
  // Changing anything drops the confirmation.
  const ticket = `${symbol}|${side}|${type}|${size}|${limit}|${current?.leverage}`;
  const maxLeverage = rules ? Math.floor(1 / rules.base_imr) : 1;

  async function act(task: () => Promise<unknown>, done: string) {
    setBusy(true); setMessage(""); setArmed("");
    try {
      await task();
      setMessage(done);
    } catch (error) {
      setMessage(explain(error));
    } finally {
      setBusy(false);
      setRound((n) => n + 1);
    }
  }

  function submit() {
    if (armed !== ticket) { setArmed(ticket); return; }
    void act(async () => {
      await placeOrder(await who(), {
        symbol, side, order_type: type, order_quantity: quantity, margin_mode: "CROSS",
        ...(isLimit ? { order_price: at } : {})
      });
      setSize("");
    }, "Order sent. Check your position and open orders below.");
  }

  function close(p: Position) {
    const key = `close:${p.symbol}:${p.margin_mode}:${p.position_qty}`;
    if (armed !== key) { setArmed(key); return; }
    void act(async () => placeOrder(await who(), {
      symbol: p.symbol, side: p.position_qty > 0 ? "SELL" : "BUY", order_type: "MARKET",
      order_quantity: Math.abs(p.position_qty), reduce_only: true, margin_mode: p.margin_mode ?? "CROSS"
    }), "Close order sent.");
  }

  const cancel = (o: Order) => void act(async () => cancelOrder(await who(), o), "Cancel request sent.");
  const toggle = <T extends string>(value: T, set: (v: T) => void, options: [T, string][], label: string) => (
    <div className="trade-intervals" role="group" aria-label={label}>
      {options.map(([v, text]) => <button key={v} type="button" disabled={busy} aria-pressed={v === value} onClick={() => set(v)}>{text}</button>)}
    </div>
  );

  const records = (
    <>
      <h2 className="trade-title">Positions</h2>
      {!data ? <p className="note">{failed ? "Could not load." : "Loading…"}</p> : data.positions.length === 0 ? <p className="note">No open positions.</p> : data.positions.map((p) => (
        <div key={`${p.symbol}:${p.margin_mode}`} className="swap-group">
          <div className="swap-row"><span>{coinName(p.symbol)} · {p.position_qty > 0 ? "Long" : "Short"} {p.leverage}x</span><strong>{Math.abs(p.position_qty)}</strong></div>
          <div className="swap-row"><span>Entry / Mark</span><strong>{price(p.average_open_price)} / {price(p.mark_price)}</strong></div>
          <div className="swap-row"><span>Est. liquidation</span><strong>{p.est_liq_price && p.est_liq_price > 0 ? price(p.est_liq_price) : "--"}</strong></div>
          <div className="swap-row"><span>Unrealized PnL</span>
            <strong className={p.position_qty * (p.mark_price - p.average_open_price) < 0 ? "trade-down" : "trade-up"}>{number(p.position_qty * (p.mark_price - p.average_open_price))} USDC</strong></div>
          <button type="button" className="trade-action" disabled={busy} onClick={() => close(p)}>
            {armed === `close:${p.symbol}:${p.margin_mode}:${p.position_qty}` ? "Tap again to close at market" : "Close position"}
          </button>
        </div>
      ))}

      <h2 className="trade-title">Open orders</h2>
      {!data ? <p className="note">{failed ? "Could not load." : "Loading…"}</p> : data.orders.length === 0 ? <p className="note">No open orders.</p> : data.orders.map((o) => (
        <div key={o.order_id} className="swap-group">
          <div className="swap-row"><span>{coinName(o.symbol)} · {o.side === "BUY" ? "Buy" : "Sell"} {o.type.toLowerCase()}</span><strong>{o.quantity} @ {o.price ? price(o.price) : "market"}</strong></div>
          <button type="button" className="trade-action" disabled={busy} onClick={() => cancel(o)}>Cancel order</button>
        </div>
      ))}
    </>
  );

  // Portfolio shows what is held, without the order form.
  if (portfolio) {
    return (
      <>
        {failed && <p className="note" role="status">Could not refresh your account. Retrying…</p>}
        {message && <p className="note" role="status">{message}</p>}
        {records}
      </>
    );
  }

  return (
    <>
      <div className="swap-box trade-panel">
        {toggle(side, setSide, [["BUY", "Long"], ["SELL", "Short"]], "Direction")}
        {toggle(type, setType, [["MARKET", "Market"], ["LIMIT", "Limit"]], "Order type")}
        <label className="trade-field">Leverage (cross)
          <select className="text-input" disabled={busy || !current || !rules} value={current?.leverage ?? ""}
            onChange={(e) => { const next = Number(e.target.value); void act(async () => setLeverage(await who(), symbol, next), `${coin} leverage set to ${next}x.`); }}>
            {!current && <option value="">--</option>}
            {current && !LEVERAGES.includes(current.leverage) && <option value={current.leverage}>{current.leverage}x</option>}
            {LEVERAGES.filter((l) => l <= maxLeverage).map((l) => <option key={l} value={l}>{l}x</option>)}
          </select>
        </label>
        {isLimit && <label className="trade-field">Price (USDC)
          <input className="text-input" inputMode="decimal" placeholder={price(market.mark_price)} value={limit} disabled={busy}
            onChange={(e) => setLimit(e.target.value.replace(",", "."))} />
        </label>}
        <label className="trade-field">Position size (USDC)
          <input className="text-input" inputMode="decimal" placeholder="0.00" value={size} disabled={busy}
            onChange={(e) => setSize(e.target.value.replace(",", "."))} />
        </label>
        <div className="trade-scale"><span>Available</span><span>{current ? `${number(current.available)} USDC` : "--"}</span></div>
        {quantity > 0 && current && <div className="trade-scale"><span>≈ {quantity} {coin}</span><span>Margin ≈ {number((quantity * at) / current.leverage)} USDC</span></div>}
        {!isLimit && <p className="note">A market order fills at the best available prices, which can differ from the price shown.</p>}
      </div>
      {problem && <p className="note" role="status">{problem}</p>}
      {failed && <p className="note" role="status">Could not refresh your account. Retrying…</p>}
      <button type="button" className={`primary-button swap-cta${side === "BUY" ? " green" : ""}`} disabled={busy || !ready} onClick={submit}>
        {busy ? "Sending…" : quantity > 0 ? `${armed === ticket ? "Tap again to confirm: " : ""}${action}` : side === "BUY" ? "Long" : "Short"}
      </button>
      {message && <p className="note" role="status">{message}</p>}

      {recordsSlot ? createPortal(records, recordsSlot) : records}
    </>
  );
}
