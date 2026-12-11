# Auditoria ApexEV — dez/2026

Squad **squad-apexev-gto** · Workflow `wf-auditoria-completa.yaml`

## Resultado

| Verificação | Status |
|-------------|--------|
| `node tools/prova_progressao.mjs` | **OK** (0 violações) |
| `npm test` (13 testes engine + quiz spots) | **OK** |
| `npm run sim:quiz` (100 rodadas) | **OK** — ver `docs/TREINO-SIMULACAO-2026-12.md` |
| Porta dev vs ASTROFUN | Documentado: usar **4373** |

**Nota:** 92/100 — motor consistente nas invariantes.

**UI (dez/2026):** [AUDITORIA-UI-2026-12.md](AUDITORIA-UI-2026-12.md) — treino sem spoiler, vilão no oval, a11y e toolbar profissional.

## Debate do squad (resumo)

### Auditoria

- Ranges são **gerados** por `evaluatePreflopCell` / percentis (`PERCENTILE_SHORT|MID|DEEP`), não tabela fixa.
- Progressão de stack: o motor troca de **modo** em 12/13bb e 17/18bb (shove puro → misto → open deep). A prova mede monotonicidade **dentro** de cada zona — fronteiras entre zonas não são bugs.
- `openPct` do SB é menor que o do BTN **de propósito** (estratégia limp/raise SB); INV-P3 ignora blinds.

### Matemática

- ICM em bolha/FT aperta calls/opens (`TOURNAMENT_STAGES`); testes cobrem ATo fold / AA call vs all-in na bolha.
- PKO/Mystery: testes exigem call mais wide covering e mais tight covered.

### Engenharia

- **4173** no `server.mjs` colide com **ASTROFUN Web** → `ABRIR-APEXEV.bat` fixa `PORT=4373`.
- App: `index.html` + módulo `app.js`; portable em `dist/ApexEV.html`.

## Comparativo projeto GTO MEU (opcional)

- `DEFINITIVO/PUSH_FOLD.py` guarda tabelas **Jost TITANIUM**; ApexEV usa heurística MTT + ICM + PKO.
- Squad do overlay: `projeto GTO MEU\.cursor\skills\squad-gto-meu\` + `prova_progressao.py` nas strings `NASH_DATA`.

## Revalidar

```bat
cd ApexEV-poker
tools\PROVA-RANGES.bat
npm test
```