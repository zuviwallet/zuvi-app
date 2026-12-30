// Real orders on Orderly mainnet, signed with the trading key held in this browser.
import type { Account } from "@orderly.network/core";
import { formatUnits, parseUnits, type Address, type WalletClient } from "viem";
import { withAccount } from "./orderly";
import type { Rules } from "./orderly-market";

export interface Position {
  symbol: string;
  position_qty: number;
  average_open_price: number;
  mark_price: number;
  est_liq_price: number | null;
  unsettled_pnl: number;
  leverage: number;
  margin_mode?: "CROSS" | "ISOLATED";
}
export interface Order {
  order_id: number;
  symbol: string;
  side: "BUY" | "SELL";
  type: string;
  price: number | null;
  quantity: number;
  total_executed_quantity?: number;
  reduce_only?: boolean;
}
export interface NewOrder {
  symbol: string;
  side: "BUY" | "SELL";
  order_type: "MARKET" | "LIMIT";
  order_quantity: number;
  order_price?: number;
  reduce_only?: boolean;
  margin_mode?: "CROSS" | "ISOLATED";
}

/** Orderly refused the request, so nothing changed. */
export class Rejected extends Error {}

async function call<T>(account: Account, method: "GET" | "POST" | "DELETE", url: string, data?: object): Promise<T> {
  const signed = await account.signer.sign({ method, url, data: data as never });
  const response = await fetch(`https://api.orderly.org${url}`, {
    method,
    headers: {
      ...signed,
      "orderly-account-id": account.stateValue.accountId!,
      "Content-Type": method === "POST" ? "application/json" : "application/x-www-form-urlencoded"
    } as unknown as HeadersInit,
    body: data ? JSON.stringify(data) : undefined
  });
  const body = await response.json() as { success: boolean; message?: string; data?: T };
  if (!body.success) throw new Rejected(body.message ? `Orderly: ${body.message.slice(0, 160)}` : "Orderly refused the request.");
  return body.data as T;
}

type Who = { address: Address; client: WalletClient };
const run = <T>(who: Who, task: (account: Account) => Promise<T>) => withAccount(who.address, who.client, task, true);

export const loadTrading = (who: Who, symbol: string) => run(who, async (account) => {
  const positions = await call<{ free_collateral: number; rows: Position[] }>(account, "GET", "/v1/positions");
  const orders = await call<{ rows: Order[] }>(account, "GET", "/v1/orders?status=INCOMPLETE&size=100");
  const setting = await call<{ leverage: number }>(account, "GET", `/v1/client/leverage?symbol=${encodeURIComponent(symbol)}&margin_mode=CROSS`);
  return {
    available: positions.free_collateral,
    positions: positions.rows.filter((p) => p.position_qty !== 0),
    orders: orders.rows,
    leverage: setting.leverage
  };
});

export const setLeverage = (who: Who, symbol: string, leverage: number) =>
  run(who, (account) => call(account, "POST", "/v1/client/leverage", { symbol, leverage, margin_mode: "CROSS" }));

export const placeOrder = (who: Who, order: NewOrder) => run(who, (account) => call(account, "POST", "/v1/order", order));

export const cancelOrder = (who: Who, order: Order) =>
  run(who, (account) => call(account, "DELETE", `/v1/order?order_id=${order.order_id}&symbol=${encodeURIComponent(order.symbol)}`));

// Sizes are worked out in whole units of 1e-10 so rounding never drifts.
const units = (value: number) => parseUnits(value.toFixed(10), 10);

/** Turns a USDC value into a coin amount the market accepts, rounding down. */
export function toQuantity(usdc: number, price: number, rules: Rules) {
  if (!(usdc > 0) || !(price > 0)) return 0;
  const tick = units(rules.base_tick);
  return Number(formatUnits((units(usdc / price) / tick) * tick, 10));
}

/** Why this order cannot be sent, or "" if it can. */
export function orderProblem(quantity: number, price: number, rules: Rules, limit: boolean) {
  if (limit && units(price) % units(rules.quote_tick) !== 0n) return `Price must be in steps of ${rules.quote_tick}.`;
  if (quantity < rules.base_min || quantity * price < rules.min_notional) {
    return `Too small. Minimum is about ${Math.ceil(Math.max(rules.min_notional, rules.base_min * price) * 1.02 * 100) / 100} USDC.`;
  }
  if (quantity > rules.base_max) return "Too large for one order.";
  return "";
}
