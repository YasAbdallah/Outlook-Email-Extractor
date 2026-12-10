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
