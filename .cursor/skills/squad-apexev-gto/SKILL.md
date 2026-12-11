---
name: squad-apexev-gto
description: Squad de auditoria, matemática e engenharia do ApexEV (motor ranges.js, equity, UI). Use para "squad ApexEV", auditoria GTO, prova de progressão, ICM/PKO, ou comparar com tabelas PUSH_FOLD do projeto GTO MEU.
---

# Squad ApexEV GTO

Auditoria do **ApexEV-poker** (app web GTO pré-flop): motor em `src/engine/`, UI em `src/ui/app.js`, testes `tests/engine.test.mjs`.

## Ativar

1. `agents/gto-diretor.md` + `data/routing-catalog.yaml` + `data/mapa-repositorio.md`
2. Auditoria padrão: `workflows/wf-auditoria-completa.yaml`
3. Prova automática: `tools/PROVA-RANGES.bat` ou `node tools/prova_progressao.mjs`

## Gatilhos

- squad ApexEV, auditoria GTO, prova progressão
- ICM, PKO, mystery, push/fold 12bb
- comparar com PUSH_FOLD / projeto GTO MEU

## Membros

| Papel | Arquivo |
|-------|---------|
| Diretor | `agents/gto-diretor.md` |
| Auditoria motor | `agents/auditor-ranges.md` |
| Matemática | `agents/matematica-poker.md` |
| Engenharia | `agents/engenharia-jogo.md` |

## Regras

- Auditoria = só leitura; patch após Build do Hagy.
- Fonte de ranges: `evaluatePreflopCell` / `computeRangeActionStats` em `ranges.js`.
- Porta dev: **4373** (`ABRIR-APEXEV.bat`) — **4173 = ASTROFUN**.

Projeto: `C:\Users\imper\OneDrive\Área de Trabalho\PROJETOS\ApexEV-poker`