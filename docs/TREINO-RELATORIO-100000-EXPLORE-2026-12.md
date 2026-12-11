# Relatório de treino simulado — 100000 rodadas

- **Mesa:** 6/8/9-max · **Seed:** 42 · **1851 spots/modo** (mix, pushfold, icm, bounty, deep)
- **Motor pronto:** 100000/100000 · **BB+RFI inválidos:** 0

## 1. O que o volume ensina (visão geral)

| Métrica | Valor |
|
## 8. Exploração GTO (grade completa)

Grade: **6-8-9 max** × modos UI (**all, mix, pushfold, icm, bounty, deep**) × dificuldades (**normal, intensive, onlyHard**) = **54** células × ~**1851** spots (total 100000, seed 42).

### Por tamanho de mesa

| Mesa | spots | % fold | % não-Alta |
|------|------:|-------:|-----------:|
| 6-max | 33336 | 79.3% | 11.1% |
| 8-max | 33336 | 82.0% | 10.7% |
| 9-max | 33328 | 84.0% | 10.8% |

**Leitura:** mesas maiores (8/9) tendem a mais fold em UTG/posições early — útil calibrar “Todos os spots” com `tableSeats` do painel GTO.

### Por dificuldade de treino

| Dificuldade | spots | Alta | não-Alta |
|-------------|------:|-----:|---------:|
| normal | 33334 | 90.8% | 9.2% |
| intensive | 33333 | 89.2% | 10.8% |
| onlyHard | 33333 | 87.5% | 12.5% |

**Leitura:** `onlyHard` deve elevar não-Alta bem acima dos **10.9%** globais; `intensive` no meio; `normal` ~35% spots com viés marginal.

### Por filtro UI (modo quiz)

- **all:** 16668 spots, 11.1% não-Alta
- **mix:** 16668 spots, 9.3% não-Alta
- **pushfold:** 16668 spots, 12.2% não-Alta
- **icm:** 16666 spots, 14.1% não-Alta
- **bounty:** 16665 spots, 10.1% não-Alta
- **deep:** 16665 spots, 8.3% não-Alta

---------|------:|
| Fold (oracle) | 81739 (81.7%) |
| Call | 7295 (7.3%) |
| Raise | 3242 (3.2%) |
| Shove | 7724 (7.7%) |
| Confiança Alta | 89143 (89.1%) |
| Média + Marginal | 10857 (10.9%) |

**Leitura:** a maior parte do quiz é disciplina de fold (~3/4 das mãos). O treino que mais sobe EV é o **~8–9%** de spots Média/Marginal — não apertar demais nem pagar light demais nesses nós.

## 2. Por modo de treino

| Modo | n | não-Alta | % difícil | fold% | shove% |
|------|--:|----------:|----------:|------:|-------:|
| mix | 19970 | 1859 | 9.3% | 83.1% | 6.8% |
| pushfold | 19922 | 2422 | 12.2% | 81.9% | 11.3% |
| icm | 20076 | 2831 | 14.1% | 88.7% | 4.8% |
| bounty | 20061 | 2050 | 10.2% | 71.7% | 9.3% |
| deep | 19971 | 1695 | 8.5% | 83.3% | 6.5% |

**Leitura:** `icm`, `pushfold` e `bounty` concentram os spots não-Alta; `deep` e boa parte de `mix` são mais “binários” no coach.

## 3. Facing e estágio (volume)

**Facing:** rfi 21641 · allin 27009 · 3bet 14461 · raise 34023 · limp 2866

**Estágio MTT:** ft 32863 · bubble 30472 · early 6496 · itm 4431 · mid 25738

## 4. Spots difíceis por profundidade (só não-Alta)

- ≤12bb (push/fold): **5894** (54.3%)
- 18bb+ (deep): **2600** (23.9%)
- 13–17bb (misto): **2363** (21.8%)

**Leitura:** push/fold e zona mista (≤17bb) dominam o painel de estudo — alinha com bolha/FT e short stack.

## 5. Padrões que mais reaparecem (não-Alta)

Formato: mão | facing | stage | ação correta | confiança (contagem)

- A9o · raise · bubble → **fold** (Média) ×98
- QJo · raise · ft → **fold** (Média) ×95
- QJo · raise · bubble → **fold** (Média) ×89
- KTo · raise · ft → **fold** (Média) ×83
- QTo · raise · ft → **fold** (Média) ×79
- QTo · allin · bubble → **fold** (Média) ×75
- QTo · allin · ft → **fold** (Média) ×73
- KTo · raise · bubble → **fold** (Média) ×72
- A9o · allin · bubble → **fold** (Média) ×72
- A9o · allin · ft → **fold** (Média) ×67
- QJo · allin · ft → **fold** (Média) ×66
- A6o · raise · ft → **fold** (Média) ×66
- QTo · raise · mid → **fold** (Média) ×64
- KTo · allin · ft → **fold** (Média) ×63
- A6o · raise · bubble → **fold** (Média) ×63
- K9o · raise · bubble → **fold** (Média) ×63
- QTo · raise · bubble → **fold** (Média) ×63
- A8o · raise · ft → **fold** (Média) ×62
- KJo · raise · bubble → **fold** (Média) ×62
- A9o · raise · ft → **fold** (Média) ×62
- KTo · allin · bubble → **fold** (Média) ×62
- KJo · allin · ft → **fold** (Média) ×61
- K9o · raise · ft → **fold** (Média) ×59
- QJo · allin · bubble → **fold** (Média) ×58
- A7o · raise · bubble → **fold** (Média) ×57

## 6. Amostras (primeiros spots difíceis da seed)

- [icm] AJo SB vs UTG 30bb bubble allin → fold (Média)
- [mix] 33 SB vs BTN 20bb bubble allin → call (Média)
- [pushfold] JTs BTN vs HJ 12bb mid raise → fold (Média)
- [icm] A9s BB vs BTN 15bb ft allin → call (Marginal (Spot de ICM))
- [icm] K9s HJ vs UTG 12bb bubble allin → fold (Média)
- [icm] KJo BB vs SB 20bb bubble raise → call (Marginal (Spot de ICM))
- [pushfold] A4s BB vs HJ 10bb mid allin → fold (Média)
- [icm] A9o CO 12bb bubble rfi → shove (Marginal (Spot de ICM))
- [deep] K9o BB vs HJ 12bb mid raise → call (Média)
- [icm] AQo BTN vs CO 12bb ft allin → call (Marginal (Spot de ICM))
- [pushfold] KTo BB vs UTG 8bb mid raise → shove (Média)
- [icm] A7o BTN vs HJ 15bb bubble raise → fold (Média)
- [bounty] A3s BTN vs UTG 15bb ft allin → fold (Média)
- [pushfold] 44 SB vs CO 10bb mid raise → shove (Média)
- [bounty] A3s BB vs HJ 15bb mid raise → shove (Média)

## 7. Conclusões para o produto e para você

1. **Gerador (`quizSpots.js`) está estável em escala** — zero notReady e zero BB RFI em 10k+.
2. **Priorize sessões** icm + pushfold + bounty quando quiser treino “duro”; use deep para volume de opens/3bet.
3. **UI adaptativa** (`marginalMisses`) deve mirar os padrões da seção 5 — especialmente defesas vs open/shove com broadways e suited ax.
4. **Próximo passo opcional:** pesar 30–40% dos spots em 8–15bb + bubble/ft no modo `mix` (hoje só 20% das rodadas usam `preferMarginal`).

---
Gerado por `tools/quiz_treino_sim.mjs` em 2026-12-10.