/// <reference types="vite-plugin-pwa/client" />
import { registerSW } from "virtual:pwa-register";

// Anything open or half typed that a reload would lose.
function busy() {
  if (document.querySelector(".sheet, .card-layer, .wallet-added, .history-detail, #privy-modal-content, #privy-dialog, button .spinner")) return true;
  return [...document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")]
    .some((field) => !["file", "checkbox", "radio"].includes(field.type) && field.value !== "");
}

/** A new version is applied when the user leaves the app, or right as they open it. Never while they use it. */
export function startAppUpdates() {
  let waiting = false;
  let fresh = true; // just opened or returned to, and not touched yet
  let timer: ReturnType<typeof setTimeout>;
  const arrive = () => {
    fresh = true;
    clearTimeout(timer);
    timer = setTimeout(() => { fresh = false; }, 8000);
  };
  const apply = () => {
    if (!waiting || busy()) return;
    waiting = false;
    void update(true);
  };
  const update = registerSW({
    onNeedRefresh() {
      waiting = true;
      if (fresh || document.visibilityState === "hidden") apply();
    },
    onRegisteredSW(_url, registration) {
      const check = () => { registration?.update().catch(() => { /* offline: try next time */ }); };
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") check();
      });
    }
  });
  arrive();
  const touched = () => { fresh = false; };
  window.addEventListener("pointerdown", touched);
  window.addEventListener("keydown", touched);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") arrive();
    apply();
  });
}
