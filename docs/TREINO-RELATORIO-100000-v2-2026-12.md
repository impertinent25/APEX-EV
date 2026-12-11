# Relatório de treino simulado — 100000 rodadas

- **Mesa:** 6/8/9-max · **Seed:** 1337 · **1851 spots/modo** (mix, pushfold, icm, bounty, deep)
- **Motor pronto:** 100000/100000 · **BB+RFI inválidos:** 0

## 1. O que o volume ensina (visão geral)

| Métrica | Valor |
|
## 8. Exploração GTO (grade completa)

Grade: **6-8-9 max** × modos UI (**all, mix, pushfold, icm, bounty, deep**) × dificuldades (**normal, intensive, onlyHard**) = **54** células × ~**1851** spots (total 100000, seed 1337).

### Por tamanho de mesa

| Mesa | spots | % fold | % não-Alta |
|------|------:|-------:|-----------:|
| 6-max | 33336 | 69.6% | 35.4% |
| 8-max | 33336 | 74.1% | 35.2% |
| 9-max | 33328 | 76.8% | 35.0% |

**Leitura:** mesas maiores (8/9) tendem a mais fold em UTG/posições early — útil calibrar “Todos os spots” com `tableSeats` do painel GTO.

### Por dificuldade de treino

| Dificuldade | spots | Alta | não-Alta |
|-------------|------:|-----:|---------:|
| normal | 33334 | 90.6% | 9.4% |
| intensive | 33333 | 89.5% | 10.5% |
| onlyHard | 33333 | 14.4% | 85.6% |

**Leitura:** `onlyHard` deve elevar não-Alta bem acima dos **35.2%** globais; `intensive` no meio; `normal` ~35% spots com viés marginal.

### Por filtro UI (modo quiz)

- **all:** 16668 spots, 35.2% não-Alta
- **mix:** 16668 spots, 33.1% não-Alta
- **pushfold:** 16668 spots, 37.2% não-Alta
- **icm:** 16666 spots, 39.3% não-Alta
- **bounty:** 16665 spots, 34.6% não-Alta
- **deep:** 16665 spots, 31.6% não-Alta

---------|------:|
| Fold (oracle) | 73494 (73.5%) |
| Call | 11851 (11.9%) |
| Raise | 2690 (2.7%) |
| Shove | 11965 (12.0%) |
| Confiança Alta | 64837 (64.8%) |
| Média + Marginal | 35163 (35.2%) |

**Leitura:** a maior parte do quiz é disciplina de fold (~3/4 das mãos). O treino que mais sobe EV é o **~8–9%** de spots Média/Marginal — não apertar demais nem pagar light demais nesses nós.

## 2. Por modo de treino

| Modo | n | não-Alta | % difícil | fold% | shove% |
|------|--:|----------:|----------:|------:|-------:|
| mix | 19964 | 6571 | 32.9% | 75.6% | 10.3% |
| pushfold | 20223 | 7668 | 37.9% | 74.0% | 16.0% |
| icm | 20129 | 7888 | 39.2% | 82.1% | 7.9% |
| bounty | 19908 | 6834 | 34.3% | 62.8% | 13.8% |
| deep | 19776 | 6202 | 31.4% | 72.9% | 11.9% |

**Leitura:** `icm`, `pushfold` e `bounty` concentram os spots não-Alta; `deep` e boa parte de `mix` são mais “binários” no coach.

## 3. Facing e estágio (volume)

**Facing:** raise 38132 · rfi 19895 · allin 28341 · limp 2820 · 3bet 10812

**Estágio MTT:** bubble 30701 · early 6459 · mid 24891 · ft 33524 · itm 4425

## 4. Spots difíceis por profundidade (só não-Alta)

- ≤12bb (push/fold): **20356** (57.9%)
- 13–17bb (misto): **7928** (22.5%)
- 18bb+ (deep): **6879** (19.6%)

**Leitura:** push/fold e zona mista (≤17bb) dominam o painel de estudo — alinha com bolha/FT e short stack.

## 5. Padrões que mais reaparecem (não-Alta)

Formato: mão | facing | stage | ação correta | confiança (contagem)

- A9o · raise · bubble → **fold** (Média) ×298
- QJo · raise · bubble → **fold** (Média) ×279
- QTo · raise · bubble → **fold** (Média) ×278
- QJo · raise · ft → **fold** (Média) ×275
- QJo · allin · bubble → **fold** (Média) ×268
- A9o · raise · ft → **fold** (Média) ×262
- QTo · raise · ft → **fold** (Média) ×253
- A6o · raise · bubble → **fold** (Média) ×252
- KTo · raise · bubble → **fold** (Média) ×251
- A7o · raise · bubble → **fold** (Média) ×248
- A9o · allin · ft → **fold** (Média) ×244
- K9o · raise · ft → **fold** (Média) ×242
- KTo · raise · ft → **fold** (Média) ×239
- KTo · allin · bubble → **fold** (Média) ×239
- A9o · allin · bubble → **fold** (Média) ×239
- A8o · raise · bubble → **fold** (Média) ×234
- KJo · allin · bubble → **fold** (Média) ×233
- A8o · raise · ft → **fold** (Média) ×229
- QTo · allin · bubble → **fold** (Média) ×226
- KJo · raise · bubble → **fold** (Média) ×226
- KQo · allin · bubble → **fold** (Média) ×226
- K9o · raise · bubble → **fold** (Média) ×225
- KTo · allin · ft → **fold** (Média) ×222
- QTo · allin · ft → **fold** (Média) ×218
- K9o · allin · bubble → **fold** (Média) ×213

## 6. Amostras (primeiros spots difíceis da seed)

- [pushfold] A9o CO vs HJ 15bb mid raise → call (Média)
- [pushfold] KJo BTN vs UTG 12bb mid raise → call (Média)
- [mix] KTo SB vs HJ 10bb mid allin → fold (Média)
- [icm] A6o HJ vs UTG 15bb ft raise → fold (Média)
- [icm] JTo HJ vs UTG 20bb bubble raise → fold (Média)
- [mix] A4s CO vs HJ 12bb mid raise → shove (Média)
- [deep] 22 HJ vs UTG 30bb ft raise → fold (Média)
- [bounty] QJs HJ vs UTG 15bb mid allin → call (Média)
- [icm] A5s SB vs CO 20bb bubble allin → fold (Média)
- [bounty] A7s HJ vs UTG 10bb ft allin → call (Média)
- [icm] 66 CO vs UTG 15bb ft raise → shove (Marginal (Spot de ICM))
- [icm] QJo BB vs SB 20bb bubble raise → call (Marginal (Spot de ICM))
- [deep] A9o BTN vs HJ 10bb ft limp → shove (Marginal (Spot de ICM))
- [icm] A9s CO vs HJ 30bb bubble raise → fold (Média)
- [pushfold] K9o HJ vs UTG 12bb mid allin → fold (Média)

## 7. Conclusões para o produto e para você

1. **Gerador (`quizSpots.js`) está estável em escala** — zero notReady e zero BB RFI em 10k+.
2. **Priorize sessões** icm + pushfold + bounty quando quiser treino “duro”; use deep para volume de opens/3bet.
3. **UI adaptativa** (`marginalMisses`) deve mirar os padrões da seção 5 — especialmente defesas vs open/shove com broadways e suited ax.
4. **Próximo passo opcional:** pesar 30–40% dos spots em 8–15bb + bubble/ft no modo `mix` (hoje só 20% das rodadas usam `preferMarginal`).

---
Gerado por `tools/quiz_treino_sim.mjs` em 2026-12-10.