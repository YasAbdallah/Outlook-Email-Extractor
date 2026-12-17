# Arquitetura — Outlook Email Extractor

> Gerado a partir do grafo de conhecimento GitNexus (commit indexado `72c41d1`, 2.401 nós · 5.436 arestas · 59 clusters · 197 fluxos).

## Visão geral

Extensão de navegador (**Manifest V3**) que extrai e-mails do **novo Outlook Web** a partir de regras cadastradas pelo usuário — sem dados mockados: pastas, perfis e escopos vêm exclusivamente do cadastro. Três contextos cooperam:

1. **Content script** (`src/content`) — injetado no Outlook Web; lê o DOM (lista de mensagens, painel de leitura), detecta chegadas de e-mails novos, abre mensagens (leitura assistida) e extrai candidatos.
2. **Service worker** (`src/background`) — roteia mensagens, aplica **regras ativas** (pasta mapeada + perfil + escopo temporal), mantém alarme de revarredura (30 s) e persiste baselines de pasta.
3. **Core + Dashboard** (`src/core`, `src/dashboard`) — casos de uso (detecção/processamento), repositórios IndexedDB, painel de gerenciamento, exportação e visualização em grafo.

## Áreas funcionais (clusters do grafo)

| Área | Símbolos | Coesão | Papel |
|---|---|---|---|
| Dashboard | 108 | 83% | Painel de gerenciamento (App, cards, formulários de regras) |
| Content | 85 | 88% | Motor no Outlook Web: scan, chegadas, varredura, adapter |
| Repositories | 55 | 95% | Acesso a dados (IndexedDB) |
| Use-cases | 32 | 61% | Pipeline de detecção → processamento → dedupe |
| Graph | 22 | 70% | Visualização em grafo dos dados extraídos |
| Export | 21 | 74% | Exportação dos e-mails extraídos |
| Background | 18 | 78% | Router de mensagens, rescan por alarme, sweep |
| Extraction | 15 | 70% | Leitura de campos do DOM (remetente, assunto, corpo, data) |
| Ui | 13 | 89% | Componentes compartilhados |
| Scripts | 8 | 100% | Build/tooling |
| Tests | 7 | 86% | Suíte de testes |
| Persistence | 7 | 92% | Camada de persistência (baseline de pastas, estado) |
| Rules | 6 | 83% | Regras: cobertura de pasta e escopo temporal |
| Status | 5 | 62% | Sincronização de status entre contextos |

## Fluxos-chave (traços do grafo)

Todos convergem para o motor de seletores (`firstMatching` → `query`), único ponto de contato com o DOM:

1. **Observação contínua** (`OnMutation → Query`, 8 passos): `onMutation` → `scanOnce` → `scan` → `detectCandidates` → `getFolderInfo` → `readFolderName` → `firstMatching` → `query`.
2. **Chegada de e-mail novo** (`DetectArrivals → Query`, 7 passos): `detectArrivals` → `rowIdentity` → `rowStableKey` → `readRow` → `readField` → `firstMatching` → `query` — identidade estável por linha (id de conversa `c:` ou chave `remetente|horário`), diff contra baseline persistido.
3. **Varredura automática por pasta coberta** (`MaybeAutoSweep → Query`, 6 passos): `maybeAutoSweep` → `sweepAllowedForCurrentFolder` → `currentFolderReady` → `readFolderName` → `firstMatching` → `query` — uma vez por sessão, só em pastas com regra ativa.
4. **Inicialização** (`Bootstrap → Query`, 7 passos): `bootstrap` → `scanOnce` → `scan` → `getFolderInfo` → `readFolderName` → `firstMatching` → `query` — registra o observer e faz o primeiro scan.
5. **Leitura assistida** (`OpenRows → Query`, 6 passos): `openRows` → `diagnose` → `readOpenedBody` → `findBodyElement` → `firstMatching` → `query` — abre cada mensagem e extrai o corpo renderizado.

## Diagrama de arquitetura

```mermaid
flowchart LR
  subgraph Outlook["Outlook Web (aba do usuário)"]
    DOM["DOM do Outlook<br/>lista + painel de leitura"]
  end

  subgraph Content["Content Script — src/content"]
    OBS["observer<br/>onMutation / onRouteChange"]
    SCAN["scan / scanOnce"]
    ARR["detectArrivals + arrival-diff<br/>baseline acumulado por pasta"]
    SWEEP["maybeAutoSweep / sweepFolder<br/>sweepAllHistory / openRows"]
    ADAPTER["outlook-adapter<br/>readRow · readFolderName · diagnose"]
    SEL["selectors/index<br/>firstMatching / query"]
  end

  subgraph Bg["Service Worker — src/background"]
    ROUTER["message-router<br/>SWEEP_CHECK · SWEEP_FOLDER · SWEEP_CANCEL"]
    RESCAN["rescan<br/>alarme RESCAN a cada 30s"]
    RULES["rules<br/>regras ativas + escopo temporal"]
  end

  subgraph Core["Core — src/core"]
    UC["use-cases<br/>detect-email / process-email"]
    REPO["repositories + persistence<br/>IndexedDB"]
  end

  subgraph Panel["Painel — src/dashboard · export · graph · ui"]
    DASH["Dashboard App"]
    EXP["Export"]
    GRAPH["Graph"]
  end

  DOM -- mutações / troca de rota --> OBS
  OBS --> SCAN
  SCAN --> ARR
  SCAN --> SWEEP
  SCAN --> ADAPTER
  SWEEP -- openRow: abre mensagens --> DOM
  ADAPTER --> SEL
  SEL --> DOM
  SCAN -- DETECTED_CANDIDATES / FOLDER_OBSERVED --> ROUTER
  SWEEP -- SWEEP_CHECK / SWEEP_REPORT --> ROUTER
  RESCAN -- RESCAN_REQUEST / SWEEP_REQUEST --> SCAN
  ROUTER --> RULES
  ROUTER --> UC
  UC --> REPO
  REPO --> DASH
  REPO --> EXP
  REPO --> GRAPH
```

### Notas de coesão

- **Estrutura de páginas (2026-12-17)**: o antigo monolito `dashboard/pages.tsx`
  (1.565 linhas) virou `dashboard/pages/` — um arquivo por página + `shared.tsx`
  (helpers) — com o `pages.tsx` reduzido a roteador; o engine de conteúdo foi
  modularizado em `content/` (`instancia`, `runtime`, `chegadas`, `varredura`).

### Notas de coesão (grafo)

- **Alta coesão** (>88%): Repositories, Scripts, Ui, Content — responsabilidades bem delimitadas.
- **Pontos de atenção**: `Use-cases` (61%) e `Status` (62%) têm a menor coesão do grafo — candidatos naturais a refatoração futura.
- O acoplamento entre contextos passa **exclusivamente** por mensagens tipadas (`RuntimeRequestSchema`) — nenhum acesso direto ao DOM fora do content script.

## Pipeline de chegada (estado da arte, 15/12/2026 — ETAPAs 0–6)

```
observer (debounce) / RESCAN 30s / rota
        │  scanOnce (mutex scanning + supressão pós-openRow)
        ▼
   scan() ── porta de regras (folderScopeCache, chave slug)
        ▼
runDetectArrivals ── mutex arrivalProcessing
   ├── rowIdentity → resolveArrivalIdentity (msg:/c:/k: + aliases, strength)
   ├── diffArrivals (baseline sem poda; qualquer id conhecido resolve)
   ├── cooldown por identidade (reopenAllowed, 90 s) → [OEE] chegada ignorada
   ├── ArrivalQueue.enqueue (dedupe; ARRIVAL_STATE → pending)
   └── drainPending (worker ÚNICO serial)
              └── processArrivalTask:
                    openRow → autoOpenDelayMs → waitForBody (backoff, ≥40 chars)
                    → scan(false) → baseline sincronizado (id + aliases)
                    → ARRIVAL_STATE completed/failed (upsert EmailRecord)
```

- **Persistence**: baseline por pasta no `cursorHint` (chave SEMPRE slug; migração cru→slug por leitura); ciclo de vida da chegada em `emails` (`by-status` — `processing` recuperado no boot por `RecoverInterruptedUseCase`).
- **Módulos puros testáveis sem DOM**: `arrival-diff`, `arrival-state`, `arrival-queue`, `arrival-lifecycle`, `body-wait`, `baseline-migration`.

