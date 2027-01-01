import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Download, Plus } from "lucide-react";
import type { Address } from "viem";
import { Sheet } from "./Sheet";
import { ImportSheet } from "./ImportSheet";
import { useWallet } from "../wallet/context";
import { usePortfolio } from "../wallet/usePortfolio";
import { useProfile } from "../wallet/useProfile";
import { saveProfile } from "../utils/profile";
import { readCache, writeCache } from "../utils/cache";
import { pushProfile } from "../utils/sync";
import { setAdded } from "../utils/added";

const usd = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function WalletRow({ address, onTotal, onPick }: { address: Address; onTotal(a: string, total?: number): void; onPick(): void }) {
  const wallet = useWallet();
  const { name, photo } = useProfile(address);
  // Let the sheet slide in before starting the network requests.
  const [live, setLive] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setLive(true), 300);
    return () => clearTimeout(timer);
  }, []);
  const { total, known } = usePortfolio(live ? address : undefined);
  const [copied, setCopied] = useState(false);
  const active = wallet.address === address;
  // Show the last total straight away, then replace it with the fresh one.
  const key = `zuvi-total:${address.toLowerCase()}`;
  const value = known ? total : readCache<number>(key);
  useEffect(() => { if (known) writeCache(key, total); }, [key, known, total]);
  useEffect(() => { onTotal(address, value); }, [address, value, onTotal]);

  return (
    <li className={active ? "switch-row active" : "switch-row"}>
      <button type="button" className="switch-pick" aria-pressed={active} onClick={() => { wallet.selectAddress(address); onPick(); }}>
        <span className="switch-face">
          {photo ? <img src={photo} alt="" /> : (name || "My wallet").slice(0, 1).toUpperCase()}
          {active && <i><Check size={12} /></i>}
        </span>
        <span className="switch-info">
          <strong>{name || "My wallet"}</strong>
          <small>{address.slice(0, 6)}…{address.slice(-4)}</small>
        </span>
        <b>{value === undefined ? "--" : usd(value)}</b>
      </button>
      <button type="button" className="switch-copy" aria-label="Copy wallet address" onClick={() => navigator.clipboard.writeText(address).then(() => setCopied(true)).catch(() => {})}>
        {copied ? <Check size={16} /> : <Copy size={16} />}
      </button>
    </li>
  );
}

export function SwitchSheet({ onClose }: { onClose(): void }) {
  const wallet = useWallet();
  const [view, setView] = useState<"list" | "add" | "import">("list");
  const [totals, setTotals] = useState<Record<string, number | undefined>>({});
  const onTotal = useCallback((a: string, total?: number) => setTotals((old) => (old[a] === total ? old : { ...old, [a]: total })), []);
  const ready = wallet.addresses.every((a) => totals[a] !== undefined);
  const sum = wallet.addresses.reduce((all, a) => all + (totals[a] ?? 0), 0);

  async function create() {
    const name = `My wallet ${wallet.addresses.length + 1}`;
    onClose();
    setAdded({ step: "creating" });
    try {
      const made = await wallet.createNewWallet();
      saveProfile(made, { name, unsynced: true });
      void pushProfile(wallet.getAccessToken, made).catch(() => {});
      setAdded({ step: "done", address: made, imported: false });
    } catch {
      setAdded({ step: "failed" });
    }
  }

  if (view === "import") return <ImportSheet onClose={onClose} />;

  return (
    <Sheet title={view === "add" ? "Add wallet" : "Your wallets"} onClose={onClose}>
      {view === "add" ? (
        <div className="switch-choices">
          <button type="button" onClick={() => void create()}><Plus size={24} /><strong>Create wallet</strong><small>A new address</small></button>
          <button type="button" onClick={() => setView("import")}><Download size={24} /><strong>Import wallet</strong><small>Use a private key</small></button>
        </div>
      ) : (
        <>
          <div className="switch-total"><small>Total balance</small><strong>{ready ? usd(sum) : "--"}</strong></div>
          <ul className="switch-list">
            {wallet.addresses.map((a) => <WalletRow key={a} address={a} onTotal={onTotal} onPick={onClose} />)}
          </ul>
          <button type="button" className="primary-button switch-add" onClick={() => setView("add")}><Plus size={18} />Add wallet</button>
        </>
      )}
    </Sheet>
  );
}
