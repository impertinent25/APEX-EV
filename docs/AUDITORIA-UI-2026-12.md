# Auditoria de interface — ApexEV — dez/2026

Escopo: `index.html`, `styles.css`, `src/ui/app.js` (sem motor GTO).

## Achados (antes)

| Severidade | Item |
|------------|------|
| Alta | Quiz mostrava **confiança do coach no prompt** antes da resposta (spoiler). |
| Alta | Mesa do treino **não marcava vilão** (`villainPosition` ignorado no oval). |
| Média | `renderOvalTable` usava sempre `state.tableSeats` — inconsistente se spot tiver mesa própria. |
| Média | **“Todos os spots”** na UI não alternava modos (corrigido no motor; UI ok). |
| Média | Abas sem `aria-selected` / `aria-controls`; foco teclado fraco. |
| Baixa | Muitos emojis em títulos; footer genérico; sem reset de sessão no treino. |
| ~~Baixa~~ | `dist/*.html` — regerado com `npm run build:portable` (inclui `quizSpots.js` no bundle). |

## Correções aplicadas

1. **Treino:** confiança só no **feedback** pós-resposta; tom mais profissional (sem emoji obrigatório).
2. **Oval quiz:** hero + vilão; `tableSeats` passado explicitamente.
3. **Toolbar treino:** blocos “Intensidade” / “Foco do drill”; preset **Só spots difíceis** com filtro até 15 sorteios.
4. **A11y:** `aria-selected`, `aria-controls`, `role="group"`, `focus-visible`, meta description.
5. **UX pro:** atalhos `1–4` + Enter; botão **Zerar** sessão; hint de teclado; tags `Spot difícil` estilizadas.
6. **Header abas:** “Matriz GTO” / “Modo treino”.
7. **Troca 6/8/9-max:** regenera spot de treino (alinha com mesa global).

## Pendente (opcional)

- Automatizar `npm run build:portable` no CI (opcional).
- Traduzir strings para EN/ES (produto hoje 100% pt-BR).
- Modo treino: barra de progresso “meta 20 spots difíceis”.
- Testes E2E browser (Playwright) — não há pipeline hoje.

## Verificação manual sugerida

1. `ABRIR-APEXEV.bat` → aba Treino → vilão vermelho em vs open/shove.
2. Responder spot → confiança aparece só no feedback.
3. Tab / Shift+Tab nas pills; Enter no próximo spot após feedback.
4. 9-max no header → novo spot com posições 9-handed.