import { Link } from "react-router-dom";
import { setStartOpen } from "../utils/start";
import { Spinner } from "./Spinner";
import { useWallet } from "../wallet/context";

export function ConnectButton({ label = "Get started" }: { label?: string }) {
  const wallet = useWallet();
  return (
    <>
      <button className="primary-button" type="button" disabled={!wallet.configured || !wallet.ready || wallet.authenticated} onClick={() => setStartOpen(true)}>
        {!wallet.configured ? "Get started" : wallet.authenticated ? <Spinner label="Preparing your wallet" /> : label}
      </button>
      {!wallet.configured && <p className="note">Sign-in is unavailable right now.</p>}
      {wallet.configured && !wallet.authenticated && <p className="note">By continuing, you agree to the <Link className="link" to="/profile/terms">Terms of Use</Link>.</p>}
    </>
  );
}
