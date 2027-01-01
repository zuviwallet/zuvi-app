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
