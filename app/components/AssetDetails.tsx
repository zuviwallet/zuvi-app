import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, ArrowUpRight, Check, Copy, Repeat } from "lucide-react";
import { Link } from "react-router-dom";
import { formatUnits } from "viem";
import { TokenIcon } from "./TokenIcon";
import { NATIVE, explorerUrl, getChain, type Token } from "../utils/chains";
import { pretty } from "../utils/amount";

export function AssetDetails({ token, amount, price, owner, hidden, live, onSend, onReceive }:
  { token: Token; amount: bigint; price?: number; owner: string; hidden: boolean; live: boolean; onSend(): void; onReceive(): void }) {
  const [copied, setCopied] = useState(false);
  const chain = getChain(token.chainId);
  const usd = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 1 ? 6 : 2 });
  const copy = () => navigator.clipboard.writeText(token.address).then(() => setCopied(true)).catch(() => setCopied(false));

  const [whole, fraction] = pretty(amount, token.decimals).split(".");

  return (
    <>
      <header className="hero asset-summary">
        <TokenIcon token={token} />
        <p className="hero-label">{token.symbol} · {chain.name}</p>
        <strong className="amount-xl">{hidden ? "••••" : <>{whole}<small>{fraction ? `.${fraction}` : ""} {token.symbol}</small></>}</strong>
        <span className="hero-label">{hidden ? "••••" : price === undefined ? "--" : usd(Number(formatUnits(amount, token.decimals)) * price)}</span>
        <div className="hero-actions">
          <button type="button" className="btn" disabled={!live || amount === 0n} onClick={onSend}><ArrowUpFromLine size={20} />Send</button>
          <button type="button" className="btn" disabled={!live} onClick={onReceive}><ArrowDownToLine size={20} />Receive</button>
          <Link className="btn" to="/swap" state={{ fromToken: token }}><Repeat size={20} />Swap</Link>
        </div>
      </header>
      <dl className="list">
        <div className="row"><dt className="row-main">Price</dt><dd className="row-end">{price === undefined ? "--" : usd(price)}</dd></div>
        <div className="row"><dt className="row-main">Network</dt><dd className="row-end">{chain.name}</dd></div>
        {token.address !== NATIVE && <div className="row"><dt className="row-main">Contract</dt><dd className="row-end">
          <button type="button" className="link-btn wallet-copy" onClick={copy} aria-label="Copy contract address">
            {token.address.slice(0, 6)}…{token.address.slice(-4)}{copied ? <Check size={20} /> : <Copy size={20} />}
          </button>
        </dd></div>}
      </dl>
      <a className="btn block" href={explorerUrl(token.chainId, `address/${owner}`)} target="_blank" rel="noreferrer">View history on explorer<ArrowUpRight size={20} /></a>
      {token.address !== NATIVE && <p className="notice">Never send funds to the contract address.</p>}
    </>
  );
}
