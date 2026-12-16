# Design curto — Container Docker do banco `projeto_fust`

Data: 2026-12-16

## Intenção e porquê

Instanciar, via Docker, o banco de dados do módulo Controle FUST
(`projeto_fust`), definido em
`docs/formulario_controle/02_schema_projeto_fust.sql`, com carga inicial
da tabela `inep` a partir de `docs/formulario_controle/escolas.csv`
(100.000 escolas) — apenas nas colunas existentes da tabela, sem adicionar
colunas novas.

## Decisões já tomadas (conversa e docs do projeto)

- **SGBD: MySQL 8.0 Community** (gratuito). O schema declara
  "SGBD: MySQL 8.0.16+" e usa recursos específicos (`utf8mb4_unicode_ci`,
  `ON UPDATE CURRENT_TIMESTAMP`, checks). MariaDB seria mais leve, mas
  rodaria o schema fora daquilo para que foi escrito.
- **Import apenas das colunas da tabela `inep`**: `Código INEP → inep`,
  `Escola → nome_escola`, `UF → uf`, `Município → municipio`,
  `Endereço → endereco`. As colunas `Restrição de Atendimento`,
  `Categoria Administrativa`, `Telefone` e `Dependência Administrativa`
  do CSV são descartadas na carga. Nenhuma coluna nova na tabela.
- Credenciais em `.env` (raiz), gitignored. Porta host 3306 (livre na
  máquina).

## Fatos verificados

- CSV: UTF-8 com BOM, 100.000 linhas, 0 INEPs duplicados, nenhum campo
  estoura VARCHAR(255)/(150), line endings CRLF.
- Docker CLI 29.10.1 + Compose v5.8.1 instalados; daemon parado no
  momento (Docker Desktop será iniciado na execução).
- Porta 3306 livre.

## Estrutura

- `docker-compose.yml` (raiz): serviço `db`, imagem `mysql:8.0`,
  volume nomeado para dados, `./db/init` montado em
  `/docker-entrypoint-initdb.d` (roda na primeira inicialização),
  CSV montado em `/data/escolas.csv`, `--secure-file-priv=/data`
  para permitir `LOAD DATA INFILE`.
- `db/init/01-schema.sql` não é cópia: o arquivo do schema documentado
  é montado direto em `/docker-entrypoint-initdb.d/` (fonte única).
- `db/init/02-carga-inep.sql`: `LOAD DATA INFILE '/data/escolas.csv'`,
  `CHARACTER SET utf8mb4`, `IGNORE 1 LINES` (cabeçalho + BOM),
  `LINES TERMINATED BY '\r\n'`, mapeamento via variáveis de sessão e
  `SET`, descartando as 4 colunas não usadas.
- `.env` na raiz com `MYSQL_ROOT_PASSWORD` e `MYSQL_USER`/`MYSQL_PASSWORD`
  (usuário `projeto_fust`), criado pelo MySQL na inicialização.
- `.gitignore`: adicionar `.env`.

## Verificação de aceite

1. `docker compose up -d` sobe o container e o MySQL fica saudável.
2. `SELECT COUNT(*) FROM projeto_fust.inep` = 100.000.
3. Amostra com acentuação correta (ex.: escola de Porto Velho, RO).
4. `SHOW COLUMNS FROM inep` igual ao schema (sem colunas extras).

## Não objetivos

- Não cria chamados, parceiros, visitas ou PAC (apenas seeds de domínio
  que já vêm no schema).
- Não altera o schema nem o CSV.
- Não toca no banco IndexedDB da extensão (docs/DATABASE.md) — escopo
  do módulo Controle FUST.
