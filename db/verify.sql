-- Verificacao de aceite da carga do banco projeto_fust (ver docs/controle-fust-banco.md)
USE projeto_fust;
SELECT COUNT(*) AS total_linhas, COUNT(DISTINCT inep) AS ineps_distintos FROM inep;
SELECT id, inep, nome_escola, uf, municipio, endereco FROM inep ORDER BY id LIMIT 3;
-- acentuacao sobreviveu ao UTF-8? (caracteres multibyte: LENGTH > CHAR_LENGTH)
SELECT COUNT(*) AS linhas_com_multibyte FROM inep WHERE LENGTH(municipio) <> CHAR_LENGTH(municipio);
-- nenhuma coluna alem das 9 do schema?
SELECT COUNT(*) AS colunas_fora_do_schema FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA='projeto_fust' AND TABLE_NAME='inep'
  AND COLUMN_NAME NOT IN ('id','inep','nome_escola','uf','municipio','endereco',
                          'parceiro_implantacao_id','created_at','updated_at');
