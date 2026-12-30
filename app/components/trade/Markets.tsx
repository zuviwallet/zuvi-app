import { MarketList } from "./MarketList";
import type { Market } from "../../utils/orderly-market";

export function Markets({ markets, onSelect }: { markets: Market[]; onSelect(symbol: string): void }) {
  return <MarketList markets={markets} onSelect={onSelect} />;
}
