import type { DomReader } from '@/content/outlook-adapter';

/**
 * Seletores do Outlook Web. A ordem importa: o primeiro que corresponde vence.
 *
 * Baseados em observação real da interface OWA (classes como `.allowTextSelection`,
 * painel `[role="main"]`, cabeçalho `message-header-*` e linhas `[role="option"]`),
 * mantendo os seletores sintéticos originais como fallback para fixtures/testes.
 */
export interface SelectorSet {
  messageRow: string[];
  messageList: string[];
  folderIndicator: string[];
  subject: string[];
  sender: string[];
  recipients: string[];
  sentAt: string[];
  body: string[];
}

export const DEFAULT_SELECTORS: SelectorSet = {
  messageRow: [
    '[data-testid="message-list-item"]',
    '[data-testid="message-list-row"]',
    '[role="option"]',
    '[role="listitem"]',
  ],
  messageList: ['[role="listbox"]', '[role="list"][aria-label*="mensagem" i]', '[data-testid="message-list"]'],
  folderIndicator: [
    '[data-testid="folder-name"]',
    '[role="treeitem"][aria-selected="true"]',
    '[role="treeitem"][aria-current="true"]',
    '[role="option"][aria-selected="true"]',
    '[aria-current="page"][data-testid*="folder"]',
    '[aria-current="page"]',
  ],
  subject: [
    '[data-testid="message-subject"]',
    '[data-automation-id*="subject" i]',
    '.allowTextSelection:first-of-type',
    '[data-testid="subject-line"]',
    '[role="heading"][aria-level="2"]',
    '.rps_f409 span[role="heading"]',
    '.allowTextSelection[role="heading"]',
    'div[role="main"] [role="heading"]',
    '[role="heading"]',
    'h1',
    'h2',
    '[aria-label*="Subject"]',
    '[aria-label*="Assunto"]',
  ],
  sender: [
    '[data-testid="message-header-from-button"] span',
    '[data-automation-id*="from" i]',
    '[data-automation-id*="sender" i]',
    '[data-testid="message-sender"]',
    '[role="button"][title*="@"]',
    '[aria-label*="From"]',
    '[aria-label*="De "]',
    '.sender',
  ],
  recipients: ['[data-testid="message-recipients"]', '[aria-label*="destinat" i]', '[aria-label*="To"]'],
  sentAt: [
    '[data-testid="SentReceivedSavedTime"]',
    '[data-testid="message-header-date-time"]',
    '[data-testid="message-sent"]',
    'time[datetime]',
    'time',
    '[datetime]',
    '[data-automation-id*="date" i]',
    '[data-automation-id*="sent" i]',
    '[data-automation-id*="received" i]',
    '[aria-label*="Sent"]',
    '[aria-label*="Enviad"]',
  ],
  body: [
    '.allowTextSelection:last-of-type',
    '[data-testid="message-body-content"]',
    '[data-testid="message-body"]',
    '[role="main"] .allowTextSelection',
    '.rps_813c',
    '.message-body',
  ],
};

export function firstMatching(root: ParentNode, reader: DomReader, selectors: readonly string[]): Element | null {
  for (const selector of selectors) {
    const found = reader.query(root, selector);
    if (found) return found;
  }
  return null;
}

export function allMatching(root: ParentNode, reader: DomReader, selectors: readonly string[]): Element[] {
  const found: Element[] = [];
  for (const selector of selectors) found.push(...reader.queryAll(root, selector));
  return [...new Set(found)];
}
