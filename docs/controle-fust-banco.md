# Controle FUST — Banco de dados (Docker / MySQL)

Como instanciar o banco `projeto_fust` do módulo Controle FUST em
container Docker. O schema vem de `02_schema_projeto_fust.sql`
(documentado em `docs/formulario_controle/`) e a tabela `inep` é
carregada na primeira inicialização a partir de
`docs/formulario_controle/escolas.csv` (100.000 escolas), apenas nas
colunas existentes da tabela.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `docker-compose.yml` | Serviço `db` (imagem `mysql:8.0`, porta 3306) |
| `db/init/01-schema.sql` | Schema; cópia do documento com o patch descrito abaixo (cabeçalho do arquivo lista as diferenças) |
| `db/init/02-carga-inep.sql` | Carga do CSV via `LOAD DATA INFILE` |
| `db/verify.sql` | Verificações de aceite (contagem, amostra, multibyte, colunas) |
| `.env` | `MYSQL_ROOT_PASSWORD` e `MYSQL_PASSWORD` (gitignored) |
| Volume `db_data` | Dados do MySQL persistidos entre reinícios |

> A pasta `docs/formulario_controle/` é montada **rw** de propósito: o
> entrypoint do MySQL faz `chown` nos diretórios das flags do servidor
> (ex.: `--secure-file-priv=/data`) e uma montagem `:ro` aborta a
> inicialização. No Docker Desktop isso não altera os arquivos NTFS.

### Divergência do schema documentado (patch mínimo)

O MySQL 8.0 não aceita CHECK sobre coluna usada em FK com ação
referencial (erro 3823). Em `db/init/01-schema.sql`, três FKs mudam de
`ON UPDATE CASCADE` para `ON UPDATE RESTRICT`:

- `fk_visitas_status` (`visitas.status_codigo`)
- `fk_hpc_parceiro_anterior` e `fk_hpc_parceiro_novo`
  (`historico_parceiro_chamado`)

Códigos de domínio são fixos; atualizá-los em cascata não é operação
normal. Nada mais difere do documento original, que permanece intacto
em `docs/formulario_controle/`.

### Carga da tabela `inep`

O Compose monta `docs/formulario_controle/` em `/data` no container. A
carga mapeia somente `Código INEP → inep`, `Escola → nome_escola`,
`UF → uf`, `Município → municipio`, `Endereço → endereco`. As colunas
`Restrição de Atendimento`, `Categoria Administrativa`, `Telefone` e
`Dependência Administrativa` são descartadas — nenhuma coluna extra na
tabela.

## Como subir (primeira vez, em um clone novo)

1. Copie `.env.example` para `.env` e substitua as duas senhas
   (`Copy-Item .env.example .env`).
2. O CSV `docs/formulario_controle/escolas.csv` **não é versionado**
   (arquivo de dados, ~20 MB). Obtenha-o da fonte original (lista
   de escolas do INDE/INEP usada no projeto) e deixe-o nesse caminho
   antes de subir — sem ele, a carga do `02-carga-inep.sql` falha e o
   container não sobe.
3. Suba e acompanhe o healthcheck:

```powershell
docker compose up -d

# a 1ª subida cria o schema e carrega 100.000 linhas; pode levar
# alguns minutos
docker inspect --format "{{.State.Health.Status}}" projeto_fust_db
```

4. Verificação de aceite (esperado: `100000 / 100000`, amostra com
   acentuação correta, `39900` linhas multibyte, `0` colunas fora do
   schema):

```powershell
$pwdLine = (Get-Content .env | Where-Object { $_ -match '^MYSQL_ROOT_PASSWORD=' }) -replace '^MYSQL_ROOT_PASSWORD=', ''
Get-Content db\verify.sql -Raw | docker exec -i projeto_fust_db mysql -uroot "-p$pwdLine"
```

## Como conectar

- Host/porta: `localhost:3306`
- Banco: `projeto_fust`
- Usuário root ou `projeto_fust` (senha em `.env`)

```powershell
docker exec -it projeto_fust_db mysql -uroot -p projeto_fust
```

## Reinicialização e limpeza

- `docker compose restart` — reinicia sem recriar dados (a carga do CSV
  roda só na inicialização com volume vazio).
- `docker compose down` — para e remove o container, mantendo os dados
  no volume `db_data`.
- `docker compose down -v` — apaga também o volume; a próxima subida
  recria o schema e recarrega o CSV do zero.

## Observações do schema

- Charset `utf8mb4`; conexão do MySQL em UTC (`DATETIME` sem timezone).
- `secure-file-priv` aponta para `/data`, onde o CSV é montado.
- A quantidade atual de AP por escola é obtida pela view
  `vw_inep_quantidade_ap_atual` (registro mais recente por
  `data_referencia`).
