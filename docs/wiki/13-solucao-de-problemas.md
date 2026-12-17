# 13. Solução de problemas

## Comece pelo cartão Diagnóstico

O painel (página **Painel**) mostra um cartão **Diagnóstico** com verificações
rápidas: monitoramento ativo, verificação em segundo plano, regras ativas,
regras com perfil associado, perfis cadastrados, detecções registradas e o
aviso de `no-candidates-detected`. Ele aponta o elo mais fraco antes de você
abrir a auditoria.

## Comandos npm necessários

Não existe comando para "ligar" a extensão em tempo de execução. O fluxo é:

```powershell
npm install        # apenas uma vez
npm run build      # após qualquer mudança de código ou da wiki
```

Depois clique em **Recarregar** no cartão da extensão (`chrome://extensions` /
`edge://extensions`) e recarregue a aba do Outlook Web. Se você editou apenas
documentação, `npm run build:wiki` atualiza `dist/wiki/`.

## A extensão não aparece na barra

- Confirme que o build foi executado (`npm run build`).
- Recarregue a extensão em `chrome://extensions` / `edge://extensions`.
- Verifique se o manifesto foi carregado da pasta `dist/` e não da raiz.

## Nenhum e-mail é detectado

Abra o console da aba do Outlook (F12 → Console) e procure as linhas com o
prefixo `[OEE]`:

- `[OEE] content script ativo em <host>` — confirma que a extensão foi injetada.
- `[OEE] varredura · pasta: … · linhas: N · candidatos: M · corpo: …` — o
  resultado de cada varredura.
- `[OEE] contexto da extensão invalidado` — a extensão foi recarregada com a
  aba aberta. A partir da versão atual, o service worker **reinjeta o script
  automaticamente** nas abas do Outlook; se o aviso persistir, recarregue a
  aba (F5).
- `[OEE] varredura ignorada: monitoramento pausado.` — ative o monitoramento no
  popup.

Confirme também o cartão **Diagnóstico**. Causas mais comuns, em ordem:

1. **Monitoramento pausado.** Verifique o popup ou Configurações.
2. **Host incorreto.** Confira se você está em `outlook.office.com`,
   `outlook.office365.com`, `outlook.cloud.microsoft` ou `outlook.live.com`.
   Outros domínios de tenant
   precisam ser adicionados ao manifest com justificativa.
3. **Nenhuma regra ativa corresponde.** Veja `no-rule-matched` na Auditoria e
   confira domínio/endereço e pasta da regra.
4. **Seletores desatualizados.** Os seletores seguem padrões reais do OWA
   (`.allowTextSelection`, `[role="main"]`, `message-header-*`, linhas
   `[role="option"]`), mas podem variar por tenant. No cartão Diagnóstico,
   "Última varredura" mostra **linhas** e **candidatos** e a **estrutura do
   DOM** (1ª linha, elemento do corpo e cadeia até o painel, sem conteúdo):
   `linhas: 0` indica seletor de lista desatualizado; `candidatos: 0` com
   linhas > 0 indica falha em remetente/assunto. Ajuste
   `src/content/selectors/index.ts`, recompile e recarregue.
5. **Mensagem não carregada.** Abra a mensagem no Outlook e aguarde o debounce.
6. **Escopo temporal.** Regras `Somente futuras` ignoram mensagens enviadas
   antes da criação da regra.
7. **Aba descarregada.** Com a aba minimizada, a verificação em segundo plano
   depende de um alarme; se o navegador descarregar a aba, ela precisa ser
   recarregada. Verifique também se a opção está ativada em Configurações.
8. **Regra sem perfil.** Extração com perfil ausente termina em `error`; veja
   `lastError` no detalhe do registro.
9. **Pasta detectada errada.** No novo Outlook (`outlook.cloud.microsoft`) a
   detecção usa o item selecionado da barra lateral (`[role="treeitem"]`) e,
   como fallback, o ID opaco da URL. Confira no log `[OEE] varredura · pasta: …`
   se o nome confere com a pasta aberta; na regra, a comparação de pastas é
   normalizada (maiúsculas/acentos/espaços ignorados).
10. **Build desatualizado.** Mudou código? Rode `npm run build`, clique em
    **Recarregar** na página da extensão e recarregue a aba do Outlook.

Depois de qualquer mudança de código: `npm run build`, **Recarregar** a extensão
e recarregar a aba do Outlook.

## Mensagem detectada sem corpo

O corpo é lido somente quando está visível na página. Abra a mensagem no
Outlook. Se ainda assim faltar, o seletor de corpo pode estar desatualizado
(`data-testid="message-body"` no fixture).

## Registro com status `error`

- Verifique o campo `lastError` no detalhe do e-mail.
- Causa frequente: regra sem perfil associado.
- Corrija a regra e use **Reprocessar** no detalhe do registro.

## Muitos registros pendentes

Você está usando regras em modo `Com confirmação`. No detalhe de cada e-mail,
use **Extrair agora** (Reprocessar), **Ignorar** ou exclua. O contador do ícone
reflete essa fila.

## Duplicadas ou registros "perdidos"

- Identidades fortes (ID exposto) não duplicam. Fingerprints podem colidir;
  nesse caso a extensão cria registro separado e grava
  `identity-collision-suspected`.
- Se uma mensagem reaparecer com outro ID, isso é esperado em DOM virtualizado.
  Use a Auditoria para entender a sequência.

## Aviso de armazenamento cheio

O IndexedDB atingiu a cota. A extensão não apaga registros automaticamente.
Exporte um JSON de dados, um backup de configurações e exclua manualmente o que
não precisa.

## Erro ao importar backup

- Confirme que o arquivo é um JSON de **configuração** (não um JSON de e-mails).
- Backups com `schemaVersion` maior que o suportado são recusados.
- Escolha a política de conflito adequada: `Ignorar existentes` ou
  `Sobrescrever`.

## Painel não atualiza

O painel carrega os dados ao abrir. Se outra aba alterou algo, recarregue o
painel (`F5`). O contador do ícone é atualizado pelo service worker após
detecções e processamentos.

## Microsoft Graph: erros de conexão

| Sintoma | Causa e correção |
| --- | --- |
| `AADSTS50194: Application … is not configured as a multi-tenant application` | O app foi registrado como **single-tenant**, e o endpoint usado é `/common`. Corrija de uma das formas: (1) no Azure → **Authentication** → troque para *"Accounts in any organizational directory and personal Microsoft accounts"*; ou (2) em **Configurações → Microsoft Graph → Tenant do endpoint OAuth**, informe o **ID do tenant** ou o domínio (`suaempresa.onmicrosoft.com`). |
| `AADSTS50011: redirect URI mismatch` | O Redirect URI exibido em Configurações precisa estar cadastrado no app (**Authentication → Redirect URIs**, tipo *Web*). |
| `AADSTS65001: user or admin has not consented` | Falta consentir `Mail.Read`: **API permissions → Grant admin consent**, ou refaça o login aceitando a permissão. |
| `graph-unauthorized` durante a varredura | Sessão expirada e sem refresh token: clique **Conectar Outlook (Graph)** novamente. |

## Banco de dados (Controle FUST / API)

| Sintoma | Causa provável e correção |
| --- | --- |
| **`Conexão OK` não aparece no Testar conexão** | 1) Os containers estão de pé? `docker compose ps` deve listar `db` (healthy) **e** `api`. 2) O endereço é `http://localhost:3000` (sem barra final). 3) O token é o `API_TOKEN` do `.env`. 4) O acesso ao endereço foi **permitido** no botão da própria página (permissão do navegador). |
| **`API 401 — Token inválido ou ausente`** | O token configurado não é o `API_TOKEN` do `.env` (ou o campo está vazio). Copie o valor de novo e salve. |
| **`API 503 — Banco indisponível`** | O container `db` não está saudável: `docker compose logs db --tail 20`. Se foi iniciado sem o CSV `escolas.csv`, a carga falha e o banco não sobe — veja `docs/controle-fust-banco.md`. |
| **Falha de autenticação nos logs da API (`caching_sha2_password`)** | Versão antiga da API sem `allowPublicKeyRetrieval` no pool — atualize o repositório (`git pull`) e recrie o serviço: `docker compose up -d --force-recreate api`. |
| **A aba Controle FUST não mostra os dados do banco** | A API só é usada quando o **Endereço** está preenchido em Configurações. Sem ele, a aba mantém o fluxo local (IndexedDB). |
| **`Permitir acesso` não aparece / permissão negada** | O endereço precisa ser uma URL válida (`http://…`). Rejeitou a permissão? Clique no botão de novo e aceite. |
| **`API 429 — Muitas requisições`** | Rate-limit da API (60/min em leitura, 10/min em gravação por endereço). Aguarde alguns instantes e repita. |
| **`Falha ao exportar` no cartão MySQL (.sql) dos chamados** | Falha do IndexedDB ao ler os chamados — o erro é exibido no cartão. Recarregue a extensão e tente de novo. |
| **Log `[OEE] chegada ignorada · teto de tentativas`** | O e-mail falhou 3× (o corpo nunca carrega no painel) e foi **ignorado de propósito** para não travar a fila. Abra o e-mail manualmente; se o corpo abrir, a próxima chegada extrai. |
| **Log `Falha na extração · corpo não disponível` e o e-mail não vira registro** | A extração falhou e a mensagem **não** foi marcada como processada — ela será re-tentada automaticamente (até 3 tentativas). Não é perda de dados. |
| **Script SQL falha no import inteiro** | Versão antiga do export (lote único). Exporte de novo — o formato atual grava **uma instrução por chamado**: uma FK falha derruba só a linha dela (`SHOW WARNINGS` lista). |

## Como obter mais informações

A Auditoria é a fonte de verdade para eventos. Para depuração técnica, observe
o console do service worker e da página da extensão; o conteúdo integral de
e-mails não é registrado por política.
