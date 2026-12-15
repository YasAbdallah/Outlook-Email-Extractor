# IMPLEMENTATION_PLAN.md — Correção e Estabilização da Varredura/Extração

> **Fonte**: `AUDIT.md` (FASE 1, 15/12/2026) · Ordem por severidade, dependências explícitas.
> **Regras**: nenhuma refatoração extensa antes dos críticos; nenhuma funcionalidade preservada é removida; nenhum commit/push sem autorização; working tree atual (`arrival-diff.ts`, `outlook-content.ts`) é preservado como base.

## ETAPA 0 — Base e instrumentação (pré-requisito de tudo)

| Item | Arquivo | Entregável |
|---|---|---|
| 0.1 | `src/content/outlook-content.ts`, `src/shared/utils/logger.ts` | Logs `[OEE]` padronizados: `scan.started/completed`, `arrival.detected`, `arrival.ignored` (motivo: cooldown/sem-identidade/em-processamento), `processing.started/completed/failed`, `baseline.updated` — sempre com id de identidade, pasta, estado anterior→atual, tentativa |
| 0.2 | novo `src/content/arrival-state.ts` (puro, testável sem DOM) | Máquina de estados por identidade: `DETECTED→QUEUED→PROCESSING→COMPLETED/FAILED/RETRY_PENDING/IGNORED` com transições válidas (fonte única, usada por chegada e varredura) |

**Critério de aceitação:** testes unitários das transições; nenhum log com conteúdo de e-mail.

## ETAPA 1 — Matar o loop (P1) — CRÍTICA

| Item | Arquivo | Correção |
|---|---|---|
| 1.1 | `arrival-diff.ts` + `arrival-state.ts` | **Cooldown por identidade** (não por remetente/conversa): `reopenAllowed(identity, lastOpenedAt, now)` com `REOPEN_COOLDOWN_MS = 90_000`; assinatura alterada + em cooldown ⇒ `arrival.ignored` (log) e **não** reabertura; resposta legítima ≥ cooldown continua chegando |
| 1.2 | `outlook-content.ts` `detectArrivals` | **Guarda de reentrada**: flag/mutex `arrivalProcessing` (rejeita passada simultânea com log; novas detecções ENTRAM na fila existente — não descartadas) |
| 1.3 | `outlook-content.ts` | Baseline de chegada marcado APÓS conclusão do processamento (não antes de abrir); `scan(false)` pós-abertura valida corpo antes de `COMPLETED` |
| 1.4 | `outlook-content.ts` `maybeAutoSweep` | Remover fire-and-forget: aguardar (await) ou reenfileirar após a passada de chegadas |
| 1.5 | `dom-observer.ts` | Suprimir reacionamento: ignorar mutações geradas durante o ciclo de abertura (guarda temporal curta pós-`openRow`) |

**Aceitação (cenários §7):** "mensagem já concluída detectada novamente → não reabre", "identidade muda c:→k: → não duplica", "DOM muda durante abertura → sem chegada fantasma", "resposta dentro do cooldown → não bloqueada" (última: chega por identidade diferente).

## ETAPA 2 — Fila completa sem perda (P3, P4) — CRÍTICA/ALTA

| Item | Arquivo | Correção |
|---|---|---|
| 2.1 | novo `src/content/arrival-queue.ts` (puro) | Fila serializada por pasta: worker único consome; chegadas detectadas durante processamento são **acumuladas** (dedupe por identidade) |
| 2.2 | `outlook-content.ts` L379 | **Remover `slice`**: todas as chegadas entram na fila; `autoOpenMaxMessages` passa a limitar apenas concorrência/janela, nunca o total |
| 2.3 | `outlook-content.ts` `sweepFolder` | RESCAN/observer/sweep/partição: um único ponto de entrada enfileira; `SWEEP_CANCEL` drena a fila com segurança (pendências voltam a `RETRY_PENDING`) |

**Aceitação:** "10 chegam → todas processadas", "50 chegam → nenhuma perdida", "varredura interrompida → operação interrompida corretamente".

## ETAPA 3 — Baseline único (P6) — ALTA

| Item | Arquivo | Correção |
|---|---|---|
| 3.1 | `outlook-content.ts` (L233–269, L369, L504) | Chave de pasta **sempre `slug(readFolderName)`**: cache de escopo, `loadBaseline`, `saveBaseline`, `sweepFolder` e `maybeAutoSweep` — um único formato |
| 3.2 | `message-router.ts` L133–144 | Migração compatível: na leitura, se só existir baseline sob nome cru, copiar para a chave slug (sem abrir nada); não apagar dados antigos até confirmação |
| 3.3 | `message-router.ts` L141 | Remover truncamento de 24 KB ou gravar em store próprio; falha de persistência **não silenciosa** (log `baseline.updated`/erro) |

**Aceitação:** nenhum caminho grava nome cru; baseline antigo migrado intacto.

## ETAPA 4 — Identidade estável (P2) — CRÍTICA

| Item | Arquivo | Correção |
|---|---|---|
| 4.1 | `identity.ts` + `arrival-diff.ts` | Unificar: `rowIdentity` consulta `attributes['messageId']`/`itemId` primeiro (`msg:`/`dom:` forte); `c:` de conversa fica como fallback documentado (nunca confundido com id de mensagem); `k:` último recurso |
| 4.2 | `arrival-diff.ts` | Normalização (trim/lowercase, separador `\u001f`); log de "identidade fraca" quando cair em `k:`/`fp:` |
| 4.3 | `arrival-diff.ts` | Sem horário legível: NÃO forçar unicidade — marcar `uncertain` e processar 1× por janela com log; fixture cobre "2 mensagens, mesmo remetente, horário exibido igual" |
| 4.4 | `arrival-diff.ts` | Compatibilidade: baseline `c:/k:` existente continua válido; chave nova só quando id forte disponível |

**Aceitação:** "duas mensagens do mesmo remetente → ambas identificadas", "mensagem sem horário legível → sem colisão silenciosa".

## ETAPA 5 — Extração confiável (P5) — ALTA

| Item | Arquivo | Correção |
|---|---|---|
| 5.1 | `outlook-content.ts` (novo helper `waitForBody`) | Condição de espera (polling com condição, não timeout fixo): elemento de corpo + texto válido (`readOpenedBody` ≥ 40 chars e diferente do assunto); intervalos/backoff configuráveis |
| 5.2 | idem | Retry com limite (ex.: 4 tentativas, backoff progressivo); esgotado ⇒ estado `FAILED` persistido + log `processing.failed` (id, tentativa, motivo) |
| 5.3 | `outlook-content.ts` `openRows` L598 | `oeeDone` só após corpo válido ou esgotar tentativas |

**Aceitação:** "corpo demora → retry automático", "corpo nunca carrega → falha registrada".

## ETAPA 6 — Estados persistidos + recuperação (P7, P8) — ALTA

| Item | Arquivo | Correção |
|---|---|---|
| 6.1 | `outlook-content.ts` + `message-router.ts` | Chegada cria/atualiza registro em `emails` com status do `EmailStatusSchema` existente (`pending→processing→completed/error/ignored`); `recover-interrupted.ts` volta a funcionar de verdade (registros `processing` existem) |
| 6.2 | `recover-interrupted.ts` | Recuperar `processing` no boot (já chamado em `service-worker.ts`), `error` em `RETRY_PENDING` com teto de tentativas; baseline preservado; nada reabre mensagem `completed` |
| 6.3 | — | Sem duplicar dados já mantidos pelos repositórios; reuso de `by-status` |

**Aceitação:** "página atualizada durante processamento → fila recuperada", "SW reiniciado → operações pendentes recuperadas".

## ETAPA 7 — Seletores (P9) — MÉDIA

- Validar `DEFAULT_SELECTORS` contra OWA real (Playwright + `diagnose` estendido por campo); preservar o que funciona; trocar apenas o comprovadamente frágil; registro de falha por campo; fixtures com variações de estrutura (incl. `aria-label` locale-dependente).

## ETAPA 8 — Testes, build e documentação

1. **Unitários** (Vitest, DOM-free): `reopenAllowed`, transições de estado, `diffArrivals` com cooldown, fila/dedupe, identidade, migração de baseline, retry (condição/teto).
2. **Integração**: `message-router` + IndexedDB (baseline get/save/migração/truncamento removido).
3. **E2E (Playwright)**: os 19 cenários da tabela §7 do prompt + os 4 E2E existentes.
4. **Gates**: `npm run check` · build de produção · suíte completa · Playwright · `detect-changes` GitNexus.
5. **Docs**: atualizar `AUDIT.md` (status por item), `ARCHITECTURE.md`, `TEST_REPORT.md`, `CHANGELOG.md` e o `relatorio-varredura-e-extracao.md`.

## Dependências entre etapas

```
ETAPA 0 ──> 1 ──> 2 ──> 3 ──┐
                  \          ├──> 6 ──> 8
                   ETAPA 4 ──┤
                            ETAPA 5 ┘
                            ETAPA 7 (independente, após 5)
```

- 1 depende de 0 (logs/estados); 2 depende de 1 (guardas); 3 pode rodar em paralelo com 4; 6 depende de 2+3+5; 7 é independente.
- Sem refatoração por camadas (§6 do prompt) nesta fase: apenas separação já introduzida pelos módulos puros novos (`arrival-state.ts`, `arrival-queue.ts`).
