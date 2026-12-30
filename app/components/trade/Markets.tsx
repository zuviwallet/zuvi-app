import { useState } from "react";
import { CoinIcon } from "./CoinIcon";
import { MarketList } from "./MarketList";
import { change, coinName, compact, price, usePoll, useRuleList, type Market } from "../../utils/orderly-market";

// Orderly-wide total held, in USDC. Public, like the other market data.
function useTvl() {
  return usePoll("tvl", 60000, async (signal) => {
    const response = await fetch("https://api.orderly.org/v1/public/balance/stats", { signal });
    const body = await response.json() as { success?: boolean; data?: { total_holding?: number } };
    if (!response.ok || !body.success || typeof body.data?.total_holding !== "number") throw new Error("No TVL.");
    return body.data.total_holding;
  }).data;
}

const usd = (value?: number) => value === undefined ? "--" : `$${Math.round(value).toLocaleString("en-US")}`;
const percent = (value: number) => `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
const tone = (value: number) => value > 0 ? "trade-up" : value < 0 ? "trade-down" : "";

const MOVERS = ["Gainers", "Losers", "New"] as const;

// Built from the Wallet screen's parts: maroon summary card, section titles and asset rows.
export function Markets({ markets, onSelect }: { markets: Market[]; onSelect(symbol: string): void }) {
  const [view, setView] = useState<"Markets" | "Funding">("Markets");
  const [mover, setMover] = useState<(typeof MOVERS)[number]>("Gainers");
  const tvl = useTvl();
  const rules = useRuleList();
  const listed = new Map(rules?.map((r) => [r.symbol, r.created_time ?? 0]));
  const volume = markets.reduce((sum, m) => sum + m["24h_amount"], 0);
  const interest = markets.reduce((sum, m) => sum + (m.open_interest ?? 0) * m.mark_price, 0);
  const byChange = [...markets].sort((a, b) => change(b) - change(a));
  const movers = (mover === "Gainers" ? byChange.filter((m) => change(m) > 0)
    : mover === "Losers" ? byChange.filter((m) => change(m) < 0).reverse()
    : rules ? [...markets].sort((a, b) => (listed.get(b.symbol) ?? 0) - (listed.get(a.symbol) ?? 0)) : []).slice(0, 5);

  const row = (m: Market, detail: string, value: string, extra: string, color: string) => (
    <li key={m.symbol}>
      <button type="button" onClick={() => onSelect(m.symbol)}>
        <div className="asset-id"><CoinIcon symbol={m.symbol} /><span><strong>{coinName(m.symbol)}</strong><small>{detail}</small></span></div>
        <span><strong>{value}</strong><em className={color}>{extra}</em></span>
      </button>
    </li>
  );

  return (
    <>
      <div className="market-tabs" role="group" aria-label="Market views">
        {(["Markets", "Funding"] as const).map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}
      </div>
      {view === "Funding" ? (
        <div className="markets-funding">
          <div className="section-title"><h2>Estimated funding</h2></div>
          <ul className="token-list">{[...markets].sort((a, b) => b.est_funding_rate - a.est_funding_rate)
            .map((m) => row(m, `Mark ${price(m.mark_price)}`, `${(m.est_funding_rate * 100).toFixed(4)}%`, "", ""))}</ul>
        </div>
      ) : (
        <div className="markets-layout">
          <div>
            <div className="balance-card">
              <span>24h volume</span>
              <strong>{usd(volume)}</strong>
              <div className="balance-meta">
                <span className="balance-chip">Open interest {usd(interest)}</span>
                <span className="balance-chip">TVL {usd(tvl)}</span>
              </div>
            </div>
            <div className="section-title"><h2>Movers</h2></div>
            <div className="market-tabs" role="group" aria-label="Movers">
              {MOVERS.map((m) => <button key={m} type="button" aria-pressed={m === mover} onClick={() => setMover(m)}>{m}</button>)}
            </div>
            <ul className="token-list">{movers.map((m) => row(m, `Vol ${compact(m["24h_amount"])}`, price(m["24h_close"]), percent(change(m)), tone(change(m))))}</ul>
            {movers.length === 0 && <p className="note">Nothing to show.</p>}
          </div>
          <div>
            <div className="section-title"><h2>All markets</h2></div>
            <MarketList markets={markets} onSelect={onSelect} funding />
          </div>
        </div>
      )}
    </>
  );
}
