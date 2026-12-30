import type { ReactNode } from "react";

/** Title row every page starts with. Actions go in `children`. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="swap-header page-header"><h1>{title}</h1>{children}</header>;
}

/** Headline number in the Wallet's maroon card. */
export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return <div className="balance-card stat-card"><span>{label}</span><strong>{value}</strong></div>;
}

/** Titled surface for a list. */
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="card panel">
      {title && <div className="section-title"><h2>{title}</h2></div>}
      {children}
    </div>
  );
}
