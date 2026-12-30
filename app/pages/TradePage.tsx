import { useEffect, useState } from "react";
import { Chart } from "../components/trade/Chart";
import { MarketSelect } from "../components/trade/MarketSelect";
import { OrderBook } from "../components/trade/OrderBook";
import { TradingAccount } from "../components/trade/TradingAccount";
import { Spinner } from "../components/Spinner";
import { compact, price, useMarkets } from "../utils/orderly-market";

const DESKTOP = "(min-width: 1024px)";

export function TradePage() {
  const [wide, setWide] = useState(() => window.matchMedia(DESKTOP).matches);
  // On desktop, positions and orders move under the chart.
  const [recordsSlot, setRecordsSlot] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const query = window.matchMedia(DESKTOP);
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const { data: markets, failed } = useMarkets();
  const [symbol, setSymbol] = useState("PERP_BTC_USDC");
  const market = markets?.find((m) => m.symbol === symbol) ?? markets?.[0];

  return (
    <section className="screen trade-screen">
      <div className="swap-header"><h1>Trade</h1></div>

      {market && <>
        <div className="trade-head">
          <MarketSelect markets={markets!} value={market} onChange={setSymbol} />
          <dl className="trade-stats">
            <div><dt>Mark</dt><dd>{price(market.mark_price)}</dd></div>
            <div><dt>Index</dt><dd>{price(market.index_price)}</dd></div>
            <div><dt>Est. funding</dt><dd>{(market.est_funding_rate * 100).toFixed(4)}%</dd></div>
            <div><dt>24h high</dt><dd>{price(market["24h_high"])}</dd></div>
            <div><dt>24h low</dt><dd>{price(market["24h_low"])}</dd></div>
            <div><dt>24h volume</dt><dd>{compact(market["24h_amount"])}</dd></div>
          </dl>
        </div>
        {failed && <p className="note" role="status">Prices may be out of date. Retrying…</p>}
      </>}

      <div className="trade-layout">
        <div className="trade-main">
          {market ? <>
            <Chart symbol={market.symbol} />
            <OrderBook symbol={market.symbol} />
          </> : failed ? <p className="note" role="status">Markets could not load. Retrying…</p> : <Spinner label="Loading markets" />}
        </div>
        <div className="trade-side">
          <TradingAccount market={market} stale={failed} recordsSlot={recordsSlot} />
        </div>
        {wide && <div className="trade-records" ref={setRecordsSlot} />}
      </div>
    </section>
  );
}
