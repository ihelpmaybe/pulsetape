import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin, type ProxyOptions } from "vite";
// @ts-expect-error plain JS middleware shim (spliceUdf.d.ts is for editors)
import { attachSpliceUdf } from "./spliceUdf.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));

function spliceUdfPlugin(): Plugin {
  return {
    name: "pulsetape-splice-udf",
    configureServer(server) {
      attachSpliceUdf(server.middlewares);
    },
    configurePreviewServer(server) {
      attachSpliceUdf(server.middlewares);
    },
  };
}

const proxy: Record<string, string | ProxyOptions> = {
  "/dex": {
    target: "https://api.dexscreener.com",
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/dex/, ""),
  },
  "/gecko": {
    target: "https://api.geckoterminal.com",
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/gecko/, ""),
  },
  "/hexchart-api": {
    target: "https://charts.cointrader.pro",
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/hexchart-api/, ""),
  },
  // Same-origin Charting Library so theme: Dark works (cross-origin lib = blank)
  "/tv-lib2": {
    target: "https://charts.cointrader.pro",
    changeOrigin: true,
  },
};

const base = process.env.BASE_PATH || "/";

export default defineConfig({
  base,
  plugins: [react(), spliceUdfPlugin()],
  build: {
    rollupOptions: {
      input: {
        main: path.resolve(root, "index.html"),
        tv: path.resolve(root, "tv.html"),
        lineage: path.resolve(root, "lineage.html"),
      },
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5180,
    strictPort: true,
    proxy,
  },
  preview: {
    host: "127.0.0.1",
    port: 5180,
    strictPort: true,
    proxy,
  },
});
