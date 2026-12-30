import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Panel } from "../ZuviCards";

const SECTIONS = ["Overview", "Positions", "Orders", "Assets", "Fee tier", "API keys", "Settings"];
const idOf = (name: string) => name.toLowerCase().replace(" ", "-");

/** Portfolio sections. `overview` stays mounted so a deposit or withdrawal in progress is not reset. */
export function Portfolio({ overview }: { overview: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const current = SECTIONS.find((s) => idOf(s) === params.get("tab")) ?? SECTIONS[0];
  return (
    <div className="portfolio">
      <nav className="market-tabs portfolio-menu" aria-label="Portfolio sections">
        {SECTIONS.map((s) => (
          <button key={s} type="button" aria-pressed={s === current} onClick={() => setParams({ tab: idOf(s) }, { replace: true })}>{s}</button>
        ))}
      </nav>
      <div className="portfolio-body">
        <div hidden={current !== "Overview"}>{overview}</div>
        {current !== "Overview" && <Panel title={current}><div className="empty-state">Coming soon.</div></Panel>}
      </div>
    </div>
  );
}
