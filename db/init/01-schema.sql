-- ============================================================
-- Banco de dados: projeto_fust
-- SGBD: MySQL 8.0.16+
-- PATCH (Docker): copia do schema documentado
--   (docs/formulario_controle/02_schema_projeto_fust.sql) com UNICA
--   diferenca: ON UPDATE CASCADE -> ON UPDATE RESTRICT em 3 FKs
--   (fk_visitas_status, fk_hpc_parceiro_anterior, fk_hpc_parceiro_novo),
--   pois o MySQL 8.0 rejeita CHECK sobre coluna de FK com acao
--   referencial (erro 3823). Consulte docs/controle-fust-banco.md.
-- Engine: InnoDB | Charset: utf8mb4
-- Observacao: DATETIME nao armazena timezone. Configure a aplicacao
-- e a conexao para operar em UTC e converta para o fuso da interface.
-- ============================================================

CREATE DATABASE IF NOT EXISTS projeto_fust
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE projeto_fust;

-- ------------------------------------------------------------
-- Tabelas de dominio
-- ------------------------------------------------------------
CREATE TABLE status_chamado (
    codigo VARCHAR(40) NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE status_visita (
    codigo VARCHAR(30) NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE status_pac (
    codigo VARCHAR(40) NOT NULL,
    descricao VARCHAR(150) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (codigo)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Cadastros
-- ------------------------------------------------------------
CREATE TABLE parceiro (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    nome VARCHAR(255) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_parceiro_nome (nome)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE inep (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    inep CHAR(8) NOT NULL,
    nome_escola VARCHAR(255) NOT NULL,
    uf CHAR(2) NOT NULL,
    municipio VARCHAR(150) NOT NULL,
    endereco VARCHAR(255) NOT NULL,
    parceiro_implantacao_id BIGINT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_inep_codigo (inep),
    KEY idx_inep_nome_escola (nome_escola),
    KEY idx_inep_municipio_uf (municipio, uf),
    KEY idx_inep_parceiro_implantacao (parceiro_implantacao_id),
    CONSTRAINT fk_inep_parceiro_implantacao
        FOREIGN KEY (parceiro_implantacao_id) REFERENCES parceiro(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_inep_uf_formato CHECK (CHAR_LENGTH(uf) = 2)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Chamados
-- ------------------------------------------------------------
CREATE TABLE chamados (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_inep BIGINT UNSIGNED NOT NULL,
    numero_chamado_vivo VARCHAR(50) NOT NULL,
    data_vivo DATE NULL,
    rat VARCHAR(100) NULL,
    status_codigo VARCHAR(40) NOT NULL DEFAULT 'PENDENTE AGENDAMENTO',
    observacao TEXT NULL,
    pendencia TEXT NULL,
    trocar_equipamento BOOLEAN NULL,
    status_vivo VARCHAR(50) NULL,
    data_acionamento_parceiro DATETIME NULL,
    parceiro_responsavel_id BIGINT UNSIGNED NULL,
    parceiro_implantacao_id BIGINT UNSIGNED NULL,
    descricao_problema TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_chamados_numero_vivo (numero_chamado_vivo),
    KEY idx_chamados_inep (id_inep),
    KEY idx_chamados_status (status_codigo),
    KEY idx_chamados_parceiro_responsavel (parceiro_responsavel_id),
    KEY idx_chamados_parceiro_implantacao (parceiro_implantacao_id),
    KEY idx_chamados_data_vivo (data_vivo),
    CONSTRAINT fk_chamados_inep
        FOREIGN KEY (id_inep) REFERENCES inep(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chamados_status
        FOREIGN KEY (status_codigo) REFERENCES status_chamado(codigo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chamados_parceiro_responsavel
        FOREIGN KEY (parceiro_responsavel_id) REFERENCES parceiro(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_chamados_parceiro_implantacao
        FOREIGN KEY (parceiro_implantacao_id) REFERENCES parceiro(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Visitas: um chamado pode possuir varias tentativas
-- ------------------------------------------------------------
CREATE TABLE visitas (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_chamado BIGINT UNSIGNED NOT NULL,
    id_parceiro BIGINT UNSIGNED NOT NULL,
    data_agendamento DATETIME NULL,
    data_visita DATETIME NULL,
    status_codigo VARCHAR(30) NOT NULL DEFAULT 'AGENDADA',
    observacao TEXT NULL,
    motivo_cancelamento TEXT NULL,
    motivo_nao_realizada TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_visitas_chamado (id_chamado),
    KEY idx_visitas_parceiro (id_parceiro),
    KEY idx_visitas_status (status_codigo),
    KEY idx_visitas_data_agendamento (data_agendamento),
    KEY idx_visitas_data_visita (data_visita),
    CONSTRAINT fk_visitas_chamado
        FOREIGN KEY (id_chamado) REFERENCES chamados(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_visitas_parceiro
        FOREIGN KEY (id_parceiro) REFERENCES parceiro(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_visitas_status
        FOREIGN KEY (status_codigo) REFERENCES status_visita(codigo)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_visitas_data_status CHECK (
        (status_codigo IN ('REALIZADA', 'NAO_REALIZADA') AND data_visita IS NOT NULL)
        OR
        (status_codigo IN ('AGENDADA', 'CANCELADA') AND data_visita IS NULL)
    ),
    CONSTRAINT chk_visitas_motivo_cancelamento CHECK (
        status_codigo <> 'CANCELADA'
        OR (motivo_cancelamento IS NOT NULL AND CHAR_LENGTH(TRIM(motivo_cancelamento)) > 0)
    ),
    CONSTRAINT chk_visitas_motivo_nao_realizada CHECK (
        status_codigo <> 'NAO_REALIZADA'
        OR (motivo_nao_realizada IS NOT NULL AND CHAR_LENGTH(TRIM(motivo_nao_realizada)) > 0)
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- PAC: um chamado pode possuir varios registros PAC
-- ------------------------------------------------------------
CREATE TABLE pac (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_chamado BIGINT UNSIGNED NOT NULL,
    equipamento_defeito VARCHAR(150) NULL,
    modelo_equipamento VARCHAR(150) NULL,
    defeito TEXT NULL,
    numero_serie VARCHAR(100) NULL,
    status_codigo VARCHAR(40) NULL,
    observacao TEXT NULL,
    data_abertura_pac DATE NULL,
    data_envio_codigo_autorizacao DATE NULL,
    solicitante VARCHAR(255) NULL,
    codigo_adm VARCHAR(100) NULL,
    codigo_postagem VARCHAR(100) NULL,
    codigo_rastreio VARCHAR(100) NULL,
    prazo_postagem DATE NULL,
    data_validade_postagem DATE NULL,
    data_postagem_parceiro DATE NULL,
    remetente_nome VARCHAR(255) NULL,
    remetente_cpf VARCHAR(14) NULL,
    remetente_rg VARCHAR(30) NULL,
    remetente_cnpj VARCHAR(18) NULL,
    remetente_endereco VARCHAR(255) NULL,
    remetente_cep VARCHAR(9) NULL,
    destinatario_nome VARCHAR(255) NULL,
    destinatario_endereco VARCHAR(255) NULL,
    destinatario_cep VARCHAR(9) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_pac_chamado (id_chamado),
    KEY idx_pac_status (status_codigo),
    KEY idx_pac_numero_serie (numero_serie),
    KEY idx_pac_codigo_rastreio (codigo_rastreio),
    CONSTRAINT fk_pac_chamado
        FOREIGN KEY (id_chamado) REFERENCES chamados(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_pac_status
        FOREIGN KEY (status_codigo) REFERENCES status_pac(codigo)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Historicos: registros de evento. updated_at nao e automatico.
-- ------------------------------------------------------------
CREATE TABLE historico_status_chamado (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_chamado BIGINT UNSIGNED NOT NULL,
    status_anterior VARCHAR(40) NULL,
    status_novo VARCHAR(40) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_hsc_chamado_data (id_chamado, created_at),
    KEY idx_hsc_status_anterior (status_anterior),
    KEY idx_hsc_status_novo (status_novo),
    CONSTRAINT fk_hsc_chamado
        FOREIGN KEY (id_chamado) REFERENCES chamados(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hsc_status_anterior
        FOREIGN KEY (status_anterior) REFERENCES status_chamado(codigo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hsc_status_novo
        FOREIGN KEY (status_novo) REFERENCES status_chamado(codigo)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE historico_parceiro_chamado (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_chamado BIGINT UNSIGNED NOT NULL,
    tipo_vinculo VARCHAR(20) NOT NULL,
    parceiro_anterior_id BIGINT UNSIGNED NULL,
    parceiro_novo_id BIGINT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_hpc_chamado_data (id_chamado, created_at),
    KEY idx_hpc_parceiro_anterior (parceiro_anterior_id),
    KEY idx_hpc_parceiro_novo (parceiro_novo_id),
    CONSTRAINT fk_hpc_chamado
        FOREIGN KEY (id_chamado) REFERENCES chamados(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hpc_parceiro_anterior
        FOREIGN KEY (parceiro_anterior_id) REFERENCES parceiro(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT fk_hpc_parceiro_novo
        FOREIGN KEY (parceiro_novo_id) REFERENCES parceiro(id)
        ON UPDATE RESTRICT ON DELETE RESTRICT,
    CONSTRAINT chk_hpc_tipo_vinculo
        CHECK (tipo_vinculo IN ('RESPONSAVEL', 'IMPLANTACAO')),
    CONSTRAINT chk_hpc_parceiro_diferente
        CHECK (
            parceiro_anterior_id IS NULL
            OR parceiro_novo_id IS NULL
            OR parceiro_anterior_id <> parceiro_novo_id
        ),
    CONSTRAINT chk_hpc_evento_nao_vazio
        CHECK (parceiro_anterior_id IS NOT NULL OR parceiro_novo_id IS NOT NULL)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE historico_status_visita (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_visita BIGINT UNSIGNED NOT NULL,
    status_anterior VARCHAR(30) NULL,
    status_novo VARCHAR(30) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_hsv_visita_data (id_visita, created_at),
    CONSTRAINT fk_hsv_visita
        FOREIGN KEY (id_visita) REFERENCES visitas(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hsv_status_anterior
        FOREIGN KEY (status_anterior) REFERENCES status_visita(codigo)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_hsv_status_novo
        FOREIGN KEY (status_novo) REFERENCES status_visita(codigo)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE historico_quantidade_ap (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    id_inep BIGINT UNSIGNED NOT NULL,
    quantidade_ap INT UNSIGNED NOT NULL,
    data_referencia DATE NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    observacao TEXT NULL,
    PRIMARY KEY (id),
    KEY idx_hqa_inep_referencia (id_inep, data_referencia, id),
    CONSTRAINT fk_hqa_inep
        FOREIGN KEY (id_inep) REFERENCES inep(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ------------------------------------------------------------
-- Dados iniciais dos dominios
-- ------------------------------------------------------------
INSERT INTO status_chamado (codigo, descricao) VALUES
('AGENDADO', 'Chamado com visita agendada'),
('CONCLUIDO', 'Chamado concluido'),
('IMPRODUTIVA CLIENTE', 'Atendimento improdutivo por motivo relacionado ao cliente'),
('IMPRODUTIVA EQUIPAMENTO', 'Atendimento improdutivo por motivo relacionado ao equipamento'),
('NORMALIZADO', 'Servico ou ambiente normalizado'),
('PENDENTE AGENDAMENTO', 'Aguardando agendamento');

INSERT INTO status_visita (codigo, descricao) VALUES
('AGENDADA', 'Visita agendada'),
('REALIZADA', 'Visita realizada'),
('CANCELADA', 'Visita cancelada'),
('NAO_REALIZADA', 'Tentativa de visita nao realizada');

INSERT INTO status_pac (codigo, descricao) VALUES
('CANCELADO', 'PAC cancelado'),
('ESTOQUE', 'Equipamento em estoque'),
('PENDENTE CODIGO', 'Aguardando codigo/autorizacao'),
('PENDENTE INFORMACAO', 'Aguardando informacoes'),
('PENDENTE POSTAGEM', 'Aguardando postagem'),
('PERDIDO', 'PAC ou equipamento perdido'),
('POSTADO', 'Objeto postado'),
('RMA', 'Processo de RMA'),
('RMA/ESTOQUE', 'RMA com encaminhamento para estoque'),
('VENCIDO', 'Prazo vencido');

-- Quantidade AP atual: registro mais recente por data_referencia;
-- em caso de empate, vence o maior id.
CREATE OR REPLACE VIEW vw_inep_quantidade_ap_atual AS
SELECT
    i.id AS id_inep,
    i.inep,
    i.nome_escola,
    h.quantidade_ap,
    h.data_referencia,
    h.created_at AS registrado_em
FROM inep AS i
LEFT JOIN historico_quantidade_ap AS h
    ON h.id = (
        SELECT h2.id
        FROM historico_quantidade_ap AS h2
        WHERE h2.id_inep = i.id
        ORDER BY h2.data_referencia DESC, h2.id DESC
        LIMIT 1
    );

-- ============================================================
-- Regras transacionais que devem ser implementadas na aplicacao:
-- 1. Ao criar chamado, inserir o registro em chamados e o primeiro
--    historico_status_chamado na mesma transacao.
-- 2. Registrar os parceiros iniciais nao nulos em
--    historico_parceiro_chamado (RESPONSAVEL/IMPLANTACAO).
-- 3. Ao alterar status ou parceiro, bloquear a linha do chamado com
--    SELECT ... FOR UPDATE, comparar valor antigo e novo e gravar
--    historico apenas se houve mudanca.
-- 4. Ao criar visita, inserir o historico inicial da visita na mesma
--    transacao (status_anterior NULL).
-- 5. Cada alteracao de quantidade AP gera nova linha historica.
-- 6. Nao atualizar nem excluir historicos em fluxo operacional comum.
-- ============================================================
