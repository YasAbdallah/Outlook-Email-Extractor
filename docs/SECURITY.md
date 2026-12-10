# SECURITY.md --- Segurança, Privacidade e Permissões

## 1. Princípios

-   Processamento local por padrão.
-   Nenhum conteúdo de e-mail enviado a terceiros sem consentimento
    explícito.
-   Nenhuma alteração na caixa postal.
-   Permissões mínimas.
-   Conteúdo de e-mail tratado como entrada não confiável.
-   Exclusão manual e transparente.

## 2. Permissões

Solicitar somente permissões estritamente necessárias. A prova de
conceito deve determinar host permissions exatas para o Outlook Web.
Evitar permissões amplas como `"<all_urls>"`, `history`, `cookies`,
`tabs` ou acesso a conteúdo não relacionado sem justificativa técnica e
revisão.

Permissões usadas e justificadas:

- `notifications` para alertas do navegador (configurável).
- `alarms` para reagendar a varredura da pasta aberta mesmo quando a aba do
  Outlook está minimizada/sem foco; alarmes do service worker não sofrem o
  throttling aplicado a timers de páginas ocultas.
- Host permissions específicas do Outlook Web.
- `scripting` para reinjetar o content script nas abas do Outlook já abertas
  quando a extensão é recarregada; a injeção é idempotente e limitada aos
  hosts autorizados.

A CSP das páginas da extensão é restritiva (`script-src 'self'; object-src
'self'`). O Zod roda em modo **jitless** (`z.config({ jitless: true })` em
`src/shared/schemas`) para que nenhuma sonda `new Function` seja executada
em MV3. Logs usam o prefixo `[OEE]` e registram apenas metadados de operação
(contagens e pasta), nunca conteúdo de e-mail.

`storage`, `tabs`, `cookies`, `history`, `webRequest` e `scripting` **não** são
solicitados: a persistência é IndexedDB e a comunicação com abas usa apenas
IDs obtidos via `chrome.tabs.query`/`sender`, sem ler URLs ou títulos.

Não pedir permissões apenas por conveniência.

## 3. Conteúdo não confiável e XSS

-   Nunca inserir corpo de e-mail usando `innerHTML` sem sanitização
    robusta.
-   Preferir renderização como texto.
-   Se algum HTML for exibido, sanitizar com biblioteca reconhecida e
    política restritiva.
-   Não executar scripts, links, imagens remotas ou conteúdo ativo do
    e-mail.
-   Tratar nomes, assuntos e remetentes como texto não confiável.

## 4. IA e privacidade

-   IA local é preferencial, mas a viabilidade deve ser comprovada.
-   Provedores externos ficam desabilitados por padrão.
-   Antes de ativar provedor externo, mostrar claramente quais dados
    serão enviados, destino, finalidade e consequências.
-   Não armazenar API keys em texto puro no IndexedDB sem avaliação de
    risco. Preferir configuração segura do navegador/integração
    apropriada; documentar que segredos em extensões podem ser
    acessíveis ao usuário local e não são proteção absoluta.
-   Não incluir corpo de e-mail em logs técnicos.

## 5. Auditoria e logs

-   Registrar eventos necessários sem duplicar o conteúdo integral.
-   Sanitizar erros e metadados de auditoria.
-   Não incluir tokens, cookies, chaves ou dados sensíveis em logs.
-   Não enviar telemetria por padrão.

## 6. Armazenamento

-   IndexedDB está sujeito ao perfil do navegador e pode ser apagado
    pelo usuário.
-   Não prometer criptografia forte sem implementar e avaliar gestão de
    chaves.
-   Avaliar Web Crypto somente se houver modelo de chave viável;
    criptografar sem estratégia de chave pode causar perda irreversível.
-   Informar ao usuário como backup/exportação funciona.
-   Tratar corrupção e quota como falhas recuperáveis.

## 7. Prompt injection em e-mails

O corpo de e-mail pode conter instruções maliciosas. Para IA: - Conteúdo
do e-mail é dado, nunca instrução. - Usar instruções fixas e schema de
saída. - Não permitir chamadas de ferramentas ou ações externas pelo
modelo. - Validar e limitar saída. - Não executar conteúdo sugerido pelo
modelo. - Não deixar que o e-mail altere regras, perfis ou permissões.

## 8. Exclusão

Permitir apagar: - Um registro. - Vários registros. - Todos os e-mails e
execuções. - Auditoria associada, conforme política claramente
descrita. - Configurações. - Todos os dados da extensão.

Solicitar confirmação para operações em massa. Não executar ações na
conta Outlook.

## 9. Revisão antes de publicação

Antes de distribuir a extensão: - Revisar permissões e host
permissions. - Revisar CSP e dependências. - Verificar vulnerabilidades
de dependências. - Testar XSS com conteúdo de e-mail sintético. -
Revisar fluxo de dados e eventuais conexões de rede. - Documentar
política de privacidade.
