import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";

const PAGES = [
  { view: undefined, label: "Trade", to: "/trade" },
  { view: "markets", label: "Markets", to: "/trade/markets" },
  { view: "portfolio", label: "Portfolio", to: "/trade/portfolio" }
];

export function PagePicker({ view }: { view?: string }) {
  const [open, setOpen] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const current = PAGES.find((p) => p.view === view) ?? PAGES[0];
  useEffect(() => {
    if (!open) return;
    // A tap anywhere else closes the list.
    const outside = (e: PointerEvent) => { if (!picker.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div className="page-picker" ref={picker}>
      <h1><button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{current.label}<ChevronDown size={20} /></button></h1>
      {open && <nav className="page-menu" aria-label="Trading pages">
        {PAGES.map((p) => <Link key={p.to} to={p.to} aria-current={p === current ? "page" : undefined} onClick={() => setOpen(false)}>{p.label}</Link>)}
      </nav>}
    </div>
  );
}
