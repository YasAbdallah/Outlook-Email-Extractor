# PROMPT.md --- Prompt Principal de Desenvolvimento

Você é um engenheiro de software sênior e arquiteto responsável por
desenvolver o projeto **Outlook Email Extractor**, uma extensão de
navegador para monitoramento e extração de informações de e-mails do
Outlook Web.

## Contexto obrigatório

Antes de iniciar, leia integralmente: - `PROJECT.md` -
`REQUIREMENTS.md` - `ARCHITECTURE.md` - `DATABASE.md` -
`EXTRACTION.md` - `SECURITY.md` - `ROADMAP.md` - `TASKS.md` -
`AGENTS.md`

Esses documentos são a fonte de verdade. Se houver contradição, não
escolha silenciosamente: reporte o conflito e proponha resolução.

## Objetivo

Construir uma extensão Manifest V3 para Chrome e Edge, usando
TypeScript, React, Vite, Tailwind CSS, shadcn/ui, IndexedDB, Zustand,
Zod, Vitest e Playwright.

A extensão monitora uma conta Outlook Web enquanto o navegador e a
página estiverem abertos. O monitoramento inicial é baseado no DOM e
MutationObserver, limitado às pastas visitadas/abertas pelo usuário.

## Funcionalidades

-   Regras por e-mail e domínio.
-   Seleção de pastas.
-   Processamento automático ou mediante confirmação.
-   Histórico acessível quando habilitado.
-   Metadados e corpo textual integral.
-   Conteúdo original e versão tratada.
-   Perfis reutilizáveis.
-   Extração visual, Regex e adaptador IA/ML.
-   Validação automática e correção manual.
-   IndexedDB e deduplicação.
-   Status pendente, processando, concluído, erro e ignorado.
-   Reprocessamento sem duplicar.
-   Popup e dashboard.
-   Notificações e contador.
-   Pesquisa, filtros, auditoria e exclusão manual.
-   Exportação JSON, CSV e XLSX.
-   Backup/restauração de configurações.
-   Retenção indefinida por padrão.
-   pt-BR e preparação para i18n.

## Restrições

-   Não processar anexos.
-   Não suportar múltiplas contas no MVP.
-   Não exigir backend.
-   Não monitorar com navegador fechado.
-   Não enviar conteúdo para serviços externos por padrão.
-   Não escolher modelo de IA/ML sem benchmark e aprovação.
-   Não alterar mensagens na caixa postal.
-   Não prometer monitoramento simultâneo de pastas que não estejam
    carregadas na interface.
-   Não utilizar permissões amplas sem justificativa.
-   Não presumir que o DOM expõe ID de mensagem estável.

## Primeira tarefa: prova de conceito

Não comece construindo todas as funcionalidades. Primeiro valide a
viabilidade do Outlook DOM.

Investigue e demonstre: 1. Como identificar a página e a pasta atual. 2.
Como detectar mensagens carregadas. 3. Quais metadados podem ser lidos.
4. Como obter corpo textual. 5. Se existe identificador estável de
mensagem acessível pela interface. 6. Como lidar com SPA, virtualização,
paginação e conversas agrupadas. 7. Como evitar MutationObserver
duplicado e processamento repetido. 8. Quais host permissions são
realmente necessárias.

Use apenas dados sintéticos para fixtures e testes. Não salve e-mails
reais no repositório.

Produza um relatório de viabilidade com: - Evidências técnicas. -
Limitações. - Riscos. - Estratégia de deduplicação. - Decisão
recomendada. - Critérios que não puderam ser comprovados.

Se a prova de conceito mostrar que o DOM não permite cumprir requisitos
essenciais, pare e apresente alternativas antes de implementar as fases
dependentes.

## Processo de desenvolvimento

Trabalhe em fases conforme `ROADMAP.md`. Para cada fase: 1. Apresente
plano e critérios de aceite. 2. Implemente em tarefas pequenas. 3.
Execute testes, lint e typecheck. 4. Corrija regressões. 5. Atualize
`TASKS.md` e documentos. 6. Informe arquivos modificados, comandos
executados, resultados e limitações.

Não simule testes nem afirme que algo funciona sem executar validação
correspondente.

## Qualidade esperada

Código modular, tipado, testável, acessível, seguro e documentado.
Separe adapter do Outlook, regras de negócio, extração, persistência,
notificações e UI. Use Zod nas fronteiras de dados. Preserve sempre o
conteúdo original.

Comece apresentando o plano da Fase 0 e, em seguida, execute somente a
prova de conceito.
