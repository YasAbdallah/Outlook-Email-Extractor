# Wiki --- Outlook Email Extractor

Bem-vindo à wiki da extensão. Aqui está o guia de uso completo, organizado por
tema. Se você nunca usou a extensão, comece por **Instalação** e **Primeiros
passos**.

> **Antes de começar:** a compatibilidade com o Outlook Web real ainda precisa
> ser validada pelo usuário (os testes usam fixtures sintéticas). Leia
> [Limitações conhecidas](12-limitacoes.md) e o
> [relatório de viabilidade](../FEASIBILITY.md).

Esta wiki também é publicada dentro da extensão, em `dist/wiki/`. Abra o botão
**Abrir wiki de uso** no popup ou no painel para navegar por estas páginas sem
acessar a internet.

## Comece aqui

1. [Instalação](01-instalacao.md) --- como carregar a extensão no Chrome/Edge.
2. [Primeiros passos](02-primeiros-passos.md) --- exemplo completo do zero.
3. [Painel e popup](03-painel-e-popup.md) --- o que cada tela faz.

## Uso diário

4. [Regras](04-regras.md) --- quais e-mails são capturados e como.
5. [Perfis](05-perfis.md) --- o que extrair de cada mensagem.
6. [Métodos de extração](06-metodos-de-extracao.md) --- visual, Regex, IA e validação.
7. [E-mails e revisão manual](07-emails-e-revisao.md) --- consultar, corrigir e reprocessar.
8. [Auditoria](08-auditoria.md) --- entender o que aconteceu com cada registro.

## Dados e configuração

9. [Exportação e backup](09-exportacao-e-backup.md) --- JSON, CSV, XLSX e restauração.
10. [Configurações](10-configuracoes.md) --- monitoramento, tema, idioma e limites.
11. [Privacidade e permissões](11-privacidade-e-permissoes.md) --- o que a extensão pode e não faz.

## Ajuda

12. [Limitações conhecidas](12-limitacoes.md) --- o que não foi comprovado ou não é suportado.
13. [Solução de problemas](13-solucao-de-problemas.md) --- sintomas e causas comuns.
14. [FAQ](14-faq.md) --- perguntas frequentes.
15. [Glossário](15-glossario.md) --- termos usados na interface e nos documentos.
16. [Verificação em segundo plano](16-verificacao-em-segundo-plano.md) --- extração com a aba minimizada/sem foco.
17. [Aba Controle FUST](17-controle-fust.md) --- transformar e-mails em registros de acompanhamento (controles e chamados).

## Atalhos

- **Abrir o painel:** clique no ícone da extensão → **Abrir painel**.
- **Ativar/pausar:** interruptor **Monitoramento** no popup ou em Configurações.
- **Ver pendências:** contador no ícone (se habilitado) e filtro `pending` no painel.
- **Limitante principal:** só são processadas as mensagens carregadas na pasta aberta no Outlook Web --- mesmo com a aba minimizada/sem foco, desde que a aba permaneça aberta.
