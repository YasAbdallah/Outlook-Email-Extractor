# 9. Exportação e backup

A página **Exportação/Backup** separa dois tipos de saída: **dados de e-mails**
e **configurações** — e tem um terceiro modo, a **exportação personalizada**,
com apenas os dados que você escolher.

## Exportação personalizada (dados extraídos)

Em **Exportação personalizada (dados extraídos)**:

1. Marque as **colunas** desejadas. As opções incluem metadados opcionais
   (Data de recebimento, Remetente, Pasta, Status, Assunto, **Filtro** — o
   perfil que extraiu) e **todos os campos extraídos** já vistos nas
   execuções (ex.: Número do chamado, Data de recebimento).
2. Escolha o formato: **JSON**, **CSV** ou **XLSX**.
3. O arquivo sai somente com as colunas selecionadas — uma linha por e-mail,
   com os campos **mesclados de todas as execuções** (regra pode extrair com
   vários perfis; a execução mais recente vence por campo).

Dica: para sair apenas com `Número do chamado` + `Data de recebimento`,
desmarque tudo (**Limpar**) e marque essas duas colunas.

## Exportar e-mails (estrutura completa)

## Exportar e-mails

| Formato | Conteúdo |
| --- | --- |
| **JSON** | Estrutura completa: `kind`, `schemaVersion`, `exportedAt`, `emails`, `runs` e `auditEvents`. Ideal para reimportação/análise completa. |
| **CSV** | Tabela com colunas: id, chave de identidade, confiança, pasta, remetente, destinatários, assunto, datas, status, regra, corpos original e tratado, atributos e timestamps. |
| **XLSX** | Planilha com as mesmas colunas do CSV em OOXML mínimo (uma aba `Emails`, células de texto). |

Campos complexos (`recipients` e `attributes`) são serializados como **strings
JSON** dentro das células de CSV/XLSX. Aspas e vírgulas são escapadas
corretamente.

O XLSX gerado não contém fórmulas, gráficos nem formatação avançada.

## Backup de configurações

**Exportar backup de configurações** gera um JSON com:

- regras;
- perfis;
- estado das pastas;
- preferências gerais (tema, idioma, limites, notificações etc.).

**Não inclui** e-mails, execuções nem auditoria. É o formato correto para migrar
configurações entre navegadores ou restaurar depois de limpar os dados.

## Importar backup

1. Escolha o arquivo JSON de configuração.
2. Selecione a política de conflito:
   - **Ignorar existentes:**mantém o que já existe e adiciona apenas o que falta.
   - **Sobrescrever:** substitui regras, perfis, pastas e preferências pelos
     valores do arquivo.
3. Clique em **Importar backup**.

O arquivo é validado antes de qualquer escrita. Backup com versão de esquema
mais nova que a suportada é recusado. JSON inválido também é recusado. A
importação é feita em uma única transação quando possível.

## Exclusão total

O cartão **Excluir todos os dados** remove e-mails, execuções, auditoria,
regras, perfis, pastas e configurações da extensão. É pedida confirmação.
Nada é alterado na conta Outlook.

> Recomendação: antes da exclusão total, exporte um backup de configurações e,
> se precisar dos registros, um JSON de dados.

## Exportação para MySQL (Controle FUST)

No cartão **Exportação personalizada (dados extraídos)** há duas opções de
SQL para o banco `projeto_fust` (ver [Controle FUST](17-controle-fust.md)):

- **`MySQL (.sql)`** — os chamados salvos no Controle FUST;
- **`Exportar e-mails para SQL`** — os e-mails da aba E-mails estruturados
  pelo mesmo conjunto de regras, com **visão estruturada** antes de exportar
  (o que está pronto, o que falta, ENCERRADO que viram `UPDATE` de status).

Ambos geram script **idempotente** (reimportar não duplica), fiel ao schema
real (`docs/formulario_controle/estrutura_bd_projeto_fust/`) e na ordem das
FK: **`status_chamado`** (seed do domínio oficial via `INSERT IGNORE`, pois a
tabela vem vazia nos dumps), **`inep`** (`INSERT IGNORE` — cadastro oficial
nunca é alterado; quando o e-mail não traz escola/UF/município e o INEP está
fora do CSV oficial — que cobre 17 UFs —, entra uma linha **PENDENTE** com a
UF derivada do prefixo IBGE do código INEP, para a FK nunca ficar NULL) e
**`chamados`** (uma instrução por chamado; reimportar não sobrescreve o
`status_codigo` manual nem apaga a descrição existente). O
**`historico_status_chamado`** recebe o 1º evento só na criação do chamado e,
nos e-mails ENCERRADO, a transição para `NORMALIZADO` antes do `UPDATE`.
Nenhum dado sai da sua máquina: o arquivo `.sql` é importado manualmente
(phpMyAdmin/Workbench/CLI).
