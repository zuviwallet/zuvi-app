import { Spinner } from "../components/Spinner";
import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { ProfileDrawer } from "../components/ProfileDrawer";
import { Avatar } from "../components/Avatar";
import { useProfile } from "../wallet/useProfile";
import { pushPrefs, syncProfiles } from "../utils/sync";
import { readPending, readRemoved, writeRemoved } from "../utils/removed";
import { LOCAL_CHANGE } from "../utils/pending";
import { ArrowLeftRight, Banknote, ChartCandlestick, Moon, Sun, Wallet as WalletIcon } from "lucide-react";
import { Logo } from "../components/Logo";
import { useWallet } from "../wallet/context";
import { setAdded, useAdded } from "../utils/added";
import { WalletAdded } from "../components/WalletAdded";
import { GetStarted } from "../components/GetStarted";
import { setStartOpen } from "../utils/start";
import { Toast } from "../components/Toast";
import { WalletProgress } from "../components/WalletProgress";

const nav = [
  { to: "/wallet", label: "Wallet", Icon: WalletIcon },
  { to: "/swap", label: "Swap", Icon: ArrowLeftRight },
  { to: "/trade", label: "Trade", Icon: ChartCandlestick },
  { to: "/buy", label: "Buy", Icon: Banknote }
];

export function AppShell({ dark, toggleTheme }: { dark: boolean; toggleTheme(): void }) {
  const wallet = useWallet();
  const profile = useProfile(wallet.address);
  const addresses = wallet.addresses.join();
  const added = useAdded();
  const [drawer, setDrawer] = useState(false);
  const openDrawer = useCallback(() => setDrawer(true), []);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  useEffect(() => {
    if (!wallet.authenticated || !addresses) return;
    // If this fails, the browser copy stays and the next visit tries again.
    syncProfiles(wallet.getAccessToken, addresses.split(",")).catch(() => writeRemoved(readRemoved(), readPending()));
  }, [wallet.authenticated, addresses]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!wallet.authenticated) return;
    let timer: ReturnType<typeof setTimeout>;
    // Wait for a pause, so several quick switches are sent together.
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { pushPrefs(wallet.getAccessToken).catch(() => {}); }, 1500);
    };
    window.addEventListener(LOCAL_CHANGE, changed);
    return () => window.removeEventListener(LOCAL_CHANGE, changed);
  }, [wallet.authenticated]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="app-frame">
      <header className="topbar">
        <div className="top-actions">
          <button type="button" className="top-avatar" onClick={openDrawer} aria-label="Open profile menu"><Avatar photo={profile.photo} /></button>
          <Logo />
        </div>
        <div className="top-actions">
          <button type="button" className="icon-button" onClick={toggleTheme} aria-label={dark ? "Use light theme" : "Use dark theme"}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
          {wallet.authenticated
            ? <button type="button" className="wallet-button" onClick={wallet.logout}>Disconnect</button>
            : <button type="button" className="wallet-button" disabled={!wallet.configured || !wallet.ready} onClick={() => setStartOpen(true)}>{wallet.ready ? "Get started" : <Spinner />}</button>}
        </div>
      </header>
      <main className="page-content" key={wallet.address ?? "guest"}><Outlet /></main>
      <nav className="bottom-nav" aria-label="Main navigation">
        {nav.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => isActive ? "nav-item active" : "nav-item"}><Icon size={20} /><span>{label}</span></NavLink>
        ))}
      </nav>
      {wallet.authenticated && (added?.step === "creating" || added?.step === "importing") && <WalletProgress importing={added.step === "importing"} />}
      {wallet.authenticated && added?.step === "done" && <WalletAdded address={added.address} imported={added.imported} />}
      {added?.step === "failed" && <Toast toast={{ kind: "error", text: "Couldn't create the wallet. Refresh and check your wallets before trying again." }} onClose={() => setAdded()} />}
      <GetStarted />
      <ProfileDrawer open={drawer} onOpen={openDrawer} onClose={closeDrawer} />
    </div>
  );
}
