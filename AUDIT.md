# AUDIT.md — Auditoria Técnica do Sistema de Varredura e Extração de E-mails

> **Data**: 15/12/2026 · **Base**: HEAD `72c41d1` + alterações não commitadas
> (`src/content/arrival-diff.ts`, `src/content/outlook-content.ts`) · histórico de commits ·
> `docs/relatorio-varredura-e-extracao.md` (diagnóstico anterior — cada item revalidado em código).
> **Método**: FASE 1 do plano do usuário — somente leitura; nenhum arquivo de código alterado.

---

## 1. Arquitetura real (arquivos responsáveis por cada comportamento)

| Comportamento | Arquivo | Símbolos |
|---|---|---|
| Bootstrap e registro do observer | `src/content/outlook-content.ts` | `bootstrap()` (L677) |
| MutationObserver + debounce + rota | `src/content/dom-observer.ts` | `OutlookDomObserver` (debounce padrão 350 ms; `onRouteChange` e `onMutation` na mesma passada) |
| Varredura única com guarda de concorrência | `src/content/outlook-content.ts` | `scanOnce()` L173 (flag `scanning`), `scan()` L189 |
| Identidade de chegada (conversa) | `src/content/arrival-diff.ts` | `arrivalIdentity()` — `c:` (domId) / `k:` (remetente\|horário), assinatura `s:` |
| Diff de chegadas | `src/content/arrival-diff.ts` | `diffArrivals()` — sem poda no working tree |
| Ciclo de chegada (abrir → extrair) | `src/content/outlook-content.ts` | `detectArrivals()` L348, `openRow()` L392 |
| Chave estável da linha | `src/content/outlook-adapter.ts` | `rowStableKey()` L334 |
| Identidade de CANDIDATO (mensagem) | `src/shared/utils/identity.ts` | `computeIdentity()` — `msg:`/`dom:`/`fp:` com confiança |
| Varredura completa (assistida) | `src/content/outlook-content.ts` | `sweepFolder()` L455, `sweepAllHistory()` L638 (teto 60 rodadas), `openRows()` L581 |
| RESCAN de 30 s | `src/background/rescan.ts` (alarme 0,5 min) + `service-worker.ts` | `rescanOpenTabs()` |
| Baseline persistido | `src/background/message-router.ts` L119–144 → `cursorHint` da pasta em IndexedDB | `GET/SAVE_FOLDER_BASELINE` |
| Recuperação de interrompidos | `src/core/use-cases/recover-interrupted.ts`, chamada no boot do service worker | `RecoverInterruptedUseCase` |
| Estados de registro | `src/shared/schemas/index.ts` L12 | `EmailStatus = pending \| processing \| completed \| error \| ignored` |

## 2. Problemas COMPROVADOS (código + linhas)

### P1 · Loop infinito de reabertura — CRÍTICO (5.1)
- **Mecanismo real:** `openRow` (focus + mousedown/mouseup/click + Enter, L392–399) → mutação do DOM → debounce 350 ms → `scanOnce(true)` → `detectArrivals` → novo `openRow`. O RESCAN de 30 s (`rescan.ts`) realimenta o ciclo mesmo com a aba oculta.
- **Corte parcial já no working tree:** `diffArrivals` sem poda elimina a re-chegada por virtualização; o filtro `unreadOnly` removido elimina perda silenciosa.
- **Ainda aberto:** (a) `diffArrivals` marca o baseline (`known.set`) ANTES da mensagem ser aberta/extraída — se a extração falhar, a mensagem nunca é reprocessada (L83–91); (b) assinatura alterada (`s:`) é tratada como chegada → oscilação de assinatura reabre; (c) oscilação de identidade `c:`↔`k:` reabre (sem cooldown por identidade); (d) nenhum cooldown/guarda de reentrada em `detectArrivals` (a flag `scanning` não cobre o interior do ciclo de chegada).
- **Risco adicional (comprovado):** `slice(0, autoOpenMaxMessages)` (L379) + marcação prematura do baseline = excedente de rajada entra no baseline e nunca é extraído (item P4).

### P2 · Identidade da mensagem — CRÍTICO (5.2)
- Chegada opera por **conversa** (`c:` = `data-convid`), não por mensagem; `k:` colapsa quando não há horário legível (`rowStableKey` devolve `null` → linha fora do baseline; ou `|` → colisão em remetente sem horário).
- `computeIdentity()` já tem prioridade `msg:` → `dom:` → `fp:` com confiança — **não reutilizada pelo caminho de chegada** (dois sistemas de identidade paralelos). `identityConfidence` nasce `'uncertain'` em `readRow`/`readOpenedMessage` e é recalculado por `withIdentity` — mas a chegada nunca consulta a confiança.
- Candidatos carregam `sourceMessageId` dos atributos (`messageId`) — caminho para estabilizar a identidade sem inventar unicidade.

### P3 · Reentrada e concorrência — CRÍTICO (5.4)
- `detectArrivals` chamado de `scan()` (L253/259) e de `sweepFolder` (L504) **sem mutex próprio**; `scanning` cobre só `scan()`.
- `maybeAutoSweep()` é invocado com `void` (L263) — roda em paralelo com a passada de chegadas da mesma varredura.
- `sweepFolder` tem guarda (`sweeping` + `sharedSweeping`), mas `detectArrivals` dentro dele não é excluído de `scan()` concorrente.
- Sem serialização entre RESCAN (alarme 30 s) × observer × rota — só o debounce agrupa mutações.

### P4 · Perda de mensagens em rajada — ALTO (5.3)
- L379: `slice(0, autoOpenMaxMessages)` — o restante já foi gravado no baseline (L369) e não retorna como chegada.

### P5 · Extração sem retry / sem validação de carregamento — ALTO (5.5)
- Ciclo: `openRow` → `setTimeout(autoOpenDelayMs)` fixo → `scan(false)` único (L384–388); idem em `openRows` (L597–602) e `restoreSelectedRow`.
- `readOpenedBody` tem fallback (`[role="main"]`, mínimo 40 chars) mas: sem condição de espera (condição → polling), sem limite de tentativas, sem registro de falha por mensagem; `oeeDone` é marcado ANTES de saber se o corpo veio (L598).

### P6 · Dupla chave de baseline — ALTO (5.6)
- Comprovado: `scan()` grava pelo **nome cru** (`saveBaseline(status.folderKey ?? '')`, L369 — `folderKey` vem de `baselineFolder` = `readFolderName`) enquanto `sweepFolder` L504 grava por **slug** (`coverage.folderKey`). Cache de escopo usa slug (L247). = dois baselines + duas chaves de escopo para a mesma pasta.
- `saveBaseline` também **trunca silenciosamente em 24 KB** no router (L141 `.slice(0, 24_000)`): rajada grande pode corromper/truncar o JSON do baseline (é o que impede `JSON.parse` de vir vazio). Falha de gravação engolida (`catch {}` L343).

### P7 · Estados de processamento incompletos — ALTO (5.7)
- O schema já tem `pending/processing/completed/error/ignored` + índice `by-status` + `listProcessing()`, porém o pipeline de chegada **não os usa**: baseline e extração são acoplados (grava antes de abrir; `scan(false)` apenas "mescla"). Não há `DETECTED→QUEUED→PROCESSING→COMPLETED/FAILED` persistido por identidade de chegada; `error` não é recuperado/reprocessado pelo caminho de chegada.

### P8 · Recuperação após interrupção — ALTO (5.8)
- `RecoverInterruptedUseCase` existe e roda no boot do SW — mas opera sobre `emails.listProcessing()`, que **nunca é alimentado pelo fluxo de chegada** (nenhum registro é criado com status `processing` no content script). Recuperação real: no-op no cenário do relatório.

### P9 · Seletores — MÉDIO (5.9)
- `DEFAULT_SELECTORS` depende de `[data-testid="..."]`, `.allowTextSelection`, `.rps_*` (classes ofuscadas/instáveis) e `[aria-label*="De:"]` (locale-dependente). Logs reais citados no relatório: `assunto: não · remetente: não · data: não`. `parseRowLabel(aria-label)` é o fallback principal da linha. Falha por campo não é registrada individualmente (apenas o resumo `diagnose`).

## 3. Hipóteses (a validar antes de corrigir)

| # | Hipótese | Como validar |
|---|---|---|
| H1 | `autoOpenDelayMs` padrão (1.500 ms) é menor que o tempo real de render do painel em frio → grande parte das falhas de corpo | Medição com Playwright em OWA real (latência body após openRow) |
| H2 | `data-convid` é id de CONVERSA (o Outlook o reutiliza quando chega mensagem nova na thread — bom para chegada, ruim para dedupe de mensagem) | Fixture de conversa com 2 mensagens |
| H3 | `c:`↔`k:` oscila quando `data-convid` aparece/tarde no render (linha recriada sem atributo) | Log estruturado de mudança de identidade por linha |
| H4 | `attributes['messageId']` está presente nas linhas do OWA atual e permite `msg:` na chegada | `diagnose` estendido para listar atributos por linha |
| H5 | Debounce 350 ms + RESCAN 30 s são suficientes para o loop se o cooldown por identidade existir | Teste de concorrência (Tabela §7) |

## 4. Riscos transversais

- **24 KB / truncamento de baseline** (P6) — gravar apenas após confirmação de extração reduz o problema; migração deve unificar cru→slug **sem perder dados** (P6 + item 5.6 "não perder dados antigos").
- **Abertura marca como lida** — comportamento do Outlook, documentado; reaberturas do loop multiplicam o efeito.
- **Working tree não commitado** (P7 do relatório) — as correções em andamento devem ser preservadas; nenhum commit sem autorização.
- **`maybeAutoSweep` fire-and-forget** pode sobrepor chegadas na troca de pasta (mistura de mensagens — cenário §7 "usuário troca de pasta").

## 5. Ordem de severidade e gate de regressão

1. P1 (loop) → 2. P3 (reentrada) → 3. P4 (fila completa) → 4. P6 (baseline único) → 5. P2 (identidade) → 6. P5 (retry) → 7. P7/P8 (estados/recuperação) → 8. P9 (seletores).
Gate de qualidade atual a preservar: `npm run check`, 130+ testes unitários, 4 E2E Playwright, `detect-changes` GitNexus.

## 6. Status da correção (15/12/2026 — implementação executada)

| Problema | Status |
|---|---|
| P1 Loop infinito | **RESOLVIDO** — cooldown por identidade (90 s) + mutex + supressão pós-`openRow` + baseline sem re-chegada (poda removida) |
| P2 Identidade | **RESOLVIDO** — `resolveArrivalIdentity` centralizada (`msg:` forte → `c:` → `k:` → null) + aliases (oscilação não duplica; compat com baseline existente) |
| P3 Reentrada/concorrência | **RESOLVIDO** — mutex `arrivalProcessing` + `ArrivalQueue` (worker único serial) + `maybeAutoSweep` aguardado |
| P4 Perda por lote | **RESOLVIDO** — `slice` removido; fila acumula |
| P5 Extração sem retry | **RESOLVIDO** — `waitForBody` condicional com backoff + falha registrada por tentativa |
| P6 Dupla chave de baseline | **RESOLVIDO** — chave sempre slug + migração cru→slug por leitura + fim do truncamento 24 KB |
| P7 Estados | **RESOLVIDO** — ciclo de vida → `EmailStatus` persistido (`ARRIVAL_STATE` upsert por `identityKey`) |
| P8 Recuperação | **REAL** — `RecoverInterruptedUseCase` agora encontra registros `processing` criados pelo pipeline |
| P9 Seletores | **PENDENTE** — nenhum seletor alterado sem validação no OWA real (regra do audit); validados por fixtures; calibração exige Outlook Web acessível |

Pendências: E2E dos 19 cenários (requer OWA real), teto de tentativas ligado ao registro persistido, calibração de seletores, warning pré-existente em `App.tsx`.
