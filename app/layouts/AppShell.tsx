import { Spinner } from "../components/Spinner";
import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { ProfileDrawer } from "../components/ProfileDrawer";
import { Avatar } from "../components/Avatar";
import { useProfile } from "../wallet/useProfile";
import { pushPrefs, syncProfiles } from "../utils/sync";
import { LOCAL_CHANGE } from "../utils/pending";
import { ArrowLeftRight, Banknote, ChartCandlestick, Moon, Sun, Wallet as WalletIcon } from "lucide-react";
import { Logo } from "../components/Logo";
import { useWallet } from "../wallet/context";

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
  const [drawer, setDrawer] = useState(false);
  const openDrawer = useCallback(() => setDrawer(true), []);
  const closeDrawer = useCallback(() => setDrawer(false), []);
  useEffect(() => {
    if (!wallet.authenticated || !addresses) return;
    // If this fails, the browser copy stays and the next visit tries again.
    syncProfiles(wallet.getAccessToken, addresses.split(",")).catch(() => {});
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
    <div className="shell">
      <header className="shell-header">
        <div className="shell-group">
          <button type="button" className="shell-avatar" onClick={openDrawer} aria-label="Open profile menu"><Avatar photo={profile.photo} /></button>
          <Logo />
        </div>
        <div className="shell-group">
          <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={dark ? "Use light theme" : "Use dark theme"}>{dark ? <Sun size={20} /> : <Moon size={20} />}</button>
          {wallet.authenticated
            ? <button type="button" className="btn small" onClick={wallet.logout}>Disconnect</button>
            : <button type="button" className="btn small" disabled={!wallet.configured || !wallet.ready} onClick={wallet.login}>{wallet.ready ? "Create wallet" : <Spinner />}</button>}
        </div>
      </header>
      <main className="shell-main" key={wallet.address ?? "guest"}><Outlet /></main>
      <nav className="shell-nav" aria-label="Main navigation">
        {nav.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className={({ isActive }) => isActive ? "shell-tab active" : "shell-tab"}><Icon size={20} /><span>{label}</span></NavLink>
        ))}
      </nav>
      <ProfileDrawer open={drawer} onOpen={openDrawer} onClose={closeDrawer} />
    </div>
  );
}
