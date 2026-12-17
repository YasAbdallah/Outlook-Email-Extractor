import { describe, expect, it } from 'vitest';
import { makeEmail } from '../helpers';
import {
  chamadosToMysqlDump,
  emailParaLinhaChamado,
  emailsToMysqlDump,
  estruturaExportacaoMysql,
  sqlDate,
  sqlLiteral,
  sqlText,
} from '@/export/mysql';
import { valorEscola, valorUf, valorMunicipio } from '@/dashboard/controle-fust/campos';
import type { ChamadoFustRecord } from '@/controle-fust/types';
import type { EmailRecord, ExtractionProfile, ExtractionRun } from '@/shared/types';

const ASSUNTO_REAL =
  'MANUTENÇÃO - SPREAD - INEP 24296317 - CMEI JOANITA ARRUDA CAMARA - ID 2149062 - CHAMADO INC10723129Resumir este email';

/** Estrutura real do e-mail do NOC: a falha fica ROTULADA no corpo. */
const CORPO_NOC = [
  'MANUTENÇÃO - SPREAD',
  '',
  'INEP: 24296317',
  'Escola: CMEI JOANITA ARRUDA CAMARA',
  'Descrição da falha: FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.',
  '',
  'Status: em atendimento',
  '',
  'Atenciosamente,',
  'NOC Vivo',
].join('\n');

/** Chamado do Controle FUST com o formato real do chamado INEP. */
const makeChamado = (overrides: Partial<ChamadoFustRecord> = {}): ChamadoFustRecord => {
  const email: EmailRecord = makeEmail();
  return {
    id: 'chamado-1',
    numeroChamadoVivo: 'INC10723129',
    inep: '24296317',
    escola: 'CMEI JOANITA ARRUDA CAMARA',
    uf: 'DF',
    municipio: 'Brasília',
    dataVivo: '2026-12-15T10:30:00.000Z',
    escopo: 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.',
    statusCodigo: 'PENDENTE AGENDAMENTO',
    createdAt: '2026-12-15T10:30:00.000Z',
    updatedAt: '2026-12-15T10:30:00.000Z',
    ...overrides,
    // vínculo com o e-mail original (não usado no dump, mas presente no tipo)
    emailId: email.id,
  } as ChamadoFustRecord;
};

describe('literais SQL', () => {
  it('escapa aspas simples e backslash', () => {
    expect(sqlLiteral("d'água")).toBe("'d''água'");
    expect(sqlLiteral('a\\b')).toBe("'a\\\\b'");
  });

  it('texto vazio/branco → NULL (nunca string vazia)', () => {
    expect(sqlText(null)).toBe('NULL');
    expect(sqlText('   ')).toBe('NULL');
    expect(sqlText('FW Down')).toBe("'FW Down'");
  });

  it('DATE = parte da data do ISO; inválido/ausente → NULL', () => {
    expect(sqlDate('2026-12-15T10:30:00.000Z')).toBe("'2026-12-15'");
    expect(sqlDate(null)).toBe('NULL');
    expect(sqlDate('não é data')).toBe('NULL');
  });
});

describe('chamadosToMysqlDump (schema projeto_fust)', () => {
  it('ordem das FK: SET NAMES + status_chamado + inep ANTES de chamados', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    const posStatus = dump.sql.indexOf('INSERT IGNORE INTO status_chamado');
    const posInep = dump.sql.indexOf('INSERT IGNORE INTO inep');
    const posChamados = dump.sql.indexOf('INSERT INTO chamados');
    expect(dump.sql.indexOf('SET NAMES utf8mb4')).toBeGreaterThan(-1);
    expect(dump.sql.indexOf('SET NAMES utf8mb4')).toBeLessThan(posStatus);
    expect(posStatus).toBeGreaterThan(-1);
    expect(posInep).toBeGreaterThan(posStatus);
    expect(posChamados).toBeGreaterThan(posInep);
  });

  it('status_chamado: seed do domínio oficial com INSERT IGNORE (FK obrigatória)', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    expect(dump.sql).toContain('INSERT IGNORE INTO status_chamado (codigo, descricao) VALUES');
    for (const codigo of [
      'AGENDADO',
      'CONCLUIDO',
      'IMPRODUTIVA CLIENTE',
      'IMPRODUTIVA EQUIPAMENTO',
      'NORMALIZADO',
      'PENDENTE AGENDAMENTO',
    ]) {
      expect(dump.sql).toContain(`('${codigo}',`);
    }
  });

  it('colunas e valores fiéis ao schema (inep + chamados)', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    expect(dump.sql).toContain(
      'INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES',
    );
    expect(dump.sql).toContain(
      "('24296317', 'CMEI JOANITA ARRUDA CAMARA', 'DF', 'Brasília', '')",
    );
    expect(dump.sql).toContain(
      'INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema)',
    );
    expect(dump.sql).toContain(
      "VALUES ((SELECT id FROM inep WHERE inep = '24296317'), 'INC10723129', '2026-12-15', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.')",
    );
    expect(dump.exportados).toBe(1);
    expect(dump.ignorados).toBe(0);
  });

  it('idempotente: inep com INSERT IGNORE e chamados com ON DUPLICATE KEY UPDATE', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    expect(dump.sql).toContain('INSERT IGNORE INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES');
    // O cadastro oficial da tabela inep NUNCA é alterado (sem ON DUPLICATE no inep).
    expect(dump.sql).not.toContain('nome_escola = VALUES(nome_escola)');
    expect(dump.sql).toContain(
      '  ON DUPLICATE KEY UPDATE\n    data_vivo = COALESCE(VALUES(data_vivo), data_vivo),\n    descricao_problema = COALESCE(VALUES(descricao_problema), descricao_problema);',
    );
    // O status é MANUAL: reimportar o dump NUNCA sobrescreve status_codigo
    // (um chamado já NORMALIZADO não regride a PENDENTE AGENDAMENTO).
    expect(dump.sql).not.toContain('status_codigo = VALUES(status_codigo)');
  });

  it('INEP fora de 8 dígitos (char(8)) não é chamado do schema → ignorado', () => {
    const dump = chamadosToMysqlDump([
      makeChamado(),
      makeChamado({ id: 'chamado-curto', numeroChamadoVivo: 'INC11111', inep: '2429631' }),
      makeChamado({ id: 'chamado-letras', numeroChamadoVivo: 'INC22222', inep: '2429631X' }),
    ]);
    expect(dump.exportados).toBe(1);
    expect(dump.ignorados).toBe(2);
    expect(dump.sql).not.toContain("'INC11111'");
    expect(dump.sql).not.toContain("'INC22222'");
    expect(dump.sql).toContain('-- [OEE] 2 e-mail(s) ignorado(s)');
  });

  it('UF inválida (char(2) + CHECK): chamado exportado via cadastro pendente, escola real fora do inep', () => {
    const dump = chamadosToMysqlDump([makeChamado({ uf: 'DF ' })]);
    // "DF " normaliza para "DF" e entra no cadastro:
    expect(dump.sql).toContain("('24296317', 'CMEI JOANITA ARRUDA CAMARA', 'DF', 'Brasília', '')");
    const invalida = chamadosToMysqlDump([makeChamado({ uf: 'Distrito Federal' })]);
    expect(invalida.exportados).toBe(1);
    // Escola real NÃO entra (UF inválida); entra cadastro pendente com UF do prefixo:
    expect(invalida.sql).not.toContain("'CMEI JOANITA ARRUDA CAMARA'");
    expect(invalida.sql).toContain(
      "('24296317', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RN', 'MUNICÍPIO NÃO INFORMADO', '')",
    );
    // FK id_inep continua via subselect (cadastro oficial ou pendente do bloco 1b):
    expect(invalida.sql).toContain("(SELECT id FROM inep WHERE inep = '24296317')");
  });

  it('escola deduplicada: 2 chamados da mesma escola → 1 linha de inep', () => {
    const dump = chamadosToMysqlDump([
      makeChamado(),
      makeChamado({ id: 'chamado-2', numeroChamadoVivo: 'INC99887766' }),
    ]);
    expect(dump.sql.match(/INSERT IGNORE INTO inep/g)?.length).toBe(1);
    expect(dump.exportados).toBe(2);
  });

  it('campo ausente → NULL literal no chamados', () => {
    const dump = chamadosToMysqlDump([makeChamado({ dataVivo: null, escopo: null })]);
    expect(dump.sql).toContain("'INC10723129', NULL, 'PENDENTE AGENDAMENTO', NULL)");
  });

  it('chamado SEM escola/uf/município é EXPORTADO com cadastro PENDENTE (FK nunca é NULL)', () => {
    const dump = chamadosToMysqlDump([
      makeChamado({ escola: null, uf: null, municipio: null }),
    ]);
    expect(dump.exportados).toBe(1);
    expect(dump.ignorados).toBe(0);
    // Sem cadastro completo, a escola real NÃO entra; entra linha PENDENTE:
    expect(dump.sql).not.toContain("'CMEI JOANITA ARRUDA CAMARA'");
    expect(dump.sql).toContain(
      "('24296317', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'RN', 'MUNICÍPIO NÃO INFORMADO', '')",
    );
    // …e o chamado tem a própria instrução (a FK pega o id do cadastro/placeholder):
    expect(dump.sql).toContain(
      "VALUES ((SELECT id FROM inep WHERE inep = '24296317'), 'INC10723129'",
    );
  });

  it('cadastro pendente: deduplicado por INEP, UF do e-mail tem prioridade, prefixo desconhecido → ND', () => {
    const dump = chamadosToMysqlDump([
      makeChamado({ id: 'p1', numeroChamadoVivo: 'INC10001', escola: null, uf: 'SP', municipio: null }),
      makeChamado({ id: 'p2', numeroChamadoVivo: 'INC10002', escola: null, uf: null, municipio: null }),
      makeChamado({ id: 'p3', numeroChamadoVivo: 'INC10003', inep: '99000000', escola: null, uf: null, municipio: null }),
    ]);
    expect(dump.exportados).toBe(3);
    // 1 linha pendente para o INEP 24296317 (UF do e-mail "SP") + 1 para o prefixo desconhecido:
    expect(dump.sql.match(/'ESCOLA NÃO INFORMADA \(CADASTRO PENDENTE\)'/g)?.length).toBe(2);
    expect(dump.sql).toContain("('24296317', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'SP', 'MUNICÍPIO NÃO INFORMADO', '')");
    expect(dump.sql).toContain("('99000000', 'ESCOLA NÃO INFORMADA (CADASTRO PENDENTE)', 'ND', 'MUNICÍPIO NÃO INFORMADO', '')");
  });

  it('cadastro completo do e-mail não gera linha pendente para o mesmo INEP', () => {
    const dump = chamadosToMysqlDump([
      makeChamado({ id: 'c1', numeroChamadoVivo: 'INC20001' }),
      makeChamado({ id: 'c2', numeroChamadoVivo: 'INC20002', escola: null, uf: null, municipio: null }),
    ]);
    expect(dump.sql).not.toContain('ESCOLA NÃO INFORMADA');
    expect(dump.sql).toContain("('24296317', 'CMEI JOANITA ARRUDA CAMARA', 'DF', 'Brasília', '')");
  });

  it('e-mail sem INC ou sem INEP → ignorado e contado (nunca INSERT inválido)', () => {
    const dump = chamadosToMysqlDump([
      makeChamado(),
      makeChamado({ id: 'chamado-2', numeroChamadoVivo: '', inep: '24296317' }),
      makeChamado({ id: 'chamado-3', numeroChamadoVivo: 'INC3', inep: null }),
    ]);
    expect(dump.exportados).toBe(1);
    expect(dump.ignorados).toBe(2);
    expect(dump.sql).toContain('-- [OEE] 2 e-mail(s) ignorado(s)');
    expect(dump.sql).not.toContain("'INC3'");
  });

  it('sem chamados válidos: blocos comentados, nenhum INSERT de dados', () => {
    const dump = chamadosToMysqlDump([]);
    expect(dump.sql).not.toContain('INSERT INTO');
    expect(dump.sql).not.toContain('INSERT IGNORE INTO inep');
    expect(dump.sql).not.toContain('INSERT INTO historico_status_chamado');
    expect(dump.sql).toContain('nenhum cadastro INEP completo');
    expect(dump.sql).toContain('nenhum chamado para importar');
  });
});

describe('e-mails da aba E-mails → schema (mesmas regras de extração)', () => {
  const emailChamado = makeEmail({
    subject: ASSUNTO_REAL,
    receivedAt: '2026-12-15T10:00:00.000Z',
    normalizedBodyText: CORPO_NOC,
  });

  it('mapeia e-mail → linha do schema (INC/INEP/escola do assunto, falha do corpo)', () => {
    const linha = emailParaLinhaChamado(emailChamado);
    expect(linha.numeroChamadoVivo).toBe('INC10723129');
    expect(linha.inep).toBe('24296317');
    expect(linha.escola).toBe('CMEI JOANITA ARRUDA CAMARA');
    expect(linha.dataVivo).toBe('2026-12-15T10:00:00.000Z');
    expect(linha.escopo).toBe(
      'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.',
    );
    expect(linha.statusCodigo).toBe('PENDENTE AGENDAMENTO');
  });

  it('escola: atributo do perfil tem prioridade sobre o assunto', () => {
    expect(valorEscola(makeEmail({ subject: ASSUNTO_REAL, attributes: {} }))).toBe(
      'CMEI JOANITA ARRUDA CAMARA',
    );
    expect(
      valorEscola(makeEmail({ subject: ASSUNTO_REAL, attributes: { 'nome da escola': 'Outra' } })),
    ).toBe('Outra');
  });

  it('UF e município só existem se o perfil extrair (atributos)', () => {
    expect(valorUf(emailChamado)).toBeNull();
    expect(valorMunicipio(emailChamado)).toBeNull();
    expect(valorUf(makeEmail({ attributes: { UF: 'DF' } }))).toBe('DF');
    expect(valorMunicipio(makeEmail({ attributes: { 'município': 'Brasília' } }))).toBe('Brasília');
  });

  it('emailsToMysqlDump gera o MESMO dump do chamados com a linha mapeada', () => {
    const doEmail = emailsToMysqlDump([emailChamado], undefined, '2026-12-16T12:00:00.000Z');
    const doChamado = chamadosToMysqlDump([emailParaLinhaChamado(emailChamado)], '2026-12-16T12:00:00.000Z');
    expect(doEmail.sql).toBe(doChamado.sql);
  });

  it('e-mail sem INC não é chamado: ignorado no dump e marcado na visão', () => {
    const semInc = makeEmail({ subject: 'Circular informativa sem código', attributes: {}, originalBodyText: null, normalizedBodyText: null });
    const dump = emailsToMysqlDump([semInc], undefined, '2026-12-16T12:00:00.000Z');
    expect(dump.exportados).toBe(0);
    expect(dump.ignorados).toBe(1);
    const estrutura = estruturaExportacaoMysql([semInc]);
    expect(estrutura.prontos).toBe(0);
    expect(estrutura.linhas[0]?.faltando).toContain('Nº chamado (INC)');
  });

  it('visão estruturada: INEP inválido (não 8 dígitos) fica faltando', () => {
    const email = makeEmail({
      subject: 'MANUTENÇÃO - SPREAD - CHAMADO INC10723129',
      attributes: { ineP: '123' },
      normalizedBodyText: null,
    });
    const estrutura = estruturaExportacaoMysql([email]);
    expect(estrutura.linhas[0]?.faltando).toContain('INEP (8 dígitos)');
    expect(estrutura.prontos).toBe(0);
  });

  it('visão estruturada: INC + INEP bastam (escola/uf/município valem do cadastro oficial)', () => {
    const estrutura = estruturaExportacaoMysql([emailChamado]);
    const linha = estrutura.linhas[0];
    expect(linha?.titulo).toBe('CHAMADO - INC10723129');
    // UF/Município ausentes NÃO bloqueiam: a escola está no cadastro oficial.
    expect(linha?.pronto).toBe(true);
    expect(linha?.faltando).toEqual([]);
    expect(estrutura.prontos).toBe(1);
    expect(estrutura.incompletos).toBe(0);
  });

  it('com atributos de UF/município do perfil: escola entra no cadastro do dump', () => {
    const completo = makeEmail({
      subject: ASSUNTO_REAL,
      attributes: { 'UF': 'DF', 'Município': 'Brasília' },
      normalizedBodyText: CORPO_NOC,
    });
    const estrutura = estruturaExportacaoMysql([completo]);
    expect(estrutura.linhas[0]?.pronto).toBe(true);
    expect(estrutura.prontos).toBe(1);
    const dump = emailsToMysqlDump([completo], undefined, '2026-12-16T12:00:00.000Z');
    expect(dump.exportados).toBe(1);
    expect(dump.sql).toContain("'DF', 'Brasília', ''");
  });

  it('e-mail ENCERRADO gera UPDATE: status NORMALIZADO e descricao_problema = Motivo', () => {
    const cancelado = makeEmail({
      subject: 'CANCELAMENTO DE VISITA TÉCNICA - INEP 24296317 - CMEI TESTE - ID 2149062 - CHAMADO INC10723129',
      attributes: { 'UF': 'DF', 'Município': 'Brasília' },
      normalizedBodyText: 'CANCELAMENTO DA VISITA TÉCNICA.\n\nMotivo: Equipamento normalizado após intervenção.',
    });
    // Perfil "cancelados…" é o que dá a norma do título (mesma regra da aba E-mails).
    const run: ExtractionRun = {
      id: 'run-1',
      emailId: cancelado.id,
      profileId: 'perfil-cancelados',
      profileVersion: 1,
      startedAt: '2026-12-16T10:00:00.000Z',
      finishedAt: '2026-12-16T10:00:01.000Z',
      status: 'completed',
      methodSummary: [],
      results: [
        {
          key: 'inc',
          label: 'INC',
          value: 'CHAMADO INC10723129',
          rawValue: 'CHAMADO INC10723129',
          originalValue: 'CHAMADO INC10723129',
          method: 'regex',
          validationStatus: 'valid',
          manuallyEdited: false,
          editedAt: null,
        },
      ],
      validationSummary: { valid: 1, invalid: 0, missing: 0 },
      errorSummary: null,
    };
    const perfil = { id: 'perfil-cancelados', name: 'canceladosFustVivo' } as unknown as ExtractionProfile;
    const contexto = { runs: [run], profiles: [perfil] };

    const estrutura = estruturaExportacaoMysql([cancelado], contexto);
    expect(estrutura.linhas).toHaveLength(1);
    expect(estrutura.linhas[0]?.titulo).toBe('ENCERRADO - CHAMADO INC10723129');
    // UPDATE não exige INEP: só o INC do chamado a atualizar.
    expect(estrutura.linhas[0]?.pronto).toBe(true);
    expect(estrutura.linhas[0]?.escopo).toBe('Equipamento normalizado após intervenção.');

    const dump = emailsToMysqlDump([cancelado], contexto, '2026-12-16T12:00:00.000Z');
    expect(dump.exportados).toBe(0);
    expect(dump.encerrados).toBe(1);
    expect(dump.sql).toContain('UPDATE chamados');
    expect(dump.sql).toContain(
      "SET status_codigo = 'NORMALIZADO', descricao_problema = 'Equipamento normalizado após intervenção.'",
    );
    expect(dump.sql).toContain("WHERE numero_chamado_vivo = 'INC10723129';");
    expect(dump.sql).not.toContain('INSERT INTO chamados');
    // Histórico da transição ANTES do UPDATE (status_anterior = status atual):
    const posHistorico = dump.sql.indexOf('INSERT INTO historico_status_chamado');
    const posUpdate = dump.sql.indexOf('UPDATE chamados');
    expect(posHistorico).toBeGreaterThan(-1);
    expect(posHistorico).toBeLessThan(posUpdate);
    expect(dump.sql).toContain(
      "SELECT c.id, c.status_codigo, 'NORMALIZADO', 'Encerrado (Outlook Email Extractor)'",
    );
    expect(dump.sql).toContain("AND c.status_codigo <> 'NORMALIZADO'");
  });

  it('e-mail ENCERRADO sem Motivo: UPDATE muda SÓ o status (falha original preservada)', () => {
    const cancelado = makeEmail({
      subject: 'CANCELAMENTO DE VISITA TÉCNICA - CHAMADO INC99887766',
      attributes: {},
      normalizedBodyText: 'CANCELAMENTO DA VISITA TÉCNICA.',
    });
    const dump = emailsToMysqlDump([cancelado], undefined, '2026-12-16T12:00:00.000Z');
    expect(dump.encerrados).toBe(1);
    expect(dump.sql).toContain(
      "SET status_codigo = 'NORMALIZADO'\n  WHERE numero_chamado_vivo = 'INC99887766';",
    );
  });

  it('histórico de status por chamado (estrutura real: historico_status_chamado)', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    expect(dump.sql).toContain(
      'INSERT INTO historico_status_chamado (id_chamado, status_anterior, status_novo, observacao)',
    );
    expect(dump.sql).toContain(
      "SELECT c.id, NULL, c.status_codigo, 'Importado da extensão (Outlook Email Extractor)'",
    );
    expect(dump.sql).toContain("WHERE c.numero_chamado_vivo = 'INC10723129'");
    // Idempotência: reimportar NÃO duplica histórico (NOT EXISTS por status).
    expect(dump.sql).toContain('AND NOT EXISTS (');
    // FK: id_chamado vem do chamado importado (não de ID conhecido).
    expect(dump.sql).toContain('FROM chamados c');
    expect(dump.sql).toContain('status_anterior');
  });

  it('histórico idempotente: sem chamados válidos não há bloco de histórico', () => {
    const dump = chamadosToMysqlDump([]);
    expect(dump.sql).not.toContain('INSERT INTO historico_status_chamado');
  });

  it('ordem de import: status → inep → chamados → histórico 1º evento por último', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    const posStatus = dump.sql.indexOf('INSERT IGNORE INTO status_chamado');
    const posInep = dump.sql.indexOf('INSERT IGNORE INTO inep');
    const posChamados = dump.sql.indexOf('INSERT INTO chamados');
    const posHistorico = dump.sql.indexOf('INSERT INTO historico_status_chamado');
    expect(posStatus).toBeGreaterThan(-1);
    expect(posInep).toBeGreaterThan(posStatus);
    expect(posChamados).toBeGreaterThan(posInep);
    expect(posHistorico).toBeGreaterThan(posChamados);
    // 1º evento por id_chamado (sem chave única): NOT EXISTS por chamado.
    expect(dump.sql).toContain('WHERE h.id_chamado = c.id');
  });
  it('e-mail ENCERRADO sem INC: ignorado (não há chamado a atualizar)', () => {
    const semInc = makeEmail({
      subject: 'CANCELAMENTO DE VISITA TÉCNICA sem código',
      attributes: {},
      originalBodyText: null,
      normalizedBodyText: null,
    });
    const dump = emailsToMysqlDump([semInc], undefined, '2026-12-16T12:00:00.000Z');
    expect(dump.encerrados).toBe(0);
    expect(dump.ignorados).toBe(1);
    expect(dump.sql).not.toContain('UPDATE chamados');
  });

  it('e-mail com status ignored NEM aparece na visão NEM vai para o dump', () => {
    const ignorado = makeEmail({
      subject: ASSUNTO_REAL,
      status: 'ignored',
      attributes: { 'UF': 'DF', 'Município': 'Brasília' },
      normalizedBodyText: CORPO_NOC,
    });
    const estrutura = estruturaExportacaoMysql([ignorado]);
    expect(estrutura.linhas).toHaveLength(0);
    expect(estrutura.prontos).toBe(0);
    const dump = emailsToMysqlDump([ignorado], undefined, '2026-12-16T12:00:00.000Z');
    expect(dump.exportados).toBe(0);
    expect(dump.ignorados).toBe(0);
    expect(dump.sql).not.toContain('INC10723129');
  });
});
