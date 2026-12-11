# ApexEV-poker

**GitHub:** https://github.com/impertinent25/APEX-EV · **Produção:** https://poker-mtt-coach.vercel.app

## Squad ApexEV GTO

Auditoria, matemática e engenharia deste app: `.cursor/skills/squad-apexev-gto/SKILL.md` · guia `docs/EQUIPE-GTO.md` · prova `tools/PROVA-RANGES.bat` · abrir `ABRIR-APEXEV.bat` (porta **4373**).

**Cliente mesa NLHE (bots):** `../Jogos/ApexEV-Table` consome este engine via `/apexev/` — guia UI/dock: `../Jogos/ApexEV-Table/docs/GUIA-AGENTES-APEX-TABLE.md`.

<!-- mapa-cartographer -->
## Mapa do projeto
Antes de explorar o codigo, leia `docs/CODEBASE_MAP.md`: arquitetura, funcao de cada arquivo, dependencias e fluxos (gerado pelo Cartographer).
Se a estrutura mudar, atualize o mapa (skill `cartographer` em ~/.agents/skills).

<!-- regra-de-pastas -->
## Onde salvar arquivos (regra do Hagy)
- Todo arquivo criado para este projeto fica **nesta pasta** (use `docs\`, `assets\`, `builds\` e `_recebidos\`). Nunca em Downloads, Documentos ou solto na Área de Trabalho.
- Projeto novo = pasta nova em `Área de Trabalho\PROJETOS\` (jogos em `PROJETOS\Jogos\`) antes do primeiro arquivo.
- Chaves de API, tokens, `.env` e JSON de conta de serviço: **só** em `C:\Users\imper\Chaves Seguras\<projeto>\` (fora do OneDrive). Nunca dentro do projeto, no Git ou no chat; aqui fica só o caminho até a chave.
- Nunca sobrescrever: se o nome já existe, criar versão nova.
- Regra completa: `Área de Trabalho\PROJETOS\REGRA-DE-PASTAS.md`
