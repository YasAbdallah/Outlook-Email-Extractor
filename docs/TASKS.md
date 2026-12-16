# TASKS.md --- Backlog e Status

Use `[ ]` pendente, `[/]` em andamento e `[x]` concluído. Atualize este
arquivo durante o desenvolvimento.

**Legenda:** itens marcados com **[POC real]** dependem de uma conta Outlook
Web autenticada. A implementação e os testes com fixtures sintéticas estão
prontos, mas a validação em produção permanece pendente --- veja
`FEASIBILITY.md`. Itens `[x]` sem essa marca foram implementados e testados.

## 0. Descoberta e prova de conceito

-   [x] Criar extensão mínima Manifest V3.
-   [/] Validar host permissions exatas do Outlook Web. **[POC real]** Hosts
    declarados: `outlook.office.com`, `outlook.office365.com`,
    `outlook.cloud.microsoft`, `outlook.live.com`.
-   [/] Identificar navegação SPA e pasta atual. **[POC real]** Observador
    compara a chave da pasta a cada mutação debounced.
-   [x] Detectar mensagens visíveis sem observers duplicados (fixtures).
-   [/] Verificar metadados disponíveis em lista e detalhe. **[POC real]**
-   [/] Verificar acesso ao corpo textual. **[POC real]**
-   [/] Investigar disponibilidade de ID estável da mensagem. **[POC real]**
-   [x] Documentar virtualização, paginação e conversas agrupadas
    (`FEASIBILITY.md`).
-   [x] Definir fallback de identidade e seus riscos.
-   [x] Registrar decisão técnica antes de implementar o monitoramento
    completo (`FEASIBILITY.md`).

## 1. Fundação

-   [x] Criar projeto Vite + TypeScript + React.
-   [x] Configurar Manifest V3 e build multi-entry. O content script é empacotado
    como **script clássico autossuficiente** (`vite.content.config.ts`, IIFE,
    `inlineDynamicImports`): content scripts do MV3 não suportam `import`.
-   [x] Configurar Tailwind e componentes padrão shadcn/ui (Radix + cva).
-   [x] Configurar Zustand e Zod.
-   [x] Configurar Vitest e Playwright.
-   [x] Criar popup e dashboard base.
-   [x] Criar mensageria tipada e validada com Zod.
-   [x] Criar pipeline de lint, typecheck e testes (`npm run check`).

## 2. Domínio e persistência

-   [x] Definir tipos e schemas Zod (fonte de verdade em `shared/schemas`).
-   [x] Criar IndexedDB e versão inicial (`idb`, schema v1).
-   [x] Criar repositórios (e-mails, regras, perfis, execuções, auditoria,
    configurações e pastas).
-   [x] Criar migrações versionadas.
-   [x] Criar stores de e-mails, regras, perfis, execuções, auditoria e
    configurações.
-   [/] Testar persistência após reinício do navegador. Testes usam
    `fake-indexeddb`; **[POC real]** pendente.
-   [x] Implementar tratamento de quota e falhas (`StorageError`, sem exclusão
    automática).

## 3. Monitoramento e regras

-   [x] Implementar Outlook adapter isolado por `DomReader`, com seletores
    alinhados ao OWA real (`.allowTextSelection`, `[role="main"]`,
    `message-header-*`, linhas `[role="option"]`, fallback por `aria-label`) e
    diagnóstico de varredura no painel.
-   [x] Implementar MutationObserver com debounce e singleton.
-   [x] Implementar detecção de rota/pasta, incluindo o novo Outlook
    (`outlook.cloud.microsoft`): item selecionado da barra lateral
    (`[role="treeitem"]`), fallback para ID opaco da URL, normalização de
    `folderKeys` nas regras e sanitização do nome exibido (glifos de ícone
    Fluent/PUA, zero-width e controles removidos).
-   [x] Implementar seleção de pastas e estado de pastas observadas.
-   [x] Restringir a varredura completa (leitura assistida) a pastas cobertas por
    regras ativas (`SWEEP_CHECK`: folderKeys vazio = todas as pastas).
-   [x] Implementar regras por e-mail e domínio.
-   [x] Definir precedência de regras (exato > domínio > prioridade > ordem
    determinística, com auditoria de ambiguidade).
-   [x] Implementar modo automático.
-   [x] Implementar modo confirmação.
-   [x] Implementar escopo de novos e histórico acessível.
-   [x] Implementar reconciliação após navegação e reload (recuperação de
    registros `processing`).
-   [x] Implementar verificação em segundo plano com `chrome.alarms`: revarredura
    da pasta aberta a cada 30 s com aba minimizada/sem foco, sem navegar entre
    pastas e sem novas permissões de aba.
-   [x] Implementar re-injeção automática do content script (`chrome.scripting`)
    nas abas do Outlook abertas após recarga da extensão, com takeover de
    instâncias antigas (build marker + `__oee_instance__`).

## 4. Captura e deduplicação

-   [x] Capturar metadados disponíveis.
-   [x] Capturar corpo textual.
-   [x] Capturar a data de recebimento do novo Outlook
    (`SentReceivedSavedTime`, parse dd/mm/aaaa com hora, sem confundir com o
    assunto) e incluir o campo "Data de recebimento" (dd/mm/aaaa) em toda
    execução.
-   [x] Implementar leitura assistida (auto-open) opcional: abre mensagens da
    pasta aberta para extrair o corpo sem ação manual, com limites por varredura
    e aviso de marcação como lida pelo próprio Outlook. Clique robusto
    (mousedown+mouseup+click+Enter), log por linha, relatório `sweep-completed`
    na auditoria e status no Diagnóstico; marcação de linhas por build.
-   [x] Gerar versão tratada sem alterar original.
-   [x] Corpo tratado corta antes da assinatura do remetente (marcadores
    pt-BR/en, delimitador `--`, rodapés automáticos e citação de resposta;
    proteções contra corte total).
-   [x] Implementar identidade forte e fallback.
-   [x] Implementar deduplicação com verificação de colisão.
-   [x] Implementar status e transições válidas.
-   [x] Implementar recuperação de processamento interrompido.

## 5. Extração

-   [x] Criar contratos de extractor.
-   [x] Implementar extração visual.
-   [x] Implementar Regex com limites e testes anti-ReDoS.
-   [x] Implementar botão "Testar padrões na amostra" no editor de perfil
    (Regex/Visual contra texto real, mesma ordem e barreiras da extração).
-   [x] Criar perfis reutilizáveis (CRUD + duplicação).
-   [x] Implementar orquestrador e fallback.
-   [x] Implementar validação por campo.
-   [x] Implementar revisão e correção manual com restauração.
-   [x] Criar interface de adaptador IA/ML sem escolher modelo (desabilitada
    por padrão e com instrução fixa contra prompt injection).
-   [ ] Fazer benchmark de opções locais antes da integração concreta:
    depende de aprovação explícita (decisão em aberto).

## 6. Interface

-   [x] Criar dashboard e indicadores.
-   [x] Criar cartão de diagnóstico (monitoramento, regras/perfis, detecções e
    aviso de `no-candidates-detected`).
-   [x] Criar listagem de e-mails.
-   [x] Criar pesquisa e filtros.
-   [x] Seleção múltipla: checkbox no cabeçalho (indeterminado em seleção
    parcial) + botão "Selecionar todos (N)/Limpar seleção" respeitando os
    filtros, e checkbox estilizado por linha.
-   [x] Filtro por período de recebimento (de/até), limpar filtros e ordenação
    pelos cabeçalhos da tabela (título extraído, remetente, pasta, recebido em,
    status) com lógica isolada e testada (`email-filters.ts`).
-   [x] Criar detalhe de e-mail (original/tratado + auditoria) em modal
    flutuante largo sobre a listagem.
-   [x] Criar editor de campos extraídos.
-   [x] Criar CRUD de regras.
-   [x] Criar CRUD de perfis.
-   [x] Criar histórico/auditoria.
-   [x] Criar popup.
-   [x] Implementar tema claro/escuro.
-   [x] Redesenho visual dark premium (Linear-style): paleta grafite com acento
    teal/esmeralda, shell com sidebar de vidro e header fixo, componentes
    refinados (badges com dot, status colorido, inputs, modais 2xl), dashboard
    com cartões de ícone e barras por status, popup com métricas em grid,
    densidade arejada.
-   [x] Implementar i18n com pt-BR padrão e dicionário `en`.

## 7. Notificações, exportação e backup

-   [x] Implementar notificações configuráveis.
-   [x] Implementar contador no ícone.
-   [x] Implementar atualização ao vivo do painel/popup (recarga a cada 10 s e
    ao voltar o foco, sem F5).
-   [x] Corrigir detecção de chegada: linhas sempre varridas (sem corpo alheio),
    fingerprint por metadados (linha == mensagem aberta), mesclagem de corpo em
    registro conhecido e observador de chegada por conversa (baseline + delta)
    abrindo só a linha nova quando Leitura assistida está ativa. Baseline
    **persistido por pasta** (cursorHint de folderStates): sobrevive ao
    desligamento do computador; chegadas do período desligado são extraídas no
    1º scan do dia.
-   [x] Implementar atualização do painel.
-   [x] Exportar JSON.
-   [x] Exportar CSV.
-   [x] Exportação personalizada: usuário escolhe as colunas (campos extraídos +
    metadados) para CSV/XLSX/JSON, uma linha por e-mail com a última execução.
-   [x] Exportar XLSX.
-   [x] Exportar backup de configurações.
-   [x] Importar backup com validação, versão e conflitos.
-   [x] Testar exportação/importação round-trip.

## 8. Qualidade e segurança

-   [x] Implementar filtro anti-duplicado por valor extraído (INC/INEP) durante a
    extração e contador ao vivo de extrações da execução no popup.
-   [x] Testes unitários e de integração (60 testes executados, incluindo
    alarmes, revarredura, manifesto, diagnóstico de varredura/estrutura,
    duplicados por INC e ausência de candidatos).
-   [/] Testes E2E Chrome e Edge: Playwright/Chromium executado (4 testes,
    incluindo a wiki e a opção de verificação em segundo plano); Edge
    **[POC real]**.
-   [x] Testes com fixtures de DOM.
-   [x] Testes de XSS e conteúdo malicioso (adapter, CSV/XLSX e auditoria).
-   [x] Revisar permissões e CSP.
-   [x] Verificar dependências e lockfile (`package-lock.json`). Zod atualizado
    para 4.6.7 após aviso de severidade alta; `npm audit --omit=dev` reporta
    0 vulnerabilidades.
-   [ ] Testar acessibilidade com leitor de tela e navegação por teclado.
-   [ ] Testar volume de dados e quota em navegador real.
-   [x] Documentar limitações conhecidas (`FEASIBILITY.md`).
-   [x] Preparar guia de instalação e uso (`USER_GUIDE.md`) e wiki navegável
    (`docs/wiki/`), publicada em `dist/wiki/` e acessível pelo popup/painel.

## 9. Controle FUST — banco de dados

-   [x] Instanciar o banco `projeto_fust` em Docker (`mysql:8.0`): schema de
    `02_schema_projeto_fust.sql` (cópia com patch mínimo de 3 FKs, erro 3823
    do MySQL 8.0, ver `controle-fust-banco.md`) e carga da tabela `inep` a
    partir de `escolas.csv` (100.000 escolas, apenas nas colunas existentes
    da tabela). Instruções em `controle-fust-banco.md`.

## Comandos executados na implementação

-   `npm install --no-audit --no-fund` --- dependências instaladas e lockfile gerado.
-   `npm run check` --- typecheck, lint, 42 testes e build: **sucesso**.
-   `npx playwright test` --- 4 testes E2E (popup, painel, configuração e wiki): **sucesso**.
-   `npm audit --omit=dev --audit-level=high` --- 0 vulnerabilidades.
-   `node scripts/generate-icons.mjs` --- ícones PNG 16/32/48/128 gerados.

## Exporta��o para MySQL (Controle FUST ? projeto_fust) � 2026-12-16

- Novo bot�o 'MySQL (.sql)' no container 'Exporta��o personalizada (dados extra�dos)'
  (aba Exporta��o/Backup). Gera script fiel ao schema docs/formulario_controle/
  02_schema_projeto_fust.sql: INSERT em 'inep' (cadastro, deduplicado) antes de
  'chamados', id_inep via subselect, ON DUPLICATE KEY UPDATE nas chaves �nicas
  (import idempotente), escapamento SQL (aspas/backslash), data_vivo = data ISO,
  descricao_problema = descri��o da falha.
- Chamado sem cadastro INEP completo (colunas NOT NULL + CHECK uf) � ignorado e
  contado � nunca gera INSERT inv�lido. inep.endereco vai '' (n�o capturado;
  complementar no banco). Nenhum dado sai da m�quina (arquivo .sql local).
- Arquivos: src/export/mysql.ts (puro) � tests/unit/export-mysql.test.ts �
  repository-chamado.ts listarTodos() � pages.tsx (bot�o) � i18n/messages.ts.
- Verifica��o: 279 testes unit�rios + 4 E2E verdes (npm run check + playwright).


## E-mails ? MySQL + vis�o estruturada � 2026-12-16

- Novo card 'E-mails ? MySQL (projeto_fust)' na aba Exporta��o/Backup: TABELA com
  a vis�o estruturada (t�tulo CHAMADO - INC, INEP, escola, recebido em, descri��o
  da falha, situa��o Pronto/Incompleto + campos faltantes) e bot�o 'Exportar
  e-mails para SQL'.
- Mapeamento com as MESMAS regras de extra��o (campos.ts): INC/INEP/falha de
  assunto/corpo/atributos; escola do assunto (entre 'INEP <c�digo> -' e '- ID');
  UF/munic�pio s� de atributos do perfil (n�o constam no e-mail).
- emailsToMysqlDump = chamadosToMysqlDump das linhas mapeadas (dump id�ntico e
  testado). E-mail sem INC n�o � chamado: ignorado e contado.
- Arquivos: campos.ts (valorEscola/valorUf/valorMunicipio) � export/mysql.ts
  (emailParaLinhaChamado, emailsToMysqlDump, estruturaExportacaoMysql) �
  pages.tsx � i18n/messages.ts � tests/export-mysql.test.ts.
- .env adicionado ao .gitignore (segredos nunca no reposit�rio � AGENTS.md).
- Verifica��o: 286 testes unit�rios + 4 E2E verdes.


## Lapidacao da exportacao E-mails ? SQL � 2026-12-16

- inep via INSERT IGNORE: se o INEP ja existe no cadastro oficial da tabela
  (carga do CSV de escolas), a linha e PULADA � sem conflito, sem duplicidade e
  sem alterar dados oficiais (o ON DUPLICATE KEY UPDATE anterior sobrescreveria
  o cadastro oficial com valores inferidos do assunto).
- E-mails com status 'ignored' NEM aparecem na visao estruturada NEM sao
  exportados (decisao do responsavel).
- Verificacao: 287 testes unitarios + 4 E2E verdes.


## Lista inclui todos os concluidos � 2026-12-16

- Dump inclui TODOS os e-mails com INC + INEP (escola/uf/municipio nao sao
  exigidos do e-mail � valem do cadastro oficial da tabela inep, carga do CSV).
- Uma instrucao SQL por chamado: INEP fora do cadastro oficial derruba so a
  instrucao daquele chamado no import (o lote abortava o script inteiro).
- Visao estruturada: 'Pronto' = INC + INEP presentes; sem INC/INEP nao e chamado
  do schema (ignorado e contado).
- Verificacao: 288 testes unitarios + 4 E2E verdes.


## ENCERRADO na visao estruturada � 2026-12-16

- Titulo da visao estruturada segue a MESMA norma da aba E-mails (buildEmailTitle
  pelo nome do perfil): canceladosFustVivo ? 'ENCERRADO - INC�' (antes tudo
  aparecia como 'CHAMADO - INC�' e o usuario nao reconhecia os encerrados).
- E-mails ENCERRADO/CANCELAMENTO ficam FORA do SQL: um cancelamento nao
  sobrescreve o chamado aberto (status/descricao viriam errados). Contados �
  parte ('mysqlEncerrados') e anotados no rodape do script. Regra de status no
  banco para cancelamentos: EM ABERTO (decisao do responsavel).
- Verificacao: 289 testes unitarios + 4 E2E verdes.


## ENCERRADO ? UPDATE com status NORMALIZADO e Motivo � 2026-12-16

- E-mails ENCERRADO/CANCELAMENTO geram UPDATE no chamado EXISTENTE (por
  numero_chamado_vivo): status_codigo = 'NORMALIZADO' e descricao_problema =
  o Motivo do e-mail (decisao do responsavel).
- valorMotivo (campos.ts): atributo do perfil com chave 'motivo'; senao a
  secao rotulada 'Motivo: �' no corpo (mesma tecnica da descricao de falha).
- Sem Motivo: UPDATE muda SO o status � a falha original e preservada.
- Sem INC: ignorado (nao ha chamado a atualizar). Visao: pronto = INC; INEP
  nao e exigido para UPDATE; coluna descricao da falha mostra o Motivo.
- Verificacao: 291 testes unitarios + 4 E2E verdes.


## API do banco + Controle FUST lendo do BD � 2026-12-16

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


## Correcao do acesso ao banco (container) � 2026-12-16

- .env sem API_TOKEN (criado antes do campo existir): linha anexada;
- container api nao existia (compose antigo so com db): docker compose up -d;
- MySQL 8 / caching_sha2_password exigia a chave RSA: allowPublicKeyRetrieval
  true no pool mysql2 (conexao interna do compose, sem trafego externo);
- Verificado no container real: GET /chamados -> 200 com token; 401 sem.

