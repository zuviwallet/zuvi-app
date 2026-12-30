import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Markets } from "../components/trade/Markets";
import { PagePicker } from "../components/trade/PagePicker";
import { Chart } from "../components/trade/Chart";
import { MarketSelect } from "../components/trade/MarketSelect";
import { OrderBook } from "../components/trade/OrderBook";
import { TradingAccount } from "../components/trade/TradingAccount";
import { Spinner } from "../components/Spinner";
import { change, coinName, compact, price, useMarkets } from "../utils/orderly-market";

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
  const { view } = useParams();
  const navigate = useNavigate();

  if (view === "markets" || view === "portfolio") {
    return (
      <section className="screen trade-page">
        <PagePicker view={view} />
        {view === "portfolio"
          ? <TradingAccount market={market} stale={failed} recordsSlot={null} portfolio />
          : markets ? <>
            {failed && <p className="note" role="status">Prices may be out of date. Retrying…</p>}
            <Markets markets={markets} onSelect={(next) => { setSymbol(next); navigate("/trade"); }} />
          </> : failed ? <p className="note" role="status">Markets could not load. Retrying…</p> : <Spinner label="Loading markets" />}
      </section>
    );
  }

  return (
    <section className="screen trade-screen">
      <PagePicker />

      {market && <>
        <div className="trade-head">
          <MarketSelect markets={markets!} value={market} onChange={setSymbol} />
          <div className="balance-card trade-hero">
            <span>{coinName(market.symbol)} mark price</span>
            <strong>{price(market.mark_price)}</strong>
            <span>{change(market) >= 0 ? "+" : ""}{change(market).toFixed(2)}% in 24h</span>
            <div className="balance-meta">
              <span className="balance-chip">Index {price(market.index_price)}</span>
              <span className="balance-chip">Funding {(market.est_funding_rate * 100).toFixed(4)}%</span>
              <span className="balance-chip">High {price(market["24h_high"])}</span>
              <span className="balance-chip">Low {price(market["24h_low"])}</span>
              <span className="balance-chip">Vol {compact(market["24h_amount"])}</span>
            </div>
          </div>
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
