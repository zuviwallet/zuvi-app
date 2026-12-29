import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import type { Env } from "./server/env";
import { handleHistory } from "./server/history";
import { handleProfile } from "./server/profile";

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

export default defineConfig(({ mode }) => ({ plugins: [react(), devApi(loadEnv(mode, process.cwd(), ""))] }));
