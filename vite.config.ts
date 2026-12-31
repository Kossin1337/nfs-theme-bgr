import react from "@vitejs/plugin-react";
import { compile } from "sass";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

import { DRIFT_HTML } from "./src/components/loader/markup.ts";
import { emblemHtml, WORDMARK_HTML } from "./src/components/logo/shapes.ts";
import { SHOWROOM } from "./src/data/fleet.ts";
import { shadesOf, toHex } from "./src/utils/pageColor.ts";

/** The page starts in the shade of the first car in the showroom. */
const { page, glow } = shadesOf(SHOWROOM[0].color);

/** Puts the loader into index.html itself, so it is on screen before any script or stylesheet has arrived. */
const loadingScreen = (): Plugin => ({
  name: "loading-screen",
  transformIndexHtml: {
    // Before Vite tidies the page's own styles, which would throw the placeholder comments away.
    order: "pre",
    handler: (html) =>
      html
        .replace("%PAGE_COLOR%", toHex(page))
        .replace("/*PAGE_COLORS*/", `:root{--page:${toHex(page)};--glow:${toHex(glow)}}`)
        .replace("/*LOADER_CSS*/", () => ["loader/Loader", "logo/Emblem"].map((file) => compile(`src/components/${file}.scss`, { style: "compressed" }).css).join(""))
        .replace("<!--LOADER_HTML-->", () => DRIFT_HTML.replaceAll("\n", ""))
        .replace("<!--LOGO_EMBLEM-->", () => emblemHtml("splash-wheel").replaceAll("\n", ""))
        .replace("<!--LOGO_NAME-->", () => WORDMARK_HTML),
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
