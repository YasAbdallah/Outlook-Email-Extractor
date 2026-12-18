# Relatório — Análise CSV × SQL e importação completa (`projeto_fust`)

Data: 2026-12-17
Fontes analisadas:
- `docs/formulario_controle/Analise/CONTROLE FUST(SUSTENTAÇÃO).csv` (Windows-1252, separador `;`, 6.198 linhas de dados, 20 colunas)
- `docs/formulario_controle/Analise/emails_projeto_fust-2026-12-17.sql` (export de e-mails: 163 números de chamado únicos, 114 descrições não nulas, 116 UPDATEs de encerramento → `NORMALIZADO`)
- Schema real em `db/init/01-schema.sql` e dumps em `docs/formulario_controle/estrutura_bd_projeto_fust/`
- Regras de negócio em `docs/formulario_controle/01_especificacao_funcional_controle_fust_v2.md`

## 1. Arquivo gerado

- **`docs/formulario_controle/Analise/projeto_fust_importacao_completa_2026-12-17.sql`** (~3,37 MB, UTF-8 sem BOM)
- O SQL original de e-mails foi mantido intacto; o novo script é aditivo e idempotente.
- O script **não contém `CREATE DATABASE` nem `USE`**: selecione o banco antes de executar (ex.: `mysql -u root -p projeto_fust < ...`). Ele inicia com `SET NAMES utf8mb4;`.

### O que o script faz
1. Cria a tabela de staging `controle_fust_csv_importacao` e recarrega **todas as 6.198 linhas e 20 colunas originais** do CSV, mais colunas normalizadas e os controles `fechado_email` e `eh_primario`.
2. Garante os domínios `status_chamado`, `status_visita`, `status_pac` com `INSERT IGNORE`.
3. Semeia `parceiro` (133 nomes canônicos) sem duplicar (`NOT EXISTS`).
4. Insere INEPs ausentes com `INSERT IGNORE` e só atualiza registros com placeholder `ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)` — o cadastro oficial nunca é sobrescrito.
5. Faz upsert dos chamados do CSV (uma linha primária por número canônico) e insere os 2 chamados que só existem no SQL de e-mails (`INC10680680`, `INC10685457`).
6. Aplica o overlay das 114 descrições extraídas dos e-mails em `chamados.descricao_problema`.
7. Registra históricos iniciais/transições de status, parceiros (RESPONSAVEL/IMPLANTACAO), visitas e quantidade de AP (`historico_quantidade_ap`).
8. Gera visitas a partir das datas válidas de agendamento/visita; visitas e históricos são deduplicados por `NOT EXISTS`.

Todas as etapas podem ser reexecutadas sem duplicar dados.

## 2. Mapeamento CSV → schema

| Coluna do CSV | Destino |
| --- | --- |
| `NºCHAMADOVIVO` | `chamados.numero_chamado_vivo` (normalizado; original no staging) |
| `INEP` | `inep.inep` + `chamados.id_inep` |
| `ESCOLA` | `inep.nome_escola` (nome canônico; original no staging) |
| `DATA VIVO` | `chamados.data_vivo` |
| `UF` | `inep.uf` (nome → sigla, fallback prefixo IBGE) |
| `MUNICIPIO` | `inep.municipio` (fallback `MUNICÍPIO NÃO INFORMADO`) |
| `Data do agendamento Parceiro` | `visitas.data_agendamento` |
| `DATA DA VISITA` | `visitas.data_visita` |
| `RAT ENVIADO` | **somente staging** (spec exige campo próprio; não existe no schema; não usar `chamados.rat`) |
| `STATUS` | `chamados.status_codigo` (com `CONCLUÍDO` → `CONCLUIDO`) |
| `OBS` | `chamados.observacao` |
| `PENDENCIA` | `chamados.pendencia` |
| `EQPT TROCA` | `chamados.trocar_equipamento` (booleano; texto original no staging) |
| `STATUS VIVO` | `chamados.status_vivo` (truncado em 50; original no staging) |
| `QNTD VISITAS` | **somente staging** (sem coluna equivalente) |
| `DATA DO ACIONAMENTO` | `chamados.data_acionamento_parceiro` |
| `PARCEIRO` | `chamados.parceiro_responsavel_id` |
| `IMPLANTADO` | `chamados.parceiro_implantacao_id` |
| `ESCOPO` | `chamados.descricao_problema` (fallback; descrição de e-mail prevalece) |
| `AP` | `historico_quantidade_ap.quantidade_ap` (um snapshot por INEP) |

## 3. Normalizações e decisões

### Números de chamado
- Removidos sufixos `.` e `/\d+` e espaços nas pontas para a chave canônica (`numero_chamado_normalizado`); o valor bruto permanece em `n_chamado_vivo_original`.
- 6.198 linhas → 6.195 com número válido (`INC...`/`RITM...`) → **6.154 números canônicos** únicos.
- 40 grupos tinham mais de uma linha (39 com 2 linhas e 1 com 3 linhas); 2 números brutos idênticos com espaços diferentes (`INC10555022`, `INC8110395`) e demais variantes de ponto/sufixo.
- 3 valores não numéricos (`CONF.FW`, `Marcelino`, `Katia`) ficam **apenas no staging**.
- 17 chamados `RITM` válidos foram importados normalmente.

### Escolha da linha primária (`eh_primario = 1`)
Por número canônico: maior `DATA VIVO` válida; em empate, maior completude (ESCOPO/OBS/PENDENCIA/PARCEIRO/IMPLANTADO/datas/STATUS VIVO/AP), depois maior ESCOPO, depois linha mais recente. Campos vazios da primária são completados por outra linha do **mesmo INEP** dentro do grupo.
Todas as linhas continuam no staging e todas as datas de visita válidas do grupo podem gerar visitas independentes.

**Grupos com conflito de status/INEP (linha escolhida em negrito):**

| Número canônico | Linhas (número bruto / INEP / data / status / parceiro) |
| --- | --- |
| `INC8008450` | **INC8008450 / 29951720 / 2025-09-13 / NORMALIZADO / NOC**; INC8008450/1 / 29951720 / 2025-09-10 / CONCLUIDO / Synked |
| `INC8176722` | **INC8176722. / 26175363 / 2025-10-04 / NORMALIZADO / NOC**; INC8176722 / 26175363 / 2025-10-01 / CONCLUIDO / Synked |
| `INC8427692` | **INC8427692/02 / 26188783 / 2025-12-03 / CONCLUIDO / Jamil / JSX**; INC8427692 / 26188783 / 2025-11-05 / NORMALIZADO / NOC |
| `INC8510493` | **INC8510493 / 29951720 / 2025-11-17 / CONCLUIDO / Jamil / JSX**; INC8510493. / 29951720 / 2025-11-17 / NORMALIZADO / NOC |
| `INC9148457` | **INC9148457 (com espaço inicial) / 35007210 / 2026-03-07 / NORMALIZADO / NOC**; INC9148457 / 35007210 / 2026-03-05 / CONCLUIDO / Dantec |
| `INC9427054` | **INC9427054 / 41138228 / 2026-04-27 / CONCLUIDO / RG**; INC9427054 (com espaço final) / 29165261 / 2026-04-06 / CONCLUIDO / Tecnodesk — **dois INEPs diferentes** |

Os demais 34 grupos multi-linha têm mesmo INEP e mesma escola; divergências ficam visíveis no staging.

### INEP / localização / escola
- `1917552` (7 dígitos, linha `INC8579967`) corrigido para `33099871`, conforme o próprio texto da coluna ESCOLA. Resultado: 1.746 INEPs distintos.
- UF: nome do CSV convertido para sigla (ex.: `SÃO PAULO - INT` → `SP`); quando ausente, prefixo IBGE do INEP. Nenhum INEP ficou sem UF.
- 212 linhas com `#N/D` em UF/MUNICÍPIO (86 INEPs sem localização no CSV). UF veio do prefixo; município ficou `MUNICÍPIO NÃO INFORMADO` (86 no banco novo; 66 no clone, pois 20 INEPs já tinham município oficial).
- **Conflitos UF × prefixo IBGE:** `29170036` (CSV: Espírito Santo/Serra; prefixo BA; oficial no DB: BA/Nazaré), `33076219` (CSV Bahia/Simões Filho; prefixo RJ), `33083274` (CSV Bahia/Cruz das Almas; prefixo RJ), `33101477` (CSV Bahia/Valença; prefixo RJ). Para os 3 sem cadastro oficial, adotou-se a UF do CSV (BA). Para `29170036`, o cadastro oficial foi preservado.
- Escola: limpeza de prefixos `INEP - NNNNNNNN - `, `Escola:`, sufixos após `|`, sufixos de assunto (`- 1919518 - FW DOWN...`), códigos numéricos iniciais e espaços. Em 278 INEPs havia mais de uma variante após a limpeza; escolheu-se a mais frequente (desempate: maior nome, depois ordem alfabética). Todas as variantes originais permanecem no staging para auditoria. Exemplos: `41353889` (`VILA DIANA CMEI` vs `VILA DIANA C M E I`), `43171419` (nome curto vs nome completo).

### Parceiros
- União normalizada de `PARCEIRO` + `IMPLANTADO` (caixa/acento/espaços), com catálogo canônico curado para os 22 nomes conhecidos (`Jamil / JSX`, `Tecnodesk`, `RG`, `NOC`, `Synked`, `VCM`, `Tecnocenter`, `Inovatech`, `Start`, `Infracom`, `Inovae`, `Jamil`, `Isytech`, `Dantec`, `MHS`, `Spread`, `Sitech`, `Jacó`, `Gowise`, `S/N`, `Pendente`, `Uncoder`).
- Total criado em `parceiro`: **133 nomes**, preservando valores literais e códigos curtos encontrados no CSV (inclui `S/N`, `Pendente`, `C`, `HF`, `TZ`, `ERIC`, `RG` etc.).
- Valores inválidos descartados do vínculo (`#N/D`, `N/d`, `00/01/1900`, vazio, `Ap entregue parceirona ciente 04/12`, `INC8683343`) ficam apenas no staging. `IMPLANTADO` válido está em `chamados.parceiro_implantacao_id`; `inep.parceiro_implantacao_id` não é alterado.

### Status e encerramentos por e-mail
- `CONCLUÍDO` → `CONCLUIDO`; os demais códigos já existiam no domínio.
- 116 UPDATEs de encerramento no SQL original:
  - 113 números aparecem no CSV; 73 já tinham status CSV `NORMALIZADO` e 40 foram convertidos para `NORMALIZADO` (registrando transição no histórico).
  - 3 números (`INC10700519`, `INC10698979`, `INC10656903`) não existem no CSV nem nos INSERTs do SQL original → no-op.
- `INC10680680` e `INC10685457` (ausentes do CSV) foram inseridos com os dados do SQL de e-mails (`PENDENTE AGENDAMENTO`, `2026-12-09`, descrição preservada).

### Datas, visitas e AP
- Datas convertidas de `DD/MM/AAAA` para `DATE/DATETIME`. Valores inválidos ficam somente no staging:
  - `DATA DA VISITA`: 1 valor (`Não Agendar`, linha `CONF.FW`, linha CSV 1677)
  - `Data do agendamento Parceiro`: 35 valores (ex.: `Envio`, `em analise`, `fw e dt com tec`)
  - `DATA DO ACIONAMENTO`: 37 valores
  - `DATA VIVO`: 1 linha vazia (`INC7814072`, INEP `52023265`) → `chamados.data_vivo = NULL` (não há data real para preencher; o chamado e os demais campos foram importados)
- Regra de visitas:
  - Chamados `AGENDADO`/`PENDENTE AGENDAMENTO` com data válida → visita `AGENDADA`, `data_visita = NULL`, `data_agendamento = COALESCE(agendamento, visita)`.
  - Demais status com `DATA DA VISITA` válida → visita `REALIZADA`.
  - 6.038 combinações (chamado + parceiro + datas/status) geradas; 2 duplicatas exatas removidas (`INC8302489`, `INC10555022`) → **6.036 visitas** (26 `AGENDADA`, 6.010 `REALIZADA`).
- `STATUS VIVO`: 182 linhas preenchidas; 5 valores têm 80 caracteres e foram truncados em 50 em `chamados.status_vivo` (texto completo no staging).
- `EQPT TROCA`: 483 linhas preenchidas; mapeadas para `trocar_equipamento = 1` (detalhe textual — `1 AP`, `INFRA`, `LINK`, `Cabo`, etc. — no staging).
- `AP`: 1.534 INEPs com valor numérico (1 a 27, constante por INEP no CSV) receberam 1 snapshot em `historico_quantidade_ap` usando a maior `DATA VIVO` válida do INEP. Nenhum snapshot ficou sem data.
- `RAT ENVIADO`: `SIM` 5.197, `NOC` 873, `NÃO` 93, `Drive Synked` 34, vazio 1 — preservado integralmente no staging.
- `QNTD VISITAS`: 752 linhas preenchidas — preservado no staging.

## 4. O que permanece apenas no staging

A tabela `controle_fust_csv_importacao` guarda todas as linhas e colunas originais do CSV. Ficam nela, sem coluna destino no schema real:
- campos sem equivalente: `RAT ENVIADO`, `QNTD VISITAS`, detalhe textual de `EQPT TROCA`, `UF`/`MUNICIPIO`/`ESCOLA` originais, todas as datas em texto e o `AP` original;
- registros não importados como chamados: 3 números inválidos (`CONF.FW`, `Marcelino`, `Katia`);
- textos inválidos de datas (1 visita, 35 agendamentos, 37 acionamentos);
- linhas duplicadas/variantes não primárias de grupos canônicos;
- valores `STATUS VIVO` completos acima de 50 caracteres;
- variantes de nomes de escola/parceiro descartadas na canonicalização.

## 5. Validação executada

Banco descartável `oee_test` no container `projeto_fust_db`, removido ao final. Foram testados dois cenários, cada um com **duas execuções consecutivas** do SQL (idempotência confirmada — contagens idênticas na 2ª execução):

| Indicador | Schema novo (zerado) | Clone do `projeto_fust` atual |
| --- | ---: | ---: |
| Linhas no staging | 6.198 | 6.198 |
| Parceiros | 133 | 133 |
| INEPs | 1.746 | 101.301 (100.000 oficiais preservados + 100 placeholders preenchidos + 1.201 novos) |
| Chamados | 6.156 | 6.156 (163 existentes + 5.993 novos) |
| Visitas | 6.036 | 6.036 |
| Histórico de status | 6.196 | 6.335 (199 históricos prévios preservados + novos) |
| Histórico de parceiro | 10.993 | 10.993 |
| Histórico de status de visita | 6.036 | 6.036 |
| Histórico de quantidade de AP | 1.534 | 1.534 |

Conferências adicionais (clone e schema novo):
- 0 divergências entre o último histórico de status e `chamados.status_codigo`.
- 0 chamados sem histórico inicial; 0 visitas sem histórico inicial.
- 0 chamados sem INEP; 0 FKs órfãs de status/parceiro.
- 0 visitas duplicadas; 0 snapshots de AP duplicados.
- 0 placeholders de escola restantes; 100 placeholders da base atual preenchidos.
- **0 alterações em qualquer linha oficial da tabela `inep`** no cenário de clone (comparação campo a campo das 100.000 linhas oficiais antes × depois).
- `INC10680680` e `INC10685457` presentes; descrições de e-mail preservadas.

Distribuição final de status dos 6.156 chamados:

| Status | Qtd |
| --- | ---: |
| `CONCLUIDO` | 5.053 |
| `NORMALIZADO` | 973 |
| `IMPRODUTIVA EQUIPAMENTO` | 75 |
| `PENDENTE AGENDAMENTO` | 31 |
| `AGENDADO` | 17 |
| `IMPRODUTIVA CLIENTE` | 7 |

## 6. Como importar

Com o banco `projeto_fust` já selecionado (o script não contém `USE`):

```bash
docker exec -i projeto_fust_db mysql -uroot -p --default-character-set=utf8mb4 projeto_fust \
  < docs/formulario_controle/Analise/projeto_fust_importacao_completa_2026-12-17.sql
```

Ou, se preferir um cliente MySQL local:

```bash
mysql -h 127.0.0.1 -u root -p --default-character-set=utf8mb4 projeto_fust \
  < docs/formulario_controle/Analise/projeto_fust_importacao_completa_2026-12-17.sql
```

## 7. Pendências / observações para revisão humana

1. `RAT ENVIADO` continua sem coluna própria no schema; para sair do staging é necessário criar uma coluna/tabela específica (não foi usado `chamados.rat` por decisão da especificação).
2. `INC7814072` está com `data_vivo` nula porque o CSV não traz data; confirmar se existe data em outra fonte.
3. 278 INEPs tinham grafias divergentes de escola no CSV; a escolha foi heurística (mais frequente). O staging permite conferir todas as variantes.
4. Conflito de UF `29170036`: no clone prevaleceu o cadastro oficial (BA/Nazaré); em banco novo sem esse INEP, o CSV traria ES/Serra. Validar qual é o correto.
5. `INC9427054` aparece no CSV com dois INEPs distintos; a linha de `41138228` foi a primária e a de `29165261` ficou preservada no staging.
6. Parceiros literais do CSV (ex.: `S/N`, `Pendente`, `C`, `HF`, `TZ`) foram criados como registros de `parceiro` para não perder vínculo. Se não forem parceiros reais, podem ser normalizados/desativados depois.
7. Nenhum arquivo rastreado do repositório foi alterado nesta tarefa; os artefatos estão em `docs/formulario_controle/Analise/` (pasta atualmente não rastreada).
