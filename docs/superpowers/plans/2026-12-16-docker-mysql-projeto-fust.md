# Container Docker MySQL `projeto_fust` — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Subir o banco `projeto_fust` (MySQL 8.0) em Docker, com schema documentado e carga da tabela `inep` a partir de `escolas.csv` (100.000 linhas), sem colunas novas.

**Architecture:** Compose com um serviço `db`; scripts SQL em `db/init` executados automaticamente pelo entrypoint do MySQL na primeira inicialização; CSV montado read-only no container; `LOAD DATA INFILE` mapeando 5 colunas e descartando 4.

**Tech Stack:** Docker Compose v5, mysql:8.0, SQL (LOAD DATA INFILE).

**Spec:** `docs/superpowers/specs/2026-12-16-docker-mysql-projeto-fust-design.md`

## Global Constraints

- SGBD: MySQL 8.0 (imagem `mysql:8.0`) — o schema declara "SGBD: MySQL 8.0.16+".
- Schema: usar o arquivo `docs/formulario_controle/02_schema_projeto_fust.sql` **sem modificação** (fonte única).
- Tabela `inep`: manter colunas exatamente como no schema; proibido adicionar colunas.
- CSV: UTF-8 com BOM, CRLF, cabeçalho `Restrição de Atendimento,Escola,Código INEP,UF,Município,Categoria Administrativa,Endereço,Telefone,Dependência Administrativa`.
- Credenciais via `.env` na raiz; `.env` precisa estar gitignored.
- Porta host 3306 (verificada livre).

## Review Focus

- **Encoding/BOM:** primeira escola precisa carregar com acentuação correta e sem BOM no nome (`test` no Task 3: `SELECT nome_escola FROM inep ORDER BY id LIMIT 1` sem prefixo estranho).
- **Campos com vírgula:** endereços entre aspas com vírgulas internas — `SELECT endereco FROM inep ORDER BY id LIMIT 1` deve conter o endereço completo, não truncado na primeira vírgula.
- **Contagem exata:** 100.000 linhas carregadas, não 99.999 (BOM/segunda leitura do header) nem mais (duplicação).
- **Colunas extras:** `SHOW COLUMNS FROM inep` deve listar exatamente as 8 colunas do schema.
- **Reexecução:** `docker compose down && up` sem `-v` não pode duplicar dados (init só roda com volume vazio; verificar contagem após restart).

---

### Task 1: Compose, variáveis de ambiente e carga do CSV

**Files:**
- Create: `docker-compose.yml`
- Create: `db/init/02-carga-inep.sql`
- Create: `.env` (não versionado)
- Modify: `.gitignore`

**Interfaces:**
- Consumes: `docs/formulario_controle/02_schema_projeto_fust.sql` (montado no entrypoint em Task 2) e `docs/formulario_controle/escolas.csv` (montado em `/data/escolas.csv`).
- Produces: banco `projeto_fust` na porta 3306, root + usuário `projeto_fust` (senha em `.env`), volume `db_data`.

- [ ] **Step 1: Criar `docker-compose.yml`**

Serviço `db`: imagem `mysql:8.0`, `command: --secure-file-priv=/data`, envs `MYSQL_ROOT_PASSWORD`, `MYSQL_DATABASE=projeto_fust`, `MYSQL_USER=projeto_fust`, `MYSQL_PASSWORD` vindas de `.env`; porta `3306:3306`; volumes `db_data:/var/lib/mysql`, `./db/init:/docker-entrypoint-initdb.d:ro`, `./docs/formulario_controle/02_schema_projeto_fust.sql:/docker-entrypoint-initdb.d/01-schema.sql:ro`, `./docs/formulario_controle/escolas.csv:/data/escolas.csv:ro`; healthcheck `mysqladmin ping`.

- [ ] **Step 2: Criar `db/init/02-carga-inep.sql`**

`LOAD DATA INFILE '/data/escolas.csv' CHARACTER SET utf8mb4 INTO TABLE inep FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"' ESCAPED BY '' LINES TERMINATED BY '\r\n' IGNORE 1 LINES` com 9 variáveis de sessão (`@restricao ... @dependencia`) e `SET` mapeando apenas `inep`, `nome_escola`, `uf`, `municipio`, `endereco` (as demais descartadas; `parceiro_implantacao_id` fica NULL).

- [ ] **Step 3: Criar `.env` e gitignore**

`.env` com senha gerada aleatória (`MYSQL_ROOT_PASSWORD`, `MYSQL_PASSWORD`); adicionar `.env` ao `.gitignore`.

- [ ] **Step 4: Commit**

```bash
git add docker-compose.yml db/init/02-carga-inep.sql .gitignore
git commit -m "db: container docker mysql projeto_fust com carga da tabela inep"
```

### Task 2: Subir o container e verificar a carga

**Files:** nenhum novo (execução/verificação).

- [ ] **Step 1: Iniciar Docker Desktop e aguardar o engine**

Se `docker info` falhar, iniciar `Docker Desktop.exe` e aguardar (até ~2 min).

- [ ] **Step 2: `docker compose up -d` e aguardar healthcheck `healthy`**

- [ ] **Step 3: Verificações de aceite** (Review Focus, uma a uma):

```sql
SELECT COUNT(*) FROM inep;                 -- 100000
SELECT nome_escola, uf, municipio, endereco FROM inep ORDER BY id LIMIT 3;  -- acentos ok, endereço completo
SHOW COLUMNS FROM inep;                    -- 8 colunas do schema, sem extras
SELECT COUNT(DISTINCT inep) FROM inep;     -- 100000
```

- [ ] **Step 4: Verificar reexecução** — `docker compose restart` e conferir contagem ainda 100000.

### Task 3: Documentação

**Files:**
- Modify: `docs/controle-fust.md` (seção "Como subir o banco de dados": comandos, credenciais, reinicialização com `down -v`)
- Modify: `docs/TASKS.md` (item concluído do container)

- [ ] **Step 1: Atualizar os dois docs**
- [ ] **Step 2: Commit**

```bash
git add docs/controle-fust.md docs/TASKS.md
git commit -m "docs: instrucoes do container mysql do controle fust"
```
