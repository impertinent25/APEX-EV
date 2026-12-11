# ApexEV — Poker MTT Coach

Matriz GTO pré-flop (6–9 max), ICM, PKO/Mystery e modo treino. Site estático (sem build em produção).

## Local

```bash
npm install   # sem dependências de runtime; só Node para dev/teste
npm start     # ou ABRIR-APEXEV.bat → http://127.0.0.1:4373
npm test
```

## Deploy (Vercel)

Projeto linkado: `poker-mtt-coach`. Na pasta do repo:

```bash
npx vercel --prod
```

## Mesa NLHE (bots)

Cliente separado: [`../Jogos/ApexEV-Table`](../Jogos/ApexEV-Table) (porta 4383, consome `/apexev/` deste engine).

## GitHub

**https://github.com/impertinent25/APEX-EV** (repo **SHA-256** no GitHub — use Git 2.42+ para clone/push).

```bash
git clone https://github.com/impertinent25/APEX-EV.git
```

Atualizar remoto local:

```bat
git push origin main
```