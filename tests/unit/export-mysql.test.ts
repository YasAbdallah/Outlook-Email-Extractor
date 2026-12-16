import { describe, expect, it } from 'vitest';
import { makeEmail } from '../helpers';
import { chamadosToMysqlDump, sqlDate, sqlLiteral, sqlText } from '@/export/mysql';
import type { ChamadoFustRecord } from '@/controle-fust/types';
import type { EmailRecord } from '@/shared/types';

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
  it('ordem das FK: SET NAMES + inep ANTES de chamados', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    const posInep = dump.sql.indexOf('INSERT INTO inep');
    const posChamados = dump.sql.indexOf('INSERT INTO chamados');
    expect(dump.sql.indexOf('SET NAMES utf8mb4')).toBeGreaterThan(-1);
    expect(posInep).toBeGreaterThan(-1);
    expect(posChamados).toBeGreaterThan(posInep);
  });

  it('colunas e valores fiéis ao schema (inep + chamados)', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    expect(dump.sql).toContain(
      'INSERT INTO inep (inep, nome_escola, uf, municipio, endereco) VALUES',
    );
    expect(dump.sql).toContain(
      "('24296317', 'CMEI JOANITA ARRUDA CAMARA', 'DF', 'Brasília', '')",
    );
    expect(dump.sql).toContain(
      'INSERT INTO chamados (id_inep, numero_chamado_vivo, data_vivo, status_codigo, descricao_problema) VALUES',
    );
    expect(dump.sql).toContain(
      "(SELECT id FROM inep WHERE inep = '24296317'), 'INC10723129', '2026-12-15', 'PENDENTE AGENDAMENTO', 'FW Down, favor verificar infra, bem como se o equipamento está ligado/conectado.')",
    );
    expect(dump.exportados).toBe(1);
    expect(dump.ignorados).toBe(0);
  });

  it('idempotente: ON DUPLICATE KEY UPDATE nas chaves únicas do schema', () => {
    const dump = chamadosToMysqlDump([makeChamado()]);
    expect(dump.sql).toContain(
      'ON DUPLICATE KEY UPDATE nome_escola = VALUES(nome_escola), uf = VALUES(uf), municipio = VALUES(municipio);',
    );
    expect(dump.sql).toContain(
      'ON DUPLICATE KEY UPDATE data_vivo = VALUES(data_vivo), status_codigo = VALUES(status_codigo), descricao_problema = VALUES(descricao_problema);',
    );
  });

  it('escola deduplicada: 2 chamados da mesma escola → 1 linha de inep', () => {
    const dump = chamadosToMysqlDump([
      makeChamado(),
      makeChamado({ id: 'chamado-2', numeroChamadoVivo: 'INC99887766' }),
    ]);
    expect(dump.sql.match(/INSERT INTO inep/g)?.length).toBe(1);
    expect(dump.exportados).toBe(2);
  });

  it('campo ausente → NULL literal no chamados', () => {
    const dump = chamadosToMysqlDump([makeChamado({ dataVivo: null, escopo: null })]);
    expect(dump.sql).toContain("'INC10723129', NULL, 'PENDENTE AGENDAMENTO', NULL)");
  });

  it('chamado sem cadastro INEP completo é IGNORADO e contado (nunca INSERT inválido)', () => {
    const dump = chamadosToMysqlDump([
      makeChamado(),
      makeChamado({ id: 'chamado-2', numeroChamadoVivo: 'INC2', uf: null }),
      makeChamado({ id: 'chamado-3', numeroChamadoVivo: 'INC3', municipio: '' }),
      makeChamado({ id: 'chamado-4', numeroChamadoVivo: 'INC4', inep: null }),
    ]);
    expect(dump.exportados).toBe(1);
    expect(dump.ignorados).toBe(3);
    expect(dump.sql).toContain('-- [OEE] 3 chamado(s) ignorado(s)');
    expect(dump.sql).not.toContain("'INC2'");
    expect(dump.sql).not.toContain("'INC3'");
    expect(dump.sql).not.toContain("'INC4'");
  });

  it('sem chamados válidos: blocos comentados, nenhum INSERT', () => {
    const dump = chamadosToMysqlDump([]);
    expect(dump.sql).not.toContain('INSERT INTO');
    expect(dump.sql).toContain('nenhum cadastro INEP completo');
    expect(dump.sql).toContain('nenhum chamado para importar');
  });
});
