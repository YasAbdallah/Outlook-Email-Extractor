# Especificação funcional — Controle FUST
**Versão:** 2.0  
**Banco relacionado:** `projeto_fust`

## 1. Objetivo

A aba **Controle FUST** transforma e-mails extraídos em registros operacionais de acompanhamento. Ela deve reutilizar os dados da aba E-mail e integrar-se ao banco `projeto_fust`, mantendo separados o registro de controle, o e-mail de origem e o chamado operacional.

## 2. Decisões funcionais confirmadas

1. **Criação do controle:** ao abrir um e-mail pela primeira vez, o sistema cria automaticamente um registro de controle. Essa ação **não cria um chamado**.
2. **Parceiro:** o campo principal “Parceiro” representa o parceiro responsável pelo chamado (`chamados.parceiro_responsavel_id`).
3. **RAT enviado:** existe um valor atual por chamado (`SIM`, `NAO` ou `NOC`), e toda alteração deve ser registrada em histórico.
4. **Implantado:** representa o parceiro responsável pela implantação (`chamados.parceiro_implantacao_id`), não um booleano.
5. **Status do controle:** é atualizado manualmente pelo usuário. Não deve ser inferido automaticamente do status operacional do chamado nem do preenchimento do formulário.

## 3. Separação dos conceitos

- **E-mail:** registro original extraído, com título, recebimento, conteúdo e identificador.
- **Controle FUST:** registro de acompanhamento associado ao e-mail. Pode existir sem chamado vinculado.
- **Chamado:** entidade operacional em `chamados`, criada somente por ação explícita do usuário.
- **Status do controle:** estado manual do acompanhamento.
- **Status do chamado:** estado operacional de `chamados.status_codigo`.
- **RAT enviado:** estado atual por chamado, separado do identificador da RAT (`chamados.rat`).

## 4. Comportamento ao abrir um e-mail

Na primeira abertura de um e-mail elegível para Controle FUST:

1. Identificar o e-mail por seu identificador persistente na estrutura existente do módulo de e-mail.
2. Verificar se já existe um controle associado.
3. Se não existir, criar um registro de Controle FUST vinculado ao e-mail.
4. Se já existir, carregar o controle existente, sem duplicá-lo.
5. Não criar nem alterar automaticamente um chamado.
6. A operação deve ser idempotente, protegida por restrição única sobre a referência do e-mail.
7. Se a criação falhar, apresentar erro e permitir nova tentativa sem gerar duplicidade.

O registro de controle deve poder existir com `chamado_id` nulo até que o usuário decida criar ou associar um chamado.

## 5. Tabela principal

Exibir somente:
- **Título (extraído)**
- **Recebido em**
- **Status** (status manual do Controle FUST)

Disponibilizar pesquisa e filtros por título, número do chamado, INEP, escola, status do controle, status do chamado, período de recebimento, UF, município e parceiro, conforme dados disponíveis. Filtros devem combinar-se, com ordenação e paginação.

O título e a data de recebimento são provenientes do e-mail original e não devem ser sobrescritos pelo formulário de controle.

## 6. Formulário em modal

Ao selecionar uma linha, abrir modal dividido em seções.

### 6.1 Identificação do chamado
- Nº CHAMADO VIVO: texto; extraído do e-mail ou informado manualmente.
- INEP: armazenado como texto de oito caracteres para preservar zeros à esquerda.
- ESCOLA, UF e MUNICÍPIO: derivados do cadastro `inep`.
- DATA VIVO: `chamados.data_vivo`.
- ESCOPO: `chamados.descricao_problema`, inicialmente preenchido com a descrição da falha extraída do e-mail.

O INEP deve consultar `inep`. Se não houver correspondência, informar o usuário. Não inventar dados escolares nem criar escola automaticamente sem fluxo e permissão definidos.

### 6.2 Agendamento e visitas
- Data do agendamento: `visitas.data_agendamento`.
- Data da visita: `visitas.data_visita`.
- Parceiro executor da visita: `visitas.id_parceiro`.
- Quantidade/histórico de visitas: calculado a partir dos registros em `visitas`; não armazenar como texto.
- Status da visita: `AGENDADA`, `REALIZADA`, `CANCELADA`, `NAO_REALIZADA`.

Cada tentativa é um registro independente. Não sobrescrever tentativas anteriores. Respeitar as regras de datas e motivos definidas no schema.

O parceiro executor da visita é distinto do parceiro responsável pelo chamado e do parceiro de implantação.

### 6.3 Situação operacional
- STATUS: `chamados.status_codigo`, com valores existentes em `status_chamado`.
- OBS: `chamados.observacao`.
- PENDÊNCIA: `chamados.pendencia`, select com opções:
  `AP`, `DATACOM`, `FW`, `SW`, `INFRA`, `ISOLADOS`, `LINK`, `NORMALIZADO`, `PENDENCIA ESCOLA`, `REFORMA`, `TROCA`, `VANDALISMO B.O`.
- EQPT TROCA: booleano `chamados.trocar_equipamento`, apresentado como SIM/NAO.
- STATUS VIVO: texto livre em `chamados.status_vivo`.

A lista de pendências deve ser validada no backend. Avaliar tabela de domínio caso precise ser administrável ou reutilizada.

### 6.4 Parceiros
- DATA DO ACIONAMENTO: `chamados.data_acionamento_parceiro`.
- PARCEIRO: parceiro responsável pelo chamado, `chamados.parceiro_responsavel_id`.
- IMPLANTADO: parceiro responsável pela implantação, `chamados.parceiro_implantacao_id`.

Ambos devem ser selects alimentados por `parceiro`, não campos livres. São relações distintas e devem gerar eventos em `historico_parceiro_chamado` quando alteradas.

### 6.5 RAT enviado
- Select com `SIM`, `NAO`, `NOC`.
- Um valor atual por chamado.
- Valor padrão proposto: `NAO`.
- O identificador/número da RAT permanece no campo separado `chamados.rat`.
- Toda mudança de valor deve gerar histórico, sem registrar alterações em que o valor anterior e o novo sejam iguais.

## 7. AP

Consultar `vw_inep_quantidade_ap_atual` pelo INEP. O valor é somente leitura no formulário do chamado. Atualizações devem ocorrer pelo fluxo de histórico de quantidade de AP, em `historico_quantidade_ap`.

## 8. Integração e persistência

O Controle FUST deve manter referência única ao e-mail de origem. Como o schema `projeto_fust` atual não contém uma entidade de controle de e-mail descrita na modelagem inicial, o agente deve inspecionar o schema real e propor migration para uma tabela de controle (por exemplo, `controle_fust`) relacionada ao identificador persistente do e-mail existente. Não presumir o nome ou tipo da tabela de e-mails.

A tabela de controle deve suportar:
- identificador próprio;
- referência única ao e-mail;
- `chamado_id` opcional, inicialmente nulo;
- status manual do controle;
- `created_at` e `updated_at`;
- usuário responsável pela última alteração, se o sistema possuir autenticação e identificação de usuários.

A lista final de status do controle ainda precisa de confirmação. Sugestões iniciais: `PENDENTE PREENCHIMENTO`, `EM ANDAMENTO`, `CONCLUÍDO`, `CANCELADO`. Não implementar essa lista como definitiva sem validar com o responsável pelo produto. O status deve ser alterado manualmente.

## 9. Ajustes de banco para RAT

O schema atual possui `chamados.rat`, destinado ao identificador da RAT. Não reutilizar esse campo para SIM/NAO/NOC.

Propor:
- `chamados.rat_enviado` para o valor atual;
- uma tabela `historico_rat_enviado` ligada a `chamados`, com valor anterior, valor novo, data/hora do evento, observação e, se disponível, usuário responsável.

Validar CHECK para `SIM`, `NAO`, `NOC` de acordo com a versão efetiva do MySQL. O valor inicial `NAO` e o registro inicial no histórico devem ser implementados de forma consistente. Mudança do campo atual e inclusão do histórico devem ocorrer na mesma transação.

## 10. Regras de criação e associação de chamados

- Abrir o e-mail cria somente o Controle FUST.
- Criar chamado exige ação explícita do usuário.
- Antes de criar, verificar `numero_chamado_vivo` para evitar duplicidade.
- Se o chamado já existir, permitir associar o controle ao chamado existente.
- Se não existir, permitir criar o chamado e associá-lo ao controle em uma transação.
- Um controle sem chamado deve continuar consultável e editável nos campos que não dependam de chamado.
- Não criar registros operacionais incompletos apenas por abrir o e-mail.

## 11. Histórico e transações

Usar transações para:
- criação do chamado e associação ao controle;
- alteração de status do chamado e `historico_status_chamado`;
- alteração de parceiro responsável/implantação e `historico_parceiro_chamado`;
- alteração de RAT enviado e `historico_rat_enviado`;
- criação/alteração de visita e `historico_status_visita`.

Não registrar eventos sem mudança real. Tratar concorrência com bloqueio apropriado (`SELECT ... FOR UPDATE`) quando necessário.

## 12. Interface e qualidade

- Reutilizar layout, componentes, serviços e padrões da aba E-mail.
- Modal responsivo dividido em seções.
- Diferenciar campos extraídos, derivados e manuais.
- Indicar campos não encontrados e dados ainda não salvos.
- Confirmar fechamento com alterações pendentes.
- Exibir estados de carregamento, erro, sucesso e lista vazia.
- Implementar validação no frontend e backend.
- Evitar consultas N+1; usar paginação e filtros no servidor quando apropriado.
- Preservar integralmente o e-mail original e os dados extraídos.

## 13. Critérios de aceitação

1. Primeira abertura cria um Controle FUST automaticamente.
2. A abertura não cria chamado.
3. Reabrir o mesmo e-mail recupera o controle existente sem duplicar.
4. O controle pode existir sem chamado associado.
5. O status do controle é manual.
6. Parceiro representa o responsável pelo chamado.
7. Implantado representa o parceiro de implantação.
8. Parceiro executor da visita permanece separado.
9. RAT enviado tem valor atual por chamado e histórico de alterações.
10. O número/identificador da RAT permanece separado do status de envio.
11. INEP preenche os dados escolares por relacionamento.
12. Visitas são registros independentes e preservam tentativas anteriores.
13. AP é consultado pela view.
14. Chamados só são criados por ação explícita.
15. Associação a chamado existente evita duplicidade.
16. Todas as operações críticas preservam integridade e histórico.
17. A aba E-mail continua funcionando.

## 14. Entregáveis

- Aba Controle FUST.
- Componentes e serviços.
- Migrations necessárias.
- Testes automatizados.
- Documentação técnica.
- Atualização do DER e dicionário de dados, caso haja alterações no banco.
- Relação de arquivos criados/modificados e decisões pendentes.

## 15. Diretriz final

Antes de alterar o banco, inspecionar o schema real e comparar com a documentação do `projeto_fust`. Não assumir estruturas não confirmadas. Não implementar regras pendentes como definitivas. Priorizar integridade referencial, rastreabilidade, idempotência e compatibilidade com a aplicação existente.
