import {
  CONTROLE_FUST_STATUSES,
  type ControleFustRecord,
  type ControleFustStatus,
} from '@/controle-fust/types';
import type { EmailRecord } from '@/shared/types';
/**
 * Filtros da lista do Controle FUST — padrão de `src/dashboard/email-filters.ts`:
 * pesquisa por título + filtro por status do controle + período de recebimento,
 * combináveis, com ordenação determinística (desempate por id).
 *
 * E-mails com status `ignored` não aparecem na listagem (decisão do responsável,
 * 15/12/2026): sem dados úteis para controle, seriam ruído na aba.
 * O título (pesquisa e ordenação) é O MESMO do modal da aba E-mail — a página
 * monta `titulosPorEmail` via `tituloDoEmail` (`buildEmailTitle`) e o mapa chega pronto.
 */
export type ControleFustSortKey = 'subject' | 'receivedAt' | 'status';

export interface ControleFustFilterState {
  search: string;
  /** Status do CONTROLE (manual — nunca inferido do e-mail ou do chamado, Spec §2.5). */
  status: ControleFustStatus | 'all';
  /** Período de "Recebido em" (yyyy-mm-dd, de inputs type=date). */
  dateFrom: string;
  dateTo: string;
  sortKey: ControleFustSortKey;
  sortDir: 'asc' | 'desc';
}

function titulo(email: EmailRecord, titulosPorEmail: ReadonlyMap<string, string>): string {
  // Título O MESMO do modal da aba E-mail (título padronizado dos perfis);
  // sem extração/derivação, fallback para o assunto (decisão do responsável, 16/12/2026).
  return titulosPorEmail.get(email.id) ?? email.subject ?? '';
}

function sortValue(
  email: EmailRecord,
  key: ControleFustSortKey,
  controlesPorEmail: ReadonlyMap<string, ControleFustRecord>,
  titulosPorEmail: ReadonlyMap<string, string>,
): string {
  switch (key) {
    case 'subject':
      return titulo(email, titulosPorEmail).toLocaleLowerCase('pt-BR');
    case 'receivedAt':
      return email.receivedAt ?? email.sentAt ?? email.createdAt;
    case 'status': {
      // Sem controle ainda: ao final na ordem ascendente do domínio.
      const status = controlesPorEmail.get(email.id)?.statusCodigo;
      const ordem = status ? CONTROLE_FUST_STATUSES.indexOf(status) : CONTROLE_FUST_STATUSES.length;
      return String(ordem);
    }
  }
}

/** Filtro (texto, status do controle, período de recebimento) + ordenação determinística. */
export function filterAndSortControles(
  emails: readonly EmailRecord[],
  controlesPorEmail: ReadonlyMap<string, ControleFustRecord>,
  titulosPorEmail: ReadonlyMap<string, string>,
  filters: ControleFustFilterState,
): EmailRecord[] {
  const term = filters.search.trim().toLocaleLowerCase('pt-BR');
  const filtered = emails.filter((email) => {
    // E-mails ignorados (status `ignored`) não entram na aba: não são objetos
    // de controle (decisão do responsável, 15/12/2026).
    if (email.status === 'ignored') return false;
    const controle = controlesPorEmail.get(email.id);
    if (filters.status !== 'all' && controle?.statusCodigo !== filters.status) return false;
    if (filters.dateFrom || filters.dateTo) {
      const received = (email.receivedAt ?? email.sentAt ?? '').slice(0, 10);
      if (filters.dateFrom && (!received || received < filters.dateFrom)) return false;
      if (filters.dateTo && (!received || received > filters.dateTo)) return false;
    }
    if (!term) return true;
    return titulo(email, titulosPorEmail).toLocaleLowerCase('pt-BR').includes(term);
  });
  const direction = filters.sortDir === 'asc' ? 1 : -1;
  return [...filtered].sort((a, b) => {
    const valueA = sortValue(a, filters.sortKey, controlesPorEmail, titulosPorEmail);
    const valueB = sortValue(b, filters.sortKey, controlesPorEmail, titulosPorEmail);
    const comparison = valueA.localeCompare(valueB, 'pt-BR', { numeric: true });
    return comparison !== 0 ? comparison * direction : a.id.localeCompare(b.id);
  });
}
