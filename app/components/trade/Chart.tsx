import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { ChevronDown } from "lucide-react";
import { Spinner } from "../Spinner";
import { INTERVALS, price, useCandles } from "../../utils/orderly-market";

const WIDTH = 360, HEIGHT = 200;
// Candles on screen: fewer is zoomed in.
const MIN_SHOWN = 20, MAX_SHOWN = 200;
const clamp = (n: number) => Math.min(MAX_SHOWN, Math.max(MIN_SHOWN, Math.round(n)));
const TICKS = [0, 0.25, 0.5, 0.75, 1];
const TIME_TICKS = [0.12, 0.37, 0.62, 0.87];

/** Candle time in this device's time zone, as short as the interval allows. */
function timeLabel(time: number, seconds: number) {
  const date = new Date(time * 1000);
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const clock = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (seconds >= 2419200) return date.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
  if (seconds >= 86400) return day;
  return seconds >= 3600 ? `${day} ${clock}` : clock;
}

export function Chart({ symbol }: { symbol: string }) {
  const [interval, setIntervalChoice] = useState(INTERVALS.find((i) => i.label === "15m")!);
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    // A tap anywhere else closes the list.
    const outside = (e: PointerEvent) => { if (!picker.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const { data: all, failed } = useCandles(symbol, interval);
  const [shown, setShown] = useState(60);
  const [plot, setPlot] = useState<SVGSVGElement | null>(null);
  // Where the chart has been dragged to: candles back from the newest (below 0 leaves
  // empty space on the right), and up or down as a part of the plot height.
  const [offset, setOffset] = useState(0);
  const [lift, setLift] = useState(0);
  // Crosshair position as parts of the plot width and height.
  const [cross, setCross] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const count = all?.length ?? 0;
  // At least 5 candles always stay on screen.
  const limit = (back: number, size: number) => Math.min(Math.max(0, count - 5), Math.max(5 - size, back));
  const end = count - limit(offset, shown), start = end - shown;
  const first = Math.max(0, Math.floor(start));
  const candles = all?.slice(first, Math.max(0, Math.ceil(end)));
  // Vertical stretch set by dragging the price scale: 1 fits the candles, more squashes them.
  const [squash, setSquash] = useState(1);
  const resetPrice = () => { setSquash(1); setLift(0); };
  useEffect(() => { resetPrice(); setOffset(0); setCross(null); }, [symbol, interval]);

  // A new candle must not move a chart that was dragged back into history.
  const newest = useRef({ key: "", time: 0 });
  useEffect(() => {
    if (!all?.length) return;
    const key = `${symbol}:${interval.resolution}`, previous = newest.current;
    newest.current = { key, time: all[all.length - 1].time };
    if (previous.key !== key) return;
    const added = all.filter((c) => c.time > previous.time).length;
    if (added) setOffset((back) => (back > 0 ? back + added : back));
  }, [all]);

  // Dragging the plot moves the chart; the crosshair follows the pointer.
  const drag = useRef<{ x: number; y: number; offset: number; lift: number; moved: boolean } | null>(null);
  const pointAt = (e: ReactPointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const part = (n: number) => Math.min(1, Math.max(0, n));
    return { x: part((e.clientX - box.left) / box.width), y: part((e.clientY - box.top) / box.height) };
  };
  const release = () => { drag.current = null; setDragging(false); };
  const plotEvents = {
    onPointerDown: (e: ReactPointerEvent<SVGSVGElement>) => {
      // A second finger means a pinch, not a drag.
      if (!e.isPrimary) return release();
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, offset: limit(offset, shown), lift, moved: false };
    },
    onPointerMove: (e: ReactPointerEvent<SVGSVGElement>) => {
      if (!e.isPrimary) return;
      const from = drag.current;
      if (e.pointerType === "mouse") setCross(pointAt(e));
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!from.moved && Math.hypot(dx, dy) < 4) return;
      from.moved = true;
      setDragging(true);
      if (e.pointerType !== "mouse") setCross(null);
      const box = e.currentTarget.getBoundingClientRect();
      setOffset(limit(from.offset + (dx / box.width) * shown, shown));
      setLift(Math.min(2, Math.max(-2, from.lift + dy / box.height)));
    },
    onPointerUp: (e: ReactPointerEvent<SVGSVGElement>) => {
      // On touch screens a tap shows the crosshair, and another tap hides it.
      if (e.pointerType !== "mouse" && drag.current && !drag.current.moved) {
        const at = pointAt(e);
        setCross((current) => (current ? null : at));
      }
      release();
    },
    onPointerCancel: release,
    onPointerLeave: (e: ReactPointerEvent<SVGSVGElement>) => { if (e.pointerType === "mouse" && !drag.current) setCross(null); }
  };

  // Dragging a scale works like TradingView: price scale up or down, time scale left or right.
  const grab = useRef({ at: 0, from: 0 });
  const dragScale = (axis: "clientX" | "clientY", value: number, apply: (from: number, moved: number) => void) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      grab.current = { at: e[axis], from: value };
    },
    onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) apply(grab.current.from, e[axis] - grab.current.at);
    }
  });
  const zoom = (factor: number) => setShown((n) => clamp(n * factor));

  // Mouse wheel and two-finger pinch. Added by hand so the page does not scroll or zoom instead.
  useEffect(() => {
    if (!plot) return;
    let spread = 0;
    const gap = (t: TouchList) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.deltaY) zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15);
    };
    const start = (e: TouchEvent) => { spread = e.touches.length === 2 ? gap(e.touches) : 0; };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 2 || !spread) return;
      e.preventDefault();
      const next = gap(e.touches);
      // Wait for a clear movement, so rounding does not swallow small steps.
      if (Math.abs(next / spread - 1) < 0.08) return;
      zoom(spread / next);
      spread = next;
    };
    plot.addEventListener("wheel", wheel, { passive: false });
    plot.addEventListener("touchstart", start, { passive: true });
    plot.addEventListener("touchmove", move, { passive: false });
    return () => {
      plot.removeEventListener("wheel", wheel);
      plot.removeEventListener("touchstart", start);
      plot.removeEventListener("touchmove", move);
    };
  }, [plot]);

  const high = candles?.length ? Math.max(...candles.map((c) => c.high)) : 0;
  const low = candles?.length ? Math.min(...candles.map((c) => c.low)) : 0;
  const half = ((high - low || 1) / 2) * squash;
  const middle = (high + low) / 2 + lift * 2 * half;
  const ceiling = middle + half, floor = middle - half;
  const y = (v: number) => 4 + ((ceiling - v) / (ceiling - floor)) * (HEIGHT - 8);
  const step = WIDTH / shown;
  const xOf = (index: number) => (index - start + 0.5) * step;
  const last = count ? all![count - 1] : undefined;
  // Time of any slot, including the empty ones left or right of the candles.
  const timeAt = (index: number) => all![index]?.time ?? (index < 0 ? all![0].time + index * interval.seconds : last!.time + (index - count + 1) * interval.seconds);
  const pointed = cross && count ? Math.floor(start + cross.x * shown) : 0;
  const crossX = xOf(pointed), crossY = cross ? cross.y * HEIGHT : 0;
  const crossPrice = ceiling - ((crossY - 4) / (HEIGHT - 8)) * (ceiling - floor);
  const top = (v: number) => `${(y(v) / HEIGHT) * 100}%`;

  return (
    <div className="swap-box trade-panel">
      <div className="chain-select interval-select" ref={picker}>
        <button type="button" className="chain-pill" aria-expanded={open} aria-label={`Chart interval: ${interval.label}`} onClick={() => setOpen(!open)}>
          {interval.label}<ChevronDown size={14} />
        </button>
        {open && <div className="chain-menu">
          {INTERVALS.filter((i) => i !== interval).map((i) => (
            <button key={i.label} type="button" onClick={() => { setIntervalChoice(i); setOpen(false); }}>{i.label}</button>
          ))}
        </div>}
      </div>
      {candles?.length && last ? <>
        <div className="chart-body">
        <svg ref={setPlot} {...plotEvents} className={dragging ? "trade-chart dragging" : "trade-chart"} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${interval.label} price chart. Last close ${price(last.close)}`}>
          {candles.map((c, i) => {
            const x = xOf(first + i);
            return <g key={c.time} className={c.close < c.open ? "trade-down" : "trade-up"}>
              <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} stroke="currentColor" />
              <rect x={x - step * 0.35} width={step * 0.7} y={y(Math.max(c.open, c.close))} height={Math.max(1, Math.abs(y(c.open) - y(c.close)))} fill="currentColor" />
            </g>;
          })}
          <line className={`chart-last ${last.close < last.open ? "trade-down" : "trade-up"}`} x1={0} x2={WIDTH} y1={y(last.close)} y2={y(last.close)} />
          {cross && <g className="chart-cross">
            <line x1={crossX} x2={crossX} y1={0} y2={HEIGHT} />
            <line x1={0} x2={WIDTH} y1={crossY} y2={crossY} />
          </g>}
        </svg>
        <div className="chart-axis" aria-hidden="true" onDoubleClick={resetPrice}
          {...dragScale("clientY", squash, (from, moved) => setSquash(Math.min(10, Math.max(0.2, from * Math.exp(moved / 120)))))}>
          {TICKS.map((t) => { const v = ceiling - (ceiling - floor) * t; return <span key={t} style={{ top: top(v) }}>{price(v)}</span>; })}
          {last.close <= ceiling && last.close >= floor && <b className={last.close < last.open ? "trade-down" : "trade-up"} style={{ top: top(last.close) }}><span>{price(last.close)}</span></b>}
          {cross && <b className="chart-mark" style={{ top: top(crossPrice) }}><span>{price(crossPrice)}</span></b>}
        </div>
        </div>
        <div className="chart-times" aria-hidden="true" onDoubleClick={() => { setShown(60); setOffset(0); }}
          {...dragScale("clientX", shown, (from, moved) => setShown(clamp(from * Math.exp(moved / 150))))}>
          {TIME_TICKS.map((t) => <span key={t} style={{ left: `${t * 100}%` }}>{timeLabel(timeAt(Math.floor(start + t * shown)), interval.seconds)}</span>)}
          {cross && <b style={{ left: `${(crossX / WIDTH) * 100}%` }}>{timeLabel(timeAt(pointed), interval.seconds)}</b>}
        </div>
      </> : candles ? <p className="note">No chart data yet.</p> : failed ? <p className="note">The chart could not load. Retrying…</p> : <Spinner label="Loading chart" />}
      {failed && Boolean(candles?.length) && <p className="note">Chart may be out of date. Retrying…</p>}
    </div>
  );
}
