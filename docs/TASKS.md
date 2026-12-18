# TASKS.md --- Backlog e Status

Use `[ ]` pendente, `[/]` em andamento e `[x]` concluÃ­do. Atualize este
arquivo durante o desenvolvimento.

**Legenda:** itens marcados com **[POC real]** dependem de uma conta Outlook
Web autenticada. A implementaÃ§Ã£o e os testes com fixtures sintÃ©ticas estÃ£o
prontos, mas a validaÃ§Ã£o em produÃ§Ã£o permanece pendente --- veja
`FEASIBILITY.md`. Itens `[x]` sem essa marca foram implementados e testados.

## 0. Descoberta e prova de conceito

-   [x] Criar extensÃ£o mÃ­nima Manifest V3.
-   [/] Validar host permissions exatas do Outlook Web. **[POC real]** Hosts
    declarados: `outlook.office.com`, `outlook.office365.com`,
    `outlook.cloud.microsoft`, `outlook.live.com`.
-   [/] Identificar navegaÃ§Ã£o SPA e pasta atual. **[POC real]** Observador
    compara a chave da pasta a cada mutaÃ§Ã£o debounced.
-   [x] Detectar mensagens visÃ­veis sem observers duplicados (fixtures).
-   [/] Verificar metadados disponÃ­veis em lista e detalhe. **[POC real]**
-   [/] Verificar acesso ao corpo textual. **[POC real]**
-   [/] Investigar disponibilidade de ID estÃ¡vel da mensagem. **[POC real]**
-   [x] Documentar virtualizaÃ§Ã£o, paginaÃ§Ã£o e conversas agrupadas
    (`FEASIBILITY.md`).
-   [x] Definir fallback de identidade e seus riscos.
-   [x] Registrar decisÃ£o tÃ©cnica antes de implementar o monitoramento
    completo (`FEASIBILITY.md`).

## 1. FundaÃ§Ã£o

-   [x] Criar projeto Vite + TypeScript + React.
-   [x] Configurar Manifest V3 e build multi-entry. O content script Ã© empacotado
    como **script clÃ¡ssico autossuficiente** (`vite.content.config.ts`, IIFE,
    `inlineDynamicImports`): content scripts do MV3 nÃ£o suportam `import`.
-   [x] Configurar Tailwind e componentes padrÃ£o shadcn/ui (Radix + cva).
-   [x] Configurar Zustand e Zod.
-   [x] Configurar Vitest e Playwright.
-   [x] Criar popup e dashboard base.
-   [x] Criar mensageria tipada e validada com Zod.
-   [x] Criar pipeline de lint, typecheck e testes (`npm run check`).

## 2. DomÃ­nio e persistÃªncia

-   [x] Definir tipos e schemas Zod (fonte de verdade em `shared/schemas`).
-   [x] Criar IndexedDB e versÃ£o inicial (`idb`, schema v1).
-   [x] Criar repositÃ³rios (e-mails, regras, perfis, execuÃ§Ãµes, auditoria,
    configuraÃ§Ãµes e pastas).
-   [x] Criar migraÃ§Ãµes versionadas.
-   [x] Criar stores de e-mails, regras, perfis, execuÃ§Ãµes, auditoria e
    configuraÃ§Ãµes.
-   [/] Testar persistÃªncia apÃ³s reinÃ­cio do navegador. Testes usam
    `fake-indexeddb`; **[POC real]** pendente.
-   [x] Implementar tratamento de quota e falhas (`StorageError`, sem exclusÃ£o
    automÃ¡tica).

## 3. Monitoramento e regras

-   [x] Implementar Outlook adapter isolado por `DomReader`, com seletores
    alinhados ao OWA real (`.allowTextSelection`, `[role="main"]`,
    `message-header-*`, linhas `[role="option"]`, fallback por `aria-label`) e
    diagnÃ³stico de varredura no painel.
-   [x] Implementar MutationObserver com debounce e singleton.
-   [x] Implementar detecÃ§Ã£o de rota/pasta, incluindo o novo Outlook
    (`outlook.cloud.microsoft`): item selecionado da barra lateral
    (`[role="treeitem"]`), fallback para ID opaco da URL, normalizaÃ§Ã£o de
    `folderKeys` nas regras e sanitizaÃ§Ã£o do nome exibido (glifos de Ã­cone
    Fluent/PUA, zero-width e controles removidos).
-   [x] Implementar seleÃ§Ã£o de pastas e estado de pastas observadas.
-   [x] Restringir a varredura completa (leitura assistida) a pastas cobertas por
    regras ativas (`SWEEP_CHECK`: folderKeys vazio = todas as pastas).
-   [x] Implementar regras por e-mail e domÃ­nio.
-   [x] Definir precedÃªncia de regras (exato > domÃ­nio > prioridade > ordem
    determinÃ­stica, com auditoria de ambiguidade).
-   [x] Implementar modo automÃ¡tico.
-   [x] Implementar modo confirmaÃ§Ã£o.
-   [x] Implementar escopo de novos e histÃ³rico acessÃ­vel.
-   [x] Implementar reconciliaÃ§Ã£o apÃ³s navegaÃ§Ã£o e reload (recuperaÃ§Ã£o de
    registros `processing`).
-   [x] Implementar verificaÃ§Ã£o em segundo plano com `chrome.alarms`: revarredura
    da pasta aberta a cada 30 s com aba minimizada/sem foco, sem navegar entre
    pastas e sem novas permissÃµes de aba.
-   [x] Implementar re-injeÃ§Ã£o automÃ¡tica do content script (`chrome.scripting`)
    nas abas do Outlook abertas apÃ³s recarga da extensÃ£o, com takeover de
    instÃ¢ncias antigas (build marker + `__oee_instance__`).

## 4. Captura e deduplicaÃ§Ã£o

-   [x] Capturar metadados disponÃ­veis.
-   [x] Capturar corpo textual.
-   [x] Capturar a data de recebimento do novo Outlook
    (`SentReceivedSavedTime`, parse dd/mm/aaaa com hora, sem confundir com o
    assunto) e incluir o campo "Data de recebimento" (dd/mm/aaaa) em toda
    execuÃ§Ã£o.
-   [x] Implementar leitura assistida (auto-open) opcional: abre mensagens da
    pasta aberta para extrair o corpo sem aÃ§Ã£o manual, com limites por varredura
    e aviso de marcaÃ§Ã£o como lida pelo prÃ³prio Outlook. Clique robusto
    (mousedown+mouseup+click+Enter), log por linha, relatÃ³rio `sweep-completed`
    na auditoria e status no DiagnÃ³stico; marcaÃ§Ã£o de linhas por build.
-   [x] Gerar versÃ£o tratada sem alterar original.
-   [x] Corpo tratado corta antes da assinatura do remetente (marcadores
    pt-BR/en, delimitador `--`, rodapÃ©s automÃ¡ticos e citaÃ§Ã£o de resposta;
    proteÃ§Ãµes contra corte total).
-   [x] Implementar identidade forte e fallback.
-   [x] Implementar deduplicaÃ§Ã£o com verificaÃ§Ã£o de colisÃ£o.
-   [x] Implementar status e transiÃ§Ãµes vÃ¡lidas.
-   [x] Implementar recuperaÃ§Ã£o de processamento interrompido.

## 5. ExtraÃ§Ã£o

-   [x] Criar contratos de extractor.
-   [x] Implementar extraÃ§Ã£o visual.
-   [x] Implementar Regex com limites e testes anti-ReDoS.
-   [x] Implementar botÃ£o "Testar padrÃµes na amostra" no editor de perfil
    (Regex/Visual contra texto real, mesma ordem e barreiras da extraÃ§Ã£o).
-   [x] Criar perfis reutilizÃ¡veis (CRUD + duplicaÃ§Ã£o).
-   [x] Implementar orquestrador e fallback.
-   [x] Implementar validaÃ§Ã£o por campo.
-   [x] Implementar revisÃ£o e correÃ§Ã£o manual com restauraÃ§Ã£o.
-   [x] Criar interface de adaptador IA/ML sem escolher modelo (desabilitada
    por padrÃ£o e com instruÃ§Ã£o fixa contra prompt injection).
-   [ ] Fazer benchmark de opÃ§Ãµes locais antes da integraÃ§Ã£o concreta:
    depende de aprovaÃ§Ã£o explÃ­cita (decisÃ£o em aberto).

## 6. Interface

-   [x] Criar dashboard e indicadores.
-   [x] Criar cartÃ£o de diagnÃ³stico (monitoramento, regras/perfis, detecÃ§Ãµes e
    aviso de `no-candidates-detected`).
-   [x] Criar listagem de e-mails.
-   [x] Criar pesquisa e filtros.
-   [x] SeleÃ§Ã£o mÃºltipla: checkbox no cabeÃ§alho (indeterminado em seleÃ§Ã£o
    parcial) + botÃ£o "Selecionar todos (N)/Limpar seleÃ§Ã£o" respeitando os
    filtros, e checkbox estilizado por linha.
-   [x] Filtro por perÃ­odo de recebimento (de/atÃ©), limpar filtros e ordenaÃ§Ã£o
    pelos cabeÃ§alhos da tabela (tÃ­tulo extraÃ­do, remetente, pasta, recebido em,
    status) com lÃ³gica isolada e testada (`email-filters.ts`).
-   [x] Criar detalhe de e-mail (original/tratado + auditoria) em modal
    flutuante largo sobre a listagem.
-   [x] Criar editor de campos extraÃ­dos.
-   [x] Criar CRUD de regras.
-   [x] Criar CRUD de perfis.
-   [x] Criar histÃ³rico/auditoria.
-   [x] Criar popup.
-   [x] Implementar tema claro/escuro.
-   [x] Redesenho visual dark premium (Linear-style): paleta grafite com acento
    teal/esmeralda, shell com sidebar de vidro e header fixo, componentes
    refinados (badges com dot, status colorido, inputs, modais 2xl), dashboard
    com cartÃµes de Ã­cone e barras por status, popup com mÃ©tricas em grid,
    densidade arejada.
-   [x] Implementar i18n com pt-BR padrÃ£o e dicionÃ¡rio `en`.

## 7. NotificaÃ§Ãµes, exportaÃ§Ã£o e backup

-   [x] Implementar notificaÃ§Ãµes configurÃ¡veis.
-   [x] Implementar contador no Ã­cone.
-   [x] Implementar atualizaÃ§Ã£o ao vivo do painel/popup (recarga a cada 10 s e
    ao voltar o foco, sem F5).
-   [x] Corrigir detecÃ§Ã£o de chegada: linhas sempre varridas (sem corpo alheio),
    fingerprint por metadados (linha == mensagem aberta), mesclagem de corpo em
    registro conhecido e observador de chegada por conversa (baseline + delta)
    abrindo sÃ³ a linha nova quando Leitura assistida estÃ¡ ativa. Baseline
    **persistido por pasta** (cursorHint de folderStates): sobrevive ao
    desligamento do computador; chegadas do perÃ­odo desligado sÃ£o extraÃ­das no
    1Âº scan do dia.
-   [x] Implementar atualizaÃ§Ã£o do painel.
-   [x] Exportar JSON.
-   [x] Exportar CSV.
-   [x] ExportaÃ§Ã£o personalizada: usuÃ¡rio escolhe as colunas (campos extraÃ­dos +
    metadados) para CSV/XLSX/JSON, uma linha por e-mail com a Ãºltima execuÃ§Ã£o.
-   [x] Exportar XLSX.
-   [x] Exportar backup de configuraÃ§Ãµes.
-   [x] Importar backup com validaÃ§Ã£o, versÃ£o e conflitos.
-   [x] Testar exportaÃ§Ã£o/importaÃ§Ã£o round-trip.

## 8. Qualidade e seguranÃ§a

-   [x] Implementar filtro anti-duplicado por valor extraÃ­do (INC/INEP) durante a
    extraÃ§Ã£o e contador ao vivo de extraÃ§Ãµes da execuÃ§Ã£o no popup.
-   [x] Testes unitÃ¡rios e de integraÃ§Ã£o (60 testes executados, incluindo
    alarmes, revarredura, manifesto, diagnÃ³stico de varredura/estrutura,
    duplicados por INC e ausÃªncia de candidatos).
-   [/] Testes E2E Chrome e Edge: Playwright/Chromium executado (4 testes,
    incluindo a wiki e a opÃ§Ã£o de verificaÃ§Ã£o em segundo plano); Edge
    **[POC real]**.
-   [x] Testes com fixtures de DOM.
-   [x] Testes de XSS e conteÃºdo malicioso (adapter, CSV/XLSX e auditoria).
-   [x] Revisar permissÃµes e CSP.
-   [x] Verificar dependÃªncias e lockfile (`package-lock.json`). Zod atualizado
    para 4.6.7 apÃ³s aviso de severidade alta; `npm audit --omit=dev` reporta
    0 vulnerabilidades.
-   [ ] Testar acessibilidade com leitor de tela e navegaÃ§Ã£o por teclado.
-   [ ] Testar volume de dados e quota em navegador real.
-   [x] Documentar limitaÃ§Ãµes conhecidas (`FEASIBILITY.md`).
-   [x] Preparar guia de instalaÃ§Ã£o e uso (`USER_GUIDE.md`) e wiki navegÃ¡vel
    (`docs/wiki/`), publicada em `dist/wiki/` e acessÃ­vel pelo popup/painel.

## 9. Controle FUST â banco de dados

-   [x] Instanciar o banco `projeto_fust` em Docker (`mysql:8.0`): schema de
    `02_schema_projeto_fust.sql` (cÃ³pia com patch mÃ­nimo de 3 FKs, erro 3823
    do MySQL 8.0, ver `controle-fust-banco.md`) e carga da tabela `inep` a
    partir de `escolas.csv` (100.000 escolas, apenas nas colunas existentes
    da tabela). InstruÃ§Ãµes em `controle-fust-banco.md`.

## Comandos executados na implementaÃ§Ã£o

-   `npm install --no-audit --no-fund` --- dependÃªncias instaladas e lockfile gerado.
-   `npm run check` --- typecheck, lint, 42 testes e build: **sucesso**.
-   `npx playwright test` --- 4 testes E2E (popup, painel, configuraÃ§Ã£o e wiki): **sucesso**.
-   `npm audit --omit=dev --audit-level=high` --- 0 vulnerabilidades.
-   `node scripts/generate-icons.mjs` --- Ã­cones PNG 16/32/48/128 gerados.

## Exportação para MySQL (Controle FUST ? projeto_fust)  2026-12-16

- Novo botão 'MySQL (.sql)' no container 'Exportação personalizada (dados extraídos)'
  (aba Exportação/Backup). Gera script fiel ao schema docs/formulario_controle/
  02_schema_projeto_fust.sql: INSERT em 'inep' (cadastro, deduplicado) antes de
  'chamados', id_inep via subselect, ON DUPLICATE KEY UPDATE nas chaves únicas
  (import idempotente), escapamento SQL (aspas/backslash), data_vivo = data ISO,
  descricao_problema = descrição da falha.
- Chamado sem cadastro INEP completo (colunas NOT NULL + CHECK uf) é ignorado e
  contado  nunca gera INSERT inválido. inep.endereco vai '' (não capturado;
  complementar no banco). Nenhum dado sai da máquina (arquivo .sql local).
- Arquivos: src/export/mysql.ts (puro) · tests/unit/export-mysql.test.ts ·
  repository-chamado.ts listarTodos() · pages.tsx (botão) · i18n/messages.ts.
- Verificação: 279 testes unitários + 4 E2E verdes (npm run check + playwright).


## E-mails ? MySQL + visão estruturada  2026-12-16

- Novo card 'E-mails ? MySQL (projeto_fust)' na aba Exportação/Backup: TABELA com
  a visão estruturada (título CHAMADO - INC, INEP, escola, recebido em, descrição
  da falha, situação Pronto/Incompleto + campos faltantes) e botão 'Exportar
  e-mails para SQL'.
- Mapeamento com as MESMAS regras de extração (campos.ts): INC/INEP/falha de
  assunto/corpo/atributos; escola do assunto (entre 'INEP <código> -' e '- ID');
  UF/município só de atributos do perfil (não constam no e-mail).
- emailsToMysqlDump = chamadosToMysqlDump das linhas mapeadas (dump idêntico e
  testado). E-mail sem INC não é chamado: ignorado e contado.
- Arquivos: campos.ts (valorEscola/valorUf/valorMunicipio) · export/mysql.ts
  (emailParaLinhaChamado, emailsToMysqlDump, estruturaExportacaoMysql) ·
  pages.tsx · i18n/messages.ts · tests/export-mysql.test.ts.
- .env adicionado ao .gitignore (segredos nunca no repositório  AGENTS.md).
- Verificação: 286 testes unitários + 4 E2E verdes.


## Lapidacao da exportacao E-mails ? SQL  2026-12-16

- inep via INSERT IGNORE: se o INEP ja existe no cadastro oficial da tabela
  (carga do CSV de escolas), a linha e PULADA  sem conflito, sem duplicidade e
  sem alterar dados oficiais (o ON DUPLICATE KEY UPDATE anterior sobrescreveria
  o cadastro oficial com valores inferidos do assunto).
- E-mails com status 'ignored' NEM aparecem na visao estruturada NEM sao
  exportados (decisao do responsavel).
- Verificacao: 287 testes unitarios + 4 E2E verdes.


## Lista inclui todos os concluidos  2026-12-16

- Dump inclui TODOS os e-mails com INC + INEP (escola/uf/municipio nao sao
  exigidos do e-mail  valem do cadastro oficial da tabela inep, carga do CSV).
- Uma instrucao SQL por chamado: INEP fora do cadastro oficial derruba so a
  instrucao daquele chamado no import (o lote abortava o script inteiro).
- Visao estruturada: 'Pronto' = INC + INEP presentes; sem INC/INEP nao e chamado
  do schema (ignorado e contado).
- Verificacao: 288 testes unitarios + 4 E2E verdes.


## ENCERRADO na visao estruturada  2026-12-16

- Titulo da visao estruturada segue a MESMA norma da aba E-mails (buildEmailTitle
  pelo nome do perfil): canceladosFustVivo ? 'ENCERRADO - INC' (antes tudo
  aparecia como 'CHAMADO - INC' e o usuario nao reconhecia os encerrados).
- E-mails ENCERRADO/CANCELAMENTO ficam FORA do SQL: um cancelamento nao
  sobrescreve o chamado aberto (status/descricao viriam errados). Contados à
  parte ('mysqlEncerrados') e anotados no rodape do script. Regra de status no
  banco para cancelamentos: EM ABERTO (decisao do responsavel).
- Verificacao: 289 testes unitarios + 4 E2E verdes.


## ENCERRADO ? UPDATE com status NORMALIZADO e Motivo  2026-12-16

- E-mails ENCERRADO/CANCELAMENTO geram UPDATE no chamado EXISTENTE (por
  numero_chamado_vivo): status_codigo = 'NORMALIZADO' e descricao_problema =
  o Motivo do e-mail (decisao do responsavel).
- valorMotivo (campos.ts): atributo do perfil com chave 'motivo'; senao a
  secao rotulada 'Motivo: ' no corpo (mesma tecnica da descricao de falha).
- Sem Motivo: UPDATE muda SO o status  a falha original e preservada.
- Sem INC: ignorado (nao ha chamado a atualizar). Visao: pronto = INC; INEP
  nao e exigido para UPDATE; coluna descricao da falha mostra o Motivo.
- Verificacao: 291 testes unitarios + 4 E2E verdes.


## API do banco + Controle FUST lendo do BD  2026-12-16

- API HTTP (api/server.mjs, express+mysql2, servico 'api' no compose, porta
  3000): GET /health, GET /chamados (JOIN inep), POST /chamados (upsert por
  INC; INSERT IGNORE no cadastro oficial; status validado contra a tabela
  status_chamado). SQL sempre parametrizado; token obrigatorio (x-api-token).
- Configuracoes: Endereco da API + Token + Testar conexao + botao de
  permissao do endereco (optional_host_permissions http://*/* no manifest).
- Aba Controle FUST: com a API configurada exibe APENAS os dados do banco;
  sem configuracao mantem o fluxo local. Salvar do modal grava no banco
  (POST best-effort, falha registrada sem desfazer o local).
- Cliente (services/bd-api.ts): resposta validada com Zod; erro tipado.
- Replicado da branch 2026-12-16-docker-mysql-projeto-fust (commit 56753b3).
- Verificacao: 300 testes unitarios + 4 E2E verdes (master).


## Correcao do acesso ao banco (container)  2026-12-16

- .env sem API_TOKEN (criado antes do campo existir): linha anexada;
- container api nao existia (compose antigo so com db): docker compose up -d;
- MySQL 8 / caching_sha2_password exigia a chave RSA: allowPublicKeyRetrieval
  true no pool mysql2 (conexao interna do compose, sem trafego externo);
- Verificado no container real: GET /chamados -> 200 com token; 401 sem.


## Componentizacao do painel (clean code) � 2026-12-17

- pages.tsx (1.565 linhas, 8 paginas inteiras) dividido em src/dashboard/pages/:
  DashboardPage (225) � EmailsPage (365, com EmailDetail/FieldEditor/Meta) �
  RulesPage (175) � ProfilesPage (116) � AuditPage (35) � ExportPage (265) �
  SettingsPage (224, com GraphSettings) � shared.tsx (155: titulos, cores,
  SettingSwitch, formatDate, statusOptions, PatternTester, SweepButton).
- pages.tsx virou roteador (8 linhas): re-exporta as paginas � App.tsx intacto.
- Extracao verbatim via script (mesmo comportamento); imports reconstruidos
  apenas com os identificadores usados por arquivo.
- Verificacao: typecheck/lint limpos, 300 testes + 4 E2E verdes.


## Clean code fase 2 � hooks e subcomponentes � 2026-12-17

- Hook compartilhado use-pagination.ts (paginacao client-side padronizada):
  usada na aba E-mails e na aba Controle FUST (reset de pagina por filtro via
  chave estavel, sem warning de exhaustive-deps).
- EmailsPage (365 -> 245): EmailDetail + FieldEditor + Meta extraidos para
  pages/emails/EmailDetail.tsx.
- ExportPage (265 -> 194): cartao 'E-mails -> MySQL' extraido para
  pages/exportacao/MysqlEmailsCard.tsx (le o store sozinho, mensagem local).
- Verificacao: 300 testes + 4 E2E verdes; typecheck/lint limpos.


## Componentizacao da UI do Controle FUST - 2026-12-17

- pages-controle-fust.tsx (338 -> 283): tabela do banco extraida para
  pages/controle-fust/BancoChamadosView.tsx (73; recebe chamados/erro via
  props, a busca GET /chamados fica na pagina orquestradora); formatDate
  deduplicada com pages/shared.tsx (zero mudanca de comportamento).
- controle-modal.tsx (270 -> 77): secoes extraidas para controle-fust/
  ChamadoForm.tsx (172: identificacao + status do controle + acoes
  criar/associar do chamado) e ChamadoResumo.tsx (62: resumo somente leitura
  do chamado vinculado + historico); ReadOnly compartilhado em
  controle-ui.tsx (16). Estado segue no store use-controle.ts.
- Movimentos verbatim; imports minimos por arquivo, props tipadas, sem any,
  sem logica de negocio na UI (regras permanecem em campos.ts/use-cases).
- Verificacao: typecheck/lint limpos (1 warning pre-existente), 300 testes +
  4 E2E verdes; detect-changes sem sobreposicao de simbolos indexados
  (risco nao HIGH/CRITICAL).


## Modularizacao do engine de conteudo (fase 2) - 2026-12-17

- outlook-content.ts (870 -> 184) vira orquestrador fino: scan (ordem exata
  FOLDER_OBSERVED -> detectCandidates -> DETECTED_CANDIDATES -> portao de
  escopo -> detectArrivals -> maybeAutoSweep), listener onMessage,
  bootstrap e registro de instancia.
- Movimento verbatim em 4 modulos coesos: instancia.ts (58: takeover,
  registro, CONTENT_BUILD, lock compartilhado de varredura), runtime.ts
  (119: adapter/observer, send/getStatus, contexto invalidado, scanOnce e
  gate de supressao de mutacoes), chegadas.ts (315: baseline persistido por
  pasta, escopo aprendido, cooldowns, fila de chegadas, detectArrivals,
  rowIdentity, openRow), varredura.ts (317: maybeAutoSweep, sweepFolder,
  sweepAllHistory, openRows, restauracao da leitura).
- Estado mutavel ficou no modulo dono (baseline/escopo em chegadas, flags de
  varredura em varredura), acessado por funcoes exportadas; runtime segue
  base sem ciclos de import (orquestrador registra o scan real via bindScan).
- Verificacao: typecheck/lint limpos (1 warning pre-existente), 300 testes
  + 4 E2E verdes; detect-changes risco HIGH (simbolos movidos, fluxos
  internos do engine; rede de seguranca completa executada).

## Compatibilidade do export SQL com o schema real — 2026-12-17

- Fonte da verdade: `docs/formulario_controle/estrutura_bd_projeto_fust/`
  (13 dumps reais). `src/export/mysql.ts` agora gera SQL fiel ao schema e na
  ordem das FK: `status_chamado` (seed do dominio oficial via INSERT IGNORE;
  a tabela vem vazia nos dumps e as FK de `chamados.status_codigo`,
  `historico_status_chamado.status_novo/status_anterior` exigem o codigo) ->
  `inep` (INSERT IGNORE) -> `chamados` -> `historico_status_chamado`.
- `chamados` ON DUPLICATE KEY UPDATE nao sobrescreve mais `status_codigo`
  (status e manual; chamado NORMALIZADO nao regride ao reimportar) e usa
  COALESCE para preservar `descricao_problema` existente.
- `historico_status_chamado`: 1o evento (status_anterior NULL) apenas na
  criacao (NOT EXISTS por id_chamado, tabela sem chave unica); e-mails
  ENCERRADO registram a transicao (status_anterior = status atual,
  status_novo = NORMALIZADO) ANTES do UPDATE.
- Validacao de colunas: INEP exatamente 8 digitos (`char(8)`), UF normalizada
  para 2 letras maiusculas (`char(2)` + CHECK), limites de escola 255 /
  municipio 150 e INC varchar(50). INEP invalido vira ignorado na visao
  estruturada.
- Verificacao: 307 testes unitarios + 4 E2E verdes; import real num banco
  descartavel no MySQL do Docker (status_chamado vazio) criou seed/inep/
  chamados/historicos (3 eventos) e a reimportacao manteve 2 chamados, 3
  historicos e status NORMALIZADO; detect-changes risco critical (mysql.ts
  alimenta todos os fluxos de exportacao; rede de seguranca completa).

## Export SQL: cadastro INEP pendente (erro id_inep cannot be null) — 2026-12-17

- Causa real: o `escolas.csv` oficial cobre apenas 17 UFs; no export de
  173 chamados, 100 INEPs (ES/RJ/SP/PR/SC/RS/CO) nao existiam em `inep` e os
  e-mails nao traziam escola/UF/municipio -> o subselect do INSERT de
  chamados retornava NULL e o import abortava em `Column 'id_inep' cannot be
  null` (linha 32).
- Correcao em `src/export/mysql.ts`: bloco 1b de cadastro PENDENTE via
  INSERT IGNORE para INEPs sem cadastro completo no e-mail, com UF derivada do
  prefixo IBGE do INEP (mapa validado contra a tabela oficial: prefixo -> UF
  unica) e textos explicitos de pendencia; se o INEP ja existir no cadastro
  oficial, a linha oficial e preservada (nunca sobrescreve).
- Verificacao: 31 testes no arquivo (total da suite + E2E); import real em
  banco descartavel no MySQL do Docker: INEP oficial preservado, INEP ausente
  virou cadastro pendente (33145865 -> RJ), 3 chamados + 3 historicos
  gravados, reimport idempotente.


## Controle FUST: listar somente chamados reais (sem placeholders do PAC) - 2026-12-18

- A importacao da Planilha PAC criou 170 chamados placeholder em chamados
  (169 PAC-CSV-<linha> + RITM6280420) apenas para cumprir pac.id_chamado;
  eles apareciam no topo da listagem do Controle FUST por created_at DESC.
- GET /chamados (api/server.mjs) passou a excluir esses placeholders
  (numero_chamado_vivo LIKE 'PAC-CSV-%' ou observacao com o marcador
  'Chamado placeholder criado pela importacao PAC%'), mantendo os 6.156
  chamados reais e a integridade dos 578 registros de pac.
- listarChamadosDoBanco (src/services/bd-api.ts) aplica o mesmo filtro sobre
  a resposta validada por Zod (protecao contra API desatualizada), com teste
  unitario cobrindo PAC-CSV-*, RITM6280420 e chamado real.
- Verificacao: testes unitarios + typecheck/lint + chamada real GET /chamados
  no container apos restart (6.156 linhas, sem placeholders).


## Controle FUST: listar somente chamados reais (sem placeholders do PAC) - 2026-12-18

- A importacao da Planilha PAC criou 170 chamados placeholder em chamados
  (169 PAC-CSV-<linha> + RITM6280420) apenas para cumprir pac.id_chamado;
  eles apareciam no topo da listagem do Controle FUST por created_at DESC.
- GET /chamados (api/server.mjs) passou a excluir esses placeholders
  (numero_chamado_vivo LIKE 'PAC-CSV-%' ou observacao com o marcador
  'Chamado placeholder criado pela importacao PAC%'), mantendo os 6.156
  chamados reais e a integridade dos 578 registros de pac.
- listarChamadosDoBanco (src/services/bd-api.ts) aplica o mesmo filtro sobre
  a resposta validada por Zod (protecao contra API desatualizada), com teste
  unitario cobrindo PAC-CSV-*, RITM6280420 e chamado real.
- Verificacao: testes unitarios + typecheck/lint + chamada real GET /chamados
  no container apos restart (6.156 linhas, sem placeholders).

## Modal "Detalhes do Registro" (Chamados + PAC) - 2026-12-18

- Especificacao: `docs/formulario_controle/modal.md`; componentes em
  `src/dashboard/controle-fust/detalhes-registro/` (`DetalhesRegistroModal`,
  `ChamadosTab`, `PACTab`, `campos` com `SectionHeader`/`DetailField`/
  `StatusBadge`, `modelo` com mapeamento e formatacao).
- Consulta somente leitura: cabecalho e rodape fixos, conteudo com rolagem
  interna, abas acessiveis (Chamados padrao + PAC; setas/Home/End; sem recriar
  o modal). Aba Chamados com os 13 campos (4 colunas; descricao do problema na
  linha completa) e aba PAC com os 23 campos na ordem do documento (5 colunas).
- Dados reais por props: `GET /chamados` agora faz JOIN de parceiros
  (responsavel/implantacao) e inclui RAT/pendencia/status Vivo/data acionamento
  + `pacs` do chamado (mais recente primeiro); schema Zod de `ChamadoBanco`
  estendido com `PacBancoSchema`. Sem PAC/RAT no local, campos exibem "—".
- Datas em DD/MM/AAAA sem deslocar o dia; CPF/CNPJ/CEP com mascara apenas na
  exibicao; RG preserva o original; valores do banco nao sao alterados.
- Entrada: clique/Enter/Espaco na linha da tabela do banco (nova coluna nao
  criada; tabela paginada/filtrada intacta) e botao no card do chamado local.
- Verificacao: typecheck limpo, lint sem erros (1 warning pre-existente em
  App.tsx), 329 testes verdes; i18n pt-BR/en; wiki 17 + PDF atualizados.