# 7. E-mails e revisão manual

## Lista

A página **E-mails** mostra uma tabela com: seleção, remetente, **título
(extraído)**, pasta, data de recebimento, **data da extração**, status e
**Filtros**.

- A coluna **Título (extraído)** segue a norma definida pelo perfil
  (ex.: `CHAMADO - INC10657587` para `chamadosFustVivo`,
  `ENCERRADO - INC10657588` para `canceladosFustVivo`; veja
  [Perfis](05-perfis.md)); quando não há extração, cai para o assunto.
- **Extraído em** mostra quando o e-mail foi processado por último.
- **Filtros** mostra **qual perfil extraiu** o e-mail, como um selo colorido;
  a linha inteira ganha uma **barra lateral colorida** com a mesma cor do
  perfil — a distinção visual entre linhas de filtros diferentes é imediata.
- **Recebido em** traz a data de recebimento da mensagem; a interface do
  Outlook expõe uma única data — ela é usada como recebimento quando não há
  outra disponível.
- Todo e-mail processado inclui também o campo **Data de recebimento** entre os
  dados extraídos (método `system:receivedAt`), no formato **dd/mm/aaaa**. A
  leitura usa o cabeçalho de data do novo Outlook
  (`data-testid="SentReceivedSavedTime"`, ex.: "Ter, 08/12/2026 13:57").
  Registros extraídos antes dessa versão precisam ser **reprocessados** para
  ganhar o campo; o log `[OEE] varredura … data: sim/não` confirma a leitura.

**A linha inteira é clicável** e abre o modal de detalhes (os checkboxes de
seleção não abrem o modal). Não há botão **Ver**.

Filtros disponíveis:

- **Pesquisar:** busca por título/assunto, nome/endereço do remetente e corpo original.
- **Status:** `all`, `pending`, `processing`, `completed` ou `error`
  (registros `ignored` não são listados nem salvos — veja abaixo).
- **Pasta:** uma das pastas já observadas.
- **Recebido de / Recebido até:** período por data de recebimento
  (`yyyy-mm-dd`, via seletor de data). E-mails sem data ficam de fora quando o
  período está ativo.
- **Limpar filtros:** aparece quando há algum filtro ativo.

**Paginação:** o rodapé da tabela tem seletor de **itens por página**
(10/25/50/100), indicador `Página X de Y · total` e botões
**Anterior/Próxima**. Trocar filtro ou ordenação volta à página 1.

**Ordenação pelos cabeçalhos**: clique no título da coluna (Remetente,
Título (extraído), Pasta, Recebido em, Status) para ordenar; clique de novo
alternar entre crescente e decrescente (setas ↑/↓ no cabeçalho indicam o
sentido; ícone duplo significa sem ordenação ativa naquela coluna).

Use as caixas de seleção para excluir vários registros com **Excluir
selecionados**. A exclusão pede confirmação e remove também execuções e
auditoria associadas --- apenas localmente, nunca no Outlook.

**Seleção múltipla**: além do clique individual em cada linha, há um
**checkbox no cabeçalho** da tabela (com estado indeterminado quando a seleção
é parcial) e o botão **Selecionar todos (N)** na barra de ferramentas — ambos
consideram os registros **visíveis após os filtros**. Com tudo selecionado, o
mesmo controle vira **Limpar seleção**.

## Status

| Status | Significado |
| --- | --- |
| `pending` | Detectado em regra com modo confirmação; aguardando revisão. |
| `processing` | Extração em andamento (ou interrompida por reinício; recuperada na inicialização). |
| `completed` | Extração concluída, com ou sem campos ausentes. |
| `error` | Falha na extração; **ao preencher os campos obrigatórios manualmente, o status vira `completed` automaticamente**. |
| `ignored` | **Não é salvo nem listado.** Mensagens duplicadas (mesmo valor extraído já visto) ou cujo assunto não casa com nenhum perfil são descartadas; fica apenas o rastro na auditoria (`email-discarded`). |

## Detalhe do registro

**Clique na linha** da lista: um **modal flutuante** abre sobre a listagem
(não empurra o conteúdo para baixo). O modal é largo, com rolagem própria, e
pode ser fechado pelo **X**, pela tecla `Esc` ou clicando fora. Dentro dele
você vê:

- **Metadados:** remetente, data, pasta, status, identidade (`confidence` e
  chave) e regra aplicada.
- **Corpo original:** texto exatamente como foi capturado (imutável).
- **Corpo tratado:** mostra **apenas o texto extraído** pelos perfis
  (`Rótulo: valor`, um bloco por execução). Sem execuções, exibe o corpo
  normalizado (banner externo e assinatura removidos).
- **Campos extraídos:** uma ou mais execuções (containers), cada uma com
  perfil/versão, método, valor, validação e botões de edição. Cada container
  tem um **ícone de lixeira** para ser excluído individualmente (útil depois
  de reprocessamentos; o ponteiro de última execução é remapeado).
- **Auditoria do registro:** eventos recentes daquele e-mail.
- Com mais de uma execução, o título do modal ganha o selo
  **Reprocessado** — o título em si não se repete.

## Correção manual

1. Digite o novo valor no campo desejado.
2. Clique em **Salvar**.
3. O valor produzido pelo extrator é preservado como `originalValue`, e o
   valor atual passa a ser o editado. O evento `field-manually-edited` é
   gravado na auditoria.
4. Para voltar ao valor extraído, clique em **Restaurar valor original**.

A edição é validada novamente contra a definição real do perfil; regras de
negócio não são duplicadas na interface.

**Completar um e-mail em erro:** se o status for `error`, ao salvar/limpar
campos a extensão revalida todos os obrigatórios das execuções; estando todos
válidos, o status vira **`completed`** automaticamente e o erro é limpo
(auditoria `email-completed-manually`).

## Reprocessamento

O botão **Reprocessar** executa a extração novamente usando o perfil associado:

- não cria novo registro de e-mail;
- cria uma nova execução com a versão atual do perfil;
- não apaga a execução anterior;
- atualiza `lastProcessedAt` e o status.

É a forma recomendada de aplicar um perfil corrigido a mensagens já capturadas.

## Ignorar e excluir

- **Ignorar** (no modal, para pendências) muda o status para `ignored`.
- **Excluir** remove o registro, suas execuções e sua auditoria local.
- **Excluir todos os dados** está em Exportação/Backup e exige confirmação.

Nenhuma dessas ações altera a mensagem na conta Outlook.
