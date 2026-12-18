# Relatório — Análise da "Planilha PAC(PAC).csv" × tabela `pac` (`projeto_fust`)

Data: 2026-12-18

## 1. Resumo

| Item | Resultado |
| --- | --- |
| CSV analisado | `docs/formulario_controle/Analise/Planilha PAC(PAC).csv` |
| Schema de referência | `docs/formulario_controle/estrutura_bd_projeto_fust/projeto_fust_pac.sql` |
| Registros de dados | **578** (32 colunas; Windows-1252; separador `;`) |
| Linha de `Total` | 1, ignorada (valores não conferem com a soma das linhas) |
| Registros importados para `pac` | **578** |
| Registros vinculados a `chamados` reais | **408** (por `INC` normalizado) |
| Registros com chamado placeholder | **170** (1 `RITM6280420` + 169 `PAC-CSV-<linha>`) |
| Script SQL gerado | `docs/formulario_controle/Analise/Feito/projeto_fust_importacao_pac_2026-12-18.sql` |

O script foi validado em um banco temporário clonado do `projeto_fust` (executado duas vezes, sem duplicar dados) e o banco temporário foi removido ao final. O banco `projeto_fust` em uso **não foi alterado**.

---

## 2. Análise do CSV

- **Encoding:** Windows-1252 (`cp1252`), separador `;`, campos com quebras de linha entre aspas.
- **Volume:** 578 registros de dados (linhas 2 a 579 do CSV), 32 colunas.
- **Linha `Total`:** está na última linha física (registro 1.048.575), com totais inconsistentes com a soma dos dados:
  - `AP`: total informado 344 × soma real 505
  - `FW`: 36 × 60
  - `DATACOM`: 62 × 105
  - `DATACOM VIVO`: 3 × 6
  - `ER605`: 11 × 20
  - `SW8`: 9 × 15
  - `FONTE POE`: vazio × 5
  - Por isso a linha foi **excluída** da importação.
- **Linhas vazias:** o arquivo contém aproximadamente 1 milhão de linhas vazias após a linha `Total`; foram ignoradas.
- **Duplicidade:** não há linhas idênticas (0 duplicatas exatas). Há 16 grupos com o mesmo `(Inep, CHAMADO)` — não foram colapsados, pois o schema permite **vários registros PAC para o mesmo chamado**.

### Distribuição dos status encontrados

| STATUS ANDAMENTO (CSV) | Qtd | status_codigo importado |
| --- | ---: | --- |
| RMA | 265 | RMA |
| POSTADO | 78 | POSTADO |
| POSTAGEM | 1 | POSTADO (ver observação) |
| VENCIDO | 67 | VENCIDO |
| ESTOQUE | 65 | ESTOQUE |
| RMA/ESTOQUE | 43 | RMA/ESTOQUE |
| CANCELADO | 31 | CANCELADO |
| PENDENTE POSTAGEM | 17 | PENDENTE POSTAGEM |
| PENDENTE INFORMAÇÃO | 4 | PENDENTE INFORMACAO |
| PENDENTE CODIGO | 4 | PENDENTE CODIGO |
| PERDIDO | 3 | PERDIDO |

Observação: `POSTAGEM` (1 registro, linha 572) possui código de postagem, rastreio e data de postagem preenchidos; foi mapeado para `POSTADO`. O valor original permanece no staging.

### Datas

| Campo CSV | Campo em `pac` | Valores válidos | Vazios/inválidos → NULL |
| --- | --- | ---: | ---: |
| DATA CHAMADO | `data_abertura_pac` | 493 | 3 (`N/D`, `Não identificado` ×2) |
| DATA ENVIO CODIGO | `data_envio_codigo_autorizacao` | 62 | 7 (`Não identificado` ×2, `Pendente` ×5) |
| PRAZO DE POSTAGEM | `prazo_postagem` | 184 | 5 (`n/a` ×2, `Pendente` ×3) |
| DATA DE VALIDAE | `data_validade_postagem` | 547 | 6 (`23/09//2026`, `n/a` ×4, `Pendente`) |
| DATA DA POSTAGEM | `data_postagem_parceiro` | 254 | 9 (`Sem comprovante`, `Pendente` ×2, `n/a` ×6) |
| DATA ORIGEM | apenas staging (`data_origem_date`) | 69 | — (não vai para `pac`; ver spec) |

### INEP e vínculo com `chamados`

- **INEP válido de 8 dígitos:** 548 linhas, 380 INEPs distintos.
- **INEP inválido/ausente:** 30 linhas, 12 valores distintos:
  `INOVATECH004` (8), `DANTEC001` (4), `N/D` (3), `Caso Milton` (3), `51070014-51028050` (2),
  `ND` (2), `nd` (2), `Não identificado` (2), `START CRISTIANO UNITARIO` (1), vazio (1),
  `SN` (1), `SEM INEP` (1).
- **INC:** 409 linhas têm token `INC`/`RITM` válido (340 distintos) e 169 estão vazias ou sem token válido (`Implantação`/`IMPLANTAÇÃO`, `Recuperado`, `N/D`, vazio etc.).
- **Casamento com `chamados.numero_chamado_vivo`:**
  - 408 linhas (339 INCs distintos) casam com chamados reais existentes no banco.
  - 1 linha tem `RITM6280420`, token válido porém ausente do cadastro de chamados.
  - 169 linhas não têm token INC válido.

### Equipamentos, séries e observações

- `equipamento_defeito` foi derivado das colunas de contagem > 0 (`AP`, `FW`, `DATACOM`, `DATACOM VIVO`, `ER605`, `SW8`, `SW24`, `RACK`, `FONTE POE`), no formato `AP: 1; FW: 1`. Ex.: `AP: 1`, `DATACOM: 1`, `AP: 2; FW: 1; ER605: 1`.
- 27 linhas possuem mais de um tipo de equipamento; 4 linhas (registros 243, 277, 465 e 542) têm todas as contagens zero → `equipamento_defeito = NULL`.
- `Nº SERIE`: 561 linhas preenchidas; **5 linhas excedem 100 caracteres** e foram truncadas em `pac.numero_serie` (varchar(100)); o valor completo fica em `numero_serie_original` no staging.
- `OBS`: 152 linhas preenchidas.
- `codigo_adm`: extraído de `CHAMADO` quando há tokens `ADM...` — 552 linhas; 26 linhas sem token ADM (valores como `MOVE`, `ESTOQUE`, `SEM CHAMADO`, `Não identificado`, vazios) ficam com `codigo_adm = NULL`. Em 2 linhas com dois códigos ADM, ambos foram preservados separados por ` | `.
- **Valores sentinela** (`#N/D`, `N/D`, `ND`, `n/d`, `Não identificado`, `Pendente`, `n/a`, `AGUARDANDO`, `SEM ...`, `-`, `SN`, vazio) foram convertidos em `NULL` nos campos tratados; os valores originais permanecem no staging.

### Dados de remetente/destinatário (texto livre)

| Campo em `pac` | Preenchidos | Regra |
| --- | ---: | --- |
| `remetente_nome` | 554 | melhor esforço a partir de `Dados do Rementente` (remove rótulos CPF/RG/CNPJ/contatos) |
| `remetente_cpf` | 509 | CPF de 11 dígitos normalizado `000.000.000-00`; valores curtos preservados como dígitos |
| `remetente_rg` | 265 | extraído após rótulo `RG`, limitado a 30 caracteres |
| `remetente_cnpj` | 3 | CNPJ normalizado `00.000.000/0000-00` |
| `remetente_endereco` | 554 | texto normalizado (espaços/quebras), até 255 caracteres |
| `remetente_cep` | 538 | 8 dígitos normalizados `00000-000` |
| `destinatario_nome` | 574 | `Nome do Destinatário` |
| `destinatario_endereco` | 574 | `Endereço de Destino` normalizado, até 255 caracteres |
| `destinatario_cep` | 573 | 8 dígitos normalizados `00000-000` |

Os textos originais completos (`Dados do Rementente`, `Endereço do Rementente`, `Nome do Destinatário`, `Endereço de Destino`) estão preservados no staging. A extração de nome/CPF/RG/CNPJ é **best-effort**: alguns registros têm anotações misturadas (ex.: pedidos de cancelamento, endereço no campo de nome) e permanecem auditáveis pelo staging.

---

## 3. Comparação CSV × tabela `pac`

Schema de destino (`projeto_fust_pac.sql`): `id`, `id_chamado`, `equipamento_defeito`, `modelo_equipamento`, `defeito`, `numero_serie`, `status_codigo`, `observacao`, `data_abertura_pac`, `data_envio_codigo_autorizacao`, `solicitante`, `codigo_adm`, `codigo_postagem`, `codigo_rastreio`, `prazo_postagem`, `data_validade_postagem`, `data_postagem_parceiro`, `remetente_nome`, `remetente_cpf`, `remetente_rg`, `remetente_cnpj`, `remetente_endereco`, `remetente_cep`, `destinatario_nome`, `destinatario_endereco`, `destinatario_cep`, `created_at`, `updated_at`.

| Coluna do CSV | Destino em `pac` | Tratamento |
| --- | --- | --- |
| `Inep` | `inep.inep` / vínculo do chamado placeholder | valida 8 dígitos; inválido/ausente usa `PAC00000` ou FKs do chamado real; original no staging |
| `INC` | `chamados.numero_chamado_vivo` (via `inc_normalizado`) | extrai `INC`/`RITM` + dígitos; sem token usa chave `PAC-CSV-<linha>` |
| `ESCOLA` | `inep.nome_escola` para INEPs novos | usado só ao cadastrar INEP ausente; original no staging |
| `AP`, `FW`, `DATACOM`, `DATACOM VIVO`, `ER605`, `SW8`, `SW24`, `RACK`, `FONTE POE` | `equipamento_defeito` | derivado das contagens > 0 (`COL: qtd; ...`); originais no staging |
| `MODELOS` | `modelo_equipamento` (varchar 150) | espaços normalizados; original no staging |
| `USO/DANIFICADO` | `defeito` | texto normalizado; sentinelas → NULL; original no staging |
| `Nº SERIE` | `numero_serie` (varchar 100) | truncado em 100 quando necessário; original completo no staging |
| `STATUS ANDAMENTO` | `status_codigo` | mapeado para `status_pac.codigo`; original no staging |
| `OBS` | `observacao` | texto normalizado; original no staging |
| `PARCEIRO` | — | **sem coluna equivalente em `pac`**; mantido no staging |
| `DATA ORIGEM` | — | **apenas staging** (`data_origem_date`), conforme spec ("não incluir enquanto significado não esclarecido") |
| `DATA CHAMADO` | `data_abertura_pac` | DD/MM/AAAA válida → DATE; inválida → NULL |
| `DATA ENVIO CODIGO` | `data_envio_codigo_autorizacao` | idem |
| `SOLICITANTE` | `solicitante` | texto normalizado; sentinelas → NULL |
| `CHAMADO` | `codigo_adm` (varchar 100) | extrai tokens `ADM...`; múltiplos separados por ` | `; sem ADM → NULL |
| `CÓDIGO DE POSTAGEM` | `codigo_postagem` | texto normalizado; sentinelas → NULL |
| `Código de rastreio` | `codigo_rastreio` | texto normalizado; sentinelas → NULL |
| `PRAZO DE POSTAGEM` | `prazo_postagem` | data validada |
| `DATA DE VALIDAE` | `data_validade_postagem` | data validada |
| `DATA DA POSTAGEM` | `data_postagem_parceiro` | data validada |
| `Dados do Rementente` | `remetente_nome`, `remetente_cpf`, `remetente_rg`, `remetente_cnpj` | extração best-effort; texto original no staging |
| `Endereço do Rementente` | `remetente_endereco`, `remetente_cep` | normalização + extração de CEP; original no staging |
| `Nome do Destinatário` | `destinatario_nome` | texto normalizado |
| `Endereço de Destino` | `destinatario_endereco`, `destinatario_cep` | normalização + extração de CEP; original no staging |

Campos automáticos: `id`, `created_at`, `updated_at` (defaults do MySQL). O staging `pac_csv_importacao` guarda **todas as 32 colunas originais** + as colunas tratadas, permitindo auditoria e reprocessamento.

---

## 4. Tratamento de chaves e placeholders

Como `pac.id_chamado` é `NOT NULL` e possui FK para `chamados.id`, os registros sem chamado vivo correspondente precisaram de tratamento:

1. **408 registros** com `INC` válido presente em `chamados.numero_chamado_vivo` → vinculados ao chamado real.
2. **1 registro** com `RITM6280420` (válido, mas ausente em `chamados`) → criado chamado placeholder com o próprio número.
3. **169 registros** sem `INC` válido → criados chamados placeholder com número determinístico `PAC-CSV-<linha>` (ex.: `PAC-CSV-0002`).

Todos os 170 chamados placeholder são criados com:
- `status_codigo = 'PENDENTE AGENDAMENTO'`
- `observacao` identificando a importação PAC, a linha do CSV, o `INC` original e o `CHAMADO` original
- `id_inep` do INEP resolvido ou `PAC00000` quando o `Inep` do CSV não é um código válido de 8 dígitos.

Além disso, o script:
- inclui os 10 códigos de `status_pac` com `INSERT IGNORE` (defensivo para base nova);
- cadastra **23 INEPs numéricos válidos** do CSV que ainda não existiam em `inep` (usando nome de escola do CSV, UF derivada do prefixo IBGE e município `MUNICÍPIO NÃO INFORMADO`);
- cadastra o INEP sintético `PAC00000` para os casos de INEP inválido/ausente.

> **Decisão explícita:** o script importa **todos os 578 registros**, criando os 170 chamados placeholder. Se o objetivo for importar somente os 408 registros com chamado real e manter os 170 restantes apenas no staging, será necessário ajustar o script ou tornar `pac.id_chamado` anulável — o schema atual exige `NOT NULL`.

---

## 5. Validação executada

Banco temporário `projeto_fust_pac_test` criado no container `projeto_fust_db` como clone das tabelas `parceiro`, `inep`, `chamados`, `status_chamado`, `status_pac` e `pac` do `projeto_fust`; script executado duas vezes; banco temporário removido ao final.

| Indicador | Antes | Após 1ª execução | Após 2ª execução |
| --- | ---: | ---: | ---: |
| `pac` | 0 | **578** | **578** |
| `pac_csv_importacao` | — | 578 | 578 |
| `chamados` | 6.156 | 6.326 | 6.326 |
| `inep` | 101.301 | 101.325 | 101.325 |
| `pac` vinculados a chamado real | — | 408 | 408 |
| `pac` vinculados a placeholder | — | 170 | 170 |
| Chamados `PAC-CSV-%` | — | 169 | 169 |
| Chamado placeholder `RITM6280420` | — | 1 | 1 |
| `pac` sem chamado (órfãos) | — | 0 | 0 |
| `pac` com status inválido | — | 0 | 0 |
| Linhas do staging sem correspondência em `pac` | — | 0 | 0 |

Conclusões:
- As FKs (`pac.id_chamado`, `pac.status_codigo`, `chamados.id_inep`) são satisfeitas.
- A segunda execução não alterou nenhuma contagem → script **idempotente**.
- Distribuição final de status em `pac`: RMA 265, POSTADO 79, VENCIDO 67, ESTOQUE 65, RMA/ESTOQUE 43, CANCELADO 31, PENDENTE POSTAGEM 17, PENDENTE CODIGO 4, PENDENTE INFORMACAO 4, PERDIDO 3.

---

## 6. Como executar

O script **não contém `CREATE DATABASE` nem `USE`**. Selecione o banco `projeto_fust` antes de executar:

```bash
mysql -u root -p --default-character-set=utf8mb4 projeto_fust < docs/formulario_controle/Analise/Feito/projeto_fust_importacao_pac_2026-12-18.sql
```

Conferências úteis após rodar:

```sql
SELECT COUNT(*) FROM pac_csv_importacao;      -- 578
SELECT COUNT(*) FROM pac;                     -- 578 em base zerada
SELECT COUNT(*) FROM chamados
 WHERE numero_chamado_vivo LIKE 'PAC-CSV-%';  -- 169
SELECT COUNT(*) FROM chamados
 WHERE numero_chamado_vivo = 'RITM6280420';   -- 1
```

O arquivo pode ser reexecutado sem duplicar registros em `pac`, `chamados` ou `inep`.
