import { useMemo, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { getChain, tokenKey, type Token } from "../utils/chains";
import { TokenIcon } from "./TokenIcon";
import { ChainSelect } from "./ChainSelect";

const PAGE = 50;

export function TokenSelect({ label, value, onChange, disabled, tokens }:
  { label: string; value: Token; onChange(t: Token): void; disabled?: boolean; tokens: Token[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [chain, setChain] = useState(0);
  // The catalog has thousands of tokens, so draw them a page at a time.
  const [limit, setLimit] = useState(PAGE);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tokens.filter((t) => {
      const network = getChain(t.chainId).name;
      return (!chain || t.chainId === chain) &&
        (!q || t.symbol.toLowerCase().includes(q) || t.name?.toLowerCase().includes(q) ||
          network.toLowerCase().includes(q) ||
          t.address.toLowerCase().includes(q));
    });
  }, [tokens, query, chain]);

  function close() {
    setOpen(false);
    setQuery("");
    setChain(0);
    setLimit(PAGE);
  }

  return (
    <>
      <button
        type="button"
        className="row send-trigger"
        disabled={disabled}
        aria-label={`Choose ${label} asset`}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <TokenIcon token={value} />
        <span className="row-main">
          {value.symbol}
          <small>{getChain(value.chainId).name}{value.unverified ? " · Unverified" : ""}</small>
        </span>
        <ChevronDown size={20} />
      </button>

      {open && (
        <div className="sheet-backdrop" onMouseDown={close}>
          <section
            className="sheet send-picker"
            role="dialog"
            aria-modal="true"
            aria-label={`Select ${label} asset`}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <header className="section-head">
              <h2>Select asset</h2>
              <button type="button" className="icon-btn" aria-label="Close" onClick={close}>
                <X size={20} />
              </button>
            </header>

            <label className="send-search">
              <Search size={20} />
              <input
                autoFocus
                type="search"
                className="input"
                placeholder="Search token or paste address"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
              />
              {query && (
                <button type="button" className="icon-btn" aria-label="Clear search" onClick={() => { setQuery(""); setLimit(PAGE); }}>
                  <X size={20} />
                </button>
              )}
            </label>

            <ChainSelect value={chain} onChange={(id) => { setChain(id); setLimit(PAGE); }} />

            <div className="list">
              {shown.slice(0, limit).map((t) => {
                const selected = tokenKey(t) === tokenKey(value);
                return (
                  <button
                    type="button"
                    key={tokenKey(t)}
                    className="row"
                    aria-pressed={selected}
                    onClick={() => {
                      onChange(t);
                      close();
                    }}
                  >
                    <TokenIcon token={t} />
                    <span className="row-main">
                      {t.symbol}
                      <small>{getChain(t.chainId).name}{t.unverified ? " · Unverified" : ""}</small>
                    </span>
                    {selected && <Check size={20} />}
                  </button>
                );
              })}
              {shown.length > limit && (
                <button type="button" className="btn block" onClick={() => setLimit((n) => n + PAGE)}>
                  Show more
                </button>
              )}
              {shown.length === 0 && (
                <div className="empty send-empty">
                  <Search size={20} />
                  <strong>No assets found</strong>
                  <span>Try another token name or network.</span>
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}
