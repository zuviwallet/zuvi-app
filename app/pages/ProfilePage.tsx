import { PageHeader } from "../components/ZuviCards";
import { Toast, type ToastState } from "../components/Toast";
import { useState, type ChangeEvent } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Download, KeyRound, Pencil, Tag, Trash2 } from "lucide-react";
import { useWallet } from "../wallet/context";
import { usePortfolio } from "../wallet/usePortfolio";
import { Avatar } from "../components/Avatar";
import { AddressChip } from "../components/AddressChip";
import { ConnectButton } from "../components/ConnectPrompt";
import { Sheet } from "../components/Sheet";
import { SecurityPrivacy } from "../components/SecurityPrivacy";
import { TermsOfUse } from "../components/TermsOfUse";
import { ImportSheet } from "../components/ImportSheet";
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
    <section className="account-page">
      <Link to="/wallet" className="link-btn account-back"><ChevronLeft size={20} />Wallet</Link>
      <PageHeader title={title} />
      {section === "manage" ? <ManageAccount /> : section === "referral" ? <Referral /> : section === "terms" ? <TermsOfUse /> : section === "security" ? <SecurityPrivacy /> : <div className="empty">Coming soon.</div>}
    </section>
  );
}

function ManageAccount() {
  const wallet = useWallet();
  const { address, authenticated, getAccessToken } = wallet;
  const { total, known, loading, evmFailed } = usePortfolio(address);
  const profile = useProfile(address);
  const [sheet, setSheet] = useState<"name" | "import" | "remove">();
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

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try { await save({ photo: await shrinkPhoto(file) }); }
    catch { setToast({ kind: "error", text: "Couldn't use that picture" }); }
  }

  return (
    <>
      <div className="account-head">
        <span className="account-avatar">
          <Avatar photo={profile.photo} />
          <label className="icon-btn account-pen">
            <Pencil size={20} />
            <input type="file" accept="image/*" className="account-file" aria-label="Change profile picture" onChange={pick} />
          </label>
        </span>
        <h2>{profile.name || "My wallet"}</h2>
        <AddressChip address={address} />
        {profile.photo && <button type="button" className="link-btn" onClick={() => void save({ photo: undefined })}>Remove picture</button>}
      </div>
      <div className="list">
        <button type="button" className="row" onClick={() => { setName(profile.name ?? ""); setSheet("name"); }}>
          <span className="row-icon"><Tag size={20} /></span><span className="row-main">Wallet name<small>{profile.name || "My wallet"}</small></span><ChevronRight size={20} />
        </button>
        <button type="button" className="row" onClick={() => setSheet("import")}><span className="row-icon"><Download size={20} /></span><span className="row-main">Import wallet</span><ChevronRight size={20} /></button>
        <button type="button" className="row" onClick={wallet.exportKey}><span className="row-icon"><KeyRound size={20} /></span><span className="row-main">Export private key</span><ChevronRight size={20} /></button>
      </div>
      {wallet.addresses.length > 1 && <button type="button" className="btn block account-danger" onClick={() => setSheet("remove")}><Trash2 size={20} /> Remove wallet</button>}
      {toast && <Toast toast={toast} onClose={() => setToast(undefined)} />}
      {sheet === "name" && (
        <Sheet title="Wallet name" onClose={() => setSheet(undefined)}>
          <input className="input" aria-label="Wallet name" maxLength={24} placeholder="My wallet" value={name} onChange={(e) => setName(e.target.value)} />
          <button type="button" className="btn primary block" onClick={() => { setSheet(undefined); void save({ name: name.trim() }); }}>Save</button>
        </Sheet>
      )}
      {sheet === "import" && <ImportSheet onClose={() => setSheet(undefined)} />}
      {sheet === "remove" && <RemoveSheet address={address} balance={known && !loading && evmFailed.length === 0 ? total : undefined} onClose={() => setSheet(undefined)} />}
    </>
  );
}
