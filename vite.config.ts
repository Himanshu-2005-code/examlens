/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // Unit tests live next to the code; browser tests in e2e/ run with Playwright.
  test: { include: ["src/**/*.test.ts"] },
  plugins: [
    react(),
    // Installable and usable offline: past papers are often read on flaky hostel Wi-Fi.
    VitePWA({
      registerType: "autoUpdate",
      // Registered in main.tsx, so browsers that block service workers fail quietly.
      injectRegister: false,
      manifest: {
        name: "ExamLens",
        short_name: "ExamLens",
        description: "Find what your exams keep asking, and plan your revision. Runs on your device.",
        theme_color: "#f7f4ec",
        background_color: "#f7f4ec",
        display: "standalone",
        icons: [
          { src: "/pwa-192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-512.png", sizes: "512x512", type: "image/png" },
          { src: "/pwa-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,mjs,css,html,svg,png}"],
        // The OCR engine and model (~14 MB) are cached the first time they are used.
        globIgnores: ["ocr/**"],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith("/ocr/"),
            handler: "CacheFirst",
            options: { cacheName: "examlens-ocr", cacheableResponse: { statuses: [0, 200] } },
          },
          {
            // The on-device AI runtime (~27 MB) is cached the first time AI runs.
            urlPattern: ({ url }) => url.pathname.startsWith("/assets/") && url.pathname.endsWith(".wasm"),
            handler: "CacheFirst",
            options: { cacheName: "examlens-ai", cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
    }),
  ],
});
