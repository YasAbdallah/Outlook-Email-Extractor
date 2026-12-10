# 1. Instalação

## Requisitos

- Node.js 20 ou superior.
- Google Chrome ou Microsoft Edge baseado em Chromium.
- A extensão é distribuída em modo desenvolvedor (carregada de uma pasta local).

## Compilar

No PowerShell, na raiz do repositório:

```powershell
npm install
npm run build
```

O build gera a pasta `dist/` com `manifest.json`, `popup.html`,
`dashboard.html`, `content/outlook-content.js`,
`background/service-worker.js`, ícones e arquivos de idioma.

## Carregar no navegador

### Chrome

1. Abra `chrome://extensions`.
2. Ative **Modo desenvolvedor** (canto superior direito).
3. Clique em **Carregar descompactada**.
4. Selecione a pasta `dist/` (a que contém `manifest.json`).
5. Confirme que o cartão "Outlook Email Extractor" aparece sem erros.

### Edge

1. Abra `edge://extensions`.
2. Ative **Modo desenvolvedor**.
3. Clique em **Carregar descompactada** e selecione `dist/`.

## Verificar a instalação

- Fixe o ícone da extensão na barra de ferramentas.
- Clique no ícone: o popup deve mostrar **Monitoramento ativo** e um botão
  **Abrir painel**.
- Abra o painel: a barra lateral deve exibir Painel, E-mails, Regras, Perfis,
  Auditoria, Exportação/Backup e Configurações.
- Se aparecer qualquer erro de manifesto, confirme que você selecionou a pasta
  `dist/` e não a raiz do projeto.

## Permissões solicitadas na instalação

- **Notificações** (alertas do navegador; desabilitada por padrão).
- `alarms`, para reescanear a pasta aberta quando a aba estiver minimizada.
- `scripting`, para reinjetar o content script nas abas já abertas quando a
  extensão é recarregada (e como fallback do botão de varredura).
- `identity`, para o fluxo OAuth da integração **opcional** com o Microsoft
  Graph (janela de consentimento própria; tokens ficam no IndexedDB local).
- Acesso aos hosts `outlook.office.com`, `outlook.office365.com`,
  `outlook.cloud.microsoft` e `outlook.live.com`; e, exclusivamente para a
  integração Graph (desativada por padrão), `graph.microsoft.com` e
  `login.microsoftonline.com`.

Não são solicitadas permissões para cookies, histórico, todas as URLs nem
acesso a abas. Veja [Privacidade e permissões](11-privacidade-e-permissoes.md)
e o passo a passo da integração em
[Configurações → Microsoft Graph](10-configuracoes.md).

## Atualizar depois de uma mudança de código

```powershell
npm run build
```

Volte à página da extensão e clique em **Recarregar** no cartão da extensão.
Recarregue também a aba do Outlook Web para que o content script seja injetado
novamente.

## Próximo passo

Continue em [Primeiros passos](02-primeiros-passos.md).
