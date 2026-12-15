# CHANGELOG — Correção e Estabilização da Varredura/Extração

> Todas as alterações desta missão (15/12/2026) — nenhum commit/push realizado; working tree contém tudo.

## ETAPA 0–1 — Anti-loop e instrumentação
- `src/content/arrival-state.ts` (NOVO): máquina de estados `DETECTED→QUEUED→PROCESSING→COMPLETED/FAILED/RETRY_PENDING/IGNORED`, transições válidas, teto `ARRIVAL_MAX_ATTEMPTS = 3`.
- `src/content/arrival-diff.ts`: `REOPEN_COOLDOWN_MS = 90_000` + `reopenAllowed` (cooldown POR identidade; não por remetente/conversa).
- `src/content/outlook-content.ts`: mutex `arrivalProcessing` (reentrada recusada com log), baseline marcado APÓS o processamento (`saveBaseline` em `finally`), supressão de mutações geradas pela própria abertura (2 s), `maybeAutoSweep` aguardado (sem fire-and-forget).
- Testes: teste de poda desatualizado substituído pela nova semântica (sem poda) + testes de estados/cooldown.

## ETAPA 2 — Fila completa (fim da perda por lote)
- `src/content/arrival-queue.ts` (NOVO): worker único serial, dedupe por identidade, chegadas detectadas durante o processamento são acumuladas, cancelamento entre mensagens, falha de uma tarefa não trava a fila.
- `outlook-content.ts`: `slice(0, autoOpenMaxMessages)` REMOVIDO (todas as chegadas enfileiradas); `SWEEP_CANCEL` também interrompe a fila entre mensagens.

## ETAPA 3 — Baseline único + migração
- `src/background/baseline-migration.ts` (NOVO): `baselineReadOrder` (canônica slug primeiro, nome cru como fallback de LEITURA).
- `message-router.ts`: `GET_FOLDER_BASELINE` migra dados antigos (cru → slug) sem duplicar e sem apagar; truncamento silencioso de 24 KB removido (`SAVE_FOLDER_BASELINE`).
- `outlook-content.ts`: chave de baseline SEMPRE slug em `scan()` (mesma representação de `sweepFolder`); falha de persistência logada (`[OEE] baseline não persistido`).

## ETAPA 4 — Identidade centralizada
- `arrival-diff.ts`: `resolveArrivalIdentity` — prioridade `msg:` (forte) → `c:` → `k:` → `null` (não inventa unicidade); normalização; id de conversa rejeitado como id de mensagem; **aliases** (`msg:/c:/k:`) matam a oscilação de identidade com compatibilidade de baseline existente.
- `outlook-adapter.ts`: `rowMessageId()` (id de mensagem dos atributos, mesmo guard de `computeIdentity`).
- Log `[OEE] identidade fraca (sem id forte de mensagem)` nas chegadas fracas.

## ETAPA 5 — Extração com retry
- `src/content/body-wait.ts` (NOVO): `waitForBody` — espera condicional (texto ≥ 40 chars; presença no DOM não basta), backoff progressivo, janela configurável (`BODY_WAIT_TIMEOUT_MS = 8 s`, `BODY_WAIT_INTERVAL_MS = 600 ms`).
- `processArrivalTask`: espera condicional + log de falha por tentativa; `openRows`: `oeeDone` marcado APÓS a extração.

## ETAPA 6 — Estados persistidos + recuperação real
- `src/content/arrival-lifecycle.ts` (NOVO): mapeamento ciclo de vida → `EmailStatus` (`pending/processing/completed/error/ignored`).
- Schemas/types: nova mensagem `ARRIVAL_STATE` (`identityKey`, `folderKey`, `state`, `attempts`, `errorMessage`).
- `message-router.ts`: upsert do `EmailRecord` por `identityKey` a cada transição — registrar chegada e concluir extração deixam de ser a mesma operação; `processing` fica recuperável pelo `RecoverInterruptedUseCase` (já executado no boot do service worker).
- `outlook-content.ts`: tentativas por identidade + report de `queued/processing/completed/failed` (best-effort, com fallback de log).

## Compatibilidade e migrações
- Baselines `c:/k:` existentes continuam válidos (aliases); dados sob nome cru são herdados pela chave slug sem perda; nada é apagado.
- Correções pré-existentes do working tree (`arrival-diff.ts`, `outlook-content.ts`) foram preservadas como base.
