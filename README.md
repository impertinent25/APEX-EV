# ApexEV — Poker MTT Coach

Hub **mesa + matriz GTO** num site só: play money, bots e treino MTT.

## Link para amigos

- **https://poker-mtt-coach.vercel.app/** — **lobby único** (cash, rush, SNG, bounty); cada **Abrir mesa** abre a mesa numa **janela separada**
- Matriz GTO: `/coach/` (ou link no lobby)

## Local

```bash
npm install   # sem dependências de runtime; só Node para dev/teste
npm start     # coach standalone → http://127.0.0.1:4373
npm test
npm run build # dist-unified/ (hub + coach + table + apexev)
```

Mesa com servidor (WS / salas online): [`../Jogos/ApexEV-Table`](../Jogos/ApexEV-Table) → `ABRIR-APEXEV-TABLE.bat` ou `ABRIR-APEXEV-TABLE-ONLINE.bat` (porta 4383).

## Deploy (Vercel)

- **Produção:** https://poker-mtt-coach.vercel.app
- Build: `node tools/build-unified-web.mjs` (`vercel.json` → `dist-unified/`)
- Cópia da mesa para CI: `vendor/ApexEV-Table/` (sincronizada no build a partir de `Jogos/ApexEV-Table` quando existir)

```bash
npm run build
npx vercel --prod --yes
```

## GitHub

**https://github.com/impertinent25/APEX-EV** (repo **SHA-256** no GitHub — use Git 2.42+ para clone/push).

```bash
git clone https://github.com/impertinent25/APEX-EV.git
```

Atualizar remoto local:

```bat
git push origin main
```