# Prompt para agente de IA — Implementação da aba Controle FUST
**Versão:** 2.0

## Papel

Atue como Engenheiro de Software Sênior / Full Stack, com domínio de arquitetura de aplicações, UX/UI, SQL, MySQL, integração de e-mails, transações e testes automatizados.

Implemente a aba **Controle FUST** no projeto existente. A funcionalidade deve reutilizar a aba E-mail e integrar-se ao banco `projeto_fust`, sem criar uma solução paralela.

## Decisões funcionais obrigatórias

Considere estas decisões como requisitos confirmados:

1. Na primeira abertura de um e-mail, criar automaticamente um registro de Controle FUST. **Não criar o chamado nessa etapa.**
2. O campo **Parceiro** representa o parceiro responsável pelo chamado (`chamados.parceiro_responsavel_id`).
3. **RAT enviado** possui um valor atual por chamado (`SIM`, `NAO`, `NOC`) e deve manter histórico de todas as alterações.
4. **Implantado** representa o parceiro responsável pela implantação (`chamados.parceiro_implantacao_id`), não um indicador booleano.
5. O **Status do controle** é atualizado manualmente pelo usuário. Não derivar automaticamente do status do chamado ou do preenchimento do formulário.

Não reinterpretar nem substituir essas decisões.

## 1. Análise obrigatória antes de codificar

Inspecione o repositório e identifique:
- stack e versões;
- estrutura de pastas;
- navegação e abas;
- implementação da aba E-mail;
- modelo e persistência dos e-mails extraídos;
- autenticação e usuários, se existentes;
- componentes de tabela, filtros, modal, formulários e notificações;
- camada de acesso ao banco e migrations;
- schema real do banco `projeto_fust`.

Não presuma nomes de tabelas ou colunas do módulo de e-mail. Confirme os identificadores e tipos reais. Reutilize serviços e componentes existentes.

Apresente um plano técnico curto antes de implementar. Em seguida, execute o trabalho incrementalmente.

## 2. Comportamento de criação do controle

Ao abrir um e-mail pela primeira vez no fluxo de Controle FUST:

1. Obtenha o identificador persistente do e-mail.
2. Consulte se já existe um Controle FUST para esse e-mail.
3. Se não existir, crie o controle automaticamente.
4. Se existir, carregue o registro existente.
5. Nunca crie um chamado como efeito colateral da abertura.
6. Garanta unicidade da referência ao e-mail no banco e implemente operação idempotente.
7. Permita que o controle exista com `chamado_id` nulo.

A criação do controle deve ser resiliente a cliques repetidos, recarregamentos e requisições concorrentes. Não dependa apenas de uma verificação no frontend: imponha unicidade no banco e trate conflito no backend.

Inspecione o schema do módulo de e-mail antes de propor a FK. Se os e-mails estiverem em outro banco ou serviço, use a estratégia de referência já adotada pelo projeto; não crie uma FK impossível entre bancos/serviços.

## 3. Modelo de dados e migrations

O modelo `projeto_fust` documentado possui 12 tabelas operacionais, de domínio e histórico. Inspecione a versão real antes de alterar.

### Controle FUST

O schema descrito não possui uma tabela de controle vinculada a e-mail. Proponha migration para uma entidade como `controle_fust`, com:
- PK;
- referência única ao e-mail de origem;
- `chamado_id` opcional;
- status manual do controle;
- `created_at` e `updated_at`;
- referência ao usuário responsável pela alteração, se houver identidade de usuário disponível.

Defina a FK e o tipo da referência ao e-mail somente após inspecionar a implementação real. Se a referência não puder ser FK, documente como será garantida sua integridade.

A lista definitiva de status do controle ainda não foi aprovada. Apresente como proposta `PENDENTE PREENCHIMENTO`, `EM ANDAMENTO`, `CONCLUÍDO`, `CANCELADO`, mas não a trate como decisão confirmada. Solicite validação ou mantenha-a configurável sem inventar estados definitivos. A alteração de status é sempre manual.

### RAT enviado

Não reutilize `chamados.rat`: esse campo guarda o identificador/número da RAT.

Proponha migration para:
- `chamados.rat_enviado`, com valores `SIM`, `NAO`, `NOC`;
- tabela `historico_rat_enviado`, com chamado, valor anterior, valor novo, `created_at`, observação e usuário responsável se disponível.

O valor atual é único por chamado. Toda alteração real deve gerar evento histórico. Não registrar evento quando o valor não mudar. Defina valor inicial `NAO` de forma consistente e registre o estado inicial no histórico quando o chamado for criado ou migrado, evitando histórico incompleto. Verifique suporte a CHECK na versão real do MySQL.

### Outros campos

- Pendência: validar opções `AP`, `DATACOM`, `FW`, `SW`, `INFRA`, `ISOLADOS`, `LINK`, `NORMALIZADO`, `PENDENCIA ESCOLA`, `REFORMA`, `TROCA`, `VANDALISMO B.O`. Avaliar domínio/tabela se for administrável.
- `chamados.trocar_equipamento`: booleano, apresentado como SIM/NAO.
- `chamados.status_vivo`: texto livre.
- `chamados.descricao_problema`: ESCOPO.
- AP: leitura da `vw_inep_quantidade_ap_atual`.

Não executar migration destrutiva sem plano de preservação e rollback.

## 4. Tabela principal

Criar a aba **Controle FUST**, no padrão visual da aba E-mail.

A tabela exibe somente:
- Título (extraído);
- Recebido em;
- Status (status manual do Controle FUST).

Adicionar pesquisa e filtros por título, número do chamado, INEP, escola, status do controle, status do chamado, período de recebimento, UF, município e parceiro, conforme os dados disponíveis. Permitir combinar filtros, ordenar e paginar.

O título e a data são dados do e-mail original. Não sobrescrevê-los com valores editados no formulário.

## 5. Modal de controle

Ao selecionar uma linha, abrir modal responsivo, organizado por seções.

### Identificação
- Nº CHAMADO VIVO: `chamados.numero_chamado_vivo`;
- INEP: texto com oito caracteres, preservando zeros à esquerda;
- ESCOLA, UF e MUNICÍPIO: derivados de `inep`;
- DATA VIVO: `chamados.data_vivo`;
- ESCOPO: `chamados.descricao_problema`, pré-preenchido com descrição da falha extraída.

Consultar escola pelo INEP. Não duplicar os dados escolares no chamado. Se não houver INEP correspondente, informar o usuário; não inventar nem cadastrar automaticamente sem permissão.

### Agendamento e visitas
- Data do agendamento: `visitas.data_agendamento`;
- Data da visita: `visitas.data_visita`;
- Parceiro executor: `visitas.id_parceiro`;
- histórico/quantidade: calculado pelos registros de `visitas`.

Cada tentativa é um registro independente. Preservar status `AGENDADA`, `REALIZADA`, `CANCELADA`, `NAO_REALIZADA` e as regras de data/motivo já estabelecidas no schema. Não armazenar lista de datas ou contagem como texto.

O parceiro executor da visita é diferente do parceiro responsável pelo chamado e do parceiro de implantação.

### Situação operacional
- STATUS: `chamados.status_codigo`, usando os valores cadastrados em `status_chamado`;
- OBS: `chamados.observacao`;
- PENDÊNCIA: select com as opções definidas acima;
- EQPT TROCA: `chamados.trocar_equipamento`, booleano;
- STATUS VIVO: `chamados.status_vivo`, texto livre.

### Parceiros
- DATA DO ACIONAMENTO: `chamados.data_acionamento_parceiro`;
- PARCEIRO: `chamados.parceiro_responsavel_id`;
- IMPLANTADO: `chamados.parceiro_implantacao_id`.

Carregar os dois selects da tabela `parceiro`. Não usar texto livre. Registrar alterações em `historico_parceiro_chamado`. Não confundir esses vínculos com o parceiro executor registrado em cada visita.

### RAT enviado
Select `SIM`, `NAO`, `NOC`, com valor atual por chamado e histórico em `historico_rat_enviado`. O número/identificador da RAT continua separado em `chamados.rat`.

### AP
Consultar `vw_inep_quantidade_ap_atual` pelo INEP. Campo somente leitura. Se não houver valor, mostrar indicação explícita. Alterações devem ocorrer pelo fluxo de histórico de quantidade de AP.

## 6. Criação e associação de chamados

O Controle FUST pode existir sem chamado.

- Criar chamado somente após ação explícita do usuário.
- Antes de criar, consultar `numero_chamado_vivo`.
- Se já existir, permitir associar ao chamado existente.
- Se não existir, permitir criar e associar em uma transação.
- A criação do chamado deve registrar o histórico inicial de status e os históricos iniciais de parceiros não nulos, conforme o modelo.
- Não criar chamado automaticamente ao abrir e-mail.
- Campos que dependem de chamado devem ficar em estado apropriado enquanto não houver associação.

## 7. Histórico e transações

Executar na mesma transação:
- criação do chamado + associação ao controle + históricos iniciais;
- alteração de status do chamado + `historico_status_chamado`;
- alteração de parceiro responsável/implantação + `historico_parceiro_chamado`;
- alteração de RAT enviado + `historico_rat_enviado`;
- criação de visita + histórico inicial;
- alteração de status da visita + histórico.

Evitar eventos duplicados. Tratar concorrência com bloqueio de linha (`SELECT ... FOR UPDATE`) quando necessário. O backend é a autoridade das regras e validações.

## 8. Interface e usabilidade

- Reutilizar padrões e componentes da aba E-mail.
- Diferenciar dados extraídos, dados derivados e campos manuais.
- Mostrar carregamento, erro, sucesso e ausência de resultados.
- Avisar sobre alterações não salvas.
- Confirmar fechamento do modal quando houver alterações pendentes.
- Não perder dados em falhas de rede; implementar tratamento apropriado.
- Garantir responsividade e acessibilidade.

## 9. Testes obrigatórios

Testar:
- primeira abertura cria controle e não cria chamado;
- reabertura recupera o mesmo controle;
- requisições concorrentes não duplicam controle;
- controle sem chamado;
- criação explícita de chamado;
- associação a chamado existente;
- duplicidade de número VIVO;
- INEP válido, inexistente e com zeros à esquerda;
- filtros combinados;
- mudança manual de status do controle;
- mudança de RAT com histórico e ausência de histórico quando não houver mudança;
- alteração de parceiro responsável e de implantação;
- parceiro executor independente por visita;
- visitas realizadas, não realizadas, canceladas e novas tentativas;
- consulta de AP;
- falha em transação e rollback;
- compatibilidade com a aba E-mail.

## 10. Critérios de conclusão

Entregar:
1. Aba Controle FUST funcional.
2. Componentes, serviços e tipos organizados conforme arquitetura existente.
3. Migrations versionadas e seguras.
4. Testes automatizados.
5. Documentação técnica e dos endpoints/serviços.
6. DER e dicionário atualizados se o banco mudar.
7. Resumo de arquivos criados/modificados.
8. Lista explícita de decisões ainda pendentes.

## Diretriz final

Priorize integridade referencial, idempotência, rastreabilidade e consistência dos dados. Não invente estrutura do módulo de e-mail nem estados definitivos do Controle FUST. Analise o projeto real, explique as decisões técnicas e implemente incrementalmente. Preserve o comportamento da aba E-mail.
