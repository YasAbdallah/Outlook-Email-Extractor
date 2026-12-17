import { strToU8, zipSync } from 'fflate';
import type { DataExport, EmailRecord, ExtractionProfile, ExtractionRun } from '@/shared/types';
import { RECEIVED_AT_FIELD_KEY } from '@/shared/constants';
import { escapeXml, sanitizeDisplayName, truncate } from '@/shared/utils/text';

export const CSV_COLUMNS = [
  'id',
  'identityKey',
  'identityConfidence',
  'folderKey',
  'senderName',
  'senderAddress',
  'recipients',
  'subject',
  'sentAt',
  'receivedAt',
  'status',
  'matchedRuleId',
  'originalBodyText',
  'normalizedBodyText',
  'attributes',
  'createdAt',
  'updatedAt',
] as const;

/** Campos complexos (recipients, attributes) são serializados como JSON nas células. */
export function emailToRow(email: EmailRecord): Record<(typeof CSV_COLUMNS)[number], string> {
  return {
    id: email.id,
    identityKey: email.identityKey,
    identityConfidence: email.identityConfidence,
    folderKey: email.folderKey,
    senderName: email.sender.name ?? '',
    senderAddress: email.sender.address ?? '',
    recipients: JSON.stringify(email.recipients),
    subject: email.subject ?? '',
    sentAt: email.sentAt ?? '',
    receivedAt: email.receivedAt ?? '',
    status: email.status,
    matchedRuleId: email.matchedRuleId ?? '',
    originalBodyText: email.originalBodyText ?? '',
    normalizedBodyText: email.normalizedBodyText ?? '',
    attributes: JSON.stringify(email.attributes),
    createdAt: email.createdAt,
    updatedAt: email.updatedAt,
  };
}

function csvCell(value: string): string {
  const safe = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  // Neutralização de CSV formula injection: célula que começa com =, +, -, @
  // ou TAB pode executar como fórmula no Excel — prefixa apóstrofo (entrada
  // de e-mail é NÃO CONFIÁVEL, docs/AGENTS.md §Segurança).
  const blindado = /^[=+\-@\t]/.test(safe) ? `'${safe}` : safe;
  return /[",\r\n]/.test(blindado) ? `"${blindado.replace(/"/g, '""')}"` : blindado;
}

export function toCsv(emails: readonly EmailRecord[]): string {
  return rowsToCsv(CSV_COLUMNS.map((id) => ({ id, label: id })), emails.map(emailToRow));
}

/** Coluna selecionável e linha para a exportação dinâmica de dados extraídos. */
export interface ExportColumn {
  id: string;
  label: string;
}

export type ExportRow = Record<string, string>;

/** CSV genérico a partir de colunas escolhidas pelo usuário. */
export function rowsToCsv(columns: readonly ExportColumn[], rows: readonly ExportRow[]): string {
  const lines = [columns.map((column) => csvCell(column.label)).join(',')];
  for (const row of rows) {
    lines.push(columns.map((column) => csvCell(row[column.id] ?? '')).join(','));
  }
  // BOM no início: o Excel pt-BR abre UTF-8 sem BOM com acentos corrompidos.
  return `\uFEFF${lines.join('\r\n')}`;
}

/** XLSX genérico (mesmo OOXML mínimo) com colunas escolhidas pelo usuário. */
export function rowsToXlsx(
  columns: readonly ExportColumn[],
  rows: readonly ExportRow[],
  sheetName = 'Dados',
): Uint8Array {
  const header = `<row r="1">${columns.map((column, index) =>
    `<c r="${cellRef(index, 1)}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(column.label)}</t></is></c>`,
  ).join('')}</row>`;

  const body = rows
    .map((row, rowIndex) => {
      const cells = columns.map((column, colIndex) => {
        const value = truncate((row[column.id] ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''), 32_000);
        return `<c r="${cellRef(colIndex, rowIndex + 2)}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
      });
      return `<row r="${rowIndex + 2}">${cells.join('')}</row>`;
    })
    .join('');

  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${header}${body}</sheetData></worksheet>`;

  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;

  const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;

  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${escapeXml(sheetName.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`;

  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;

  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs></styleSheet>`;

  return zipSync({
    '[Content_Types].xml': strToU8(contentTypes),
    '_rels/.rels': strToU8(rootRels),
    'xl/workbook.xml': strToU8(workbook),
    'xl/_rels/workbook.xml.rels': strToU8(workbookRels),
    'xl/worksheets/sheet1.xml': strToU8(sheet),
    'xl/styles.xml': strToU8(styles),
  });
}

/** Última execução por e-mail (base para os valores extraídos exibidos). */
export function latestRunBy(emailId: string, runs: readonly ExtractionRun[]): ExtractionRun | undefined {
  return runs
    .filter((run) => run.emailId === emailId)
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
}

/**
 * Campos extraídos mesclados de todas as execuções do e-mail (a regra pode
 * extrair com vários perfis, cada um gerando campos diferentes). A execução
 * mais recente vence por chave; a ordem segue a primeira aparição.
 */
export interface MergedField {
  key: string;
  label: string;
  value: string | null;
}

export function mergedExtractedFields(emailId: string, runs: readonly ExtractionRun[]): MergedField[] {
  const runsForEmail = runs
    .filter((run) => run.emailId === emailId)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const merged = new Map<string, MergedField>();
  for (const run of runsForEmail) {
    for (const field of run.results) {
      merged.set(field.key, { key: field.key, label: field.label, value: field.value });
    }
  }
  return [...merged.values()];
}

/**
 * Substitui `{chaveDoCampo}` pelos valores extraídos da execução
 * (ex.: `CHAMADO - {ticketNumber}` → `CHAMADO - INC10657587`).
 */
export function renderTitleTemplate(
  template: string,
  results: readonly { key: string; value: string | null }[],
): string {
  return template
    .replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (_match, key: string) => {
      const field = results.find((item) => item.key === key);
      return field?.value?.trim() ?? '';
    })
    .trim();
}

/** Nomes dos perfis executados no e-mail, em ordem cronológica, sem duplicatas. */
export function profileNamesForEmail(
  emailId: string,
  runs: readonly ExtractionRun[],
  profiles: readonly ExtractionProfile[],
): string[] {
  const names: string[] = [];
  const runsForEmail = runs
    .filter((run) => run.emailId === emailId)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  for (const run of runsForEmail) {
    const name = profiles.find((profile) => profile.id === run.profileId)?.name ?? run.profileId;
    if (name && !names.includes(name)) names.push(name);
  }
  return names;
}

/**
 * Norma automática de título por perfil (quando não há molde configurado):
 * perfis cujo nome contém "chamado"/"cancelado"/"encerrado" ganham o título
 * `CHAMADO - INC…` / `ENCERRADO - INC…` com o código de incidente extraído.
 */
const STANDARD_TITLE_RULES = [
  { match: /cancelad|encerrad/i, prefix: 'ENCERRADO' },
  { match: /chamado/i, prefix: 'CHAMADO' },
] as const;

export function deriveStandardTitle(
  profileName: string,
  results: readonly { key: string; value: string | null }[],
): string | null {
  const rule = STANDARD_TITLE_RULES.find((entry) => entry.match.test(profileName));
  if (!rule) return null;
  const fields = results.filter((field) => field.key !== RECEIVED_AT_FIELD_KEY && field.value !== null && field.value.trim() !== '');
  // 1) campo que já veio com o código completo (INC123456…);
  const withCode = fields.find((field) => /\bINC\d+\b/i.test(field.value!));
  if (withCode) return `${rule.prefix} - ${withCode.value!.trim()}`;
  // 2) campo só com números → prefixa "INC";
  const digitsOnly = fields.find((field) => /^\d{5,}$/.test(field.value!.trim()));
  if (digitsOnly) return `${rule.prefix} - INC${digitsOnly.value!.trim()}`;
  return null;
}

/**
 * Título padronizado do e-mail na lista:
 * 1. perfil com `titleTemplate` → molde renderizado com os próprios campos;
 * 2. perfil com nome "chamado/cancelado/encerrado" → norma automática
 *    `CHAMADO - INC…` / `ENCERRADO - INC…` com o código extraído;
 * 3. caso contrário → valores extraídos mesclados (comportamento anterior).
 */
export function buildEmailTitle(
  emailId: string,
  runs: readonly ExtractionRun[],
  profiles: readonly ExtractionProfile[],
): string | null {
  const runsForEmail = runs
    .filter((run) => run.emailId === emailId)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const parts: string[] = [];
  for (const run of runsForEmail) {
    const profile = profiles.find((item) => item.id === run.profileId);
    if (!profile) continue;
    if (profile.titleTemplate) {
      const rendered = renderTitleTemplate(profile.titleTemplate, run.results);
      if (rendered !== '') parts.push(rendered);
      continue;
    }
    const standard = deriveStandardTitle(profile.name, run.results);
    if (standard) parts.push(standard);
  }
  // Reprocessos geram execuções repetidas: título idêntico não se repete.
  const unique = parts.filter((part, index) => parts.indexOf(part) === index);
  if (unique.length > 0) return unique.join(' / ');
  // Sem norma/molde em nenhuma execução: valores extraídos mesclados, como antes.
  const values = mergedExtractedFields(emailId, runs)
    .filter((field) => field.value !== null && field.value.trim() !== '')
    .map((field) => field.value!.trim());
  return values.length > 0 ? values.join(' / ') : null;
}

/**
 * Colunas disponíveis para exportação dinâmica:
 * metadados opcionais + todos os campos extraídos já vistos nas execuções.
 */
export function availableColumns(emails: readonly EmailRecord[], runs: readonly ExtractionRun[]): ExportColumn[] {
  void emails;
  const meta: ExportColumn[] = [
    { id: 'meta:receivedAt', label: 'Data de recebimento' },
    { id: 'meta:sender', label: 'Remetente' },
    { id: 'meta:folder', label: 'Pasta' },
    { id: 'meta:status', label: 'Status' },
    { id: 'meta:subject', label: 'Assunto' },
    { id: 'meta:profile', label: 'Filtro' },
  ];
  const fields = new Map<string, string>();
  for (const run of runs) {
    for (const field of run.results) {
      if (!fields.has(field.key)) fields.set(field.key, field.label);
    }
  }
  return [...meta, ...[...fields].map(([key, label]) => ({ id: `field:${key}`, label }))];
}

function formatMetaDate(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR');
}

/** Linhas somente com os dados extraídos/metadados escolhidos. */
export function buildExtractedRows(
  emails: readonly EmailRecord[],
  runs: readonly ExtractionRun[],
  columns: readonly ExportColumn[],
  profiles: readonly ExtractionProfile[] = [],
): ExportRow[] {
  return emails.map((email) => {
    const fieldValues = new Map<string, string>();
    for (const field of mergedExtractedFields(email.id, runs)) {
      if (field.value !== null && field.value.trim() !== '') fieldValues.set(field.key, field.value.trim());
    }
    const row: ExportRow = {};
    for (const column of columns) {
      if (column.id.startsWith('field:')) {
        row[column.id] = fieldValues.get(column.id.slice('field:'.length)) ?? '';
      } else if (column.id === 'meta:receivedAt') {
        row[column.id] = formatMetaDate(email.receivedAt ?? email.sentAt);
      } else if (column.id === 'meta:sender') {
        row[column.id] = [email.sender.name, email.sender.address].filter(Boolean).join(' ');
      } else if (column.id === 'meta:folder') {
        row[column.id] = sanitizeDisplayName(email.folderName ?? email.folderKey);
      } else if (column.id === 'meta:status') {
        row[column.id] = email.status;
      } else if (column.id === 'meta:subject') {
        row[column.id] = email.subject ?? '';
      } else if (column.id === 'meta:profile') {
        row[column.id] = profileNamesForEmail(email.id, runs, profiles).join(', ');
      } else {
        row[column.id] = '';
      }
    }
    return row;
  });
}

export function toJson(data: DataExport): string {
  return JSON.stringify(data, null, 2);
}

/** XLSX mínimo (OOXML) sem dependências de planilha: células inlineStr, até 50 mil linhas. */
export function toXlsx(emails: readonly EmailRecord[]): Uint8Array {
  return rowsToXlsx(
    CSV_COLUMNS.map((id) => ({ id, label: id })),
    emails.slice(0, 50_000).map(emailToRow),
    'Emails',
  );
}

function cellRef(column: number, row: number): string {
  let letters = '';
  let value = column;
  do {
    letters = String.fromCharCode(65 + (value % 26)) + letters;
    value = Math.floor(value / 26) - 1;
  } while (value >= 0);
  return `${letters}${row}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  if (typeof document === 'undefined') return;
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
