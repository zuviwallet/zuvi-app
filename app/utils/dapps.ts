/** Hand-picked sites. Check a site's real domain before adding or changing it. */
export interface Dapp { name: string; url: string; category: string }

export const DAPPS: Dapp[] = [
  { name: "Uniswap", url: "https://app.uniswap.org", category: "Swap" },
  { name: "PancakeSwap", url: "https://pancakeswap.finance", category: "Swap" },
  { name: "Curve", url: "https://www.curve.finance", category: "Swap" },
  { name: "QuickSwap", url: "https://quickswap.exchange", category: "Swap" },
  { name: "Aave", url: "https://aave.com", category: "Lending" },
  { name: "Lido", url: "https://lido.fi", category: "Staking" },
  { name: "GMX", url: "https://app.gmx.io", category: "Perpetuals" },
  { name: "OpenSea", url: "https://opensea.io", category: "NFTs" },
  { name: "Snapshot", url: "https://snapshot.box", category: "Voting" }
];

/** The address to open when the search text is a web address. Only https, and no hidden user names. */
export function toSiteUrl(text: string): URL | undefined {
  const value = text.trim();
  if (!value || /\s/.test(value)) return;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`);
    // A name with no dot, such as "aster", is a search and not an address.
    if (url.protocol !== "https:" || url.username || url.password || !/\.([a-z]{2,}|xn--[a-z0-9-]+)$/.test(url.hostname)) return;
    return url;
  } catch { return; }
}
