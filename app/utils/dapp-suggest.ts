/** Search suggestions from DefiLlama's public list. The typed text stays on the device. */
export interface Suggestion { name: string; url: string; category: string; tvl: number; logo?: string }

let cached: Promise<Suggestion[]> | undefined;

function parse(item: Record<string, unknown>): Suggestion[] {
  const { name, url, category, tvl, logo } = item;
  // Exchanges that hold your money are not dApps.
  if (typeof name !== "string" || typeof url !== "string" || category === "CEX") return [];
  try {
    const link = new URL(url);
    if (link.protocol !== "https:" || link.username || link.password) return [];
    return [{ name, url: link.href, category: typeof category === "string" ? category : "dApp", tvl: Number(tvl) || 0, logo: typeof logo === "string" && logo.startsWith("https://") ? logo : undefined }];
  } catch { return []; }
}

export function loadSuggestions() {
  cached ??= fetch("https://api.llama.fi/protocols")
    .then((res) => { if (!res.ok) throw new Error("List unavailable"); return res.json(); })
    .then((list: Record<string, unknown>[]) => list.flatMap(parse))
    .catch((error) => { cached = undefined; throw error; });
  return cached;
}

const host = (url: string) => new URL(url).hostname.replace(/^(www|app)\./, "");

/** The logo of the biggest entry on the same site, for the hand-picked rows. */
export function logoFor(list: Suggestion[], url: string) {
  return list.filter((d) => d.logo && host(d.url) === host(url)).sort((a, b) => b.tvl - a.tvl)[0]?.logo;
}

/** Names with a word starting with the search text, most money deposited first, one per site. */
export function suggest(list: Suggestion[], query: string, skip: string[], limit: number) {
  const text = query.trim().toLowerCase();
  if (text.length < 2 || limit < 1) return [];
  const seen = new Set(skip.map(host));
  const found: Suggestion[] = [];
  for (const item of list.filter((d) => ` ${d.name.toLowerCase()}`.includes(` ${text}`)).sort((a, b) => b.tvl - a.tvl)) {
    if (seen.has(host(item.url))) continue;
    seen.add(host(item.url));
    if (found.push(item) === limit) break;
  }
  return found;
}
