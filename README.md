# Outlook Email Extractor --- Especificação e Projeto

Este repositório contém a especificação funcional/técnica **e a implementação
inicial** de uma extensão de navegador para monitorar e extrair informações de
e-mails do Outlook Web, com processamento local.

## Documentos

- `docs/PROJECT.md` --- visão geral, objetivos, escopo e premissas.
- `docs/REQUIREMENTS.md` --- requisitos funcionais e não funcionais.
- `docs/ARCHITECTURE.md` --- arquitetura proposta, módulos e fluxo de execução.
- `docs/DATABASE.md` --- modelo de dados e persistência em IndexedDB.
- `docs/EXTRACTION.md` --- perfis, regras visuais, Regex, IA/ML e validação.
- `docs/SECURITY.md` --- segurança, privacidade e permissões.
- `docs/ROADMAP.md` --- fases incrementais de implementação e critérios de aceite.
- `docs/TASKS.md` --- backlog técnico e status da implementação.
- `docs/AGENTS.md` --- instruções para agentes de desenvolvimento.
- `docs/PROMPT.md` --- prompt inicial para iniciar o projeto com OpenCode ou outro agente.
- `docs/FEASIBILITY.md` --- relatório da prova de conceito e limitações comprovadas.
- `docs/USER_GUIDE.md` --- instalação, uso e solução de problemas.

## Wiki de uso

Guia navegável e detalhado, com exemplos práticos:
[`docs/wiki/index.md`](docs/wiki/index.md).

A wiki cobre instalação, primeiros passos, painel e popup, regras, perfis,
métodos de extração, revisão manual, auditoria, exportação/backup,
configurações, privacidade, limitações, solução de problemas, FAQ e glossário.

O build publica a wiki em `dist/wiki/` (páginas HTML navegáveis e os `.md`
brutos). Ela pode ser aberta pelo botão **Abrir wiki de uso** no popup ou no
painel, sem acessar a internet.

## Estrutura da implementação

```text
public/                 manifest MV3, _locales e ícones
src/content/            Outlook adapter, seletores e MutationObserver
src/background/         service worker e roteador de mensagens tipadas
src/core/               domínio, regras, status e casos de uso
src/extraction/         métodos visual, Regex, adaptador IA e validação
src/persistence/        IndexedDB, migrações e repositórios
src/audit/              eventos de auditoria sanitizados
src/notifications/      notificações e contador do ícone
src/export/ src/import/ JSON, CSV, XLSX e backup de configuração
src/ui/ src/popup/ src/dashboard/  interface React com Tailwind/shadcn-style
src/i18n/               dicionários pt-BR e en
tests/                  unit, integration, e2e e fixtures HTML sintéticas
```

O projeto vive na **raiz do repositório** (a sugestão de subpasta
`outlook-email-extractor/` em `ARCHITECTURE.md` foi adaptada: o repositório já
é o projeto). Os componentes de UI seguem o padrão shadcn/ui com Radix,
`cva`, `clsx` e `tailwind-merge`.

## Como desenvolver

```powershell
npm install
npm run check       # typecheck, lint, testes e build
npm run dev         # build em modo watch
npm run test:e2e    # Playwright (popup e painel)
npm run icons       # regenera os ícones PNG
```

Para carregar a extensão: `npm run build` e selecionar a pasta `dist/` em
`chrome://extensions` ou `edge://extensions` com o modo desenvolvedor ativo.
Detalhes em `docs/USER_GUIDE.md`.

## Estado da implementação

As fases 1 a 8 do `ROADMAP.md` estão implementadas em código, com 50 testes
unitários/de integração e 4 testes E2E executados com sucesso. A Fase 9
está parcial: revisão de permissões, CSP, XSS e documentação foram feitos;
acessibilidade, volume/quota e compatibilidade real Chrome/Edge seguem como
pendências registradas.

**Limitação fundamental:** a prova de conceito com uma conta Outlook Web
autenticada **não pôde ser executada** neste ambiente. Os seletores do adapter
foram validados somente com fixtures sintéticas. Antes de usar em produção,
siga o checklist de `docs/FEASIBILITY.md`. O monitoramento cobre apenas a pasta
aberta pelo usuário — inclusive com a aba minimizada/sem foco, via alarmes do
service worker — e nunca afirma varrer pastas não visitadas.

## Decisões registradas

- Nenhum modelo de IA/ML foi escolhido; o adaptador padrão é desabilitado e
  nenhum dado é enviado a serviço externo sem consentimento explícito.
- Host permissions são específicas do Outlook Web; sem `<all_urls>`.
- A identidade da mensagem usa ID exposto/atributo DOM documentado quando
  possível, com fingerprint marcado como `fallback` e risco de colisão.
- `originalBodyText` é imutável; a versão tratada é sempre derivada.
- Nenhuma mensagem é alterada, enviada, movida ou excluída no Outlook.
- A verificação com aba minimizada usa `chrome.alarms` para reescanear apenas a
  pasta aberta; não navega entre pastas nem depende do Microsoft Graph.

## Como utilizar a especificação

1. Leia `PROJECT.md`, `REQUIREMENTS.md` e `ARCHITECTURE.md`.
2. Faça o agente validar as premissas técnicas antes de implementar.
3. Execute as fases na ordem definida em `ROADMAP.md`.
4. Atualize `TASKS.md` e os documentos quando decisões forem alteradas.
5. Não implemente integrações externas de IA sem decisão explícita e
   consentimento do usuário.

## Decisões ainda abertas

A especificação mantém deliberadamente algumas decisões em aberto:

- Modelo e runtime de IA/ML.
- Estratégia exata de identificação estável da mensagem no DOM real.
- Seletores e mecanismos de compatibilidade do Outlook Web.
- Biblioteca final de internacionalização.
- Limites de armazenamento e estratégia de recuperação em caso de quota.
- Se e como haverá suporte futuro a Microsoft Graph.

Esses pontos devem ser validados por prova de conceito, não presumidos pelo
agente.
