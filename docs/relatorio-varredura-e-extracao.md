# Relatório — Método de Varredura e Extração de E-mails

> **Data**: 15/12/2026 · **Base**: código no disco (HEAD `72c41d1` + alterações não commitadas), grafo GitNexus (2.401 nós · 5.436 arestas · 197 fluxos), logs `[OEE]` reais e histórico de commits.
> **Status**: documento de diagnóstico — atualizar a cada missão concluída.

## 1. Como o método funciona hoje

### 1.1 Ciclo de observação (disparos)

- `bootstrap()` registra o observer e faz o primeiro `scanOnce(true)`.
- `observer.onMutation` (qualquer mudança no DOM, com debounce) → `scanOnce(true)`.
- `observer.onRouteChange` (troca de pasta) → `scanOnce(true)`.
- Background: alarme `RESCAN` a cada 30 s → `RESCAN_REQUEST` → `scanOnce()`.

Toda varredura (`scan`) passa por: `getStatus` → `FOLDER_OBSERVED` → `detectCandidates` + `diagnose` (log `[OEE] varredura · pasta · linhas · candidatos · corpo/assunto/remetente/data`) → `DETECTED_CANDIDATES`.

### 1.2 Portão de regras (escopo)

| Situação | Comportamento |
|---|---|
| Escopo desconhecido (1ª visita) | Aguarda o próximo scan (`maybeAutoSweep` aprende via `SWEEP_CHECK`) |
| Pasta não mapeada em Regras | Nenhuma mensagem é aberta |
| Pasta mapeada · `Somente futuras` | Chegadas via baseline (só e-mails novos) |
| Pasta mapeada · `Histórico acessível` | Chegadas + caminhada completa (teto 60 rodadas + botão Parar) |

Identificação da pasta: `sanitizeFolderName` (limpa contaminação do Fluent UI) + nome real do DOM — nunca síntese de URL.

### 1.3 Detecção de chegada (coração do "Somente futuras")

1. `loadBaseline(folder)` — baseline persistido; baseline legado é descartado sem abrir nada.
2. Identidade estável por linha (`arrivalIdentity`): id de conversa do DOM (`c:`) ou chave `remetente|horário` (`k:`); linhas não identificáveis ficam fora do baseline.
3. `diffArrivals`: **chegada = identidade desconhecida** (ou assinatura alterada — resposta na thread). O marcador "não lida" não participa mais.
4. Sem poda: o baseline acumula — linhas que voltam da lista virtualizada não re-chegam.
5. Cada chegada: `openRow` (focus + cliques reais) → `autoOpenDelayMs` → `scan(false)` extrai o corpo e mescla no registro.

### 1.4 Varredura completa (leitura assistida)

`sweepFolder` — uma vez por pasta por sessão, só em pastas cobertas: em `Histórico acessível`, rola e abre linhas em rodadas (`openRows`, marcando `oeeDone`); ao final reabre a mensagem que o usuário lia (`restoreSelectedRow`) e reporta `SWEEP_REPORT`.

## 2. Acertos

- Chegada dispara extração automática em pasta mapeada (`Somente futuras`) — commit `0d0c25a`.
- Identidade imune ao jitter do assunto — `f09ac29`.
- Baseline legado não gera abertura em massa — `isLegacyBaseline`.
- Pasta não mapeada não abre mensagens — `e0fd027`.
- Nome de pasta contaminado pelo Fluent UI reconhecido — `72c41d1`.
- "Escopo ainda não conhecido" resolvido na pasta mapeada — consulta por slug (working tree).
- Re-chegada de linhas virtualizadas resolvida — poda removida (working tree).
- Qualidade: 130–131 testes unitários + 4 E2E verdes; `npm run check` completo; impacto GitNexus obrigatório.

## 3. Bugs já corrigidos (histórico)

| Sintoma | Causa raiz | Correção |
|---|---|---|
| Abertura em massa ao instalar | Baseline legado válido | Descarte do baseline legado |
| Qualquer pasta dispara varredura | Sem portão de cobertura | `sweepAllowedForCurrentFolder` + cache de escopo |
| Chegada não inicia | Caminho `unreadOnly` ignorava baseline | Diff de baseline como gatilho |
| Dados não extraídos | Filtro `unreadOnly` engolia e-mail novo | Filtro removido |
| Varredura parada / re-chegadas | Assunto oscilava na identidade | Chave `remetente\|horário` |
| Pasta mapeada "desconhecida" | Chave de cache slug × cru | Unificada em slug |

## 4. Problemas abertos

`detectArrivals` = **CRITICAL** no GitNexus (10 impactos a montante).

| # | Problema | Mecanismo | Efeito |
|---|---|---|---|
| 1 | **Loop infinito (atual)** | `openRow` → mutação → observer → `scanOnce(true)` → `detectArrivals`; assinatura oscila (`s:\|` ↔ `remetente\|horário`) ou id oscila (`c:` ↔ `k:`) → chegada fantasma → reabertura → loop | Rouba a seleção; impossibilita leitura manual; realimentado pelo RESCAN de 30 s |
| 2 | Extração parcial | Baseline grava TODAS as chegadas antes de abrir, mas itera `slice(0, autoOpenMaxMessages)` | Excedente de uma rajada nunca é extraído |
| 3 | Colapso de identidade | Sem horário legível: `remetente\|` colapsa N mensagens | 2ª mensagem do mesmo remetente nunca vira chegada |
| 4 | Reentrada | Nenhum guarda contra passadas simultâneas de `detectArrivals` | Aberturas intercaladas |
| 5 | Corpo não capturado | `scan(false)` único, sem retry, se o painel não renderizar a tempo | Registro sem corpo |
| 6 | Chave de baseline dupla | `scan()` grava nome cru; `sweepFolder` (linha 504) grava slug | Dois baselines por pasta |
| 7 | Trabalho não publicado | Correções no working tree, não commitadas (HEAD `72c41d1`) | `dist` testado pode estar defasado |
| 8 | Dívida estrutural | Coesão: `Use-cases` 61%, `Status` 62% | Refatoração futura |
| 9 | Seletores frágeis | Logs reais: `assunto: não · remetente: não · data: não` | Calibração contínua necessária |

Nota: abrir mensagens marca como lida — efeito do Outlook, documentado; a extensão nunca altera a caixa.

## 5. Correções pendentes (cura do loop)

1. **Cooldown de reabertura** em `arrival-diff.ts`: `reopenAllowed(lastOpenedAt, now)` + `REOPEN_COOLDOWN_MS = 90_000` — mata o loop mesmo com assinatura oscilante; respostas reais (minutos depois) continuam sendo extraídas.
2. **Remover o `slice`** — processar todas as chegadas (com o gate do cooldown).
3. **Guarda de reentrada** (`arrivalProcessing`).
4. Linha 504: chave crua da pasta (baseline único).
5. Logs `[OEE] chegada ignorada` (cooldown / sem identidade).
6. Testes de `reopenAllowed` + `npm run check` + Playwright 4/4 + `detect-changes` antes do commit + push.

## 6. Conclusão

O método evoluiu de "varredura que abria tudo" para um pipeline orientado a regras com baseline de chegadas persistente — fundamentos corretos e testados. O loop atual é a reabertura por oscilação de assinatura realimentada pelo observer, potencializada pela marcação prematura do baseline; cooldown + fila completa são a correção mínima pendente.

## 7. Atualização da implementação (15/12/2026)

O plano deste documento foi executado (ETAPAs 0–6). Síntese: cooldown por identidade + mutex + supressão de mutações encerram o loop; fila serializada sem `slice` garante nenhuma perda; baseline único em slug com migração por leitura; identidade centralizada `msg:/c:/k:` com aliases (compatível com baselines existentes); espera condicional do corpo com backoff e falha registrada; ciclo de vida `DETECTED→…→COMPLETED` persistido no `EmailStatus` (recuperação real no boot). Seletores: nenhuma alteração sem validação no OWA real (regra do audit) — calibração pendente com Outlook Web acessível. Detalhes: `AUDIT.md` (§6), `IMPLEMENTATION_PLAN.md`, `CHANGELOG.md`, `TEST_REPORT.md`.
