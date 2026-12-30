// Orderly public market data (mainnet). Nothing here is signed or needs an account.
import { useEffect, useState } from "react";

const API = "https://api.orderly.org";
// The shared id Orderly's own SDK uses for public streams.
const WS = "wss://ws-evm.orderly.org/ws/stream/OqdphuyCtYWxwzhxyLLjOWNdFP7sQt8RPWzmb5xY";

export interface Market {
  symbol: string;
  mark_price: number;
  index_price: number;
  est_funding_rate: number;
  "24h_open": number;
  "24h_close": number;
  "24h_high": number;
  "24h_low": number;
  "24h_amount": number;
  broker_id?: string | null;
  status?: string;
  open_interest?: number;
}
export interface Candle { time: number; open: number; high: number; low: number; close: number }
export type Level = [price: number, size: number];
export interface Book { bids: Level[]; asks: Level[] }

export const coinName = (symbol: string) => symbol.split("_")[1] ?? symbol;
export const change = (m: Market) => (m["24h_open"] ? (m["24h_close"] / m["24h_open"] - 1) * 100 : 0);
export function price(value: number) {
  if (!Number.isFinite(value)) return "--";
  return value.toLocaleString("en-US", value >= 1 ? { maximumFractionDigits: value >= 1000 ? 2 : 4 } : { maximumSignificantDigits: 5 });
}
export const compact = (value: number) =>
  Number.isFinite(value) ? value.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 }) : "--";

// Orderly time minus this device's time, so a wrong device clock cannot cut off the newest candles.
let clockOffset = 0;

async function get<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(API + path, { signal });
  if (!response.ok) throw new Error("Orderly is not responding.");
  const body = await response.json() as T & { timestamp?: number };
  if (typeof body.timestamp === "number") clockOffset = body.timestamp - Date.now();
  return body;
}

/** Loads now and then every `ms`. `failed` means what is shown may be old. Data never carries over to another key. */
export function usePoll<T>(key: string, ms: number, load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<{ key: string; data?: T; failed: boolean }>({ key, failed: false });
  useEffect(() => {
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const run = async () => {
      try {
        const data = await load(abort.signal);
        if (!abort.signal.aborted) setState({ key, data, failed: false });
      } catch {
        if (!abort.signal.aborted) setState((s) => ({ key, data: s.key === key ? s.data : undefined, failed: true }));
      }
      if (!abort.signal.aborted) timer = setTimeout(run, ms);
    };
    void run();
    return () => { abort.abort(); clearTimeout(timer); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return state.key === key ? state : { key, data: undefined, failed: false };
}

export function useMarkets() {
  return usePoll("markets", 5000, async (signal) => {
    const body = await get<{ success: boolean; data?: { rows?: Market[] } }>("/v1/public/futures", signal);
    if (!body.success || !body.data?.rows) throw new Error("No markets.");
    // Markets listed by other brokers are left out.
    return body.data.rows
      .filter((m) => m.symbol.startsWith("PERP_") && !m.broker_id && m.status !== "DELISTING")
      .sort((a, b) => b["24h_amount"] - a["24h_amount"]);
  });
}

export interface Rules { symbol: string; base_tick: number; base_min: number; base_max: number; quote_tick: number; min_notional: number; base_imr: number; created_time?: number }

export function useRuleList() {
  const state = usePoll("rules", 600000, async (signal) => {
    const body = await get<{ success: boolean; data?: { rows?: Rules[] } }>("/v1/public/info", signal);
    if (!body.success || !body.data?.rows) throw new Error("No market rules.");
    return body.data.rows;
  });
  return state.data;
}
export function useRules(symbol: string) {
  return useRuleList()?.find((r) => r.symbol === symbol);
}

export const INTERVALS = [
  { label: "1M", resolution: "1M", seconds: 2678400 },
  { label: "1W", resolution: "1W", seconds: 604800 },
  { label: "1D", resolution: "1D", seconds: 86400 },
  { label: "4H", resolution: "240", seconds: 14400 },
  { label: "1H", resolution: "60", seconds: 3600 },
  { label: "15m", resolution: "15", seconds: 900 },
  { label: "5m", resolution: "5", seconds: 300 },
  { label: "1m", resolution: "1", seconds: 60 }
];
// Enough history to zoom out on the chart.
const BARS = 200;

export function useCandles(symbol: string, interval: (typeof INTERVALS)[number]) {
  return usePoll(`${symbol}:${interval.resolution}`, 10000, async (signal): Promise<Candle[]> => {
    const to = Math.floor((Date.now() + clockOffset) / 1000) + interval.seconds;
    const query = new URLSearchParams({ symbol, resolution: interval.resolution, from: String(to - interval.seconds * (BARS + 1)), to: String(to) });
    const body = await get<{ s: string; t?: number[]; o?: number[]; h?: number[]; l?: number[]; c?: number[] }>(`/v1/tv/history?${query}`, signal);
    if (body.s === "no_data") return [];
    const { t, o, h, l, c } = body;
    if (body.s !== "ok" || !t || !o || !h || !l || !c) throw new Error("No chart data.");
    return t.map((time, i) => ({ time, open: Number(o[i]), high: Number(h[i]), low: Number(l[i]), close: Number(c[i]) })).slice(-BARS);
  });
}

/** Live order book. Empty while connecting, so an old book is never shown as current. */
export function useOrderBook(symbol: string) {
  const [state, setState] = useState<{ symbol: string; book: Book }>();
  useEffect(() => {
    let stopped = false;
    let socket: WebSocket;
    let retry: ReturnType<typeof setTimeout>;
    let silence: ReturnType<typeof setTimeout>;
    const topic = `${symbol}@orderbook`;
    // Books arrive every second; reconnect if they stop.
    const watch = () => { clearTimeout(silence); silence = setTimeout(() => socket.close(), 10000); };
    const connect = () => {
      socket = new WebSocket(WS);
      watch();
      socket.onopen = () => socket.send(JSON.stringify({ id: "zuvi", event: "subscribe", topic }));
      socket.onmessage = ({ data }) => {
        let message: { event?: string; topic?: string; data?: Book };
        try { message = JSON.parse(data as string); } catch { return; }
        if (message.event === "ping") { socket.send(JSON.stringify({ event: "pong", ts: Date.now() })); return; }
        if (message.topic !== topic || !message.data?.bids || !message.data.asks) return;
        watch();
        const { bids, asks } = message.data;
        setState({ symbol, book: {
          bids: [...bids].sort((a, b) => b[0] - a[0]).slice(0, 8),
          asks: [...asks].sort((a, b) => a[0] - b[0]).slice(0, 8)
        } });
      };
      socket.onclose = () => {
        clearTimeout(silence);
        if (stopped) return;
        setState(undefined);
        retry = setTimeout(connect, 3000);
      };
    };
    connect();
    return () => { stopped = true; clearTimeout(retry); clearTimeout(silence); socket.close(); };
  }, [symbol]);
  return state?.symbol === symbol ? state.book : undefined;
}
