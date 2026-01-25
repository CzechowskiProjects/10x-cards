// @ts-check
import { defineConfig } from "astro/config";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import cloudflare from "@astrojs/cloudflare";

// https://astro.build/config
export default defineConfig({
  output: "server",
  integrations: [react(), sitemap()],
  server: { port: 4321 },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ["@radix-ui/react-alert-dialog"],
    },
    resolve: {
      // Use react-dom/server.edge in production to avoid MessageChannel (not in CF Workers).
      // See: https://github.com/withastro/astro/issues/12824
      alias:
        import.meta.env.PROD
          ? {
              "react-dom/server": "react-dom/server.edge",
              "react-dom/server.browser": "react-dom/server.edge",
            }
          : {},
    },
  },
  adapter: cloudflare(),
});
