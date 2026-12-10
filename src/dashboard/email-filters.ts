import type { EmailRecord, EmailStatus } from '@/shared/types';

export type EmailSortKey = 'subject' | 'sender' | 'folder' | 'receivedAt' | 'status';

export interface EmailFilterState {
  search: string;
  status: EmailStatus | 'all';
  folder: string;
  /** Período de "Recebido em" (yyyy-mm-dd, de inputs type=date). */
  dateFrom: string;
  dateTo: string;
  sortKey: EmailSortKey;
  sortDir: 'asc' | 'desc';
}

export interface EmailFilterParams {
  filters: EmailFilterState;
  /** Título extraído por e-mail (da última execução); cai para o assunto. */
  titles: ReadonlyMap<string, string>;
}

export function emailTitle(email: EmailRecord, titles: ReadonlyMap<string, string>): string {
  return titles.get(email.id) ?? email.subject ?? '';
}

function sortValue(email: EmailRecord, key: EmailSortKey, titles: ReadonlyMap<string, string>): string {
  switch (key) {
    case 'subject':
      return emailTitle(email, titles).toLowerCase();
    case 'sender':
      return (email.sender.address ?? email.sender.name ?? '').toLowerCase();
    case 'folder':
      return (email.folderName ?? email.folderKey).toLowerCase();
    case 'receivedAt':
      return email.receivedAt ?? email.sentAt ?? email.createdAt;
    case 'status':
      return email.status;
  }
}

/** Filtro (texto, status, pasta, período de recebimento) + ordenação determinística. */
export function filterAndSortEmails(
  emails: readonly EmailRecord[],
  { filters, titles }: EmailFilterParams,
): EmailRecord[] {
  const term = filters.search.trim().toLocaleLowerCase('pt-BR');

  const filtered = emails.filter((email) => {
    if (filters.status !== 'all' && email.status !== filters.status) return false;
    if (filters.folder !== 'all' && email.folderKey !== filters.folder) return false;

    if (filters.dateFrom || filters.dateTo) {
      const received = (email.receivedAt ?? email.sentAt ?? '').slice(0, 10);
      if (filters.dateFrom && (!received || received < filters.dateFrom)) return false;
      if (filters.dateTo && (!received || received > filters.dateTo)) return false;
    }

    if (!term) return true;
    return [emailTitle(email, titles), email.sender.name, email.sender.address, email.originalBodyText].some(
      (value) => value?.toLocaleLowerCase('pt-BR').includes(term),
    );
  });

  const direction = filters.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const valueA = sortValue(a, filters.sortKey, titles);
    const valueB = sortValue(b, filters.sortKey, titles);
    const comparison = valueA.localeCompare(valueB, 'pt-BR', { numeric: true });
    return comparison !== 0 ? comparison * direction : a.id.localeCompare(b.id);
  });
}
