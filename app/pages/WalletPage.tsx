import { Spinner } from "../components/Spinner";
import { useCallback, useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, History, Banknote, Plus, RefreshCw, Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ChainSelect } from "../components/ChainSelect";
import { TokenIcon } from "../components/TokenIcon";
import { useWallet } from "../wallet/context";
import { SendSheet } from "../components/SendSheet";
import { AddressChip } from "../components/AddressChip";
import { ReceiveSheet } from "../components/ReceiveSheet";
import { AssetDetails } from "../components/AssetDetails";
import { AssetCard } from "../components/AssetCard";
import { ConnectButton } from "../components/ConnectPrompt";
import { TOKENS, getChain, tokenKey, type Token } from "../utils/chains";
import { holdingRank, pretty } from "../utils/amount";
import { formatUnits, type Address } from "viem";
import { isListed } from "../utils/token-prefs";
import { usePortfolio } from "../wallet/usePortfolio";
import { markChanged } from "../utils/pending";
import { useSynced } from "../wallet/useSynced";
import { readProfile } from "../utils/profile";
import { LAST_ADDRESS, readCache } from "../utils/cache";

export function WalletPage() {
  const wallet = useWallet();
  // While sign-in loads, show the last wallet read-only. `live` means it is really connected.
  const live = Boolean(wallet.address);
  const address = wallet.address ?? (wallet.ready ? undefined : readCache<Address>(LAST_ADDRESS));
  const { loading, failed, evmFailed, prefs, allBalances, allPrices, extraTokens, held, total, known, refreshAll } = usePortfolio(address);
  const [sheet, setSheet] = useState<"send" | "receive">();
  const [chain, setChain] = useState(0);
  const [hidden, setHidden] = useState(() => localStorage.getItem("zuvi-hide-balance") === "1");
  const toggleHidden = () => { localStorage.setItem("zuvi-hide-balance", hidden ? "0" : "1"); markChanged("settings", "hideBalance"); setHidden(!hidden); };
  useSynced(() => setHidden(localStorage.getItem("zuvi-hide-balance") === "1"));
  const close = useCallback(() => setSheet(undefined), []);

  // The switches only choose what is listed. The total still counts everything held.
  const listed = [...TOKENS, ...extraTokens].filter((t) => isListed(prefs, t, allBalances[tokenKey(t)] ?? 0n));
  const worth = (t: Token) => holdingRank(allBalances[tokenKey(t)], t.decimals, allPrices[tokenKey(t)]);
  const visible = listed.filter((t) => !chain || t.chainId === chain).sort((a, b) => worth(b) - worth(a));
  const { asset } = useParams();
  const selected = asset ? [...TOKENS, ...extraTokens].find((t) => tokenKey(t) === asset) : undefined;
  const navigate = useNavigate();
  const { key } = useLocation();
  const [dollars, cents] = total.toLocaleString("en-US", { style: "currency", currency: "USD" }).split(".");
  // Go back when the card was opened from the wallet, so Back does not reopen it.
  const closeAsset = () => { setSheet(undefined); if (key === "default") navigate("/wallet", { replace: true }); else navigate(-1); };

  return (
    <section className="wallet-page">
      <div className="wallet-main">
      <div className="hero">
        <div className="wallet-hero-top">
          <span className="hero-label">Total balance</span>
          <button type="button" className="icon-btn" onClick={toggleHidden} aria-label={hidden ? "Show balances" : "Hide balances"}>{hidden ? <EyeOff size={20} /> : <Eye size={20} />}</button>
        </div>
        <strong className="amount-xl">{hidden ? "••••" : known ? <>{dollars}<small>.{cents}</small></> : "--"}</strong>
        {address
          ? <div><AddressChip key={address} address={address} /></div>
          : <span className="hero-label">Create your wallet with Google, X or email</span>}
        {address && <div className="hero-actions">
          <button type="button" className="btn" disabled={!live} onClick={() => setSheet("send")}><ArrowUpFromLine size={20} />Send</button>
          <button type="button" className="btn" disabled={!live} onClick={() => setSheet("receive")}><ArrowDownToLine size={20} />Receive</button>
          <Link className="btn" to="/buy"><Banknote size={20} />Buy / Sell</Link>
        </div>}
      </div>

      {!address && <div><ConnectButton /></div>}
      {address && wallet.addresses.length > 1 && <div className="chips" role="group" aria-label="Active wallet">
        {wallet.addresses.map((a) => (
          <button key={a} type="button" className="chip" aria-pressed={a === address} onClick={() => wallet.selectAddress(a)}>
            {readProfile(a).name || `${a.slice(0, 6)}…${a.slice(-4)}`}
          </button>
        ))}
      </div>}
      </div>
      {address && <div className="wallet-side">
        <div className="section-head">
          <h2>Assets</h2>
          <div className="wallet-tools">
            <button type="button" className="icon-btn" onClick={refreshAll} aria-label="Refresh balances"><RefreshCw size={20} className={loading ? "wallet-busy" : ""} /></button>
            <Link to="/tokens" className="icon-btn" aria-label="Manage tokens" title="Manage tokens"><Plus size={20} /></Link>
          </div>
        </div>
        <div className="wallet-filter"><ChainSelect value={chain} onChange={setChain} /></div>
        {(failed.length > 0 || evmFailed.length > 0) && <p className="notice">Some balances may be out of date. Tap refresh.</p>}
        {visible.length === 0
          ? <div className="empty">{loading ? <Spinner label="Loading balances" /> : <>{held.some((t) => !chain || t.chainId === chain) ? "Your tokens are switched off. Tap + to show them." : <>{chain ? "No funds on this network." : "No funds yet."} Receive crypto to get started.</>}</>}</div>
          : <ul className="list">{visible.map((t) => (
              <li key={tokenKey(t)}>
                <Link className="row" to={`/wallet/${tokenKey(t)}`}>
                  <TokenIcon token={t} />
                  <span className="row-main">{t.symbol}<small>{getChain(t.chainId).name}</small></span>
                  <span className="row-end">{hidden ? "••••" : allBalances[tokenKey(t)] === undefined ? "--" : pretty(allBalances[tokenKey(t)], t.decimals)}
                    <small>{hidden ? "••••" : allPrices[tokenKey(t)] === undefined || allBalances[tokenKey(t)] === undefined ? "--" : `$${(Number(formatUnits(allBalances[tokenKey(t)], t.decimals)) * allPrices[tokenKey(t)]).toFixed(2)}`}</small></span>
                </Link>
              </li>))}
            </ul>}
      </div>}

      {address && <Link to="/history" className="row wallet-history">
        <span className="row-icon"><History size={20} /></span>
        <span className="row-main">Transactions</span>
        <span className="row-end">View all →</span>
      </Link>}

      {asset && <AssetCard key={asset} label={selected ? `${selected.symbol} details` : "Asset details"} covered={Boolean(sheet)} onClose={closeAsset}>
        {selected && address
          ? <AssetDetails token={selected} amount={allBalances[asset] ?? 0n} price={allPrices[asset]} owner={address}
              hidden={hidden} live={live} onSend={() => setSheet("send")} onReceive={() => setSheet("receive")} />
          : <Spinner />}
      </AssetCard>}

      {sheet === "send" && <SendSheet balances={chain && !asset ? Object.fromEntries(Object.entries(allBalances).filter(([k]) => k.startsWith(`${chain}:`))) : allBalances} extraTokens={extraTokens} initial={asset ? selected : undefined} onClose={close} onSent={refreshAll} />}
      {sheet === "receive" && address && <ReceiveSheet address={address} onClose={close} />}
    </section>
  );
}
