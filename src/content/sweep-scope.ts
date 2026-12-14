/**
 * Seleção estrita de linhas para a varredura, definida pelo Escopo temporal
 * das regras que cobrem a pasta (única fonte do escopo — nada é fixado no
 * código):
 * - `futureOnly` (Somente futuras): apenas as linhas NÃO LIDAS (e-mails
 *   novos);
 * - `accessibleHistory` (Histórico acessível): todas as linhas carregadas —
 *   a rolagem progressiva do content script carrega o histórico inteiro.
 *
 * Módulo puro para poder ser verificado por testes sem DOM.
 */
export type SweepHistoryMode = 'accessibleHistory' | 'futureOnly';

export interface SweepCandidateRow<Row> {
  row: Row;
  /** A linha está marcada como não lida no Outlook? */
  unread: boolean;
}

export function pickSweepRows<Row>(
  rows: readonly SweepCandidateRow<Row>[],
  historyMode: SweepHistoryMode,
): Row[] {
  if (historyMode === 'accessibleHistory') return rows.map((entry) => entry.row);
  return rows.filter((entry) => entry.unread).map((entry) => entry.row);
}
