import { defineConfig } from "vite";
import preact from "@preact/preset-vite";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    tailwindcss(),
    preact(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icon.svg"],
      manifest: {
        name: "Bay Noise",
        short_name: "Bay Noise",
        description: "Your personal Bay Area show radar.",
        theme_color: "#000000",
        background_color: "#ffffff",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,json,svg,png}"],
        // The app has no client-side routes. Only the root may fall back to the
        // cached shell; every other path must reach the network so Cloudflare
        // Pages can return a real 404 instead of a soft-404 copy of the homepage.
        navigateFallbackAllowlist: [/^\/$/],
        navigateFallbackDenylist: [/^\/\.well-known\//, /^\/robots\.txt$/, /^\/sitemap\.xml$/, /^\/venue\//, /^\/artist\//, /^\/city\//],
        runtimeCaching: [
          {
            urlPattern: /^\/shows\.json$/,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "bay-noise-data",
              expiration: { maxEntries: 1, maxAgeSeconds: 7 * 24 * 60 * 60 },
            },
          },
        ],
      },
    }),
  ],
  build: {
    outDir: "dist",
    sourcemap: false,
  },
});
