import { useSyncExternalStore } from "react";

export type StartChoice = "create" | "import";

// Remembered across sign-in, which can reload the page.
const KEY = "zuvi-start";
export const readChoice = () => { try { return sessionStorage.getItem(KEY) as StartChoice | null; } catch { return null; } };
export const saveChoice = (choice?: StartChoice) => {
  try { if (choice) sessionStorage.setItem(KEY, choice); else sessionStorage.removeItem(KEY); }
  catch { /* storage blocked */ }
};

let open = false;
const listeners = new Set<() => void>();
export function setStartOpen(next: boolean) {
  open = next;
  listeners.forEach((listener) => listener());
}
export const useStartOpen = () => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  () => open
);
