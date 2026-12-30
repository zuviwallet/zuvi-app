import { Link } from "react-router-dom";
import { Spinner } from "./Spinner";
import { useWallet } from "../wallet/context";

export function ConnectButton({ label = "Create wallet" }: { label?: string }) {
  const wallet = useWallet();
  return (
    <>
      <button className="btn primary block" type="button" disabled={!wallet.configured || !wallet.ready || wallet.authenticated} onClick={wallet.login}>
        {!wallet.configured ? "Create wallet" : wallet.authenticated ? <Spinner label="Preparing your wallet" /> : label}
      </button>
      {!wallet.configured && <p className="hint">Sign-in is unavailable right now.</p>}
      {wallet.configured && !wallet.authenticated && <p className="hint">By continuing, you agree to the <Link to="/profile/terms">Terms of Use</Link>.</p>}
    </>
  );
}
