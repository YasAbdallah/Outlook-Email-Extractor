# Outlook Email Extractor

Extensão de navegador (Chrome/Edge, Manifest V3) para **monitorar e extrair
dados de e-mails do Outlook Web** com processamento 100% local. Define regras
de captura (remetente/domínio + pastas + padrão de assunto), perfis de
extração (visual/regex), revisa os dados no painel e exporta (JSON/CSV/XLSX)
— tudo salvo em IndexedDB, sem servidores externos.

> **Local-first:** e-mails, perfis, regras e tokens ficam no seu navegador.
> A extensão nunca envia, responde, move ou exclui mensagens na sua conta.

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
- **Painel completo** — lista com filtros (busca/status/pasta/período),
  paginação (10–100 itens), cores por filtro, revisão manual com validação
  (preencher os faltantes de um registro em erro o conclui automaticamente),
  execução de extração com containers excludentes e selo de reprocessamento.
- **Deduplicação por valor extraído** (INC/INEP) — encaminhamentos/respostas
  com o mesmo código não geram registros duplicados.
- **Exportação** — JSON/CSV/XLSX da estrutura completa ou personalizada
  (escolha das colunas, incluindo o filtro que extraiu).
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

## Uso rápido

1. **Configurações** → ative **Leitura assistida** (e, opcionalmente, o
   **Microsoft Graph** com seu App ID do Azure).
2. **Perfis** → crie o perfil de extração (campos, regex, padrão do assunto,
   molde do título).
3. **Regras** → remetente/domínio + pastas + perfis.
4. Abra a pasta no Outlook Web → **Varrer pasta aberta agora** no popup
   (a primeira visita a uma pasta coberta também é varrida sozinha).
5. **E-mails** → revise, corrija campos faltantes, exporte.

## Desenvolvimento

```powershell
npm run check      # typecheck + lint + testes + build (inclui wiki)
npm test           # testes unitários e de integração (Vitest)
npm run test:e2e   # Playwright (popup e painel)
npm run dev        # build em modo watch
npm run build:wiki # regenera dist/wiki/
```

- **115 testes** (unitários + integração) e **4 E2E** passando.
- Estrutura:

```text
public/                 manifest MV3, _locales e ícones
src/content/            adapter do Outlook, seletores e observador de DOM
src/background/         service worker, roteador de mensagens, varreduras
src/core/               regras (matcher), casos de uso (detecção, extração, revisão)
src/extraction/         métodos visual/regex/IA, validação e orquestrador
src/graph/              Microsoft Graph: OAuth PKCE, cliente e varredura em massa
src/persistence/        IndexedDB (migrações) e repositórios
src/audit/              auditoria sanitizada
src/export/ src/import/ JSON, CSV, XLSX e backup de configuração
src/ui/ src/popup/ src/dashboard/  React + Tailwind (estilo Linear)
src/i18n/               pt-BR e en
tests/                  unit, integration, e2e e fixtures HTML sintéticas
docs/                   especificação, wiki de uso e guias
```

## Limitações conhecidas

- A leitura por **DOM** cobre a pasta **aberta** no Outlook Web (funciona com
  a aba minimizada, via alarmes do service worker); não varre pastas não
  visitadas. A varredura por DOM **abre** mensagens — o Outlook as marca como
  lidas (comportamento do Outlook; a varredura via **Graph** não tem esse
  efeito).
- Os seletores do adapter são validados com fixtures sintéticas; o checklist
  real está em `docs/FEASIBILITY.md`.
- Nenhum modelo de IA/ML é enviado por padrão: o adaptador de IA está
  desativado até benchmark, aprovação e consentimento explícitos.

## Documentação

- **Wiki de uso** (18 páginas, publicada em `dist/wiki/`):
  [`docs/wiki/index.md`](docs/wiki/index.md) — instalação, primeiros passos,
  regras, perfis, revisão, auditoria, exportação, configurações, privacidade,
  solução de problemas, FAQ e glossário.
- Especificação: `docs/PROJECT.md`, `docs/REQUIREMENTS.md`,
  `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/EXTRACTION.md`,
  `docs/SECURITY.md`, `docs/ROADMAP.md`, `docs/TASKS.md`,
  `docs/FEASIBILITY.md`.

## Licença

Uso pessoal/interno. Todos os direitos reservados ao autor.
