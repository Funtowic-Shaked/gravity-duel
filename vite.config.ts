import { defineConfig } from "vite";

// GitHub Pages serves the site at https://<user>.github.io/gravity-duel/, so the built files need that prefix.
// `npm run dev` keeps "/" so localhost:5173 still works.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/gravity-duel/" : "/",
}));
