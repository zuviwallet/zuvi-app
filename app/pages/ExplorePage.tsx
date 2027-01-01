import { useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { DAPPS } from "../utils/dapps";

export function ExplorePage() {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = DAPPS.filter(({ name, category, url }) => `${name} ${category} ${new URL(url).host}`.toLowerCase().includes(query));

  return (
    <section className="screen">
      <h1>Explore</h1>
      <div className="search">
        <Search size={18} />
        <input type="search" aria-label="Search dApps" placeholder="Search dApps" autoComplete="off" spellCheck={false}
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <p className="note">Sites open in a new tab. Connecting your Zuvi wallet to them is not available yet.</p>
      <ul className="dapp-list">
        {matches.map(({ name, url, category }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span className="dapp-mark" aria-hidden="true">{name[0]}</span>
              <span className="dapp-text"><strong>{name}</strong><small>{category} · {new URL(url).host}</small></span>
              <ExternalLink size={18} />
            </a>
          </li>
        ))}
      </ul>
      {matches.length === 0 && <p className="note">No dApp in the list matches that.</p>}
    </section>
  );
}
