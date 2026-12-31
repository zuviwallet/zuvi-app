import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
import type { Env } from "./server/env";
import { handleHistory } from "./server/history";
import { handleProfile } from "./server/profile";

// Caches only the app's own files. A new release takes over once the app has been fully closed,
// so the page never changes in the middle of a send or swap.
const pwa = VitePWA({
  registerType: "prompt",
  injectRegister: "script-defer",
  manifest: {
    name: "Zuvi Wallet",
    short_name: "Zuvi",
    display: "standalone",
    start_url: "/",
    theme_color: "#0e0e0e",
    background_color: "#0e0e0e",
    icons: [
      { src: "/pwa/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/pwa/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/pwa/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  },
  workbox: {
    globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
    globIgnores: ["config.js", "pwa/splash-*"],
    maximumFileSizeToCacheInBytes: 6_000_000,
    cleanupOutdatedCaches: true,
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [{
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname === "/config.js",
      handler: "NetworkFirst",
      options: { cacheName: "zuvi-config" }
    }]
  }
});

// Serves /api/profile and /api/history during `npm run dev`, using secrets from .env.local.
function devApi(env: Env): Plugin {
  return {
    name: "zuvi-dev-api",
    configureServer(server) {
      server.middlewares.use("/api/profile", async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const response = await handleProfile(new Request("http://localhost/api/profile", {
          method: req.method,
          headers: { authorization: req.headers.authorization ?? "" },
          body: req.method === "POST" ? Buffer.concat(chunks).toString() : undefined
        }), env);
        res.statusCode = response.status;
        res.setHeader("Content-Type", "application/json");
        res.end(await response.text());
      });

      server.middlewares.use("/api/history", async (req, res) => {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        const response = await handleHistory(new Request("http://localhost/api/history", {
          method: req.method,
          headers: { authorization: req.headers.authorization ?? "" },
          body: req.method === "POST" ? Buffer.concat(chunks).toString() : undefined
        }), env);
        res.statusCode = response.status;
        res.setHeader("Content-Type", "application/json");
        res.end(await response.text());
      });
    }
  };
}

export default defineConfig(({ mode }) => ({ plugins: [react(), pwa, devApi(loadEnv(mode, process.cwd(), ""))] }));
