import { useEffect, useState } from "react";
import { ExternalLink, Globe, Search } from "lucide-react";
import { DAPPS, toSiteUrl } from "../utils/dapps";
import { loadSuggestions, suggest, type Suggestion } from "../utils/dapp-suggest";

export function ExplorePage() {
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const [list, setList] = useState<Suggestion[]>([]);
  const [failed, setFailed] = useState(false);
  const typing = query.length >= 2;

  useEffect(() => {
    if (!typing) return;
    setFailed(false);
    loadSuggestions().then(setList).catch(() => setFailed(true));
  }, [typing, query]);

  const matches = DAPPS.filter(({ name, category, url }) => `${name} ${category} ${new URL(url).host}`.toLowerCase().includes(query));

  const site = toSiteUrl(search);
  // A listed site already has its own row.
  const unlisted = site && !DAPPS.some((d) => new URL(d.url).host === site.host);

  const suggestions = suggest(list, query, matches.map((d) => d.url), 5 - matches.length);

  return (
    <section className="screen">
      <h1>Explore</h1>
      <div className="search">
        <Search size={18} />
        <input type="search" aria-label="Search dApps or type a website" placeholder="Search or type a website" autoComplete="off" spellCheck={false}
          value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      <p className="note">Sites open in a new tab. Connecting your Zuvi wallet to them is not available yet.</p>
      <ul className="dapp-list">
        {unlisted && (
          <li>
            <a href={site.href} target="_blank" rel="noopener noreferrer">
              <span className="dapp-mark" aria-hidden="true"><Globe size={18} /></span>
              <span className="dapp-text"><strong>Open {site.host}</strong><small>Not checked by Zuvi. Make sure the address is right.</small></span>
              <ExternalLink size={18} />
            </a>
          </li>
        )}
        {matches.map(({ name, url, category }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span className="dapp-mark" aria-hidden="true">{name[0]}</span>
              <span className="dapp-text"><strong>{name}</strong><small>{category} · {new URL(url).host}</small></span>
              <ExternalLink size={18} />
            </a>
          </li>
        ))}
        {suggestions.map(({ name, url, category }) => (
          <li key={url}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <span className="dapp-mark" aria-hidden="true">{name[0]}</span>
              <span className="dapp-text"><strong>{name}</strong><small>{category} · {new URL(url).host} · not checked by Zuvi</small></span>
              <ExternalLink size={18} />
            </a>
          </li>
        ))}
        {query && !site && (
          <li>
            <a href={`https://duckduckgo.com/?q=${encodeURIComponent(search.trim())}`} target="_blank" rel="noopener noreferrer">
              <span className="dapp-mark" aria-hidden="true"><Search size={18} /></span>
              <span className="dapp-text"><strong>Search the web for "{search.trim()}"</strong><small>Results are not checked. Watch for fake sites.</small></span>
              <ExternalLink size={18} />
            </a>
          </li>
        )}
      </ul>
      {failed && typing && <p className="note">Suggestions are unavailable right now.</p>}
    </section>
  );
}
