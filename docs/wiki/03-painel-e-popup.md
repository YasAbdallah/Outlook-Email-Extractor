# 3. Painel e popup

## Popup

O popup é a interface rápida, fixada no ícone da extensão. Ele exibe:

- **Estado do monitoramento:** `Monitoramento ativo` ou `Monitoramento pausado`.
- **Interruptor Monitoramento:** ativa/pausa a detecção sem abrir o painel.
- **Pendentes:** quantidade de registros com status `pending`.
- **Extraídos nesta execução:** contador ao vivo da varredura em andamento.
- **Varrer pasta aberta agora:** dispara a varredura da pasta coberta pelas
  regras — via **Microsoft Graph em massa** (quando conectado: silenciosa,
  sem marcar como lida) ou pela leitura assistida por DOM como fallback.
- **Parar varredura:** (com Leitura assistida ativa) interrompe a varredura em
  andamento entre uma mensagem e a próxima, restaurando a leitura do usuário.
- **Abrir painel:** abre a página completa em uma nova aba.

O popup é efêmero: ao fechar, seu estado é perdido, mas as configurações
permanecem no IndexedDB. Pausar o monitoramento no popup também interrompe as
varreduras em segundo plano com a aba minimizada
([detalhes](16-verificacao-em-segundo-plano.md)).

## Painel

A barra lateral contém sete seções:

| Seção | O que faz |
| --- | --- |
| **Painel** | Indicadores (total, pendentes, concluídos, erros), gráfico por status e acesso rápido aos e-mails recentes. |
| **E-mails** | Lista, pesquisa, filtros, detalhe, edição manual e exclusão. |
| **Regras** | Cadastro e edição das regras de remetente/domínio. |
| **Perfis** | Cadastro e edição dos perfis de extração. |
| **Auditoria** | Histórico de eventos com filtro por texto do evento. |
| **Exportação/Backup** | Exportação de dados, backup/importação de configurações e exclusão total. |
| **Configurações** | Preferências gerais de monitoramento, notificações, tema, idioma e limites. |

No topo da página há um aviso permanente de limitação: o monitoramento depende
das pastas abertas no Outlook Web.

## Tema e idioma

- O tema **Claro**, **Escuro** ou **Sistema** é escolhido em Configurações e
  aplicado automaticamente (`Sistema` acompanha a preferência do navegador).
- O idioma padrão é **Português (Brasil)**; `English` está disponível em
  Configurações. Alguns textos técnicos (nomes de status, chaves de campos)
  permanecem em inglês.

## Avisos de erro e confirmação

- Mensagens de erro aparecem no topo do painel em destaque vermelho.
- Confirmações aparecem em uma janela modal (por exemplo, antes de excluir
  registros ou apagar todos os dados).

## Navegação por teclado

Botões, campos e interruptores são navegáveis por `Tab`, com foco visível.
A janela modal pode ser fechada com `Esc` ou pelo botão **Fechar**.
