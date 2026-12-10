# 11. Privacidade e permissões

## Princípios

- **Local-first:** e-mails, perfis e regras ficam no IndexedDB do navegador.
- **Sem telemetria de conteúdo:** nada é enviado a servidores da extensão.
- **Não destrutivo:** a extensão não envia, responde, move nem exclui mensagens
  na conta Outlook.
- **Mínimo privilégio:** apenas as permissões necessárias foram solicitadas.

## Permissões solicitadas

| Permissão | Por quê |
| --- | --- |
| `notifications` | Exibir alertas configuráveis de pendências e processamento. |
| `alarms` | Solicitar revarreduras da pasta aberta a cada 30 s quando a aba está minimizada/sem foco (timers de página são limitados nesse estado). |
| `scripting` | Reinjetar o content script nas abas do Outlook já abertas após recarga da extensão e como fallback do botão de varredura (injeção idempotente, apenas nos hosts autorizados). |
| `identity` | Fluxo OAuth da integração **opcional** com o Microsoft Graph, com janela de consentimento dedicada. Só é usada com o Graph ativado em Configurações. |
| `https://outlook.office.com/*` | Outlook Web corporativo (Exchange Online). |
| `https://outlook.office365.com/*` | Domínio legado/redirecionamento do Outlook Web. |
| `https://outlook.cloud.microsoft/*` | Outlook Web/Microsoft 365 com o sufixo `cloud.microsoft`. |
| `https://outlook.live.com/*` | Outlook Web de conta pessoal Microsoft. |
| `https://graph.microsoft.com/*` e `https://login.microsoftonline.com/*` | Integração **opcional** Microsoft Graph: ler a própria caixa do usuário em lote (lista + corpos). Requer App do Azure registrado pelo usuário e consentimento explícito; tokens ficam apenas no IndexedDB local. |

**Não são solicitados:** `<all_urls>`, `cookies`, `history`, `tabs` e
`webRequest`. A revarredura usa apenas IDs de abas obtidos por
`chrome.tabs.query`/`sender`; URLs e títulos de abas não são lidos.

A CSP da extensão permite apenas scripts e objetos locais (`script-src 'self';
object-src 'self'`).

## Conteúdo não confiável

Textos de e-mails (assunto, remetente, corpo) são tratados como dados:

- exibidos como texto, sem `innerHTML`;
- nunca executados como script, link remoto ou conteúdo ativo;
- limitados em tamanho antes da extração;
- nunca incluídos integralmente em logs ou auditoria.

Campos de IA, quando aprovados no futuro, recebem instruções fixas e saída
validada; o corpo do e-mail não pode alterar regras, perfis ou permissões.

## Armazenamento

- Os dados ficam no perfil do navegador e podem ser apagados pelo usuário.
- Não há promessa de criptografia forte: não existe modelo de chave implementado.
- Não há exclusão automática por retenção; exclusões são manuais e confirmadas.
- Falhas de quota são informadas; a extensão nunca apaga registros para liberar
  espaço sozinha.

## Rede

Em uso normal (varredura por DOM), a extensão não faz requisições de rede
próprias: a única comunicação é local, entre content script, service worker e
páginas da extensão. A exceção é a integração **Microsoft Graph, opcional e
desativada por padrão**: ativada e conectada pelo usuário, a extensão fala
apenas com `login.microsoftonline.com` (login OAuth) e `graph.microsoft.com`
(leitura da própria caixa do usuário, escopo `Mail.Read`). Nada é enviado a
outros serviços; dados de e-mail continuam locais. Integrações externas de IA
permanecem desabilitadas e exigiriam consentimento explícito.

## Auditabilidade

Eventos sensíveis (detecção, extração, edição, exclusão) são registrados com
detalhes sanitizados, sem segredos e sem corpo integral de e-mail.
