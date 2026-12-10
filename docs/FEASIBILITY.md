# FEASIBILITY.md --- Relatório de Viabilidade da Prova de Conceito (Fase 0)

## 1. Contexto e honestidade do escopo

A Fase 0 do `ROADMAP.md` exige uma prova de conceito (POC) do DOM real do
Outlook Web. **Não havia uma conta Microsoft autenticada disponível neste
ambiente de desenvolvimento.** Portanto, a POC com a interface real **não foi
executada**. O que foi executado e testado foi a camada de adapter contra
**fixtures HTML sintéticas e anonimizadas** (`tests/fixtures/`), com o
contrato de leitura isolado por `DomReader`.

Este documento distingue explicitamente:

- **[Comprovado com fixtures]** --- comportamento verificado por testes
  automatizados executados.
- **[Não comprovado em conta real]** --- depende de validação do usuário com
  uma sessão autenticada do Outlook Web.

Conforme o gate do `PROMPT.md`, as fases seguintes foram implementadas com o
adapter modular, mas **nenhuma afirmação de compatibilidade com o Outlook real
é feita** sem essa validação.

## 2. Evidências técnicas

| Item da POC | Evidência | Status |
| --- | --- | --- |
| Extensão mínima MV3 e build multi-entry | `public/manifest.json` + `vite.config.ts`; `npm run build` gera `popup.html`, `dashboard.html`, content script e service worker | Comprovado |
| Content script injetado apenas em hosts do Outlook | `matches` explícitos no manifest e `OutlookAdapter.isSupportedPage()` | Comprovado com fixtures |
| Identificação da pasta atual | `getFolderInfo()`: indicador do DOM (`data-testid="folder-name"`) com fallback para o segmento `/folder/<nome>` da URL; `slug()` normaliza a chave | Comprovado com fixtures; **[não comprovado em conta real]** |
| Detecção de mensagens carregadas | `detectCandidates()` varre `messageRow` com limite de 200 linhas e deduplica dentro do lote | Comprovado com fixtures |
| Metadados em lista | Remetente, assunto, data via `datetime`/texto; destinatários quando presentes | Comprovado com fixtures; **[não comprovado em conta real]** |
| Corpo textual da mensagem aberta | `readOpenedBody()` lê `message-body` por `textContent`; o original é preservado e o tratado é derivado | Comprovado com fixtures |
| ID estável da mensagem | Preferência: ID exposto; depois atributo DOM documentado (`data-message-id`); conversation ID é rejeitado; fallback é fingerprint | Comprovado com fixtures; **[não comprovado em conta real]** |
| SPA / navegação entre pastas | `OutlookDomObserver` compara a chave da pasta a cada mutação debounced e Recupera registros `processing` no reinício do service worker | Implementado e testado; **[não comprovado em conta real]** |
| Observer único | Flag de singleton em `globalThis` impede observers duplicados; `stop()` remove a flag | Comprovado por código e testes unitários |
| Paginação / virtualização / conversas agrupadas | Não há API de eventos: só o que está no DOM é processado; limite de linhas e identidade com `identityConfidence` | Limitação documentada; **[não comprovado em conta real]** |
| Host permissions exatas | Ver §3 | Decisão registrada; **[não comprovado em conta real]** |

## 3. Host permissions

Foram declarados apenas os hosts do Outlook Web, sem `<all_urls>`:

- `https://outlook.office.com/*` --- Outlook Web corporativo (Exchange Online).
- `https://outlook.office365.com/*` --- domínio legado/redirecionamento do Outlook Web.
- `https://outlook.cloud.microsoft/*` --- domínio `cloud.microsoft` usado pelo
  Outlook Web/Microsoft 365 em tenants que adotaram o novo sufixo.
- `https://outlook.live.com/*` --- Outlook Web de conta pessoal Microsoft.

Permissões de API solicitadas: `notifications` (alertas configuráveis),
`alarms` (revarredura da pasta aberta a cada 30 s quando a aba está
minimizada/sem foco) e `scripting` (reinjeção idempotente do content script em
abas abertas após recarga da extensão). `storage` foi removido porque a
persistência é IndexedDB. Não foram solicitados `cookies`, `history`, `tabs`
nem `webRequest`.

A verificação em segundo plano **não** navega entre pastas: ela apenas pede ao
content script da aba carregada que leia novamente a pasta atual. A **leitura
assistida** (opcional, desabilitada por padrão) abre mensagens da pasta aberta
para capturar o corpo — o Outlook marca-as como lidas; nenhum endpoint interno
é utilizado e nenhuma mensagem é enviada/movida/excluída. Portanto, a limitação
fundamental do DOM continua válida; ver §5.

A lista precisa ser confirmada no login real do usuário: em alguns tenants o
domínio pode variar. Se outro host for necessário, ele deve ser adicionado com
justificativa e revisão, nunca por permissão ampla.

## 4. Estratégia de deduplicação (decisão registrada)

1. **ID exposto pela interface** (`sourceMessageId`) --- `identityConfidence: strong`.
2. **Atributo DOM documentado/visível** (`data-message-id` / `data-item-id`) ---
   `strong`. IDs de conversa são explicitamente rejeitados para não confundir
   conversa com mensagem.
3. **Fingerprint composto** (remetente + data + assunto + corpo normalizado) ---
   `fallback`, com risco de colisão e duplicidade legítima registrado.
4. **Sem campos estáveis** --- `uncertain`, com chave efêmera.

Quando um fingerprint entra em conflito com um registro existente cujo corpo
normalizado é diferente, o sistema cria um registro separado (`split-<hash>`) e
grava `identity-collision-suspected` na auditoria, em vez de sobrescrever o
conteúdo original. Reconciliação manual permanece como melhoria futura.

## 5. Limitações conhecidas

- O monitoramento cobre **somente a pasta aberta/visitada**, inclusive quando a
  aba está minimizada ou sem foco (desde que permaneça carregada). Não se alega
  monitoramento simultâneo de pastas não carregadas.
- Mensagens virtualizadas, paginadas ou não abertas podem não existir no DOM;
  metadados ausentes são representados como `null`, nunca inventados.
- Os seletores foram **alinhados a observação real de ferramentas públicas do
  OWA** (classes `.allowTextSelection`, painel `[role="main"]`, cabeçalhos
  `message-header-from-button` / `message-header-date-time` e linhas
  `[role="option"]`), mantendo os seletores sintéticos como fallback. O adapter
  ainda aceita um `SelectorSet` alternativo para calibragem por conta/tenant.
- O adapter produz **diagnóstico de varredura** (`ScanDiagnostics`): contagens
  por seletor, linhas encontradas e presença de corpo/assunto/remetente. O
  resultado aparece no cartão Diagnóstico do painel, sem armazenar conteúdo de
  e-mail.
- O MutationObserver não é API de e-mail: ruído de DOM é esperado e tratado
  com debounce; processamento repetido é controlado por deduplicação.
- Regex é executada de forma síncrona: existem limites de tamanho, flags e
  detecção heurística de quantificadores aninhados, mas **não há timeout
  preemptivo** no motor JavaScript. Padrões novos devem ser testados com
  amostras antes de ativação.
- IA/ML: nenhum modelo ou runtime foi escolhido. O adaptador padrão reporta
  indisponibilidade e nada é enviado a serviço externo por padrão.
- Não há processamento com o navegador fechado, nem suporte a múltiplas contas.
- A exportação XLSX gera OOXML mínimo com células de texto; não inclui fórmulas
  ou formatação avançada.
- A persistência IndexedDB depende do perfil do navegador e pode ser apagada
  pelo usuário; não há promessa de criptografia forte.

## 6. Riscos

| Risco | Impacto | Mitigação adotada |
| --- | --- | --- |
| Mudança de seletores pelo Outlook | Menos mensagens detectadas | Seletores concentrados em um módulo, injetáveis no adapter |
| Identidade fraca (fingerprint) | Duplicidade ou perda de registro | `identityConfidence`, auditoria de colisão e registro separado |
| Conteúdo malicioso no e-mail | XSS / prompt injection | `textContent`/React, sem `innerHTML`; IA desabilitada e saída validada |
| Quota do IndexedDB | Falha de persistência | Erro traduzido em `StorageError`; nenhuma remoção automática |
| Reinício do service worker | Processamento interrompido | Recuperação de registros `processing` no `onStartup` |

## 7. Decisão recomendada

Manter a arquitetura DOM + MutationObserver com adapter isolado e seletores
configuráveis. **Não** usar endpoints internos não documentados do Outlook e
**não** escolher modelo de IA sem benchmark e aprovação. Antes de publicar, o
usuário deve executar a checklist de validação real abaixo.

## 8. Critérios que não puderam ser comprovados

1. Os seletores reais da lista, da mensagem aberta e do indicador de pasta no
   Outlook Web autenticado. Os seletores atuais seguem padrões observados em
   ferramentas públicas do OWA, mas ainda precisam de confirmação na sessão do
   usuário (use o diagnóstico de varredura no painel).
2. Se a listagem expõe um ID de mensagem estável e documentado na interface.
3. Comportamento real de virtualização, paginação e conversas agrupadas.
4. Detecção de mudança de rota em navegação SPA real (o código compara URL a
   cada mutação, mas isso não foi observado em uma sessão real).
5. Hosts exatos efetivamente usados no tenant/conta do usuário.
6. Persistência após reinício real do navegador (testes usaram
   `fake-indexeddb`).

## 9. Checklist de validação com conta real

- [ ] Abrir o Outlook Web autenticado com a extensão carregada (`dist/`).
- [ ] Confirmar o host no `chrome://extensions` / `edge://extensions` e ajustar
      `host_permissions` se necessário.
- [ ] Inspecionar a lista e registrar os atributos reais de linha/remetente/
      assunto/data.
- [ ] Abrir uma mensagem e confirmar se o corpo está no DOM sem ações extras.
- [ ] Verificar se `data-message-id`/`data-item-id` existe e é estável entre
      atualizações.
- [ ] Navegar entre pastas e observar a auditoria (`FOLDER_OBSERVED` implícito
      no estado de pastas e eventos de detecção).
- [ ] Repetir a visita à mesma mensagem e confirmar ausência de duplicata.
- [ ] Testar conversa agrupada e rolagem com virtualização.
- [ ] Fechar e reabrir o navegador e confirmar persistência dos registros.

Se qualquer item essencial falhar, atualize este documento e reavalie o gate
antes de considerar o MVP concluído em produção.
