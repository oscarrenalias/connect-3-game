import { defineConfig } from "@playwright/test";
import base from "./playwright.config.js";
export default defineConfig({
  ...base,
  testMatch: [
    "mobile-hud.spec.js",
    "map.spec.js",
    "classes.spec.js",
    "development.spec.js",
    "living.spec.js",
    "game-audio.spec.js",
    "screen-music.spec.js",
    "main-menu.spec.js",
    "navigation.spec.js",
    "pwa.spec.js",
    "biome-audio.spec.js",
  ],
  outputDir: "test-results/webkit",
  reporter: [["list"], ["junit", { outputFile: "reports/webkit.xml" }]],
  use: { ...base.use, browserName: "webkit", launchOptions: {} },
});
