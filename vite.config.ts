import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { SITE_ORIGIN } from "./src/site";

export default defineConfig({
  plugins: [
    react(), tailwindcss(), cloudflare(),
    {
      name: "academy-origin",
      transformIndexHtml: (html) => html.replaceAll("__SITE_ORIGIN__", SITE_ORIGIN),
    },
  ],
  server: {
    port: 5173,
  },
  environments: {
    client: {
      build: {
        target: "es2022",
        assetsDir: "chunks",
        cssCodeSplit: true,
        sourcemap: false,
        modulePreload: {
          polyfill: false,
        },
        rollupOptions: {
          output: {
            manualChunks(id) {
              if (id.includes("src/data/generated.json")) {
                return "anomaly-catalog";
              }
              if (
                id.includes("node_modules/@tanstack/react-table") ||
                id.includes("node_modules/@tanstack/table-core")
              ) {
                return "vendor-tanstack-table";
              }
              if (
                id.includes("node_modules/@tanstack/react-router") ||
                id.includes("node_modules/@tanstack/router-core") ||
                id.includes("node_modules/@tanstack/history") ||
                id.includes("node_modules/@tanstack/store")
              ) {
                return "vendor-tanstack-router";
              }
              if (
                id.includes("node_modules/@tanstack/react-query") ||
                id.includes("node_modules/@tanstack/query-core")
              ) {
                return "vendor-tanstack-query";
              }
              if (
                id.includes("node_modules/react/") ||
                id.includes("node_modules/react-dom/") ||
                id.includes("node_modules/scheduler/")
              ) {
                return "vendor-react";
              }
              if (
                id.includes("node_modules/nuqs") ||
                id.includes("node_modules/lucide-react")
              ) {
                return "vendor-ui";
              }
            },
          },
        },
      },
    },
  },
});
