import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    // React Refresh and Vite inject scripts and styles in development.
    // Preview uses the unmodified production policy.
    ...(command === "serve"
      ? [
          {
            name: "development-html",
            transformIndexHtml(html: string) {
              return html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, "");
            },
          },
        ]
      : []),
  ],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  build: {
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith("/three/build/three.core.js")) return "three-core";
          if (id.endsWith("/three/build/three.module.js")) return "three-renderer";
        },
      },
    },
  },
}));
