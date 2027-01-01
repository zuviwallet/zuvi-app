import { useSyncExternalStore } from "react";

// Kept outside the page: the page is rebuilt when the selected wallet changes, which would lose this.
export type Added = { step: "creating" } | { step: "importing" } | { step: "failed" } | { step: "done"; address: string; imported: boolean };

let current: Added | undefined;
const listeners = new Set<() => void>();

export function setAdded(next?: Added) {
  current = next;
  listeners.forEach((listener) => listener());
}

export const useAdded = () => useSyncExternalStore(
  (listener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
  () => current
);
