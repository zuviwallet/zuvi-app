import { useEffect, useState } from "react";
import { base } from "viem/chains";
import { GasHelp } from "../GasHelp";
import { useWallet } from "../../wallet/context";
import { errorMessage, pretty, toUnits } from "../../utils/amount";
import { publicClient } from "../../utils/chains";
import { SIGNING_CHAIN } from "../../utils/orderly";
import { deposit, tradingBalance, walletUsdc, withdraw } from "../../utils/orderly-funds";
import { formatUnits, type Address } from "viem";

/** Mounted once per wallet (keyed by address), so nothing carries over between wallets. */
export function Funds({ address }: { address: Address }) {
  const wallet = useWallet();
  const [mode, setMode] = useState<"Deposit" | "Withdraw" | null>(null);
  const [text, setText] = useState("");
  const [inWallet, setInWallet] = useState<bigint>();
  const [inOrderly, setInOrderly] = useState<number>();
  const [noGas, setNoGas] = useState(false);
  const [step, setStep] = useState("");
  const [message, setMessage] = useState("");
  const [round, setRound] = useState(0);
  const amount = toUnits(text, 6);
  const busy = step !== "";

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const load = async () => {
      // Each is read on its own, so one failing does not hide the other.
      await Promise.allSettled([
        walletUsdc(address).then((v) => { if (active) setInWallet(v); }),
        publicClient(base.id).getBalance({ address }).then((v) => { if (active) setNoGas(v === 0n); }),
        wallet.getWalletClient(SIGNING_CHAIN).then((c) => tradingBalance(address, c)).then((v) => { if (active) setInOrderly(v); })
      ]);
      if (active) timer = setTimeout(load, 15000);
    };
    if (!busy) void load();
    return () => { active = false; clearTimeout(timer); };
  }, [address, round, busy]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rounded down, so Max never asks for more than is held.
  const max = mode === "Deposit"
    ? inWallet === undefined ? "" : formatUnits(inWallet, 6)
    : inOrderly === undefined ? "" : (Math.floor(inOrderly * 1e6) / 1e6).toFixed(6);

  const show = (next: typeof mode) => { setMode(next); setText(""); setMessage(""); };

  async function submit() {
    if (!mode || !amount) return;
    setMessage("");
    setStep("Checking…");
    try {
      if (mode === "Deposit") {
        await deposit(address, amount, wallet.sendTransaction, setStep);
        setMessage("Deposit confirmed on Base. It can take a few minutes to show in your trading balance.");
      } else {
        setStep("Sign in your wallet…");
        await withdraw(address, await wallet.getWalletClient(SIGNING_CHAIN), formatUnits(amount, 6));
        setMessage("Withdrawal requested. The USDC arrives in this wallet on Base after Orderly processes it.");
      }
      setText("");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setStep("");
      setRound((n) => n + 1);
    }
  }

  return (
    <>
      <div className="swap-group">
        <div className="swap-row"><span>Trading balance</span><strong>{inOrderly === undefined ? "--" : `${inOrderly.toLocaleString("en-US", { maximumFractionDigits: 6 })} USDC`}</strong></div>
        <div className="swap-row"><span>Wallet (Base)</span><strong>{inWallet === undefined ? "--" : `${pretty(inWallet, 6)} USDC`}</strong></div>
      </div>
      {!mode ? <>
        <button type="button" className="primary-button" onClick={() => show("Deposit")}>Deposit</button>
        <button type="button" className="secondary-button" onClick={() => show("Withdraw")}>Withdraw</button>
      </> : <>
        <div className="swap-box trade-panel">
          <div className="trade-intervals" role="group" aria-label="Move funds">
            {(["Deposit", "Withdraw"] as const).map((m) => (
              <button key={m} type="button" disabled={busy} aria-pressed={m === mode} onClick={() => show(m)}>{m}</button>
            ))}
          </div>
          <div className="trade-amount">
            <input className="text-input" inputMode="decimal" placeholder="0.00" aria-label={`${mode} amount in USDC`} value={text} disabled={busy}
              onChange={(e) => setText(e.target.value.replace(",", "."))} />
            <button type="button" disabled={busy || !max} onClick={() => setText(max)}>Max</button>
          </div>
          <p className="note">{mode === "Deposit"
            ? "USDC on Base. Also needs a little ETH on Base for gas and a small deposit fee."
            : "Sent to this wallet on Base. Orderly may deduct a fee. Open positions or unsettled profit can limit how much you can withdraw."}</p>
        </div>
        {mode === "Deposit" && noGas && <GasHelp chainId={base.id} />}
        <button type="button" className="primary-button swap-cta" disabled={busy || !amount} onClick={() => void submit()}>{step || `${mode} USDC`}</button>
        {message && <p className="note" role="status">{message}</p>}
        <button type="button" className="secondary-button" disabled={busy} onClick={() => show(null)}>Close</button>
      </>}
    </>
  );
}
