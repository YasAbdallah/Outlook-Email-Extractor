# Outlook Email Extractor

Extensão de navegador (Chrome/Edge, Manifest V3) para **monitorar e extrair
dados de e-mails do Outlook Web** com processamento 100% local. Define regras
de captura (remetente/domínio + pastas + padrão de assunto), perfis de
extração (visual/regex), revisa os dados no painel, controla chamados no
**Controle FUST** e exporta (JSON/CSV/XLSX **e SQL** para o banco
`projeto_fust`) — tudo salvo em IndexedDB, sem servidores externos.

> **Local-first:** e-mails, perfis, regras e tokens ficam no seu navegador.
> A extensão nunca envia, responde, move ou exclui mensagens na sua conta.
> A API do banco roda no **seu próprio Docker**, na sua rede.

---

## Funcionalidades

- **Regras de monitoramento** — por endereço exato ou domínio, com quantas
  pastas quiser (editor de chips) e **múltiplos perfis por regra** (uma
  extração por perfil, no mesmo registro). Escopo temporal: `Somente futuras`
  ou `Histórico acessível`.
- **Perfis de extração** — campos com métodos visuais (rótulos, marcadores) e
  regex, validação por tipo/enum/padrão e fallback. O **rótulo nunca entra no
  valor** extraído. Padrão do assunto (regex) direciona **qual perfil
  executa** (ex.: `^MANUTENÇÃO - SPREAD` vs `^CANCELAMENTO DE VISITA TÉCNICA`).
- **Título padronizado na lista** — molde por perfil
  (`CHAMADO - {incidente}`) ou norma automática pelo nome do perfil:
  `chamadosFustVivo` → `CHAMADO - INC10657587`,
  `canceladosFustVivo` → `ENCERRADO - INC10657588`.
- **Motor de chegadas** — e-mails novos na pasta coberta são detectados por
  **baseline persistido** (com cooldown de reabertura e fila serializada) e
  extraídos automaticamente, sem loops e sem reabrir mensagens antigas.
- **Painel completo** — lista com filtros (busca/status/pasta/período),
  paginação (10–100 itens), cores por filtro, revisão manual com validação
  (preencher os faltantes de um registro em erro o conclui automaticamente),
  execução de extração com containers excludentes e selo de reprocessamento.
- **Controle FUST** — aba dedicada com o ciclo dos chamados: detecção do INC/
  INEP/escola/descrição da falha a partir do e-mail, formulário com validação
  (INEP de 8 dígitos), histórico de status e integração com o **banco MySQL**.
- **Banco de dados MySQL (`projeto_fust`)** — Docker (banco + API HTTP) com
  **API autenticada por token**: a aba lê os dados do banco e o salvar grava
  nele. Detalhes em [Controle FUST](docs/wiki/17-controle-fust.md) e
  [`docs/controle-fust-banco.md`](docs/controle-fust-banco.md).
- **Exportações** — JSON/CSV/XLSX da estrutura completa ou personalizada
  (colunas à escolha), backup/importação de configuração e **scripts SQL
  idempotentes** para o banco (chamados salvos e e-mails estruturados, com
  visão prévia do que será exportado).
- **Deduplicação por valor extraído** (INC/INEP) — encaminhamentos/respostas
  com o mesmo código não geram registros duplicados.
- **Auditoria local sanitizada** — eventos de detecção, extração, edição,
  exclusão e varredura, sem corpos de e-mail.
- **Varredura** — botão *Varrer pasta aberta agora* no popup, com botão
  **Parar varredura**; leitura assistida silenciosa (restaura a mensagem que
  você estava lendo ao final).

### Varredura em massa via Microsoft Graph (opcional)

Com o Graph conectado (OAuth com consentimento próprio), o botão de varredura
baixa a **pasta inteira em lote** — lista + corpos, páginas de 50 mensagens —
**sem abrir nada e sem marcar como lida**. O escopo temporal das regras vale:
`Histórico acessível` = acervo completo; `Somente futuras` = apenas não lidas.
Sem o Graph, a extensão cai automaticamente para a varredura por DOM.
**Custo: nenhum** — a API oficial lê a sua própria caixa; tokens ficam só no
IndexedDB local. Passo a passo do cadastro do app no Azure:
[`docs/wiki/10-configuracoes.md`](docs/wiki/10-configuracoes.md).

---

## Instalação

Requisitos: Node.js 20+ e Chrome/Edge baseados em Chromium.

```powershell
npm install
npm run build
```

1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative o **Modo desenvolvedor**.
3. **Carregar descompactada** → selecione a pasta `dist/`.
4. Fixe o ícone, abra o popup e siga a wiki (botão **Abrir wiki de uso**).

### Banco de dados (opcional — Controle FUST)

```powershell
Copy-Item .env.example .env    # preencha MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD e API_TOKEN
# coloque escolas.csv em docs/formulario_controle/ (não versionado, ~20 MB)
docker compose up -d           # sobe db (MySQL 8) + api (HTTP :3000)
```

Na extensão: **Configurações → Acesso ao Banco de dados (API)** → endereço
`http://localhost:3000`, o `API_TOKEN` do `.env`, **Testar conexão** e
**Permitir acesso ao endereço** (permissão do navegador, uma vez).

---

## Uso rápido

1. **Configurações** → ative **Leitura assistida** (e, opcionalmente, o
   **Microsoft Graph** com seu App ID do Azure — e a **API do banco**).
2. **Perfis** → crie o perfil de extração (campos, regex, padrão do assunto,
   molde do título).
3. **Regras** → remetente/domínio + pastas + perfis.
4. Abra a pasta no Outlook Web → **Varrer pasta aberta agora** no popup
   (a primeira visita a uma pasta coberta também é varrida sozinha; chegadas
   novas são detectadas e extraídas sozinhas).
5. **E-mails** → revise, corrija campos faltantes.
6. **Controle FUST** → abra um e-mail, confira os campos preenchidos
   (`CHAMADO - INC…`, INEP, escola, descrição da falha) e salve.
7. **Exportação/Backup** → JSON/CSV/XLSX, **MySQL (.sql)** dos chamados ou
   **Exportar e-mails para SQL** (com visão estruturada prévia).

---

## Arquitetura (resumo)

Painel **componentizado** (`src/dashboard/pages/` — uma página por arquivo,
componentes e hook de paginação compartilhados) e **engine de conteúdo
modular** (`src/content/` — `instancia`, `runtime`, `chegadas`, `varredura`).
O detalhamento vivo está em [`ARCHITECTURE.md`](ARCHITECTURE.md) e na wiki.

```text
public/                 manifest MV3, _locales e ícones
src/content/            engine: instancia, runtime, chegadas (baseline/cooldowns),
                        varredura, adapter do Outlook, seletores e observador de DOM
src/background/         service worker, roteador de mensagens, varreduras e rescan
src/core/               regras (matcher), casos de uso (detecção, extração, revisão)
src/extraction/         métodos visual/regex/IA, validação e orquestrador
src/graph/              Microsoft Graph: OAuth PKCE, cliente e varredura em massa
src/persistence/        IndexedDB (migrações) e repositórios
src/controle-fust/      domínio do Controle FUST (status, regras, repositórios)
src/dashboard/          painel React componentizado (pages/, hooks/, controle-fust/)
src/api (raiz: api/)    API HTTP do banco projeto_fust (express + mysql2, Docker)
src/audit/              auditoria sanitizada
src/export/ src/import/ JSON, CSV, XLSX, SQL e backup de configuração
src/ui/ src/popup/      React + Tailwind (estilo Linear)
src/i18n/               pt-BR e en
tests/                  unit, integration, e2e e fixtures HTML sintéticas
docs/                   especificação, wiki de uso (19 páginas) e guias
```

## Desenvolvimento

```powershell
npm run check      # typecheck + lint + testes + build (inclui wiki)
npm test           # testes unitários e de integração (Vitest)
npm run test:e2e   # Playwright (popup e painel)
npm run dev        # build em modo watch
npm run build:wiki # regenera dist/wiki/
```

- **300 testes** (unitários + integração, 30 arquivos) e **4 E2E** passando.
- Lint/typecheck estritos (TypeScript strict, sem `any`); dados externos
  validados com Zod.

---

## Documentação

- **Wiki de uso** (19 páginas, publicada em `dist/wiki/`):
  [`docs/wiki/index.md`](docs/wiki/index.md) — instalação, primeiros passos,
  regras, perfis, extração, e-mails e revisão, auditoria, exportação/backup,
  configurações (incl. **API do banco**), privacidade, limitações, solução de
  problemas, FAQ, glossário, verificação em segundo plano e
  **[Controle FUST](docs/wiki/17-controle-fust.md)**.
- Especificação e engenharia: `docs/PROJECT.md`, `docs/REQUIREMENTS.md`,
  `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/EXTRACTION.md`,
  `docs/SECURITY.md`, `docs/ROADMAP.md`, `docs/TASKS.md`,
  `docs/FEASIBILITY.md`, `docs/controle-fust.md`,
  `docs/controle-fust-banco.md` (Docker/MySQL) e
  `docs/relatorio-varredura-e-extracao.md` (relatório do motor).

---

## Limitações conhecidas

- A leitura por **DOM** cobre a pasta **aberta** no Outlook Web (funciona com
  a aba minimizada, via alarmes do service worker); não varre pastas não
  visitadas. A varredura por DOM **abre** mensagens — o Outlook as marca como
  lidas (comportamento do Outlook; a varredura via **Graph** não tem esse
  efeito).
- **Escola/UF/município** dos chamados valem do **cadastro oficial** da tabela
  `inep` (carga do CSV de escolas); se o INEP não estiver no cadastro, a
  instrução daquele chamado falha no import (as demais seguem).
- Os seletores do adapter são validados com fixtures sintéticas; o checklist
  real está em `docs/FEASIBILITY.md`.
- Nenhum modelo de IA/ML é enviado por padrão: o adaptador de IA está
  desativado até benchmark, aprovação e consentimento explícitos.
- A API do banco é **local/LAN** com token simples — expô-la na internet
  exige as duras duras de sempre (TLS, rate-limit, rotação de token).

---

## Segurança e privacidade

- Processamento **100% local**: nada de e-mails em serviços de terceiros;
  a única rede falada é a do próprio Outlook (e o seu banco, se habilitado).
- Tokens (Graph e API) ficam no navegador/`.env` — **nunca** no repositório
  (`.env` é gitignored; `api/` fora do lint e do build da extensão).
- Auditoria sanitizada: nenhum corpo de e-mail nos eventos.

## Licença

Uso pessoal/interno. Todos os direitos reservados ao autor.
