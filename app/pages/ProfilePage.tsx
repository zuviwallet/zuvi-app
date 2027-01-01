import { Toast, type ToastState } from "../components/Toast";
import { useState, type ChangeEvent } from "react";
import { Navigate, useParams } from "react-router-dom";
import BackLink from "../components/BackLink";
import { ChevronRight, KeyRound, Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { useWallet } from "../wallet/context";
import { usePortfolio } from "../wallet/usePortfolio";
import { Avatar } from "../components/Avatar";
import { AddressChip } from "../components/AddressChip";
import { ConnectButton } from "../components/ConnectPrompt";
import { Sheet } from "../components/Sheet";
import { SecurityPrivacy } from "../components/SecurityPrivacy";
import { TermsOfUse } from "../components/TermsOfUse";
import { ImportSheet } from "../components/ImportSheet";
import { WalletAdded } from "../components/WalletAdded";
import { Spinner } from "../components/Spinner";
import { RemoveSheet } from "../components/RemoveSheet";
import { Referral } from "../components/Referral";
import { PROFILE_MENU } from "../utils/profile-menu";
import { saveProfile, shrinkPhoto, type Profile } from "../utils/profile";
import { useProfile } from "../wallet/useProfile";
import { pushProfile } from "../utils/sync";

export function ProfilePage() {
  const { section } = useParams();

  // The menu itself lives in the side panel.
  if (!section) return <Navigate to="/wallet" replace />;

  if (section === "edit") return <Navigate to="/profile/manage" replace />;

  const title = PROFILE_MENU.find((item) => item.to === section)?.label ?? "Profile";
  return (
    <section className="screen">
      <BackLink />
      <h1>{title}</h1>
      {section === "manage" ? <ManageAccount /> : section === "referral" ? <Referral /> : section === "terms" ? <TermsOfUse /> : section === "security" ? <SecurityPrivacy /> : <div className="empty-state">Coming soon.</div>}
    </section>
  );
}

function ManageAccount() {
  const wallet = useWallet();
  const { address, authenticated, getAccessToken } = wallet;
  const { total, known, loading, evmFailed } = usePortfolio(address);
  const profile = useProfile(address);
  const [sheet, setSheet] = useState<"name" | "add" | "import" | "remove">();
  const [creating, setCreating] = useState(false);
  const [added, setAdded] = useState<{ address: string; imported: boolean }>();
  const [name, setName] = useState("");
  const [toast, setToast] = useState<ToastState>();

  if (!address) return <ConnectButton />;

  // Saved in the browser first, then sent to the server.
  async function save(change: Profile) {
    if (!address) return;
    if (!saveProfile(address, { ...profile, ...change, unsynced: true })) {
      setToast({ kind: "error", text: "Couldn't save" });
      return;
    }
    if (!authenticated) { setToast({ kind: "done", text: "Saved" }); return; }
    setToast({ kind: "busy", text: "Saving" });
    try { await pushProfile(getAccessToken, address); setToast({ kind: "done", text: "Saved" }); }
    catch { setToast({ kind: "done", text: "Saved on this device" }); }
  }

  async function create() {
    const name = `My wallet ${wallet.addresses.length + 1}`;
    setSheet(undefined);
    setCreating(true);
    try {
      const made = await wallet.createNewWallet();
      saveProfile(made, { name, unsynced: true });
      if (authenticated) void pushProfile(getAccessToken, made).catch(() => {});
      setAdded({ address: made, imported: false });
    } catch {
      setToast({ kind: "error", text: "Couldn't create the wallet. Refresh and check your wallets before trying again." });
    } finally { setCreating(false); }
  }

  if (creating) return <div className="empty-state"><Spinner label="Creating your wallet" /></div>;
  if (added) return <WalletAdded {...added} />;

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { await save({ photo: await shrinkPhoto(file) }); }
    catch { setToast({ kind: "error", text: "Couldn't use that picture" }); }
  }

  return (
    <>
      <div className="profile-head">
        <span className="avatar-edit">
          <Avatar photo={profile.photo} />
          <label className="avatar-pen">
            <Pencil size={14} />
            <input type="file" accept="image/*" className="visually-hidden" aria-label="Change profile picture" onChange={pick} />
          </label>
        </span>
        <strong>{profile.name || "My wallet"}</strong>
        <AddressChip address={address} />
        {profile.photo && <button type="button" className="link" onClick={() => void save({ photo: undefined })}>Remove picture</button>}
      </div>
      <div className="menu">
        <button type="button" className="menu-row" onClick={() => { setName(profile.name ?? ""); setSheet("name"); }}>
          <Tag size={20} /><span>Wallet name</span><small>{profile.name || "My wallet"}</small><ChevronRight size={17} />
        </button>
        <button type="button" className="menu-row" onClick={() => setSheet("add")}><Plus size={20} /><span>Add wallet</span><ChevronRight size={17} /></button>
        <button type="button" className="menu-row" onClick={wallet.exportKey}><KeyRound size={20} /><span>Export private key</span><ChevronRight size={17} /></button>
      </div>
      {wallet.addresses.length > 1 && <button type="button" className="secondary-button danger-outline" onClick={() => setSheet("remove")}><Trash2 size={15} /> Remove wallet</button>}
      {toast && <Toast toast={toast} onClose={() => setToast(undefined)} />}
      {sheet === "name" && (
        <Sheet title="Wallet name" onClose={() => setSheet(undefined)}>
          <input className="text-input" aria-label="Wallet name" maxLength={24} placeholder="My wallet" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="button" className="primary-button" onClick={() => { setSheet(undefined); void save({ name: name.trim() }); }}>Save</button>
        </Sheet>
      )}
      {sheet === "add" && (
        <Sheet title="Add wallet" onClose={() => setSheet(undefined)}>
          <button type="button" className="primary-button" onClick={() => void create()}>Create wallet</button>
          <button type="button" className="secondary-button" onClick={() => setSheet("import")}>Import wallet</button>
        </Sheet>
      )}
      {sheet === "import" && <ImportSheet onClose={() => setSheet(undefined)} onDone={(made) => setAdded({ address: made, imported: true })} />}
      {sheet === "remove" && <RemoveSheet address={address} balance={known && !loading && evmFailed.length === 0 ? total : undefined} onClose={() => setSheet(undefined)} />}
    </>
  );
}
