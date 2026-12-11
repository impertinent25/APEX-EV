# Motor CFR — push/fold HU (ApexEV-poker)

Escopo **v1**: heads-up pré-flop, ações **fold / push** (SB) e **fold / call** (BB), chip EV em big blinds (blinds 0.5/1).

## Ficheiros

| Caminho | Função |
|---------|--------|
| `src/engine/cfr/pushFoldHu.js` | Treino CFR + estratégia média |
| `src/engine/cfr/hand169.js` | Combos, sorteio de mãos |
| `src/engine/cfr/regretMatching.js` | Regret matching+ |
| `tools/train-push-fold-cfr.mjs` | CLI de treino rápido |

## Uso

```bash
cd ApexEV-poker
npm test -- tests/cfr-push-fold.test.mjs
node tools/train-push-fold-cfr.mjs 10 30000
```

## 1326 combos

`hand1326.js` enumera as **1326** combinações; o CFR treina em **169** info sets com pesos 6/4/12; no showdown usa **combo real** sorteado.

## Export JSON (produção)

```bash
npm run export:cfr-push-fold
# → src/data/push-fold-hu.json (stacks 6,8,10,12,15)
```

## Integração ApexEV-Table

- [`pushFoldCfr.mjs`](../../../Jogos/ApexEV-Table/src/bots/pushFoldCfr.mjs) detecta **HU** pré-flop ≤15bb efetivos.
- `botAgent.decide` chama CFR **antes** de MC/persona; amostra com **`botRng(g, seat)`** (replay-safe).
- Postflop e multiway: `analyzeSpot` + persona (inalterado).

## Roadmap

- MCCFR multiway · diff com `NASH_DATA` (GTO MEU) · ICM.

Não substitui `analyzeSpot` postflop nem ranges MTT completos — complementa **push/fold** curto.