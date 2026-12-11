# Engenharia (ApexEV)

- **Dev:** `server.mjs` (estático), porta `PORT` ou 4173 — recomendado **4373** via `ABRIR-APEXEV.bat` (evita ASTROFUN).
- **UI:** `src/ui/app.js` — abas ranges/quiz, estado, render matriz.
- **CI local:** `npm test`, `npm run build:portable`.
- **Sem DOM no engine** — manter `src/engine/*` puro.

Reporte bugs com passos de repro no navegador.