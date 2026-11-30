import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    // Jediná kopie Reactu i pro závislosti (recharts a jeho react-redux).
    dedupe: ["react", "react-dom"],
  },
  optimizeDeps: {
    // recharts se načítá jen líně na stránce AI asistent → Historie. Bez
    // předbalení při startu ho Vite přibalí až za běhu s novým hashem a
    // stránka dostane dvě kopie Reactu ("Invalid hook call"); přes proxy
    // webu navíc nedorazí automatický reload, který by to spravil.
    include: ["recharts"],
  },
  // Nasazuje se jako subpath na stejné doméně jako `web` — díky tomu je
  // localStorage (a v něm token) stejný origin a nemusí se nikam předávat.
  base: "/admin/",
  server: {
    // PORT se respektuje, když je nastavený (CI, kontejner, obsazený port),
    // jinak platí 5174 — na ten míří proxy ve `web/vite.config.ts`.
    port: Number(process.env.PORT) || 5174,
  },
})
