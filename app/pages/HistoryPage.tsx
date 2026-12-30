import { PageHeader } from "../components/ZuviCards";
import { Sheet } from "../components/Sheet";
import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ExternalLink, RefreshCw } from "lucide-react";
import { Link } from "react-router-dom";
import { formatUnits } from "viem";
import { ChainSelect } from "../components/ChainSelect";
import { useWallet } from "../wallet/context";
import { TOKENS, getChain, tokenKey } from "../utils/chains";
import { errorMessage } from "../utils/amount";
import { getVerifiedKeys } from "../utils/lifi";

type HistoryItem = {
  id: string;
  hash: string;
  chainId: number;
  network: string;
  explorer: string;
  timestamp: number;
  from: string;
  to: string;
  value: string;
  symbol: string;
  decimals: number;
  kind: "native" | "token";
  status: "success" | "failed";
  displayAmount?: string;
  contractAddress?: string;
};

function formatAmount(item: HistoryItem) {
  if (item.displayAmount) return item.displayAmount;

  try {
    const amount = formatUnits(BigInt(item.value), item.decimals);
    const [whole, fraction = ""] = amount.split(".");
    const trimmed = fraction.slice(0, 6).replace(/0+$/, "");
    const symbol = item.kind === "native"
      ? getChain(item.chainId).nativeCurrency.symbol
      : item.symbol || "TOKEN";

    return `${whole}${trimmed ? `.${trimmed}` : ""} ${symbol}`;
  } catch {
    return `Unknown ${item.symbol || "token"}`;
  }
}

export function HistoryPage() {
  const wallet = useWallet();
  const address = wallet.address;
  const live = Boolean(address);

  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [chain, setChain] = useState(0);
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const [hidden] = useState(() => localStorage.getItem("zuvi-hide-balance") === "1");

  const [verified, setVerified] = useState<Set<string>>();
  const [listFailed, setListFailed] = useState(false);
  const [showUnverified, setShowUnverified] = useState(false);

  useEffect(() => {
    let active = true;
    getVerifiedKeys()
      .then((keys) => { if (active) setVerified(keys); })
      .catch(() => { if (active) { setVerified(new Set(TOKENS.map(tokenKey))); setListFailed(true); } });
    return () => { active = false; };
  }, []);

  // Anyone can send a token with a copied name, so check the contract, not the symbol.
  const isUnverified = (item: HistoryItem) => item.kind === "token" &&
    !verified?.has(`${item.chainId}:${item.contractAddress?.toLowerCase()}`);

  const loadHistory = useCallback(async () => {
    if (!live || !address) {
      setItems([]);
      setWarnings([]);
      setError("");
      setLoading(false);
      return;
    }

    const cacheKey = `zuvi-history:${address.toLowerCase()}`;
    let cachedItems: HistoryItem[] = [];
    let cachedWarnings: string[] = [];
    let hasCache = false;

    try {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached) as {
          items?: HistoryItem[];
          warnings?: string[];
        };
        if (Array.isArray(parsed.items)) {
          cachedItems = parsed.items;
          cachedWarnings = Array.isArray(parsed.warnings) ? parsed.warnings : [];
          hasCache = true;
        }
      }
    } catch {
      // Ignore unavailable or invalid cached data.
    }

    setItems(cachedItems);
    setWarnings(cachedWarnings);
    setLoading(!hasCache);
    setError("");

    try {
      const accessToken = await wallet.getAccessToken();
      if (!accessToken) throw new Error("Please sign in again to view transaction history.");

      const response = await fetch("/api/history", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ address })
      });

      const data = await response.json() as {
        items?: HistoryItem[];
        errors?: string[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          response.status === 401 ? "Please sign in again." :
          response.status === 429 ? "Too many tries. Wait a minute, then refresh." :
          "History is unavailable right now. Try again shortly.");
      }

      const freshItems = Array.isArray(data.items) ? data.items : [];
      const freshWarnings = Array.isArray(data.errors) ? data.errors : [];

      setItems(freshItems);
      setWarnings(freshWarnings);

      try {
        sessionStorage.setItem(cacheKey, JSON.stringify({
          items: freshItems,
          warnings: freshWarnings
        }));
      } catch {
        // Continue if session storage is unavailable.
      }
    } catch (err) {
      if (!hasCache) {
        setItems([]);
        setWarnings([]);
        setError(errorMessage(err));
      }
    } finally {
      setLoading(false);
    }
  }, [address, live, wallet.getAccessToken]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const onChain = items.filter((item) => !chain || item.chainId === chain);
  // If the token list failed, show everything (labelled) rather than hide real tokens.
  const filtered = onChain.filter((item) => showUnverified || listFailed || !isUnverified(item));
  const unverifiedCount = onChain.filter(isUnverified).length;
  const waiting = !verified || (loading && filtered.length === 0);

  const days = new Map<string, HistoryItem[]>();
  for (const item of filtered) {
    const day = new Date(item.timestamp * 1000).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
    days.set(day, [...(days.get(day) ?? []), item]);
  }

  return (
    <section className="account-page">
      <Link to="/wallet" className="link-btn account-back"><ChevronLeft size={20} />Back to wallet</Link>

      <PageHeader title="Transactions">
        <button
          type="button"
          className="icon-btn"
          onClick={() => void loadHistory()}
          disabled={!live || loading}
          aria-label="Refresh transactions"
        >
          <RefreshCw size={20} />
        </button>
      </PageHeader>

      {address && <ChainSelect value={chain} onChange={setChain} />}

      {!live
        ? <div className="empty">Connect your wallet to view transaction history.</div>
        : error
          ? <p className="notice error" role="alert">{error}</p>
          : <>
              {warnings.length > 0 && (
                <p className="notice">
                  Some transactions may be missing. Try refreshing shortly.
                </p>
              )}

              {waiting
                ? <div className="list" role="status" aria-label="Loading transactions">
                    <div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
                  </div>
                : filtered.length === 0
                  ? <div className="empty">No transactions yet.</div>
                  : [...days].map(([day, rows]) => (
                      <section key={day}>
                        <div className="section-head"><h2>{day}</h2></div>
                        <div className="list">
                          {rows.map((item) => {
                            const outgoing = item.from.toLowerCase() === address!.toLowerCase();
                            const failed = item.status === "failed";
                            // Only money that really moved, in a known token, is coloured.
                            const tone = failed || isUnverified(item) ? "" : outgoing ? "out" : "in";

                            return (
                              <button
                                type="button"
                                className="row"
                                key={item.id}
                                onClick={() => setSelected(item)}
                              >
                                <span className="row-icon">
                                  {outgoing ? <ArrowUpRight size={20} /> : <ArrowDownLeft size={20} />}
                                </span>
                                <span className="row-main">
                                  {outgoing ? "Sent" : "Received"} {item.kind === "token" ? item.symbol : getChain(item.chainId).nativeCurrency.symbol}
                                  <small>{isUnverified(item) ? "Unverified token · " : ""}{item.network} · {new Date(item.timestamp * 1000).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</small>
                                </span>
                                <span className="row-end">
                                  <span className={tone}>{hidden ? "••••" : `${outgoing ? "−" : "+"}${formatAmount(item)}`}</span>
                                  <small className={failed ? "account-failed" : undefined}>
                                    {failed ? "Failed" : "Completed"}
                                  </small>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    ))}

              {verified && !listFailed && unverifiedCount > 0 && (
                <button type="button" className="link-btn" onClick={() => setShowUnverified((v) => !v)}>
                  {showUnverified ? "Hide" : "Show"} unverified tokens ({unverifiedCount})
                </button>
              )}
            </>}

      {selected && (
        // Sheet has no tap-outside close of its own.
        <div onClick={(event) => { if ((event.target as Element).classList.contains("sheet-backdrop")) setSelected(null); }}>
          <Sheet title="Transaction details" onClose={() => setSelected(null)}>
            <div className="account-center">
              <strong className="amount-xl">{hidden ? "••••" : formatAmount(selected)}</strong>
              <span className={selected.status === "failed" ? "account-failed" : "account-note"}>
                {selected.status === "failed" ? "Failed" : "Completed"}
              </span>
            </div>

            {isUnverified(selected) && <p className="notice error">Unverified token. It may be fake. Do not visit links in its name.</p>}

            <dl className="card account-details">
              <div><dt>Network</dt><dd>{selected.network}</dd></div>
              <div><dt>Type</dt><dd>{selected.kind === "native" ? "Native transfer" : "Token transfer"}</dd></div>
              <div><dt>From</dt><dd>{selected.from || "Not available"}</dd></div>
              <div><dt>To</dt><dd>{selected.to || "Not available"}</dd></div>
              <div><dt>Date</dt><dd>{new Date(selected.timestamp * 1000).toLocaleString()}</dd></div>
              <div><dt>Transaction hash</dt><dd>{selected.hash}</dd></div>
            </dl>

            <a
              className="btn block"
              href={`${selected.explorer}/tx/${selected.hash}`}
              target="_blank"
              rel="noreferrer"
            >
              View on block explorer <ExternalLink size={20} />
            </a>
          </Sheet>
        </div>
      )}
    </section>
  );
}
