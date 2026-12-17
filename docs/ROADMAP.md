# ROADMAP.md --- Fases de Desenvolvimento

## Estratégia

Desenvolver incrementalmente. Cada fase deve terminar com testes e
critérios de aceite atendidos antes de iniciar a próxima. A ordem pode
ser ajustada se uma prova de conceito revelar limitação técnica.

## Fase 0 --- Viabilidade técnica do Outlook DOM

### Entregas

-   Extensão mínima Manifest V3.
-   Content script no Outlook Web.
-   Detecção de navegação SPA e pasta atual.
-   Prova de conceito de leitura de lista e mensagem aberta.
-   Avaliação de ID de mensagem e deduplicação.
-   Fixtures sintéticas para testes.

### Critérios de aceite

-   Identificar de forma repetível mensagens visíveis.
-   Documentar quais metadados estão acessíveis.
-   Demonstrar limites de paginação/virtualização.
-   Confirmar que observers não são duplicados.
-   Não usar endpoints privados não documentados sem revisão.

**Gate:** se não for possível obter identidade confiável via DOM,
registrar a limitação e apresentar alternativas antes de avançar.

## Fase 1 --- Fundação da extensão

-   Configurar Vite, TypeScript estrito, React e Manifest V3.
-   Configurar popup e dashboard vazios.
-   Configurar comunicação tipada entre content script e service worker.
-   Configurar testes e lint/format.
-   Configurar CI local ou pipeline simples.

## Fase 2 --- Regras e monitoramento

-   Cadastro de e-mails e domínios.
-   Ativação/desativação de regras.
-   Seleção de pastas.
-   Precedência de regras.
-   Modos automático/confirmado.
-   Escopo novos/histórico acessível.
-   Detecção conforme navegação entre pastas.

## Fase 3 --- Captura e persistência

-   Metadados.
-   Corpo textual.
-   Original e tratado.
-   IndexedDB e migrações.
-   Deduplicação.
-   Status.
-   Recuperação de erros.

## Fase 4 --- Extração convencional

-   Perfis reutilizáveis.
-   Método visual.
-   Regex segura.
-   Orquestração.
-   Validação automática.
-   Teste de regras em amostras.

## Fase 5 --- Painel e popup

-   Dashboard.
-   Listagem, pesquisa e filtros.
-   Visualização de conteúdo.
-   Edição manual.
-   Reprocessamento.
-   Exclusão individual/em lote.
-   Popup e contador.

## Fase 6 --- Notificações e auditoria

-   Notificações do navegador.
-   Contador.
-   Atualização do painel.
-   Auditoria de operações.
-   Histórico por e-mail.

## Fase 7 --- Exportação e backup

-   JSON, CSV e XLSX.
-   Backup de configurações.
-   Importação com validação, versão e tratamento de conflitos.
-   Testes de round-trip.

## Fase 8 --- IA/ML

-   Benchmark de opções locais.
-   Avaliação de WebGPU/WASM e eventual runtime local.
-   Adaptador de modelo.
-   Saída estruturada e validação.
-   Proteção contra prompt injection.
-   Provedor externo somente como opção consentida e desabilitada por
    padrão.

## Fase 9 --- Segurança, acessibilidade e estabilização

-   Revisão de permissões.
-   Testes de segurança.
-   Acessibilidade.
-   Compatibilidade Chrome/Edge.
-   Testes de navegação SPA e atualizações de DOM.
-   Testes de quota, corrupção e recuperação.
-   Documentação de usuário.

## Critério de conclusão do MVP

Todas as funcionalidades incluídas em `REQUIREMENTS.md` devem estar
implementadas ou explicitamente marcadas como limitação aceita. Nenhuma
limitação técnica deve ser escondida do usuário.

## Auditoria de qualidade (2026-12-17) � corrigido e pend�ncias

### Corrigido nesta passada

- [ALTA] Leitura assistida extra�a com o scan SUPRIMIDO (janela de muta��es
  2 s > delay 1,5 s) � agora usa runScan(false) deliberado (openRows e
  restoreSelectedRow).
- [ALTA] Chegada com corpo que nunca carrega N�O marca mais baseline/
  aliases � vai para retry_pending (re-detectada no pr�ximo scan, respeitando
  o teto de tentativas); estado retry_pending propagado ao schema/background.
- [ALTA] Teto de tentativas (ARRIVAL_MAX_ATTEMPTS=3) agora � consultado via
  canEnqueue antes de enfileirar � identidade venenosa vira ignored (sem loop
  infinito limitado s� pelo cooldown).
- [MEDIO] send() propaga erro do background ({ok:false}) � fim do
  'monitoramento pausado' silencioso e enganoso.
- [MEDIO] API: compara��o de token em tempo constante (SHA-256 +
  timingSafeEqual), rate-limit em mem�ria (GET 60/min, POST 10/min), 409 sem
  vazamento do erro interno, dataVivo validado (yyyy-mm-dd), API_PORT com
  guarda, statusValido com WHERE pontual.
- [MEDIO] CSV: neutraliza��o de formula injection (=, +, -, @ no in�cio da
  c�lula) e BOM UTF-8 (Excel pt-BR).
- [MEDIO] bd-api: AbortSignal.timeout(10 s) nas tr�s chamadas.
- [MEDIO] exportMysql com try/catch e feedback na UI.
- [BAIXA] notice do deleteAllData corrigido ('Dados exclu�dos.');
  ensureBaseline redundante removido.

### Pend�ncias (documentadas � prioridade sugerida)

- [MEDIO] Testes da API (supertest + mock do pool): 401/400/upsert idempotente.
- [MEDIO] Feedback de UI no modal quando o POST ao banco falha (hoje s� log).
- [MEDIO] Pagina��o do GET /chamados (LIMIT/OFFSET) + usePagination na
  BancosChamadosView (cresce linear com o banco).
- [MEDIO] Testes de integra��o do orquestrador de chegadas (supress�o �
  delay, baseline prematuro, reentrada).
- [BAIXA] Poda dos Maps de cooldown/tentativas no fim de cada passada.
- [BAIXA] rowId (sweepAllHistory) ainda usa fallback fnv1a(texto) � reusar
  rowIdentity e descartar linha sem identidade.
- [BAIXA] A11y das tabelas (scope nos th, truncamento acess�vel).
- [BAIXA] Upgrade incremental de depend�ncias (Playwright 1.50?8.x, TS,
  React 19, ESLint 10) � Playwright primeiro (afeta Chrome atual).

