-- ============================================================
-- Carga inicial da tabela inep a partir de escolas.csv
-- (executado DEPOIS de 01-schema.sql, na primeira inicializacao)
-- Fonte: /data/escolas.csv (docs/formulario_controle/escolas.csv,
--   UTF-8 com BOM, CRLF)
-- Colunas do CSV: Restricao de Atendimento, Escola, Codigo INEP, UF,
--   Municipio, Categoria Administrativa, Endereco, Telefone,
--   Dependencia Administrativa
-- Mapeamento: APENAS as colunas existentes da tabela inep; as colunas
--   Restricao, Categoria Administrativa, Telefone e Dependencia
--   Administrativa sao descartadas (nenhuma coluna nova na tabela).
-- ============================================================
USE projeto_fust;

LOAD DATA INFILE '/data/escolas.csv'
  CHARACTER SET utf8mb4
  INTO TABLE inep
  FIELDS TERMINATED BY ',' OPTIONALLY ENCLOSED BY '"' ESCAPED BY ''
  LINES TERMINATED BY '\r\n'
  IGNORE 1 LINES
  (@restricao_atendimento, @escola, @codigo_inep, @uf, @municipio,
   @categoria_administrativa, @endereco, @telefone, @dependencia_administrativa)
  SET
    inep = @codigo_inep,
    nome_escola = @escola,
    uf = @uf,
    municipio = @municipio,
    endereco = @endereco,
    parceiro_implantacao_id = NULL;
