# Aba Controle FUST

A aba **Controle FUST** transforma os e-mails extraídos em **registros operacionais de
acompanhamento** das escolas do programa FUST. Ela não substitui a aba E-mail: cada
registro de controle fica **ligado ao e-mail de origem** (que permanece intocado) e pode
— ou não — ter um **chamado** operacional associado.

Três conceitos convivem e ficam sempre separados:

| Conceito | O que é | Onde vive |
|---|---|---|
| **E-mail** | A mensagem original extraída (título, recebimento, conteúdo) | Store `emails` — **somente leitura** para o Controle FUST |
| **Controle FUST** | O registro de acompanhamento de um e-mail | Store `controlesFust` |
| **Chamado** | O registro operacional (nº VIVO, INEP, escola, status) | Store `chamadosFust` |

A regra central: **abrir um e-mail nunca cria um chamado**. A criação do chamado é
sempre uma ação explícita sua, no modal.

## A lista de controles

A lista mostra somente três colunas, conforme a especificação:

- **Título** — `CHAMADO - INC…` (ex.: `CHAMADO - INC10723129`), o mesmo título do
  modal da aba E-mail para os perfis de chamado; sem INC, `INEP 24296317`; sem
  ambos, o assunto saneado. O e-mail original continua intocado — a derivação é
  só de exibição (decisão do responsável, 16/12/2026);
- **Recebido em** — data/hora de recebimento do e-mail;
- **Status** — o status manual do Controle FUST (badge colorido);
- **E-mails ignorados** (status `ignored`) **não aparecem na lista** — sem dados úteis
  para controle, seriam ruído (decisão do responsável, 15/12/2026).

Ferramentas da lista:

- **Pesquisa por título** (texto livre, como na aba E-mail);
- **Filtro por status do controle** (um dos valores do domínio, ou "todos");
- **Filtro por período de recebimento** (data inicial e/ou final);
- Filtros se **combinam** entre si; os filtros daqui são independentes dos filtros da aba E-mail;
- **Ordenação** clicando no cabeçalho da coluna (Título ou Recebido em), alternando crescente/decrescente;
- **Paginação** client-side com 10, 25, 50 ou 100 linhas por página (padrão: 25);
- Estados de carregamento, erro e **lista vazia** com orientação.

## Abrir um e-mail (criação automática do controle)

Ao **selecionar uma linha** da lista:

1. Se aquele e-mail ainda não tem controle, um é **criado automaticamente** com status
   **PENDENTE PREENCHIMENTO**.
2. Se já tem, o controle existente é **recarregado** — nada é duplicado. Clicar duas
   vezes, ou reabrir depois, devolve sempre o **mesmo** registro (garantia por índice
   único no banco local).

Esse primeiro clique **não cria chamado, não muda status do e-mail e não registra
evento** — abrir duas vezes não gera ruído de auditoria.

## O modal de controle

O modal abre em três seções. Campos vindos do **e-mail** aparecem como texto somente
leitura; campos que **você edita** aparecem como formulário.

### 1. Identificação

- **Título** e **Recebido em** — do e-mail original (somente leitura);
- **Nº CHAMADO VIVO** — pré-preenchido com o **INC** (nº do chamado VIVO), encontrado
  nos atributos extraídos, no assunto (`CHAMADO INC10723129`) ou no corpo; editável;
- **INEP** — pré-preenchido quando o extraído tem exatamente **8 dígitos** (atributos,
  assunto ou corpo — ex.: `INEP 24296317`); texto de
  **exatamente 8 caracteres** com hint visível; **zeros à esquerda
  são preservados** (`00012345`). O código é aceito como texto — não é convertido em
  número. Formatos com 7 ou 9 caracteres são rejeitados antes de gravar, com erro
  visível no campo;
- **ESCOLA**, **UF** (2 letras) e **MUNICÍPIO** — informados manualmente nesta fase
  (não há cadastro de escolas local; quando existir, serão preenchidos pelo INEP);
- **DATA VIVO** — seletor de data;
- **ESCOPO** — a **descrição da falha** extraída pelo perfil de extração — **o mesmo
  campo "Descrição da falha" do modal da aba E-mail** (gravado nas execuções).
  Nunca é o corpo completo do e-mail: se o perfil não tiver esse campo, o ESCOPO
  fica **vazio/manual** em vez de receber texto errado (decisão do responsável,
  16/12/2026). Editável.

### 2. Status do controle

- **Select manual** com os valores: `PENDENTE PREENCHIMENTO`, `EM ANDAMENTO`,
  `CONCLUÍDO`, `CANCELADO` (a interface mostra os rótulos traduzidos);
- Salva **na hora** que você escolhe — não há botão salvar nesta seção;
- Mudança para **o mesmo valor não registra evento** (o painel avisa: "status igual não
  gera evento");
- O status **nunca é inferido** automaticamente do chamado ou do preenchimento — é
  sempre sua decisão.

> A lista de status é **proposta não definitiva**: os quatro valores serão validados
> com o responsável pelo produto antes de serem considerados definitivos.

### 3. Chamado

Com o controle **sem chamado associado**:

- **Criar chamado** — grava o chamado com os dados do formulário (nº VIVO, INEP,
  escola, UF, município, DATA VIVO, ESCOPO) e o vincula ao controle. O chamado nasce
  com status **PENDENTE AGENDAMENTO** e o histórico inicial de status já registrado;
- **Associar existente** — informa o nº VIVO de um chamado já criado antes;
- **Nº duplicado** — se o nº VIVO já existe, o painel **não quebra**: mostra o aviso
  "chamado já existe" com botão **Associar** em um clique (a associação não reescreve
  os dados do chamado existente);
- **Alterações pendentes** — se você editar o formulário e tentar fechar o modal, o
  painel pede confirmação antes de descartar (Continuar editando / Descartar).

Com o controle **com chamado associado**:

- Os campos do formulário viram **resumo somente leitura** (edição de campos do chamado
  vem em uma fatia futura);
- **Histórico de status** do chamado aparece abaixo (status anterior → novo, com data).

## Detalhes do Registro (modal de consulta)

Cada chamado pode ser consultado por inteiro sem editar nada. No modo banco, **clique em
qualquer linha da tabela** (ou pressione Enter/Espaço com a linha focada); no fluxo local,
use o botão **Detalhes do Registro** no card do chamado vinculado.

- O modal abre centralizado na aba **Chamados** (13 campos: Nº do chamado, INEP, escola,
  data Vivo, RAT, status, observação, pendência, status Vivo, data de acionamento,
  parceiro responsável, parceiro de implantação e descrição do problema);
- A aba **PAC** mostra os 23 campos do PAC em cinco colunas (equipamento/defeito, dados de
  controle, código/prazo de postagem, remetente e destinatário), com rolagem interna;
- Datas são exibidas em **DD/MM/AAAA**; CPF/CNPJ/CEP recebem máscara apenas na exibição e o
  RG preserva a formatação original; campo sem informação aparece como **—** (nenhum dado
  é inventado);
- **Somente leitura**: Cancelar, Fechar, o X do cabeçalho e Esc encerram o modal sem
  salvar; as abas funcionam por clique ou teclado (setas, Home e End).

## Como os dados ficam guardados

Tudo é **local** (IndexedDB, mesmo banco da extensão — sem nuvem):

| Store | Conteúdo | Guarda |
|---|---|---|
| `controlesFust` | Um controle por e-mail (índice único por identidade do e-mail) | status manual, vínculo com chamado |
| `chamadosFust` | Um chamado por nº VIVO (índice único) | INEP (texto, 8), escola, UF, município, data, escopo, status |
| `historicoStatusChamado` | Cada mudança real de status do chamado | status anterior → novo, data |

Garantias:

- **Migration v3** do banco é aditiva: só cria os stores novos — nenhum dado existente
  (e-mails, regras, perfis, execuções) é alterado ou descartado;
- A criação do chamado grava **chamado + histórico inicial + vínculo com o controle em
  uma única transação** — uma falha no meio não deixa registro "pela metade";
- O **e-mail original e os dados extraídos são preservados integralmente** — o fluxo do
  Controle FUST nunca grava no store `emails`.

## Limitações conhecidas desta fase

- **RAT enviado, parceiros, visitas, AP e PAC** — seções de edição/captura local ainda não
  implementadas (fatias futuras); o modal Detalhes do Registro já exibe esses dados quando
  eles vêm do banco (RAT, parceiros e PAC). No fluxo local, os campos sem registro
  aparecem como "—";
- **Sem edição de campos** de um chamado já vinculado (somente o status do controle é
  editável a qualquer momento);
- **Sem autenticação** — não há usuário responsável registrado nos eventos (a extensão
  é local e mono-usuário);
- Os **filtros por parceiro e status do chamado** citados na especificação chegam
  junto com os parceiros.

## Integração com o banco MySQL (`projeto_fust`) — implementada

O banco **MySQL 8** roda em **Docker** (mesma rede do projeto) com uma **API HTTP local**
— a extensão não conecta direto ao MySQL (extensões não abrem sockets TCP).

### 1. Subir o banco + a API

```powershell
Copy-Item .env.example .env      # preencha MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD e API_TOKEN
docker compose up -d
```

- Serviço **`db`** (`mysql:8.0`, porta 3306): schema + carga do `inep`
  (100.000 escolas do CSV — o arquivo **não é versionado**; deixe-o em
  `docs/formulario_controle/escolas.csv` antes de subir);
- Serviço **`api`** (`node:20-alpine`, porta 3000): `GET /health`,
  `GET /chamados` (JOIN com o cadastro INEP e parceiros + PACs do chamado, mais recente
  primeiro), `POST /chamados` (upsert por
  INC). **Token obrigatório** (header `x-api-token`) e **SQL sempre
  parametrizado**; o status gravado é validado contra a própria tabela
  `status_chamado`.

### 2. Configurar o acesso na extensão

**Configurações → Acesso ao Banco de dados (API)**: Endereço (`http://localhost:3000`),
**Token** (o `API_TOKEN` do `.env`), botão **Testar conexão** e botão **Permitir acesso
ao endereço** (permissão do navegador, concedida uma vez por endereço).

### 3. A aba passa a exibir APENAS os dados do banco

Com a API configurada, o Controle FUST mostra a tabela do banco
(`chamados` + cadastro `inep`: Nº chamado, INEP, escola, data, status,
descrição da falha) — inclusive o status **NORMALIZADO** gravado pelos
e-mails de encerramento. Ficam **fora da listagem** os chamados placeholder
criados pela importação da Planilha PAC apenas para satisfazer a FK de `pac`
(`PAC-CSV-*` e o `RITM6280420` marcado com `Chamado placeholder criado pela
importação PAC` no campo `observacao`); eles continuam no banco para manter a
integridade dos registros PAC. A tabela também é paginada no cliente (10/25/50/100
linhas por página, padrão 25) e tem filtros combináveis de pesquisa por texto
(nº do chamado, INEP, escola, UF, município, descrição), status do chamado e
período de data do chamado, além de uma linha de filtros por coluna dentro do
cabeçalho da tabela (`thead`). Clicar em uma linha abre o modal **Detalhes do Registro**
(consulta somente leitura de Chamados + PAC). Sem API configurada, o fluxo local
(IndexedDB) continua.

### 4. Salvar grava no banco

Ao salvar um chamado no modal, a extensão também faz **`POST /chamados`**
(upsert por INC). Falha de rede/FK **não desfaz o registro local** — o erro
fica registrado e a aba refletirá o banco na próxima carga.

### 5. Exportação SQL (aba Exportação/Backup)

- **Chamados salvos** (`MySQL (.sql)`): script fiel ao schema real
  (`estrutura_bd_projeto_fust/`) e na ordem das FK (`status_chamado` → `inep`
  → `chamados` → `historico_status_chamado`): seed do domínio oficial de
  status com `INSERT IGNORE` (a tabela vem vazia nos dumps — sem ele as FK de
  `status_codigo`/`status_novo` falham), `INSERT IGNORE INTO inep` (INEP
  existente **nunca é alterado**; sem conflito com o cadastro oficial das
  100.000 escolas). Se o e-mail não traz escola/UF/município e o INEP **não
  está no cadastro oficial** (o CSV cobre só 17 UFs), entra uma linha
  **PENDENTE** (`ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)`, UF derivada do
  prefixo IBGE do INEP — p.ex. `33` → `RJ`) via `INSERT IGNORE`: o cadastro
  oficial, se existir, é preservado; se não, o chamado importa sem o erro
  `Column 'id_inep' cannot be null`. E **uma instrução por chamado** em
  `INSERT INTO chamados`
  (INEP fora do cadastro derruba só aquela instrução no import). Import
  **idempotente**: reimportar não duplica, **não sobrescreve `status_codigo`**
  (status é manual; chamado NORMALIZADO não regride) e preserva a
  `descricao_problema` existente quando o novo valor é NULL. O
  `historico_status_chamado` recebe o 1º evento (`status_anterior = NULL`)
  apenas na criação do chamado;
- **E-mails → SQL** (visão estruturada): cada e-mail é derivado com as
  mesmas regras do modal (INC/INEP/falha/escola do assunto); **Pronto** =
  INC + INEP válido (exatamente 8 dígitos — coluna `char(8)`; INEP fora disso
  é ignorado); e-mails com status `ignored` nem aparecem nem são exportados;
  e-mails **ENCERRADO/CANCELAMENTO** registram a transição no
  `historico_status_chamado` (`status_anterior = status atual`, `status_novo =
  NORMALIZADO`, idempotente) e geram `UPDATE chamados SET status_codigo =
  'NORMALIZADO', descricao_problema = <Motivo> WHERE numero_chamado_vivo = …`
  — sem Motivo, só o status (a falha original é preservada).

### 6. Títulos pela norma do perfil

Os títulos seguem a mesma norma da aba E-mails: perfil `chamados…` →
`CHAMADO - INC…`; perfil `cancelados/encerrados…` → `ENCERRADO - INC…`.

## Referência técnica

Para detalhes de implementação (arquivos, use-cases, decisões e pendências completas),
veja `docs/controle-fust.md` no repositório. Componentes principais:

- `src/dashboard/pages-controle-fust.tsx` — a aba orquestradora (com API configurada, exibe a visão do banco; sem, a lista local);
- `src/dashboard/pages/controle-fust/BancoChamadosView.tsx` — a tabela dos chamados do MySQL;
- `src/dashboard/controle-fust/controle-modal.tsx` — composição do modal (carregando/erro + form + resumo);
- `src/dashboard/controle-fust/ChamadoForm.tsx` / `ChamadoResumo.tsx` / `controle-ui.tsx` — seções do modal;
- `src/dashboard/controle-fust/detalhes-registro/` — modal **Detalhes do Registro** (`DetalhesRegistroModal.tsx`, `ChamadosTab.tsx`, `PACTab.tsx`, `campos.tsx`, `modelo.ts`: consulta somente leitura, abas acessíveis, formatação de datas/máscaras);
- `src/dashboard/controle-fust/use-controle.ts` — estado do modal (idempotência, dirty-state, guard de corrida; salvar grava no banco via POST);
- `src/controle-fust/types.ts` — domínio de status e registros;
- `src/controle-fust/repository-*.ts` / `use-cases.ts` — persistência e regras;
- `src/services/bd-api.ts` — cliente da API do banco (resposta validada com Zod);
- `api/server.mjs` + `docker-compose.yml` — a API HTTP e os serviços Docker (db + api);
- `src/export/mysql.ts` — geração dos scripts SQL (chamados e e-mails);
- `src/content/outlook-content.ts` — orquestrador do engine (scan + listener + bootstrap);
- `src/content/instancia.ts` / `runtime.ts` / `chegadas.ts` / `varredura.ts` — módulos do engine (instância, plumbing, chegadas com baseline/cooldowns, varredura);
- `src/persistence/migrations/index.ts` — migration v3 (`createV3`).
