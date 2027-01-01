import { useNavigate } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import { AddressChip } from "./AddressChip";
import { useWallet } from "../wallet/context";
import { useProfile } from "../wallet/useProfile";

export function WalletAdded({ address, imported }: { address: string; imported: boolean }) {
  const wallet = useWallet();
  const { name } = useProfile(address);
  const navigate = useNavigate();

  return (
    <>
      <div className="profile-head">
        <CircleCheck size={56} />
        <h2>Wallet {imported ? "imported" : "created"} successfully</h2>
        <strong>{name || "My wallet"}</strong>
        <AddressChip address={address} />
      </div>
      <button type="button" className="primary-button" onClick={() => navigate("/wallet")}>View wallet</button>
      {/* Wait until the new wallet is the selected one, so the right key is shown. */}
      <button type="button" className="secondary-button" disabled={wallet.address !== address} onClick={wallet.exportKey}>Back up private key</button>
    </>
  );
}
