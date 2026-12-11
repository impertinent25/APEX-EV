# Relatório de treino simulado — 10000 rodadas

- **Mesa:** 6-max · **Seed:** 42 · **2000 spots/modo** (mix, pushfold, icm, bounty, deep)
- **Motor pronto:** 10000/10000 · **BB+RFI inválidos:** 0

## 1. O que o volume ensina (visão geral)

| Métrica | Valor |
|---------|------:|
| Fold (oracle) | 7743 (77.4%) |
| Call | 738 (7.4%) |
| Raise | 683 (6.8%) |
| Shove | 836 (8.4%) |
| Confiança Alta | 9179 (91.8%) |
| Média + Marginal | 821 (8.2%) |

**Leitura:** a maior parte do quiz é disciplina de fold (~3/4 das mãos). O treino que mais sobe EV é o **~8–9%** de spots Média/Marginal — não apertar demais nem pagar light demais nesses nós.

## 2. Por modo de treino

| Modo | n | não-Alta | % difícil | fold% | shove% |
|------|--:|----------:|----------:|------:|-------:|
| mix | 2000 | 145 | 7.3% | 79.3% | 8.2% |
| pushfold | 2000 | 166 | 8.3% | 73.2% | 18.3% |
| icm | 2000 | 259 | 12.9% | 84.8% | 5.3% |
| bounty | 2000 | 147 | 7.3% | 69.3% | 7.5% |
| deep | 2000 | 104 | 5.2% | 80.6% | 2.6% |

**Leitura:** `icm`, `pushfold` e `bounty` concentram os spots não-Alta; `deep` e boa parte de `mix` são mais “binários” no coach.

## 3. Facing e estágio (volume)

**Facing:** allin 2093 · rfi 3370 · 3bet 1643 · raise 2482 · limp 412

**Estágio MTT:** mid 2417 · itm 1116 · bubble 2266 · ft 2566 · early 1635

## 4. Spots difíceis por profundidade (só não-Alta)

- 18bb+ (deep): **335** (40.8%)
- ≤12bb (push/fold): **327** (39.8%)
- 13–17bb (misto): **159** (19.4%)

**Leitura:** push/fold e zona mista (≤17bb) dominam o painel de estudo — alinha com bolha/FT e short stack.

## 5. Padrões que mais reaparecem (não-Alta)

Formato: mão | facing | stage | ação correta | confiança (contagem)

- QTo · allin · mid → **fold** (Média) ×10
- KQo · allin · bubble → **fold** (Média) ×7
- KQo · allin · mid → **call** (Média) ×6
- JTo · allin · bubble → **fold** (Média) ×6
- KQo · raise · ft → **shove** (Média) ×6
- KTo · raise · early → **shove** (Média) ×5
- A9o · raise · bubble → **fold** (Média) ×5
- A7o · allin · mid → **fold** (Média) ×5
- QJo · allin · ft → **fold** (Média) ×5
- KTo · allin · itm → **call** (Média) ×5
- A9o · allin · bubble → **fold** (Média) ×5
- KTo · raise · mid → **shove** (Média) ×5
- KTo · allin · ft → **fold** (Média) ×5
- KJo · raise · mid → **shove** (Média) ×5
- KJo · allin · bubble → **fold** (Média) ×5
- A6o · allin · bubble → **fold** (Média) ×5
- K9o · allin · ft → **fold** (Média) ×5
- QTo · allin · ft → **fold** (Média) ×5
- A5o · rfi · bubble → **shove** (Marginal (Spot de ICM)) ×4
- KQo · raise · early → **shove** (Média) ×4
- KTo · allin · bubble → **fold** (Média) ×4
- QJo · raise · ft → **fold** (Média) ×4
- KQo · raise · ft → **call** (Marginal (Spot de ICM)) ×4
- KJo · allin · mid → **fold** (Média) ×4
- A9o · raise · mid → **fold** (Média) ×4

## 6. Amostras (primeiros spots difíceis da seed)

- [mix] AKo HJ vs UTG 50bb itm raise → fold (Média)
- [mix] K9o BB vs CO 12bb itm allin → fold (Média)
- [mix] A3s SB vs UTG 12bb mid raise → shove (Média)
- [mix] K8s HJ vs UTG 20bb bubble raise → fold (Média)
- [mix] A7o BB vs BTN 15bb early allin → call (Média)
- [mix] AJo HJ vs UTG 20bb ft raise → fold (Média)
- [mix] JTo HJ vs UTG 20bb itm raise → fold (Média)
- [mix] QJo HJ vs UTG 20bb ft allin → call (Média)
- [mix] KTo BB vs BTN 20bb early raise → shove (Média)
- [mix] A7o CO vs HJ 15bb early raise → fold (Média)
- [mix] KTo BTN vs UTG 15bb bubble raise → fold (Média)
- [mix] A4s BB vs CO 20bb bubble raise → call (Marginal (Spot de ICM))

## 7. Conclusões para o produto e para você

1. **Gerador (`quizSpots.js`) está estável em escala** — zero notReady e zero BB RFI em 10k+.
2. **Priorize sessões** icm + pushfold + bounty quando quiser treino “duro”; use deep para volume de opens/3bet.
3. **UI adaptativa** (`marginalMisses`) deve mirar os padrões da seção 5 — especialmente defesas vs open/shove com broadways e suited ax.
4. **Próximo passo opcional:** pesar 30–40% dos spots em 8–15bb + bubble/ft no modo `mix` (hoje só 20% das rodadas usam `preferMarginal`).

---
Gerado por `tools/quiz_treino_sim.mjs` em 2026-12-10.