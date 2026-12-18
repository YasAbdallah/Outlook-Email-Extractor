-- Outlook Email Extractor — Controle FUST → MySQL (projeto_fust)
-- Gerado em: 2026-12-17T19:42:49.870Z
-- Importe em phpMyAdmin/Workbench/CLI. Script IDEMPOTENTE:
-- status_chamado via INSERT IGNORE (domínio oficial, exigido pelas FK);
-- inep via INSERT IGNORE (cadastro oficial existente NUNCA é alterado);
-- chamados via ON DUPLICATE KEY UPDATE (chave única numero_chamado_vivo);
-- histórico de status só na criação do chamado (NOT EXISTS por chamado).
-- Nota: inep.endereco não é capturado pela extensão → '' (complemente no banco).

SET NAMES utf8mb4;
-- 0) Domínio de status (FK de chamados e historico_status_chamado):
-- INSERT IGNORE: códigos já cadastrados são preservados; os ausentes entram.
INSERT IGNORE INTO status_chamado (codigo, descricao) VALUES
  ('AGENDADO', 'Chamado com visita agendada'),
  ('CONCLUIDO', 'Chamado concluido'),
  ('IMPRODUTIVA CLIENTE', 'Atendimento improdutivo por motivo relacionado ao cliente'),
  ('IMPRODUTIVA EQUIPAMENTO', 'Atendimento improdutivo por motivo relacionado ao equipamento'),
  ('NORMALIZADO', 'Servico ou ambiente normalizado'),
  ('PENDENTE AGENDAMENTO', 'Aguardando agendamento')
;
-- 1b) Cadastro PENDENTE das escolas sem nome/UF/município no e-mail
-- (INEP fora do cadastro oficial carregado): INSERT IGNORE — se o INEP
-- já existir no cadastro oficial, a linha oficial é preservada.
-- UF derivada do prefixo IBGE do INEP; complemente no banco depois.
INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES
  ('31217115', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29165270', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33145865', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29411467', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31376710', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35221508', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('52068919', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'GO', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('24296317', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RN', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35212088', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('43182658', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RS', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35193773', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32073534', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35560376', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('52107221', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'GO', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29244862', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41129636', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('51044838', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MT', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21144915', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('15561100', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33070407', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29229332', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('24255203', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RN', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35585415', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41153421', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35072941', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31071455', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35447821', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('23066520', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'CE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32063431', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('50035215', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MS', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26190591', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31361097', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31098736', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31372927', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('51054590', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MT', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29069076', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31160547', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29172551', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('52254364', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'GO', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35099326', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('43195474', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RS', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32040555', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29001668', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('15095738', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29171806', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('24075906', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RN', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26119145', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31349364', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21149615', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('23241136', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'CE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21075123', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('15060012', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21009600', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35242809', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35094857', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33081654', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35090153', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41362594', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('52051552', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'GO', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35066163', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35621500', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29367158', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('27223566', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'AL', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35269505', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('43128548', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RS', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35455556', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35233717', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31324523', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35072631', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32039530', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35051007', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35194542', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41382030', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35086204', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('15158586', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33096600', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21199825', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29321310', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('23083433', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'CE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29399840', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31260207', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35088250', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('50034618', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MS', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('50041215', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MS', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('22024441', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PI', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21222720', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29480027', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29321441', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29115523', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32017880', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35275803', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('52082652', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'GO', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29140757', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35201029', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31009687', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31212563', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29351260', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35565258', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33064903', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35560923', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35098929', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('22076557', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PI', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41123530', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35455866', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31165212', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41402227', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41138139', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('23155701', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'CE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29175585', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35207809', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35207640', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26190648', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26076110', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31380130', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31229539', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35480162', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35071959', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35007210', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35455659', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29084407', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35209685', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41099893', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21148880', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35213834', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('23272708', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'CE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33033641', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('23220198', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'CE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('52099636', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'GO', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31360074', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35004474', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31124842', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35005027', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32014600', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('15166074', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41130863', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35059675', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26130076', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32010672', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('14008564', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29190231', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('32073380', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ES', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21095060', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('21001596', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31359173', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('41153499', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PR', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29336511', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29431646', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26073110', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35209824', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('42093465', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SC', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('26116790', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'PE', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33105359', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33063125', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('33160899', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RJ', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29229227', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('31009458', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MG', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('51028450', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'MT', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('29175879', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'BA', 'MUNICÍPIO NÃO INFORMADO', ''),
  ('35455441', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', '')
;

-- 2) Chamados — UMA instrução por chamado:
--    • número repetido ATUALIZA data/descrição (NÃO sobrescreve o status);
--    • INEP fora do cadastro oficial → só a instrução daquele chamado
--      falha no import (os demais seguem; SHOW WARNINGS lista quais).
INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31217115'), 'INC10724384', '2026-12-17', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29165270'), 'INC10562273', '2026-12-17', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33145865'), 'INC10724457', '2026-12-17', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29411467'), 'INC10733801', '2026-12-16', 'PENDENTE AGENDAMENTO', 'Necessário verificar/corrigir a infra no local: Técnico de TI entrou em contato solicitando correção de infra da fust dentro do rack . Ele informa que o rack estava bem-organizado antes de colocarem os equipamentos fust .Foi disponibilizado a parte inferior do rack para os equipamentos fust está muito bagunçado conforme fotos anexas .Conforme retorno da diretora escola entra em recesso dia 23/12 e volta dia 04/01/2027 Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31217115'), 'INC10724384', '2026-12-16', 'PENDENTE AGENDAMENTO', 'AP-15 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31376710'), 'INC10669219', '2026-12-16', 'PENDENTE AGENDAMENTO', 'Necessário resetar e reconfigurar o firewall com o ip abaixo:186.200.1.77255.255.255.254186.200.1.768.8.8.81.1.1.1Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do c')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35221508'), 'INC10725175', '2026-12-15', 'PENDENTE AGENDAMENTO', 'AP-07 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos s')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52068919'), 'INC10725424', '2026-12-15', 'PENDENTE AGENDAMENTO', 'AP-07 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensa')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '24296317'), 'INC10723129', '2026-12-15', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proib')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35212088'), 'INC10723102', '2026-12-15', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode e')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '43182658'), 'INC10723128', '2026-12-15', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35193773'), 'INC10723148', '2026-12-15', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32073534'), 'INC10723557', '2026-12-15', 'PENDENTE AGENDAMENTO', 'AP-05, 06 e 07 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Pedro Henrique Rodrigues PereiraTécnico de redesAv. Dr. Chucri Zaidan, 2460 - Vila Cordeiro[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusiva')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35560376'), 'INC10714660', '2026-12-15', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Pedro Henrique Rodrigues PereiraTécnico de redesAv. Dr. Chucri Zaidan, 2460 - Vila Cordeiro[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su d')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52107221'), 'INC10722199', '2026-12-15', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29244862'), 'INC10714996', '2026-12-15', 'PENDENTE AGENDAMENTO', 'Devido histórico de quedas recorrentes do AP-01, é necessário verificar a infra do equipamento, e a possibilidade de troca de cabeamento ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41129636'), 'INC10714787', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '51044838'), 'INC10716351', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizados até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21144915'), 'INC10714673', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP- 03 Down, verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de que la lectura, utilización, divulgación y/o copia sin autorización puede estar p')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '15561100'), 'INC10715231', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizadas até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente,  Mateus NonatoTécnico de Redes| Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333mateusn.santos@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br] *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TEL')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33070407'), 'INC10714636', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29229332'), 'INC10714643', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '24255203'), 'INC10714645', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-05 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.VISITAS FIM DE ANO:Devido ao recesso escolar de fim de ano, os agendamentos para visita técnica devem ser realizadas até Quinta-Feira 17/12/2026, e novas visitas somente a partir de Segunda-Feira 04/01/2027.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Paulo FreireVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1333.E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus a')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35585415'), 'INC10714641', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41153421'), 'INC10686066', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35072941'), 'INC10713198', '2026-12-14', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la p')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31071455'), 'INC10701692', '2026-12-14', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao remetente e exclua essa mensagem.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORAT')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35447821'), 'INC10712123', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-01 Down + Portas que estão trafegando em 100Mbps, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.OBS.: Verificar a infraestrutura devido as quedas recorrentes, sendo assim, deve-se enviar o técnico munido de cabeamento e fonte PoE.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Kauan PimentaVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 113043-1333E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su dest')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23066520'), 'INC10699105', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32063431'), 'INC10701028', '2026-12-14', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Paulo FreireVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1333.E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario ind')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '50035215'), 'INC10414189', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26190591'), 'INC10682543', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31361097'), 'INC10657407', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31098736'), 'INC10656925', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31372927'), 'INC10700056', '2026-12-14', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao remetente e exclua essa mensagem.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Clas')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '51054590'), 'INC10686329', '2026-12-14', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29069076'), 'INC10680197', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31160547'), 'INC10459593', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29172551'), 'INC10686829', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52254364'), 'INC10686333', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35099326'), 'INC10644570', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '43195474'), 'INC10594735', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32040555'), 'INC10672054', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29001668'), 'INC10478284', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '15095738'), 'INC10671019', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52107221'), 'INC10657865', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29171806'), 'INC10437246', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '24075906'), 'INC10684653', '2026-12-12', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26119145'), 'INC10701728', '2026-12-11', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31349364'), 'INC10701103', '2026-12-11', 'PENDENTE AGENDAMENTO', 'Necessário trocar/substituir o AP-09 que mesmo após procedimentos padrões, equipamento segue caindo recorrentemente.S/N 22510E7009176 MAC 98-BA-5F-9E-C9-6CFavor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 91269-1036www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao reme')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21149615'), 'INC10701743', '2026-12-11', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23241136'), 'INC10701352', '2026-12-11', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. César AugustoVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, que')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21075123'), 'INC10701125', '2026-12-11', 'PENDENTE AGENDAMENTO', 'AP-07 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusiv')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '15060012'), 'INC10700930', '2026-12-11', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Paulo FreireVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1333.E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatari')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21009600'), 'INC10701027', '2026-12-11', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35242809'), 'INC10700044', '2026-12-11', 'PENDENTE AGENDAMENTO', 'FW Down.Link da vivo esta ok até o edd lá dentro da escola Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35094857'), 'INC10700340', '2026-12-11', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. César AugustoVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario ind')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33081654'), 'INC10701045', '2026-12-11', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35090153'), 'INC10694418', '2026-12-11', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35090153'), 'INC10694418', '2026-12-11', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41362594'), 'INC10700236', '2026-12-11', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda n')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52051552'), 'INC10698955', '2026-12-11', 'PENDENTE AGENDAMENTO', 'Necessário trocar/substituir o AP-06 pois devido as quedas mesmo após a troca dos cabos não houve solução do problemaFavor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23066520'), 'INC10699105', '2026-12-11', 'PENDENTE AGENDAMENTO', '["AP-01","AP-05"]Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. César Augusto Vivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el d')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35066163'), 'INC10696024', '2026-12-11', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente, Kauan PimentaVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 113043-1333E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de qu')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35621500'), 'INC10629619', '2026-12-10', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29367158'), 'INC10651596', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Necessário trocar/substituir o AP-05 que mesmo após procedimentos padrões, equipamento não responde/não aceita reset e permanece travado.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '27223566'), 'INC10695558', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas, porta 3 do FW apagada.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35269505'), 'INC10695119', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda noti')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '43128548'), 'INC10656203', '2026-12-10', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35455556'), 'INC10693488', '2026-12-10', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notific')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35233717'), 'INC10694462', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Devido histórico de quedas recorrentes do AP-01, é necessário verificar a infra do equipamento, e a possibilidade de troca de cabeamento ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31324523'), 'INC10694511', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-06 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35072631'), 'INC10692406', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Devido histórico de quedas recorrentes do AP-04, é necessário verificar a infra do equipamento, e a possibilidade de troca de cabeamento ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. S')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32039530'), 'INC10694433', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Equipamento AP-02 segue com muitas quedas recorrentes sem motivo específico, solicito a substituição do cabeamento inteiro que faz conexão com esse Acess Point.Por favor, enviar o técnico munido de cabeamento, Régua de energia, conectores, testador de cabos, escada, Poe´s, etc para nova passagem de cabos na infraestrutura do local.E se houver portas com 10/100 Mbps "led laranja", favor corrigir cabeamentos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Paulo FreireVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1333.E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEF')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35051007'), 'INC10694442', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Pedro Henrique Rodrigues PereiraTécnico de redesAv. Dr. Chucri Zaidan, 2460 - Vila Cordeiro[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de que la lectura, utilización,')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35194542'), 'INC10694445', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Pedro Henrique Rodrigues PereiraTécnico de redesAv. Dr. Chucri Zaidan, 2460 - Vila Cordeiro[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de que la lec')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41382030'), 'INC10694474', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Equipamento AP-02 segue com muitas quedas recorrentes sem motivo específico, solicito a substituição do cabeamento inteiro que faz conexão com esse Acess Point.Por favor, enviar o técnico munido de cabeamento, Régua de energia, conectores, testador de cabos, escada, Poe´s, etc para nova passagem de cabos na infraestrutura do local.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN einge')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35086204'), 'INC10694460', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '15158586'), 'INC10695647', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destina')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33096600'), 'INC10678084', '2026-12-10', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21199825'), 'INC10686850', '2026-12-10', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29321310'), 'INC10694491', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destina')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23083433'), 'INC10693877', '2026-12-10', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la perso')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '51054590'), 'INC10693208', '2026-12-10', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29399840'), 'INC10685453', '2026-12-10', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31260207'), 'INC10657266', '2026-12-10', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.
Favor orientar o técnico a informar o número do chamado Vivo.
Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35088250'), 'INC10687197', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '50034618'), 'INC10692412', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Devido histórico de quedas recorrentes do AP-04, é necessário verificar a infra do equipamento, e a possibilidade de troca de cabeamento ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '50041215'), 'INC10688202', '2026-12-10', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. CésarVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notif')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '22024441'), 'INC10686857', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41153421'), 'INC10686066', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21222720'), 'INC10685895', '2026-12-09', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. César AugustoVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destin')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29480027'), 'INC10686686', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29321441'), 'INC10686728', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29115523'), 'INC10686424', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32017880'), 'INC10687713', '2026-12-09', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de l')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35275803'), 'INC10680680', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-04 e AP-09 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.
Favor orientar o técnico a informar o número do chamado Vivo.
Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52082652'), 'INC10687028', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusiv')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29140757'), 'INC10533237', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35201029'), 'INC10686730', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31009687'), 'INC10679255', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31212563'), 'INC10671975', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29351260'), 'INC10686740', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es pa')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35565258'), 'INC10687656', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-09 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicad')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33064903'), 'INC10688682', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-05 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente, Kauan PimentaVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 113043-1333E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicad')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35560923'), 'INC10686287', '2026-12-09', 'PENDENTE AGENDAMENTO', 'Multiplos APs Down , favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, que')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35098929'), 'INC10671464', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29172551'), 'INC10686829', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el d')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '22076557'), 'INC10688215', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusiv')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41123530'), 'INC10672033', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52254364'), 'INC10686333', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-06 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, qued')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35455866'), 'INC10685457', '2026-12-09', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31165212'), 'INC10685460', '2026-12-09', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41402227'), 'INC10673468', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP''s 03/05 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores. Favor orientar o técnico a informar o número do chamado Vivo. Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41138139'), 'INC10670627', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23155701'), 'INC10686462', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-01 , AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiad')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29175585'), 'INC10685459', '2026-12-09', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indic')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35207809'), 'INC10671926', '2026-12-09', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '24075906'), 'INC10684653', '2026-12-09', 'PENDENTE AGENDAMENTO', 'AP-06 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneE-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, qued')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35207640'), 'INC10678372', '2026-12-09', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 98816-3954www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao remetente e exclua essa mensagem.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26190648'), 'INC10682626', '2026-12-08', 'PENDENTE AGENDAMENTO', 'Reclamação clienteEmbora o serviço conste como instalado nas unidades, as escolas vêm enfrentando graves problemas de estabilidade e lentidão, de modo que a conexão não atende às demandas pedagógicas e administrativas mínimas. Necessário identificar se todas as salas possuem cobertura de sinal, caso negativo, é possível remanejar algum AP?Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestu')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26076110'), 'INC10682569', '2026-12-08', 'PENDENTE AGENDAMENTO', 'Reclamação clienteEmbora o serviço conste como instalado nas unidades, as escolas vêm enfrentando graves problemas de estabilidade e lentidão, de modo que a conexão não atende às demandas pedagógicas e administrativas mínimas. Necessário identificar se todas as salas possuem cobertura de sinal, caso negativo, é possível remanejar algum AP?Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingest')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26190591'), 'INC10682543', '2026-12-08', 'PENDENTE AGENDAMENTO', 'Reclamação clienteEmbora o serviço conste como instalado nas unidades, as escolas vêm enfrentando graves problemas de estabilidade e lentidão, de modo que a conexão não atende às demandas pedagógicas e administrativas mínimas. Necessário identificar se todas as salas possuem cobertura de sinal, caso negativo, é possível remanejar algum AP?Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHM')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31380130'), 'INC10679497', '2026-12-08', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31229539'), 'INC10679776', '2026-12-08', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Nicolas DamascenoAnalista de Redes Jr. | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 91278-1415E-mail: Nicolas.damasceno@telefonica.com[facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, q')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35480162'), 'INC10679812', '2026-12-08', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 98816-3954www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao remetente e exclua essa mensagem.*** Clasificado CORPORATIVO por')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35071959'), 'INC10679225', '2026-12-08', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35007210'), 'INC10649526', '2026-12-08', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35455659'), 'INC10670305', '2026-12-08', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31098736'), 'INC10509699', '2026-12-08', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores. Favor orientar o técnico a informar o número do chamado Vivo. Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29084407'), 'INC10679174', '2026-12-08', 'PENDENTE AGENDAMENTO', 'AP-05 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el dest')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35209685'), 'INC10678555', '2026-12-08', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente,  Mateus NonatoTécnico de Redes| Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333mateusn.santos@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br] *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41099893'), 'INC10650488', '2026-12-08', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21148880'), 'INC10651389', '2026-12-08', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35213834'), 'INC10669171', '2026-12-08', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23272708'), 'INC10672055', '2026-12-07', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32040555'), 'INC10672054', '2026-12-07', 'PENDENTE AGENDAMENTO', 'AP-08 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Marcos ViniciusVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1700 opção 2 e 4E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indic')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33033641'), 'INC10672704', '2026-12-07', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o en')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '23220198'), 'INC10671557', '2026-12-07', 'PENDENTE AGENDAMENTO', 'AP-01 - AP-02 - Down, verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de que la lectura, utilización, divulgación y/o copia sin autorizac')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '52099636'), 'INC10671026', '2026-12-07', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 98816-3954www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao remetente e exclua essa mensagem.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '15095738'), 'INC10671019', '2026-12-07', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Atenciosamente,Gabriel Coelho BononiTécnico de RedesAv. Dr. Chucri Zaidan, 860, 2º andar – Lado ACEP: 04583-110 | São Paulo - SP+55 11 98816-3954www.vitait.com Esta mensagem e seus anexos se dirigem unicamente ao seu destinatário e são para seu uso exclusivo, pois podem conter informação privilegiada ou confidencial. Se você não é o destinatário indicado, notificamos que a leitura, utilização, divulgação e/ou cópia sem autorização do conteúdo deste e-mail pode estar proibida em virtude da legislação vigente. Se recebeu esta mensagem por engano, pedimos que comunique imediatamente ao remetente e exclua essa mensagem.*** Clasificado')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31360074'), 'INC10670986', '2026-12-07', 'PENDENTE AGENDAMENTO', 'Simetbox sem gerencia, favor verificar se equipamento está ligado e conectado ao FW e corrigir possíveis falhas.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de que la')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35004474'), 'INC10629642', '2026-12-07', 'PENDENTE AGENDAMENTO', 'AP-02 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.
Favor orientar o técnico a informar o número do chamado Vivo.
Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31361097'), 'INC10650377', '2026-12-04', 'PENDENTE AGENDAMENTO', 'Necessário verificar/corrigir a infra no local: Instalação do rack, e instalação dos equipamentos que esta desligado, levar uma boa quantidade de material, para refazer a infra, e instalação de um rack.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confid')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31124842'), 'INC10655395', '2026-12-04', 'PENDENTE AGENDAMENTO', 'SW Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato. Claudia Soares TÉCNICO REDES | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo One+55 11 3043-1333 E-mail: NOC_FUST.br@telefonica.com[facebook.com/vitait.com.br] Conheça mais sobre a VIVO VITA em nosso site. *** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted. el destinatario indicado, queda notificado de qu')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35005027'), 'INC10649523', '2026-12-03', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado. Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32014600'), 'INC10483397', '2026-12-03', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '15166074'), 'INC10636130', '2026-12-03', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41130863'), 'INC10636414', '2026-12-03', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35059675'), 'INC10636446', '2026-12-02', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26130076'), 'INC10637200', '2026-12-02', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32010672'), 'INC10636814', '2026-12-01', 'PENDENTE AGENDAMENTO', 'AP-07 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '14008564'), 'INC10610472', '2026-12-01', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29190231'), 'INC10602222', '2026-12-01', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '32073380'), 'INC10555031', '2026-11-30', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21095060'), 'INC10612411', '2026-11-30', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31160547'), 'INC10459593', '2026-11-28', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.
Favor orientar o técnico a informar o número do chamado Vivo.
Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '21001596'), 'INC10457870', '2026-11-28', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31359173'), 'INC10602203', '2026-11-26', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '41153499'), 'INC10602391', '2026-11-26', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29336511'), 'INC10554926', '2026-11-25', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29431646'), 'INC10603216', '2026-11-25', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso excl')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26073110'), 'INC10589329', '2026-11-24', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35209824'), 'INC10590625', '2026-11-24', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '42093465'), 'INC10588673', '2026-11-23', 'PENDENTE AGENDAMENTO', 'AP-01 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '26116790'), 'INC10556820', '2026-11-23', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33105359'), 'INC10549498', '2026-11-18', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33063125'), 'INC10555022', '2026-11-18', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '33160899'), 'INC10554262', '2026-11-18', 'PENDENTE AGENDAMENTO', NULL)
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29229227'), 'INC10555027', '2026-11-17', 'PENDENTE AGENDAMENTO', 'AP-04 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Atenciosamente, Paulo FreireVivo Gestão de Redes | Centro de Serv Dig B2BCorporate V | Corporate | TOP | Vivo OneTel. 3043-1333.E-mail: noc_fust.br@telefonica.com [facebook.com/vitait.com.br]Conheça mais sobre a VIVO VITA em nosso site.*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la persona o entidad de destino. Si no es usted.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '31009458'), 'INC10555295', '2026-11-17', 'PENDENTE AGENDAMENTO', 'AP-03 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de l')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '51028450'), 'INC10555128', '2026-11-17', 'PENDENTE AGENDAMENTO', 'AP-06 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '29175879'), 'INC10555402', '2026-11-17', 'PENDENTE AGENDAMENTO', 'AP-12 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores.Favor orientar o técnico a informar o número do chamado Vivo.Atenção!Material necessário:- Notebook - Com sistema operacional Windows 10 ou superior;- Software Putty ou similar - para acesso à linha de comando;- Cabo de rede sobressalente, caso precise refazer infra;- Alicate de crimpar RJ45;- Testador de cabo.Validações:- Entrar em contato com o NOC FUST no telefone (11) 3043-1333- Durante toda a tratativa, manter contato com o NOC para validação das ações.IMPORTANTE:- O técnico deverá deixar o local somente após a validação ou confirmação do NOC FUST.- Havendo problemas com a liberação de acesso, favor entrar em contato.Att, Luana RochaAnalista de Redes Jr. | Centro de Serviços Digitais B2BAv. Dr. Chucri Zaidan, 2460 – 2º andar - Lado ACEP: 04583-110 | São Paulo/SP(11) 3343-1333luana.rocha@telefonica.comwww.vitait.com.brConheça mais sobre a VIVO VITA em nosso site [facebook.com/vitait.com.br]*** Clasificado CORPORATIVO por TELEFÓNICA. *** Classified CORPORATE by TELEFÓNICA.*** Classificado como CORPORATIVO pela TELEFÓNICA. *** Von TELEFÓNICA als UNTERNEHMENSINTERN eingestuft.Este mensaje y sus adjuntos se dirigen exclusivamente a su destinatario, puede contener información privilegiada o confidencial y es para uso exclusivo de la pe')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)
  VALUES ((SELECT id FROM inep WHERE inep = '35455441'), 'INC10473965', '2026-11-17', 'PENDENTE AGENDAMENTO', 'AP-08 Down, favor verificar infra e se houver portas com led laranja, favor corrigir cabos ou conectores. Técnico Felipe chegou no local e tinha mais Acess Point alarmados, conector estava quebrado houve a troca assim normalizando os equipamentos AP-02. Entretanto AP-08 continua offline não conseguiu tratar por causa da altura, necessário escada de pelo menos 3 metros, reagendamento para segunda feira a partir das 16H00 Favor orientar o técnico a informar o número do chamado Vivo. Atenção!')
  ON DUPLICATE KEY UPDATE
    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),
    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);

-- 3) Histórico de status — 1º evento na CRIAÇÃO do chamado
--    (idempotente: NOT EXISTS por chamado; a tabela não tem chave única)
INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10724384'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10562273'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10724457'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10733801'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10724384'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10669219'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10725175'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10725424'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10723129'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10723102'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10723128'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10723148'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10723557'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714660'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10722199'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714996'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714787'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10716351'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714673'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10715231'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714636'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714643'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714645'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714641'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686066'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10713198'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701692'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10712123'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10699105'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701028'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10414189'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10682543'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10657407'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10656925'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700056'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686329'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10680197'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10459593'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686829'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686333'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10644570'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10594735'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672054'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10478284'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671019'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10657865'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10437246'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10684653'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701728'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701103'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701743'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701352'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701125'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700930'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701027'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700044'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700340'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701045'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694418'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694418'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700236'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10698955'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10699105'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10696024'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10629619'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10651596'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10695558'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10695119'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10656203'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10693488'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694462'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694511'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10692406'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694433'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694442'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694445'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694474'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694460'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10695647'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10678084'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686850'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694491'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10693877'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10693208'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10685453'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10657266'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10687197'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10692412'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10688202'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686857'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686066'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10685895'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686686'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686728'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686424'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10687713'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10680680'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10687028'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10533237'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686730'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679255'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671975'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686740'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10687656'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10688682'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686287'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671464'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686829'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10688215'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672033'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686333'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10685457'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10685460'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10673468'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10670627'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686462'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10685459'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671926'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10684653'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10678372'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10682626'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10682569'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10682543'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679497'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679776'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679812'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679225'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10649526'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10670305'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10509699'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679174'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10678555'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10650488'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10651389'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10669171'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672055'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672054'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672704'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671557'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671026'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671019'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10670986'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10629642'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10650377'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10655395'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10649523'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10483397'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636130'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636414'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636446'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10637200'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636814'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10610472'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10602222'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10555031'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10612411'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10459593'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10457870'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10602203'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10602391'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10554926'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10603216'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10589329'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10590625'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10588673'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10556820'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10549498'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10555022'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10554262'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10555027'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10555295'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10555128'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10555402'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10473965'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h WHERE h.id_chamado = c.id
    );
-- 4) E-mails ENCERRADO/CANCELAMENTO — atualizam o chamado EXISTENTE:
--    histórico ANTES do UPDATE (status_anterior = status atual,
--    status_novo = NORMALIZADO, idempotente) e depois o UPDATE:
--    status NORMALIZADO + descricao_problema = Motivo do e-mail (sem
--    Motivo: só o status, a falha original é preservada).
--    Chamado inexistente no banco: 0 linhas alteradas.
INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714790'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10714790';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714660'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10714660';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10721908'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10721908';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700236'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10700236';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714772'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10714772';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701352'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10701352';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701743'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10701743';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714643'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10714643';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694930'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10694930';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10724126'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10724126';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10695339'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10695339';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10702581'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10702581';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701728'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10701728';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636166'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10636166';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714645'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10714645';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10714658'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10714658';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694474'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10694474';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700056'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10700056';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10713198'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10713198';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10687028'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10687028';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10700519'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10700519';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694442'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10694442';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694418'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10694418';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10695558'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10695558';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10693208'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10693208';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10692412'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10692412';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10702769'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10702769';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10701045'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10701045';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10698979'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10698979';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10547182'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10547182';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10693488'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10693488';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694491'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10694491';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10694462'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10694462';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10693877'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10693877';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10685895'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10685895';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686462'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10686462';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10687656'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10687656';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672098'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10672098';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686728'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10686728';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686730'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10686730';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10686850'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10686850';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10688682'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10688682';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10678847'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10678847';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10650015'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10650015';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672055'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10672055';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10656920'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10656920';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10657587'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10657587';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10679497'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10679497';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10560823'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10560823';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10678555'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10678555';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671557'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10671557';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10672704'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10672704';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10677211'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10677211';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10671206'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10671206';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10658111'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10658111';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10627806'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10627806';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10656922'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10656922';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10629648'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10629648';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10649522'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10649522';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10656903'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10656903';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10629651'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10629651';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10650377'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10650377';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10640445'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10640445';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10641661'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10641661';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10589407'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10589407';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10648654'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10648654';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636962'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10636962';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10483397'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10483397';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10643580'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10643580';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10640869'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10640869';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10642612'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10642612';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10610210'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10610210';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10523022'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10523022';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10641201'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10641201';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10641694'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10641694';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636322'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10636322';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10636033'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10636033';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10605842'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10605842';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10630269'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10630269';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10630398'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10630398';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10629728'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10629728';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10589560'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10589560';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10627803'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10627803';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10629106'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10629106';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10610969'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10610969';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10466783'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10466783';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10611041'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10611041';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10457870'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10457870';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10570921'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10570921';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10616747'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10616747';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10617469'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10617469';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10611177'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10611177';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10615923'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10615923';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10610729'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10610729';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10604102'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10604102';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10604106'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10604106';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10604553'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10604553';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10596299'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10596299';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10603451'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10603451';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10595617'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10595617';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10604272'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10604272';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10562918'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10562918';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10596774'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10596774';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10568525'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10568525';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10548189'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10548189';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10516678'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10516678';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10588998'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10588998';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10562278'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10562278';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10589415'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10589415';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10562388'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10562388';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10589527'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10589527';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10589436'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10589436';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10588629'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10588629';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10549614'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10549614';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10569384'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10569384';

INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)
  SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'
  FROM chamados c
  WHERE c.numero_chamado_vivo = 'INC10569399'
    AND c.status_codigo <> 'NORMALIZADO'
    AND NOT EXISTS (
      SELECT 1 FROM historico_status_chamado h
      WHERE h.id_chamado = c.id AND h.status_novo = 'NORMALIZADO'
    );

UPDATE chamados
  SET status_codigo = 'NORMALIZADO'
  WHERE numero_chamado_vivo = 'INC10569399';
