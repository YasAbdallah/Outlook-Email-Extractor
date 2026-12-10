# 14. FAQ (perguntas frequentes)

## A extensão lê todos os e-mails da minha caixa?

Não. Ela processa apenas mensagens carregadas na pasta que você abre no Outlook
Web. Não há varredura em segundo plano de pastas não visitadas.

## Ela altera ou exclui e-mails no Outlook?

Não. A extensão é somente leitura em relação à conta Outlook. Todas as
exclusões e edições são locais, no IndexedDB do navegador.

## Meus e-mails são enviados para algum servidor?

Não. O processamento é local por padrão. Não há telemetria de conteúdo e
integrações externas de IA estão desabilitadas.

## Por que preciso abrir a mensagem para extrair o corpo?

Porque o monitoramento é baseado no DOM. O corpo pode não existir na página
até que a mensagem seja aberta. Campos indisponíveis ficam como `null`.

## Posso monitorar várias pastas ao mesmo tempo?

Você pode cadastrar várias pastas nas regras, mas a captura acontece conforme
você navega até elas. Não há monitoramento simultâneo de pastas não abertas.

## Posso usar várias contas?

Não no MVP. A extensão opera com uma conta por vez (`accountKey` local, sem
credenciais).

## Por que meu campo ficou vazio?

Verifique a ordem dos métodos no perfil, a regex e a validação. Campos
obrigatórios ausentes aparecem como `invalid`; opcionais como `missing`. A
execução mostra o método usado e `errorSummary`.

## O que acontece se eu editar um campo extraído?

O valor original do extrator é preservado, seu valor é salvo como editado e um
evento de auditoria é criado. Você pode restaurar o valor original depois.

## Reprocessar duplica o e-mail?

Não. Reprocessar cria uma nova **execução** de extração para o mesmo registro. A
execução anterior permanece disponível.

## Posso excluir tudo?

Sim, em **Exportação/Backup → Excluir todos os dados**, com confirmação. Isso
apaga somente dados da extensão, não a caixa postal.

## A extensão funciona com a aba minimizada ou sem foco?

Sim. Um alarme do service worker pede uma nova varredura da pasta aberta a cada
30 s, e a deduplicação evita registros repetidos. A aba precisa permanecer
aberta/carregada. A opção pode ser desativada em Configurações.

## A extensão funciona com o navegador fechado?

Não. Service workers do MV3 são event-driven e a captura depende da página do
Outlook aberta.

## Por que a IA está desabilitada?

Porque a especificação exige benchmark, aprovação e consentimento explícito
antes de escolher modelo/runtime. Nenhum modelo foi selecionado.

## É compatível com Microsoft Graph?

Não nesta versão. Graph é uma decisão futura em aberto.

## Onde vejo o que aconteceu?

Na página **Auditoria** do painel e na seção de auditoria do detalhe do e-mail.
