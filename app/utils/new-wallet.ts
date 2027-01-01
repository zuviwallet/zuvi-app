/** The referral wallet is the account's Privy wallet number 1. It never appears in the wallet list. */
export const REFERRAL_INDEX = 1;

interface Privy {
  /** Wallet numbers on the account, as of the latest render. */
  indexes(): number[];
  /** Must call the latest Privy function: an older one would reuse a number. */
  create(): Promise<{ address: string }>;
  pause(): Promise<void>;
}

async function createAndWait(privy: Privy) {
  const before = privy.indexes().length;
  const wallet = await privy.create();
  // Privy picks the next number from the account it last loaded, so wait for the new one to show.
  for (let tries = 0; privy.indexes().length <= before; tries++) {
    if (tries === 50) throw new Error("Your wallet was created but is still loading. Refresh the page.");
    await privy.pause();
  }
  return wallet;
}

/** Fills the referral number first, so the wallet the user asked for is never the hidden one. */
export async function createVisibleWallet(privy: Privy) {
  for (let tries = 0; !privy.indexes().includes(REFERRAL_INDEX); tries++) {
    if (tries === 2) throw new Error("Could not set up a new wallet. Try again.");
    await createAndWait(privy);
  }
  return createAndWait(privy);
}
