# 16. Verificação em segundo plano

Esta página detalha como a extensão continua extraindo e-mails quando a aba do
Outlook está **minimizada ou sem foco**.

## O que o recurso faz

O service worker agenda um alarme do navegador (`chrome.alarms`) a cada
**30 segundos**. Quando o alarme dispara, ele pede a cada aba carregada que
reescaneie a **pasta atualmente aberta** no Outlook Web. O content script lê o
DOM exatamente como faria com a aba em foco.

Isso existe porque os navegadores limitam (`throttle`) os timers de páginas
ocultas. Alarmes do service worker não sofrem essa limitação.

## Pré-requisitos

Todos devem ser verdadeiros para que a verificação funcione:

1. A extensão está instalada e recarregada após o último build.
2. O **monitoramento está ativo** (popup ou Configurações).
3. A opção **Verificação em segundo plano** está ativada (Configurações).
4. A aba do Outlook permanece **aberta e carregada** — minimizada e sem foco
   são permitidos; aba fechada ou descarregada pelo navegador, não.
5. A URL está em um host suportado (`outlook.office.com`,
   `outlook.office365.com`, `outlook.cloud.microsoft` ou `outlook.live.com`).
6. Existe uma regra ativa que corresponde ao remetente e à pasta aberta.

## Como ativar ou desativar

1. Abra o painel → **Configurações**.
2. Localize **Verificação em segundo plano** e use o interruptor.
3. A alteração é salva localmente e entra em vigor imediatamente: o alarme
   continua agendado, mas a varredura é ignorada quando a opção está desligada.

## Como evitar duplicatas e crescimento da auditoria

- Cada revarredura passa pela mesma deduplicação por `identityKey`. Uma
  mensagem já registrada apenas incrementa o contador interno de observações;
  nenhum novo registro é criado.
- O evento `duplicate-detected` é gravado **no máximo uma vez a cada 5 minutos
  por registro**, para que uma aba aberta por horas não encha o banco de
  auditoria.
- Varreduras concorrentes (observer + alarme + retorno do foco) são
  bloqueadas por uma trava de execução.

## O ciclo do observador (nova mensagem → extração → painel)

1. **Observação**: o `MutationObserver` reage a mudanças no DOM e um **alarme de
   30 s** re-varre a pasta aberta (a da regra) mesmo com a aba minimizada.
2. **Chegada de e-mail novo**: o content script mantém um **baseline das
   conversas visíveis** (`data-convid` → hash do texto da linha, sem conteúdo),
   **persistido por pasta** no IndexedDB (`cursorHint` de `folderStates`). O
   baseline sobrevive ao **desligamento/reinício**: e-mails que chegaram com o
   computador desligado são detectados como chegada já no primeiro scan do dia
   e extraídos. Nova conversa OU texto alterado (resposta na thread) = chegada
   → a extensão **abre apenas a linha nova** e extrai o corpo renderizado.
   Requer **Leitura assistida** ativada (abre mensagens; o Outlook marca como
   lidas).
3. **Mesclagem por identidade**: o fingerprint é por **metadados**
   (remetente/data/assunto), então a mesma mensagem vista primeiro como linha
   (sem corpo) e depois aberta (com corpo) é o **mesmo registro** — o corpo é
   mesclado e a extração roda (evento `email-body-captured`).
4. **Modo Automático** extrai e salva na hora; **Com confirmação** cria
   pendência para revisão (RF-016). Para o fluxo sem intervenção, use
   Automático.
5. **Painel ao vivo**: painel e popup se atualizam a cada 10 s (sem F5).
6. O filtro de duplicados por valor extraído (INC/INEP) evita segundas
   extrações de respostas/encaminhamentos com o mesmo código.

## Leitura assistida (extrair sem abrir manualmente)

Opcional em **Configurações → Leitura assistida**. Quando ativada, a extensão
abre automaticamente cada mensagem da pasta aberta (uma a uma, com espera
configurável), extrai o corpo renderizado e segue para a próxima. Também há o
botão **Varrer pasta aberta agora** no popup.

- **Varredura silenciosa:** antes de começar, a extensão grava qual mensagem
  você está lendo; ao terminar, ela é **reaberta** e o painel de leitura volta
  ao estado anterior. A varredura responde na hora (o processamento continua
  em segundo plano).
- **Parar varredura:** o popup tem o botão **Parar varredura** (ao lado de
  Varrer pasta aberta agora, com Leitura assistida ativa). O pedido interrompe
  o loop **entre uma mensagem e a próxima** — a mensagem em curso termina e a
  leitura do usuário é restaurada (auditoria `sweep-cancel-requested`).
- **Primeira visita a uma pasta coberta**: quando você entra (ou o navegador
  restaura) uma pasta coberta por regras **sem baseline persistido**, a extensão
  **varre o acervo sozinha** — e-mails antigos daquela pasta são extraídos sem
  precisar de ação manual. Isso garante que todas as pastas mapeadas em regras
  sejam processadas, independentemente da quantidade de regras.
- **Efeito no Outlook:** abrir uma mensagem a marca como **LIDA** — isso é
  comportamento do próprio Outlook. A extensão não envia, responde, move ou
  exclui nada.
- Regras continuam valendo: só mensagens que casam com regras ativas geram
  registros (as demais ficam apenas na auditoria como `no-rule-matched`).
- **A varredura completa só roda em pastas cobertas por regras ativas**
  (`SWEEP_CHECK` no background, com comparação normalizada de nome —
  `Projeto Vivo FUST` == `projeto-vivo-fust`). Em pasta sem cobertura, o
  console mostra `[OEE] varredura completa ignorada: nenhuma regra ativa cobre
  a pasta "…"`. Regra com **Pastas vazia** vale para todas as pastas.
- **Filtro anti-duplicado por valor extraído**: o primeiro valor extraído de
  cada mensagem (ex.: `INC123456`/INEP, ≥ 4 caracteres) é a chave de
  deduplicação. Encaminhamentos/respostas com o mesmo código **não são
  salvos**: o registro é descartado (`email-discarded` na auditoria) — em vez
  de gerar um segundo registro.
- O popup mostra **Extraídos nesta execução**: contador ao vivo dos registros
  criados pela varredura em andamento (reiniciado a cada disparo).

## Escopo da varredura (definido pelo Escopo temporal das regras)

O `SWEEP_CHECK` informa ao content script o escopo da pasta, derivado das
regras que a cobrem:

| Escopo temporal da regra cobrindo a pasta | Comportamento |
| --- | --- |
| `Histórico acessível` | **Acervo completo**: percorre as linhas visíveis e, ao fim de cada lote, rola a lista até o fim para o Outlook carregar mensagens mais antigas — repete até que nenhuma linha nova apareça (histórico inteiro da pasta), com teto absoluto de 60 rodadas. |
| `Somente futuras` | **Gatilho = linhas marcadas como NÃO LIDAS**: a pasta NÃO é caminhada e NÃO usa baseline de texto (a assinatura de texto oscilava entre renders e re-chegava as mesmas linhas em loop). Cada linha não lida é aberta **uma vez por sessão**; ao abrir, o Outlook marca como lida e a linha sai do gatilho naturalmente. E-mails já lidos não são abertos. |

Se a pasta tiver regras com escopos diferentes, prevalece o mais amplo
(acervo completo).

## Varredura em massa via Microsoft Graph

Com o **Microsoft Graph** conectado (ver
[Configurações](10-configuracoes.md)), o botão **Varrer pasta aberta agora**
prefere a varredura em massa: a pasta coberta pelas regras é baixada **em
lote, com os corpos**, em páginas de 50 mensagens — sem abrir nada, sem
marcar como lida e sem depender de a pasta estar aberta no navegador. O
escopo temporal vale igual: acervo completo (`Histórico acessível`) ou apenas
os e-mails novos não lidos (`Somente futuras`). Os candidatos entram no mesmo
pipeline (regras, perfis, deduplicação, auditoria `graph-sweep-completed`).

Sem Graph conectado, ou em falha (sessão expirada, erro de API — auditado
como `graph-sweep-failed`), a extensão cai automaticamente para a varredura
por DOM descrita acima.

## O que este recurso NÃO faz

- Não navega entre as pastas configuradas. A leitura DOM ocorre somente na
  pasta aberta naquele momento (a varredura em massa via Graph, quando
  conectado, cobre as pastas das regras sem depender da navegação).
- Não abre abas ocultas nem faz varredura automática de todas as pastas.
- Não funciona com o navegador fechado.
- Não envia e-mails a serviços externos: a única integração de rede é o
  **Microsoft Graph, opcional e ativada pelo usuário**, lendo a própria caixa
  do usuário com o consentimento dele (ver [Configurações](10-configuracoes.md)).

Para uma explicação mais ampla, veja [Limitações conhecidas](12-limitacoes.md).

## Permissões envolvidas

- `alarms`: agendamento da revarredura de 30 s.
- `scripting`: reinjeção do content script nas abas do Outlook já abertas
  (após recarga da extensão e como fallback do botão de varredura).
- `identity` + hosts `graph.microsoft.com`/`login.microsoftonline.com`:
  **apenas** para a integração opcional com o Microsoft Graph (OAuth com
  janela de consentimento própria; tokens ficam locais). A varredura por DOM
  funciona sem elas.

Não são solicitadas permissões `tabs`, `cookies`, `history` ou `webRequest`.
A comunicação por abas usa apenas IDs obtidos por `chrome.tabs.query`/`sender`.

## Solução de problemas

| Sintoma | Verificação |
| --- | --- |
| Nada é capturado com a aba minimizada | Confirme os 6 pré-requisitos acima, principalmente a aba carregada e a opção ativada. |
| Mensagens capturadas ficam pendentes | A regra está em modo `Com confirmação`; revise em **E-mails**. |
| Muitos eventos `duplicate-detected` | Normal até o limite de 5 min; se persistir, verifique se há IDs de mensagem instáveis. |
| A aba é descarregada pelo navegador | Navegadores podem suspender abas antigas; recarregue a aba do Outlook. |

Mais casos em [Solução de problemas](13-solucao-de-problemas.md).
