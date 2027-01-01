import { useEffect, useState } from "react";
import { Download, Plus } from "lucide-react";
import { Sheet } from "./Sheet";
import { ImportSheet } from "./ImportSheet";
import { useWallet } from "../wallet/context";
import { setAdded } from "../utils/added";
import { readChoice, saveChoice, setStartOpen, useStartOpen, type StartChoice } from "../utils/start";

/** Asks create or import first, signs the user in, then carries on with that choice. */
export function GetStarted() {
  const wallet = useWallet();
  const { authenticated, address, isNewAccount } = wallet;
  const open = useStartOpen();
  const [importing, setImporting] = useState(false);

  function choose(choice?: StartChoice) {
    saveChoice(choice);
    setStartOpen(false);
    wallet.login();
  }

  useEffect(() => {
    const choice = readChoice();
    if (!authenticated || !choice) return;
    if (!address) {
      if (choice === "create") setAdded({ step: "creating" });
      return;
    }
    saveChoice();
    if (choice === "import") { setImporting(true); return; }
    // A new account was just given its wallet. An existing one goes straight to its wallets.
    if (!isNewAccount) { setAdded(); return; }
    setAdded({ step: "creating" });
    setTimeout(() => setAdded({ step: "done", address, imported: false }), 1500);
  }, [authenticated, address, isNewAccount]);

  if (importing && authenticated) return <ImportSheet onClose={() => setImporting(false)} />;
  if (!open || authenticated) return null;
  return (
    <Sheet title="Get started" onClose={() => setStartOpen(false)}>
      <div className="switch-choices">
        <button type="button" onClick={() => choose("create")}><Plus size={24} /><strong>Create wallet</strong><small>A new address</small></button>
        <button type="button" onClick={() => choose("import")}><Download size={24} /><strong>Import wallet</strong><small>Use a private key</small></button>
      </div>
      <button type="button" className="link start-signin" onClick={() => choose()}>I already have an account</button>
    </Sheet>
  );
}
