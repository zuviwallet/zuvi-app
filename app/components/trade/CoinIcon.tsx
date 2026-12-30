import { useState } from "react";
import { coinName } from "../../utils/orderly-market";

/** Orderly's coin logo, with the first letter if it cannot load. */
export function CoinIcon({ symbol }: { symbol: string }) {
  const coin = coinName(symbol);
  const [failed, setFailed] = useState("");
  return (
    <i className="coin-icon" aria-hidden="true">
      {coin[0]}
      {failed !== coin && <img src={`https://oss.orderly.network/static/symbol_logo/${encodeURIComponent(coin)}.png`} alt="" loading="lazy" onError={() => setFailed(coin)} />}
    </i>
  );
}
