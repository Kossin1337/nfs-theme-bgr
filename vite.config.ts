import react from "@vitejs/plugin-react";
import { compile } from "sass";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

import { DRIFT_HTML } from "./src/components/loader/markup.ts";

/** Puts the loader into index.html itself, so it is on screen before any script or stylesheet has arrived. */
const loadingScreen = (): Plugin => ({
  name: "loading-screen",
  transformIndexHtml: {
    // Before Vite tidies the page's own styles, which would throw the placeholder comments away.
    order: "pre",
    handler: (html) =>
      html
        .replace("/*LOADER_CSS*/", () => compile("src/components/loader/Loader.scss", { style: "compressed" }).css)
        .replace("<!--LOADER_HTML-->", () => DRIFT_HTML.replaceAll("\n", "")),
  },
});

export default defineConfig({
  plugins: [react(), loadingScreen()],
  server: { port: 3000 },
  build: {
    outDir: "build",
    // three.js is ~1 MB raw, but only loads when the showroom scrolls near.
    chunkSizeWarningLimit: 1200,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/test/setup.ts",
  },
});
