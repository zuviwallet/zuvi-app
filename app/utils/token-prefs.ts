// Which tokens the user switched on or off. Public data only, synced between devices.
import { readCache, writeCache } from "./cache";
import { markChanged } from "./pending";
import { TOKENS, tokenKey, type Token } from "./chains";

export type TokenPrefs = Record<string, { on: boolean; token: Token }>;

const KEY = "zuvi-token-prefs";
const builtIn = new Set(TOKENS.map(tokenKey));

// Each wallet has its own entries, stored as "address/token".
const scope = (address?: string) => (address ? `${address.toLowerCase()}/` : "");

/** `first` marks the account's first wallet, which keeps choices saved before they were per wallet. */
export function readTokenPrefs(address?: string, first = false): TokenPrefs {
  const all = readCache<TokenPrefs>(KEY) ?? {};
  const own = scope(address);
  const pick = (prefix: string) => Object.fromEntries(Object.entries(all)
    .filter(([k]) => (prefix ? k.startsWith(prefix) : !k.includes("/")))
    .map(([k, v]) => [k.slice(prefix.length), v]));
  return { ...(first || !own ? pick("") : {}), ...(own ? pick(own) : {}) };
}

export function saveTokenPref(token: Token, on: boolean, address?: string, first = false): TokenPrefs {
  const key = scope(address) + tokenKey(token);
  writeCache(KEY, { ...readCache<TokenPrefs>(KEY), [key]: { on, token } });
  markChanged("tokens", key);
  return readTokenPrefs(address, first);
}

/** A token the user has not touched is listed only while they hold some. */
export const isListed = (prefs: TokenPrefs, token: Token, amount: bigint) => prefs[tokenKey(token)]?.on ?? amount > 0n;

/** Switched-on tokens beyond the built-in list. Their balances must be read even when zero. */
export const pinnedTokens = (prefs: TokenPrefs) =>
  Object.values(prefs).filter((p) => p.on && !builtIn.has(tokenKey(p.token))).map((p) => p.token);
