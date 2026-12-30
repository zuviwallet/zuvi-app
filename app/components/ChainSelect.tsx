import { useState } from "react";
import { ChevronDown, Globe } from "lucide-react";
import { ChainIcon } from "./TokenIcon";
import { CHAINS, getChain } from "../utils/chains";

export function ChainSelect({ value, onChange }: { value: number; onChange(id: number): void }) {
  const [open, setOpen] = useState(false);
  const options = [{ id: 0, name: "All networks" }, ...CHAINS.map((c) => ({ id: c.id as number, name: getChain(c.id).name }))];

  return (
    <div className="send-chain">
      <button type="button" className="chip send-chip" aria-expanded={open} onClick={() => setOpen(!open)}>
        {value ? <ChainIcon id={value} /> : <Globe size={20} />}{options.find((o) => o.id === value)?.name}<ChevronDown size={20} />
      </button>
      {open && <div className="chips">
        {options.map((o) => (
          <button key={o.id} type="button" className="chip send-chip" aria-pressed={o.id === value} onClick={() => { onChange(o.id); setOpen(false); }}>{o.id ? <ChainIcon id={o.id} /> : <Globe size={20} />}{o.name}</button>
        ))}
      </div>}
    </div>
  );
}
