## Codebase Overview

ApexEV is a training tool for poker tournaments (MTT). It shows preflop ranges with ICM and PKO/Mystery bounty adjustments, gives decision advice backed by Monte Carlo equity, and runs a quiz. It is a static web app in vanilla JavaScript, with a pure engine (`src/engine/`) and a single UI file (`src/ui/app.js`). All user-facing text is in pt-BR.

**Stack**: vanilla JS (native ES modules), HTML/CSS, Node 18+ (`node:test`, `node:http`), static deploy on Vercel. There are no dependencies.
**Structure**: the decision engine is in `src/engine/` (cards → evaluator → equity → ranges → advisor). The UI is `src/ui/app.js`, loaded by `index.html`. The tests are in `tests/engine.test.mjs`. `server.mjs` is the dev server (`npm start`), and `build-portable.mjs` builds a single-file HTML (`npm run build:portable`).

For detailed architecture, see [docs/CODEBASE_MAP.md](docs/CODEBASE_MAP.md).

<!-- regra-de-pastas -->
## Onde salvar arquivos (regra do Hagy)
- Todo arquivo criado para este projeto fica **nesta pasta** (use `docs\`, `assets\`, `builds\` e `_recebidos\`). Nunca em Downloads, Documentos ou solto na Área de Trabalho.
- Projeto novo = pasta nova em `Área de Trabalho\PROJETOS\` (jogos em `PROJETOS\Jogos\`) antes do primeiro arquivo.
- Chaves de API, tokens, `.env` e JSON de conta de serviço: **só** em `C:\Users\imper\Chaves Seguras\<projeto>\` (fora do OneDrive). Nunca dentro do projeto, no Git ou no chat; aqui fica só o caminho até a chave.
- Nunca sobrescrever: se o nome já existe, criar versão nova.
- Regra completa: `Área de Trabalho\PROJETOS\REGRA-DE-PASTAS.md`
