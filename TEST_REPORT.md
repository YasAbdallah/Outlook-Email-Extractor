# TEST_REPORT — Varredura e Extração

> Última execução: 15/12/2026, ETAPA 6 · Framework: Vitest (unit + integration) · Gate: `npm run check` (typecheck + eslint + testes + build)

## Resultados executados (não presumidos)

| Gate | ETAPA 1 | ETAPA 2 | ETAPA 3 | ETAPA 4+5 | ETAPA 6 |
|---|---|---|---|---|---|
| Testes unit+integração | 140/140 | 146/146 | 151/151 | 167/167 | **172/172** (21 arquivos) |
| `tsc --noEmit` | ✓ | ✓ | ✓ | ✓ | ✓ |
| ESLint | 0 erros | 0 erros | 0 erros | 0 erros | 0 erros (1 warning pré-existente `App.tsx:78`) |
| Build produção (vite + content) | ✓ | ✓ | ✓ | ✓ | executado nesta rodada via `npm run check` |

## Cenários da matriz obrigatória — cobertura atual

| Cenário | Coberto por |
|---|---|
| Chegada nova identificada e processada | `arrival-diff.test.ts` (baseline pronto → chegada) |
| 10/50 chegam simultaneamente — nenhuma perdida | `arrival-queue.test.ts` (10 enfileiradas processadas; serialização) |
| DOM muda durante abertura — sem chegada fantasma | cooldown + supressão pós-`openRow` (`arrival-diff.test.ts` reopenAllowed; integração E2E pendente) |
| Identidade muda c:→k: (e msg:) — não duplica | `arrival-identity.test.ts` (aliases) |
| Duas mensagens do mesmo remetente | `arrival-identity.test.ts` (k: por remetente|horário) |
| Mensagem sem horário legível — sem colisão silenciosa | `arrival-diff.test.ts` + `arrival-identity.test.ts` (null/`|` rejeitados) |
| Corpo demora / nunca carrega | `body-wait.test.ts` (retry/falha com tentativas) |
| Mensagem já concluída não reabre | cooldown por identidade + baseline sincronizado |
| Resposta legítima dentro do cooldown | `arrival-diff.test.ts` (após janela reabre; identidades diferentes nunca bloqueadas) |
| Pasta não mapeada — nada aberto | portão de escopo (preservado; `folderScopeCache`) |
| Estados persistidos/recuperação | `arrival-lifecycle.test.ts` + router `ARRIVAL_STATE` (integração IndexedDB existente) |
| E2E Playwright (19 cenários) | **PENDENTE** — requer Outlook Web real (ver abaixo) |

## Pendências honestas

1. **E2E Playwright dos 19 cenários**: a suíte E2E existente (`tests/e2e/dashboard.spec.ts`, 4 testes) exige ambiente com navegador e o painel servido — **não executada nesta máquina nesta rodada**; os cenários de DOM real do OWA (detecção em página viva, marcação de lida, restituição de seleção) precisam de Outlook Web acessível e devem rodar em ambiente com login.
2. **ETAPA 7 (seletores)**: **nenhum seletor foi alterado** — regra do audit (não inventar seletores sem DOM real). Os seletores atuais são validados contra fixtures capturadas (`tests/fixtures/outlook-*.html`) pelos testes de adapter; os logs reais do relatório (`assunto: não · remetente: não · data: não`) exigem calibração com o OWA do dia. Falha por campo já é logada (`diagnose` + log por mensagem na leitura assistida).
3. Teto de tentativas (`ARRIVAL_MAX_ATTEMPTS`) ainda não é aplicado no worker de chegada (o cooldown paceia as retentativas); ligar `canEnqueue` ao registro persistido é o refinamento natural.
4. Warning pré-existente de `react-hooks/exhaustive-deps` em `src/dashboard/App.tsx` (não relacionado a esta missão).
