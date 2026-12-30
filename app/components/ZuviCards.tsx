import type { ReactNode } from "react";

/** Title row every page starts with. Actions go in `children`. */
export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="page-head"><h1>{title}</h1>{children}</header>;
}

/** Headline number on a neutral card. */
export function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return <div className="card stat"><span className="label">{label}</span><strong>{value}</strong></div>;
}

/** Titled surface for a list. */
export function Panel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section>
      {title && <div className="section-head"><h2>{title}</h2></div>}
      {children}
    </section>
  );
}
