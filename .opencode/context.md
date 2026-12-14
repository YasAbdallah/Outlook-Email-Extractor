# Contexto de missão — extencao_scrap_email

## Última missão concluída (iteração 2)
**Varredura estrita pelo Escopo temporal das regras** — `Somente futuras`
varre apenas e-mails novos (não lidos); `Histórico acessível` varre todo o
histórico. A seleção das regras/perfis é a única fonte do escopo.

- Evidência: `npm run check` verde (16 arquivos / **126 testes**), Playwright
  **4/4**, commit **`0dcd576`** publicado em `origin/master`, working tree
  limpo.
- Entregas: `src/content/sweep-scope.ts` (`pickSweepRows` puro) usado por
  `sweepFolder`/`sweepAllHistory`; 4 testes novos
  (`tests/unit/sweep-scope.test.ts`).
- `.opencode/todo.md`: 5/5 folhas `[x]`, 0 pendentes; handoff ao usuário
  documentado como nota (validação final na caixa real, fora do escopo do
  agente por não usar dados mockados).

## Pendências conhecidas (fora de missão)

- Validação do usuário na caixa real (chegadas + escopos da varredura).
- Redesign do layout (Card 1 "wayfinding", decisão travada) — planejado,
  não iniciado; ver conversa de 2026-12-10.
- Wiki: sem atualização dedicada a esta missão (comportamento já documentado
  em `docs/wiki/16-verificacao-em-segundo-plano.md`).

## Convenções do projeto
- Dados reais ou nada (sem mocks); caixa postal nunca é alterada.
- Verificação padrão: `npm run check` + `npx playwright test`.
- Tooling local ignorado por lint/git: `.claude/`, `.opencode/`, `.impeccable/`.
