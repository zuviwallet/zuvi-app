import { useState } from "react";
import { CoinIcon } from "./CoinIcon";
import { MarketList } from "./MarketList";
import { Panel, StatCard } from "../ZuviCards";
import { change, coinName, price, usePoll, useRuleList, type Market } from "../../utils/orderly-market";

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

export function Markets({ markets, onSelect }: { markets: Market[]; onSelect(symbol: string): void }) {
  const [view, setView] = useState<"Markets" | "Funding">("Markets");
  const tvl = useTvl();
  const rules = useRuleList();
  const listed = new Map(rules?.map((r) => [r.symbol, r.created_time ?? 0]));
  const volume = markets.reduce((sum, m) => sum + m["24h_amount"], 0);
  const interest = markets.reduce((sum, m) => sum + (m.open_interest ?? 0) * m.mark_price, 0);
  const byChange = [...markets].sort((a, b) => change(b) - change(a));
  const groups: [string, Market[]][] = [
    ["New listings", rules ? [...markets].sort((a, b) => (listed.get(b.symbol) ?? 0) - (listed.get(a.symbol) ?? 0)).slice(0, 5) : []],
    ["Top gainers", byChange.filter((m) => change(m) > 0).slice(0, 5)],
    ["Top losers", byChange.filter((m) => change(m) < 0).reverse().slice(0, 5)]
  ];

  return (
    <>
      <div className="market-tabs" role="group" aria-label="Market views">
        {(["Markets", "Funding"] as const).map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}
      </div>
      {view === "Funding" ? (
        <div className="market-group">
          <div className="market-line market-columns"><span>Market</span><span>Mark</span><span>Est. funding</span></div>
          {[...markets].sort((a, b) => b.est_funding_rate - a.est_funding_rate).map((m) => (
            <button key={m.symbol} type="button" className="market-line" onClick={() => onSelect(m.symbol)}>
              <span><CoinIcon symbol={m.symbol} /><strong>{coinName(m.symbol)}</strong></span>
              <span>{price(m.mark_price)}</span>
              <span className={tone(m.est_funding_rate)}>{(m.est_funding_rate * 100).toFixed(4)}%</span>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="market-cards">
            <StatCard label="24h volume" value={usd(volume)} />
            <StatCard label="Open interest" value={usd(interest)} />
            <StatCard label="Assets (TVL)" value={usd(tvl)} />
          </div>
          <div className="market-groups">
            {groups.map(([title, rows]) => (
              <Panel key={title} title={title}>
                {rows.map((m) => (
                  <button key={m.symbol} type="button" className="market-line" onClick={() => onSelect(m.symbol)}>
                    <span><CoinIcon symbol={m.symbol} /><strong>{coinName(m.symbol)}</strong></span>
                    <span>{price(m["24h_close"])}</span>
                    <span className={tone(change(m))}>{percent(change(m))}</span>
                  </button>
                ))}
                {rows.length === 0 && <p className="note">Nothing to show.</p>}
              </Panel>
            ))}
          </div>
          <MarketList markets={markets} onSelect={onSelect} funding />
        </>
      )}
    </>
  );
}
