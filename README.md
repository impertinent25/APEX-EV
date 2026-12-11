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

Repositório local inicializado (`main`, commit inicial). Remoto configurado:

`https://github.com/impertinent25/ApexEV-poker.git`

Para **criar o repo privado e dar push** (precisa de `gh auth login` uma vez):

```bat
tools\PUBLICAR-GITHUB.bat
```