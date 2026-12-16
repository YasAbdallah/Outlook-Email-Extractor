# 10. Configurações

Todas as alterações são salvas localmente no IndexedDB e aplicadas na aba/popup
aberta. Quando aplicável, o contador do ícone é atualizado imediatamente.

| Preferência | Efeito |
| --- | --- |
| **Monitoramento** | Liga/desliga a detecção. Desligado, os dados continuam salvos e o painel continua consultável. |
| **Notificações do navegador** | Alertas para pendências e mensagens processadas. Requer a permissão `notifications` concedida na instalação. |
| **Contador no ícone** | Mostra/oculta a quantidade de pendências no badge da extensão. |
| **Verificação em segundo plano** | Reescaneia a pasta aberta a cada 30 s mesmo com a aba minimizada/sem foco. Desative para economizar processamento. Veja [16. Verificação em segundo plano](16-verificacao-em-segundo-plano.md). |
| **Tema** | `Claro`, `Escuro` ou `Sistema`. |
| **Idioma** | `Português (Brasil)` (padrão) ou `English`. |
| **Delay de detecção (ms)** | Debounce do observador do DOM: 50 a 5000 ms; padrão 350 ms. Valores maiores reduzem processamento; menores detectam mais rápido. |
| **Limite de caracteres do corpo** | Máximo de caracteres do corpo usado na extração: 10.000 a 2.000.000; padrão 500.000. O texto original capturado não é truncado por essa preferência na exibição. |
| **Escopo temporal padrão** | Valor inicial sugerido para novas regras (`Somente futuras` ou `Histórico acessível`). |
| **Microsoft Graph** | Varredura em massa silenciosa: a pasta inteira (lista + corpos) é baixada em lote, **sem abrir mensagens e sem marcar como lidas**. Veja a seção abaixo. |
| **IA externa** | Aparece desabilitada. Nenhum modelo foi aprovado; não é possível ativar sem uma decisão explícita e um adaptador aprovado. |

## Comportamento do monitoramento

- A detecção só ocorre em páginas suportadas do Outlook Web.
- Com a verificação em segundo plano ativada, o service worker envia uma
  solicitação de revarredura a cada 30 s; a aba precisa permanecer carregada.
  A deduplicação evita registros repetidos nesses reescaneamentos.
- Pausar o monitoramento não exclui nada e não interrompe mensagens em andamento
  no painel; apenas novas capturas deixam de ser feitas.
- Ao reiniciar o navegador, registros que ficaram em `processing` são
  reprocessados automaticamente na inicialização do service worker.

## Notificações

Quando habilitadas:

- uma notificação de pendências pode ser exibida quando há registros aguardando
  confirmação;
- uma notificação curta aparece quando uma mensagem é processada (título e
  assunto truncado; nunca o corpo integral).

O contador no ícone e as notificações podem ser controlados
independentemente.

## Dados sensíveis

Nenhuma chave de API ou segredo é solicitado na interface. Configurações de IA
externa não estão disponíveis nesta versão.

## Microsoft Graph — cadastro passo a passo

O Microsoft Graph é a **API oficial da sua própria caixa postal**: uma
requisição traz dezenas de mensagens **com o corpo incluído**, sem tocar na
interface do Outlook e **sem marcar nada como lida**. É gratuito — não há
cobrança por requisição ou por volume; a única exigência é um App gratuito no
Azure AD e o consentimento de leitura da sua caixa.

### 1. Registrar o aplicativo no Azure

1. Acesse [portal.azure.com](https://portal.azure.com) → busque **Microsoft
   Entra ID** (antes *Azure Active Directory*) → **App registrations** →
   **New registration**.
2. Preencha:
   - **Name:** `Outlook Email Extractor`;
   - **Supported account types:** *"Accounts in any organizational directory
     and personal Microsoft accounts"* (funciona para contas corporativas e
     pessoais);
   - **Redirect URI:** tipo **Web** e cole a URI exata que aparece em
     **Configurações → Microsoft Graph → Redirect URI** (formato
     `https://<id>.chromiumapp.org/` — a extensão gera a sua).
3. Clique **Register**.

> **App single-tenant?** Se você registrou o app como *"Accounts in this
> organizational directory only"*, o endpoint `/common` é rejeitado
> (erro **AADSTS50194**). Duas saídas:
> 1. Em **Authentication**, troque para *"Accounts in any organizational
>    directory and personal Microsoft accounts"*; **ou**
> 2. Mantenha single-tenant e preencha **Tenant do endpoint OAuth** nas
>    Configurações com o **ID do tenant** ou o domínio
>    (`suaempresa.onmicrosoft.com`) — a extensão usa esse endpoint
>    específico.

### 2. Conceder a permissão de leitura

1. No app recém-criado: **API permissions** → **Add a permission** →
   **Microsoft Graph** → **Delegated permissions** → marque **`Mail.Read`** →
   **Add permissions**.
2. (`offline_access`, necessário para o token se renovar sozinho, é concedido
   implicitamente no login.)
3. Se o botão **Grant admin consent** estiver disponível, clique nele. Em
   **tenant corporativo**, o consentimento pode exigir aprovação do
   administrador — solicite com o nome do app e a permissão `Mail.Read`.

### 3. Copiar o App ID e conectar

1. Em **Overview** do app, copie o **Application (client) ID**
   (formato `00000000-0000-0000-0000-000000000000`).
2. Na extensão: **Configurações → Microsoft Graph** → ative o interruptor →
   cole o App ID em **App ID (client) do Azure AD**.
3. Clique em **Conectar Outlook (Graph)** → janela de login Microsoft →
   autorize. O status passa a mostrar sua conta conectada.
4. Pronto: o botão **Varrer pasta aberta agora** do popup passa a executar a
   varredura em massa por Graph (com fallback automático para a varredura por
   DOM se o Graph não estiver disponível).

### O que é lido e onde fica

- **Escopo:** apenas `Mail.Read` (leitura). A extensão **nunca** envia,
  responde, move, exclui ou altera o estado de leitura das mensagens.
- **Dados:** assuntos, remetentes, datas, corpos e IDs das pastas cobertas por
  regras ativas. Tudo é processado e armazenado **localmente** (IndexedDB).
- **Token:** o token de acesso e o refresh token ficam **só no seu navegador**
  (store `graphAuth` do IndexedDB); nada é enviado para servidores da extensão.
- **Custo:** nenhum — o uso do Graph não é cobrado; os limites são de
  velocidade (throttling), muito acima do que a varredura usa.

## Acesso ao Banco de dados (API)

No fim da página, o cartão **Acesso ao Banco de dados (API)** conecta a
extensão ao banco **MySQL `projeto_fust`** (Docker) pela **API local**:

- **Endereço da API** — ex.: `http://localhost:3000` (o serviço `api` do
  `docker-compose`);
- **Token da API** — o valor de `API_TOKEN` do arquivo `.env` (campo de
  senha; nunca versionado);
- **Testar conexão** — mostra `Conexão OK: N` (N = chamados no banco) ou a
  falha exata (token errado → `401`; container parado → erro de rede);
- **Permitir acesso ao endereço** — permissão do navegador para o endereço
  informado (concedida uma vez; é a permissão explícita exigida pelo MV3).

Com a API configurada, a **aba Controle FUST exibe apenas os dados do
banco** e o botão **Salvar** do modal grava nele — veja
[Controle FUST](17-controle-fust.md). Sem configuração, o fluxo local
(IndexedDB) continua. Nenhum dado de e-mail sai da sua máquina: a API roda
no seu Docker, na sua rede.
