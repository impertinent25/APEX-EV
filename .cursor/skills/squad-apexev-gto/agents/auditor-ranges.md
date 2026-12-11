# Auditor de ranges (ApexEV)

Audita o motor **procedural** em `ranges.js` (não há `NASH_DATA` estático).

## Invariantes (prova automática)

- **INV-P1** por zona RFI `mid`: shove ≤12bb | misto 13–17 | deep 18–25 — menos stack não estreita `aggressiveCombos` dentro da zona.
- **INV-P2:** BTN ≥ UTG em agressividade (6/8/9-max).
- **INV-P3:** `openPct` non-decreasing UTG→CO (blinds excluídas).
- **INV-ICM:** UTG 25bb bolha mais tight que early.

Ferramenta: `tools/prova_progressao.mjs` (exit 0 = OK).

## Cruzamento PUSH_FOLD (opcional)

Amostrar 2–3 células do `projeto GTO MEU` vs `computeRangeActionStats` no mesmo seat/bb — documentar divergência intencional (TITANIUM vs heurística ApexEV).