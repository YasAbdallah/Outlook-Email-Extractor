import { describe, expect, it } from 'vitest';
import { emailTitle, filterAndSortEmails, type EmailFilterState } from '@/dashboard/email-filters';
import { makeEmail } from '../helpers';

function email(id: string, overrides: Partial<ReturnType<typeof makeEmail>>) {
  return makeEmail({ id, ...overrides });
}

const baseFilters: EmailFilterState = {
  search: '',
  status: 'all',
  folder: 'all',
  dateFrom: '',
  dateTo: '',
  sortKey: 'receivedAt',
  sortDir: 'desc',
};

describe('filtro e ordenação dos e-mails extraídos', () => {
  const emails = [
    email('a', { subject: 'Chamado INC-111', receivedAt: '2026-12-08T10:00:00Z', status: 'completed', folderKey: 'projeto-vivo-fust', folderName: 'Projeto Vivo FUST' }),
    email('b', { subject: 'Chamado INC-222', receivedAt: '2026-12-09T10:00:00Z', status: 'pending', folderKey: 'projeto-vivo-fust', folderName: 'Projeto Vivo FUST' }),
    email('c', { subject: 'Relatório', receivedAt: '2026-12-10T10:00:00Z', status: 'completed', folderKey: 'caixa-de-entrada', folderName: 'Caixa de entrada' }),
  ];
  const titles = new Map([
    ['a', 'INC-111'],
    ['b', 'INC-222'],
    ['c', 'Relatório'],
  ]);

  it('filtra por status', () => {
    const result = filterAndSortEmails(emails, { filters: { ...baseFilters, status: 'pending' }, titles });
    expect(result.map((item) => item.id)).toEqual(['b']);
  });

  it('filtra por pasta', () => {
    const result = filterAndSortEmails(emails, { filters: { ...baseFilters, folder: 'caixa-de-entrada' }, titles });
    expect(result.map((item) => item.id)).toEqual(['c']);
  });

  it('filtra por período de recebimento (de/até)', () => {
    const result = filterAndSortEmails(emails, {
      filters: { ...baseFilters, dateFrom: '2026-12-08', dateTo: '2026-12-09' },
      titles,
    });
    expect(result.map((item) => item.id)).toEqual(['b', 'a']);
    expect(result.every((item) => item.id !== 'c')).toBe(true);
  });

  it('exclui e-mail sem data quando o período está ativo', () => {
    const semData = [email('d', { subject: 'Sem data', receivedAt: null, sentAt: null })];
    const result = filterAndSortEmails([...semData, ...emails], {
      filters: { ...baseFilters, dateFrom: '2026-12-08' },
      titles,
    });
    expect(result.some((item) => item.id === 'd')).toBe(false);
  });

  it('filtra por texto no título extraído', () => {
    const result = filterAndSortEmails(emails, { filters: { ...baseFilters, search: 'INC-222' }, titles });
    expect(result.map((item) => item.id)).toEqual(['b']);
  });

  it('ordena por recebido (desc padrão) e alterna para asc', () => {
    const desc = filterAndSortEmails(emails, { filters: baseFilters, titles });
    expect(desc.map((item) => item.id)).toEqual(['c', 'b', 'a']);

    const asc = filterAndSortEmails(emails, { filters: { ...baseFilters, sortDir: 'asc' }, titles });
    expect(asc.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('ordena por pasta e por título extraído', () => {
    const porPasta = filterAndSortEmails(emails, { filters: { ...baseFilters, sortKey: 'folder', sortDir: 'asc' }, titles });
    expect(porPasta[0]?.folderKey).toBe('caixa-de-entrada');

    const porTitulo = filterAndSortEmails(emails, { filters: { ...baseFilters, sortKey: 'subject', sortDir: 'asc' }, titles });
    expect(porTitulo.map((item) => item.id)).toEqual(['a', 'b', 'c']);
  });

  it('emailTitle usa o título extraído e cai para o assunto', () => {
    expect(emailTitle(emails[0]!, titles)).toBe('INC-111');
    expect(emailTitle(email('z', { subject: 'Só assunto' }), titles)).toBe('Só assunto');
  });
});
