import { describe, expect, it } from 'vitest';
import { availableColumns, buildEmailTitle, buildExtractedRows, mergedExtractedFields, profileNamesForEmail, rowsToCsv, toCsv, toJson, toXlsx } from '@/export';
import { makeEmail, makeProfile } from '../helpers';
import type { ExtractionRun } from '@/shared/types';

describe('serialização para exportação', () => {
  it('CSV escapa aspas e vírgulas e serializa campos complexos como JSON', () => {
    const email = makeEmail({ subject: 'Assunto, com "aspas"' });
    const csv = toCsv([email]);
    expect(csv).toContain('id,identityKey');
    expect(csv).toContain('"Assunto, com ""aspas"""');
    expect(csv).toContain('""name"":""Equipe""');
  });

  it('JSON mantém estrutura completa', () => {
    const email = makeEmail();
    const parsed = JSON.parse(toJson({
      kind: 'records',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      emails: [email],
      runs: [],
      auditEvents: [],
    })) as { kind: string; emails: unknown[] };
    expect(parsed.kind).toBe('records');
    expect(parsed.emails).toHaveLength(1);
  });

  it('XLSX gera um ZIP OOXML válido nas bytes iniciais', () => {
    const bytes = toXlsx([makeEmail()]);
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(new TextDecoder().decode(bytes.slice(0, 200))).toContain('[Content_Types].xml');
  });
});

describe('exportação personalizada (dados extraídos)', () => {
  const profile = makeProfile();
  const emailWithExtraction = makeEmail({
    id: 'email-1',
    receivedAt: '2026-12-08T13:57:00.000Z',
  });
  const runs: ExtractionRun[] = [
    {
      id: 'run-old',
      emailId: 'email-1',
      profileId: profile.id,
      profileVersion: 1,
      startedAt: '2026-12-08T14:00:00.000Z',
      finishedAt: '2026-12-08T14:00:01.000Z',
      status: 'completed',
      methodSummary: [],
      results: [
        { key: 'ticketNumber', label: 'Número do chamado', value: 'OLD-1', rawValue: 'OLD-1', originalValue: 'OLD-1', method: 'regex', validationStatus: 'valid', manuallyEdited: false, editedAt: null },
      ],
      validationSummary: { valid: 1, invalid: 0, missing: 0 },
      errorSummary: null,
    },
    {
      id: 'run-new',
      emailId: 'email-1',
      profileId: profile.id,
      profileVersion: 1,
      startedAt: '2026-12-08T15:00:00.000Z',
      finishedAt: '2026-12-08T15:00:01.000Z',
      status: 'completed',
      methodSummary: [],
      results: [
        { key: 'ticketNumber', label: 'Número do chamado', value: 'INC123456', rawValue: 'INC123456', originalValue: 'INC123456', method: 'regex', validationStatus: 'valid', manuallyEdited: false, editedAt: null },
        { key: 'receivedAt', label: 'Data de recebimento', value: '08/12/2026', rawValue: '2026-12-08T13:57:00.000Z', originalValue: '08/12/2026', method: 'system:receivedAt', validationStatus: 'valid', manuallyEdited: false, editedAt: null },
      ],
      validationSummary: { valid: 2, invalid: 0, missing: 0 },
      errorSummary: null,
    },
  ];

  it('lista colunas disponíveis: metadados + campos extraídos vistos', () => {
    const columns = availableColumns([emailWithExtraction], runs);
    expect(columns.map((column) => column.id)).toContain('meta:receivedAt');
    expect(columns.map((column) => column.id)).toContain('field:ticketNumber');
    expect(columns.find((column) => column.id === 'field:ticketNumber')?.label).toBe('Número do chamado');
  });

  it('usa a última execução e monta linhas somente com colunas escolhidas', () => {
    const columns = [
      { id: 'field:ticketNumber', label: 'Número do chamado' },
      { id: 'meta:receivedAt', label: 'Data de recebimento' },
    ];
    const rows = buildExtractedRows([emailWithExtraction], runs, columns);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.['field:ticketNumber']).toBe('INC123456');
    expect(rows[0]?.['meta:receivedAt']).toBe('08/12/2026');
    expect(Object.keys(rows[0] ?? {})).toHaveLength(2);
  });

  it('CSV personalizado escapa e usa apenas as colunas escolhidas', () => {
    const columns = [{ id: 'field:ticketNumber', label: 'Número, do chamado' }];
    const csv = rowsToCsv(columns, [{ 'field:ticketNumber': 'INC,123' }]);
    expect(csv).toContain('"Número, do chamado"');
    expect(csv).toContain('"INC,123"');
  });

  it('mescla campos de múltiplas execuções (multi-perfil), vencendo a mais recente por chave', () => {
    const runsMulti: ExtractionRun[] = [
      ...runs,
      {
        id: 'run-perfil-b',
        emailId: 'email-1',
        profileId: 'perfil-b',
        profileVersion: 1,
        startedAt: '2026-12-08T15:00:00.500Z',
        finishedAt: '2026-12-08T15:00:01.500Z',
        status: 'completed',
        methodSummary: [],
        results: [
          { key: 'motivo', label: 'Motivo', value: 'Falta de cobertura', rawValue: 'Falta de cobertura', originalValue: 'Falta de cobertura', method: 'regex', validationStatus: 'valid', manuallyEdited: false, editedAt: null },
        ],
        validationSummary: { valid: 1, invalid: 0, missing: 0 },
        errorSummary: null,
      },
    ];
    const merged = mergedExtractedFields('email-1', runsMulti);
    const keys = merged.map((field) => field.key);
    expect(keys).toContain('ticketNumber');
    expect(keys).toContain('receivedAt');
    expect(keys).toContain('motivo');
    expect(merged.find((field) => field.key === 'ticketNumber')?.value).toBe('INC123456');
  });

  it('norma automática pelo nome do perfil: CHAMADO/ENCERRADO - INC sem configurar molde', () => {
    const chamados = makeProfile({ id: 'perfil-chamado', name: 'chamadosFustVivo' });
    const cancelados = makeProfile({ id: 'perfil-cancelado', name: 'canceladosFustVivo' });
    const runChamado: ExtractionRun = { ...runs[1]!, profileId: 'perfil-chamado' };
    const runCancelado: ExtractionRun = { ...runs[1]!, profileId: 'perfil-cancelado' };
    expect(buildEmailTitle('email-1', [runChamado], [chamados])).toBe('CHAMADO - INC123456');
    expect(buildEmailTitle('email-1', [runCancelado], [cancelados])).toBe('ENCERRADO - INC123456');
  });

  it('norma automática prefixa INC quando o campo traz só o número', () => {
    const chamados = makeProfile({ id: 'perfil-chamado', name: 'chamadosFustVivo' });
    const runNumerico: ExtractionRun = {
      ...runs[1]!,
      profileId: 'perfil-chamado',
      results: runs[1]!.results.map((field) =>
        field.key === 'ticketNumber' ? { ...field, value: '10657587', rawValue: '10657587' } : field,
      ),
    };
    expect(buildEmailTitle('email-1', [runNumerico], [chamados])).toBe('CHAMADO - INC10657587');
  });

  it('molde do título vence a norma automática', () => {
    const chamados = makeProfile({ id: 'perfil-chamado', name: 'chamadosFustVivo', titleTemplate: 'CHAMADO - {ticketNumber}' });
    const runChamado: ExtractionRun = { ...runs[1]!, profileId: 'perfil-chamado' };
    expect(buildEmailTitle('email-1', [runChamado], [chamados])).toBe('CHAMADO - INC123456');
    // Chave inexistente no molde vira vazio.
    expect(buildEmailTitle('email-1', [runChamado], [makeProfile({ id: 'perfil-chamado', titleTemplate: 'CHAMADO - {inexistente}' })])).toBe('CHAMADO -');
  });

  it('perfil sem norma e sem molde mantém os valores extraídos mesclados', () => {
    const neutro = makeProfile({ id: profile.id, name: 'Perfil neutro' });
    expect(buildEmailTitle('email-1', runs, [neutro])).toBe('INC123456 / 08/12/2026');
  });

  it('coluna Filtro lista os perfis executados e vai para a exportação', () => {
    const chamados = makeProfile({ id: 'perfil-chamado', name: 'chamadosFustVivo' });
    const runComFiltro: ExtractionRun = { ...runs[1]!, profileId: 'perfil-chamado' };
    const columns = [
      { id: 'meta:profile', label: 'Filtro' },
      { id: 'field:ticketNumber', label: 'Número do chamado' },
    ];
    const rows = buildExtractedRows([emailWithExtraction], [runComFiltro], columns, [chamados]);
    expect(rows[0]?.['meta:profile']).toBe('chamadosFustVivo');
    expect(profileNamesForEmail('email-1', [runComFiltro], [chamados])).toEqual(['chamadosFustVivo']);
    expect(availableColumns([emailWithExtraction], runs).some((column) => column.id === 'meta:profile')).toBe(true);
  });
});
