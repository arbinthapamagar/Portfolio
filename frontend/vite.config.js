import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // sub-path the site is served from, e.g. BASE_PATH=/Portfolio/ for
  // username.github.io/Portfolio/ — "/" for a custom domain or local dev
  base: process.env.BASE_PATH || "/",
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});