/** Privy's reason for a failure, made safe to show when the input was a private key. */
export function safeReason(error: unknown, secret: string) {
  const { privyErrorCode, message } = (error ?? {}) as { privyErrorCode?: unknown; message?: unknown };
  const text = [privyErrorCode, message].filter((part) => typeof part === "string").join(": ");
  const bare = secret.replace(/^0x/i, "").toLowerCase();
  // Any long unbroken run could be the key in some other encoding, so hide it too.
  const safe = text.replace(/[A-Za-z0-9+/=_-]{32,}/g, "[hidden]");
  return (safe.toLowerCase().includes(bare) ? "" : safe).slice(0, 200);
}
