import { useState } from "react";
import { Spinner } from "../Spinner";
import { INTERVALS, price, useCandles } from "../../utils/orderly-market";

const WIDTH = 360, HEIGHT = 200;

export function Chart({ symbol }: { symbol: string }) {
  const [interval, setIntervalChoice] = useState(INTERVALS.find((i) => i.label === "15m")!);
  const { data: candles, failed } = useCandles(symbol, interval);
  const high = candles?.length ? Math.max(...candles.map((c) => c.high)) : 0;
  const low = candles?.length ? Math.min(...candles.map((c) => c.low)) : 0;
  const y = (v: number) => 4 + ((high - v) / (high - low || 1)) * (HEIGHT - 8);
  const step = WIDTH / (candles?.length || 1);

  return (
    <div className="swap-box trade-panel">
      <div className="trade-intervals" role="group" aria-label="Chart interval">
        {INTERVALS.map((i) => <button key={i.label} type="button" aria-pressed={i === interval} onClick={() => setIntervalChoice(i)}>{i.label}</button>)}
      </div>
      {candles?.length ? <>
        <div className="trade-scale"><span>High {price(high)}</span><span>Low {price(low)}</span></div>
        <svg className="trade-chart" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={`${interval.label} price chart. Last close ${price(candles[candles.length - 1].close)}`}>
          {candles.map((c, i) => {
            const x = i * step + step / 2;
            return <g key={c.time} className={c.close < c.open ? "trade-down" : "trade-up"}>
              <line x1={x} x2={x} y1={y(c.high)} y2={y(c.low)} stroke="currentColor" />
              <rect x={x - step * 0.35} width={step * 0.7} y={y(Math.max(c.open, c.close))} height={Math.max(1, Math.abs(y(c.open) - y(c.close)))} fill="currentColor" />
            </g>;
          })}
        </svg>
      </> : candles ? <p className="note">No chart data yet.</p> : failed ? <p className="note">The chart could not load. Retrying…</p> : <Spinner label="Loading chart" />}
      {failed && Boolean(candles?.length) && <p className="note">Chart may be out of date. Retrying…</p>}
    </div>
  );
}
