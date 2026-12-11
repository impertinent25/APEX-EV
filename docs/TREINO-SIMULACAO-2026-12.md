# Simulação de treino (quiz) — dez/2026

Comandos:

- 100 rodadas: `npm run sim:quiz`
- 1000 rodadas: `node tools/quiz_treino_sim.mjs --rounds 1000 --seed 42`
- 10000 rodadas + relatório: `node tools/quiz_treino_sim.mjs --rounds 10000 --seed 42 --report docs/TREINO-RELATORIO-10000-2026-12.md`
- **100000 exploração GTO** (6/8/9-max × modos × dificuldades): `npm run sim:explore` → `docs/TREINO-RELATORIO-100000-EXPLORE-2026-12.md` (seed 42, sem filtro Alta no `onlyHard`)
- **100000 v2** (seed 1337, `onlyHard` = só spots não-Alta, como na UI): `docs/TREINO-RELATORIO-100000-v2-2026-12.md`

## 1000 rodadas (seed 42, 6-max)

| Métrica | Valor |
|---------|-------|
| Spots | **1000** (200/modo) |
| `advisor.ready` | **1000/1000** |
| BB + RFI inválidos | **0** |

| Ação (oracle) | n | % |
|---------------|---:|---:|
| fold | 761 | 76,1% |
| call | 87 | 8,7% |
| raise | 68 | 6,8% |
| shove | 84 | 8,4% |

| Confiança | n | % |
|-----------|---:|---:|
| Alta | 915 | 91,5% |
| Média | 61 | 6,1% |
| Marginal (ICM) | 24 | 2,4% |

As proporções batem com a amostra de 100 — o motor não quebra em escala. **~8,5%** dos spots valem treino “duro” (Média + Marginal); marginais ICM são ~2,4%.

---

## 100 rodadas (referência)

## Resumo executivo

| Métrica | Valor |
|---------|-------|
| Spots gerados | 100 (20 por modo: mix, pushfold, icm, bounty, deep) |
| Mesa | 6-max |
| Seed | 42 |
| `advisor.ready` | **100/100** |
| BB + RFI inválidos | **0** |

## Distribuição das ações corretas (oracle)

O simulador sempre “acerta” o botão GTO porque compara com `normalizeQuizAction(advice.actionCode)` — o desafio real é o **usuário** nos spots marginais.

| Ação | Contagem |
|------|----------|
| fold | 76 |
| call | 8 |
| raise | 6 |
| shove | 10 |

## Confiança do coach

| Nível | Contagem |
|-------|----------|
| Alta | 90 |
| Média | 7 |
| Marginal (Spot de ICM) | 3 |

**Leitura:** ~10% dos spots são de revisão ativa (não “Alta”). Modos **pushfold**, **icm** e **bounty** concentram Média/Marginal.

## Amostras marginais (foco de treino)

- `[mix]` AJo CO vs HJ 20bb mid allin → fold (Média)
- `[pushfold]` A8o HJ vs UTG 12bb mid allin → fold (Média)
- `[pushfold]` K9o HJ vs UTG 8bb early raise → fold (Média)
- `[icm]` ATo CO vs UTG 15bb bubble raise → call (Marginal)
- `[icm]` ATo UTG 12bb ft rfi → shove (Marginal)
- `[icm]` QTs BTN vs CO 15bb bubble allin → fold (Média)
- `[bounty]` QJo CO vs HJ 30bb bubble allin → call (Média)
- `[bounty]` KJo HJ vs UTG 12bb ft raise → shove (Média)

## Melhorias implementadas antes desta rodada

1. **`src/engine/quizSpots.js`** — geração de spots sem DOM; BB excluído de RFI; vilão em raise/all-in/3bet; stacks push/fold 5–15bb.
2. **`src/ui/app.js`** — treino adaptativo (`marginalMisses`, tag “Spot difícil”, meta com vs vilão).
3. **Teste** `Quiz spots: no BB RFI, villain on raise/all-in, 100 seeded rounds all ready` em `tests/engine.test.mjs`.
4. **Script** `npm run sim:quiz`.

## Próximas melhorias sugeridas (pós-100)

1. **Pesar quiz** para ~30% dos spots em 8–15bb + bolha/FT quando `preferMarginal` (hoje só 1/5 das rodadas por modo pede marginal).
2. **Métrica de “erro humano”** no sim: amostrar mãos na fronteira (Marginal/Média) e registrar quais combos mais confundem (requer modelo de erro ou log da UI).
3. **Export JSON** do sim (`--json out.json`) para comparar seeds entre releases.

## Revalidar

```bat
cd ApexEV-poker
npm test
npm run sim:quiz
node tools/prova_progressao.mjs
```