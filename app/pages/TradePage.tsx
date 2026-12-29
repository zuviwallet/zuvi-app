import { useState } from "react";
import { Chart } from "../components/trade/Chart";
import { MarketSelect } from "../components/trade/MarketSelect";
import { OrderBook } from "../components/trade/OrderBook";
import { TradingAccount } from "../components/trade/TradingAccount";
import { Spinner } from "../components/Spinner";
import { compact, marketName, price, useMarkets } from "../utils/orderly-market";

export function TradePage() {
  const { data: markets, failed } = useMarkets();
  const [symbol, setSymbol] = useState("PERP_BTC_USDC");
  const market = markets?.find((m) => m.symbol === symbol) ?? markets?.[0];

  return (
    <section className="screen">
      <div className="swap-header"><h1>Trade</h1></div>

      {market ? <>
        <MarketSelect markets={markets!} value={market} onChange={setSymbol} />
        {failed && <p className="note" role="status">Prices may be out of date. Retrying…</p>}
        {market.broker_id && <p className="note">Community market listed by {market.broker_id}. Orderly does not vet or back it, and it can be thinly traded, restricted or delisted.</p>}
        <dl className="trade-stats">
          <div><dt>Mark</dt><dd>{price(market.mark_price)}</dd></div>
          <div><dt>Index</dt><dd>{price(market.index_price)}</dd></div>
          <div><dt>Est. funding</dt><dd>{(market.est_funding_rate * 100).toFixed(4)}%</dd></div>
          <div><dt>24h high</dt><dd>{price(market["24h_high"])}</dd></div>
          <div><dt>24h low</dt><dd>{price(market["24h_low"])}</dd></div>
          <div><dt>24h volume</dt><dd>{compact(market["24h_amount"])}</dd></div>
        </dl>
        <Chart symbol={market.symbol} />
        <OrderBook symbol={market.symbol} coin={marketName(market)} />
      </> : failed ? <p className="note" role="status">Markets could not load. Retrying…</p> : <Spinner label="Loading markets" />}

      <TradingAccount />
      <p className="note">Placing orders is coming soon.</p>
    </section>
  );
}
