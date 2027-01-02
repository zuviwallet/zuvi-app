import { Navigate, NavLink, useParams } from "react-router-dom";
import "../trade/trade.css";

const tabs = [
  { id: undefined, to: "/trade", label: "Trade" },
  { id: "market", to: "/trade/market", label: "Market" },
  { id: "portfolio", to: "/trade/portfolio", label: "Portfolio" }
];

export function TradePage() {
  const { tab } = useParams();
  const current = tabs.find((item) => item.id === tab);
  if (!current) return <Navigate to="/trade" replace />;

  return (
    <section className="screen">
      <h1 className="trade-title">{current.label}</h1>
      <nav className="trade-tabs" aria-label="Trade sections">
        {tabs.map(({ to, label }) => (
          // Replace, so Back leaves Trade instead of stepping through the tabs.
          <NavLink key={to} to={to} end replace className="trade-tab">{label}</NavLink>
        ))}
      </nav>
      <div className="empty-state">Coming soon.</div>
    </section>
  );
}
