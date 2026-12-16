import { allMatching, DEFAULT_SELECTORS, firstMatching, type SelectorSet } from '@/content/selectors';
import { SUPPORTED_OUTLOOK_HOSTS } from '@/shared/constants';
import type { DetectedEmailCandidate, ScanDiagnostics } from '@/shared/types';
import { withIdentity } from '@/shared/utils/identity';
import { safeText, sanitizeDisplayName, stripUiButtonText } from '@/shared/utils/text';
import { slug } from '@/shared/utils/slug';

export interface DomReader {
  query(root: ParentNode, selector: string): Element | null;
  queryAll(root: ParentNode, selector: string): Element[];
  text(element: Element | null): string | null;
  attribute(element: Element, name: string): string | null;
}

export const browserDomReader: DomReader = {
  query: (root, selector) => {
    try {
      return root.querySelector(selector);
    } catch {
      return null;
    }
  },
  queryAll: (root, selector) => {
    try {
      return [...root.querySelectorAll(selector)];
    } catch {
      return [];
    }
  },
  text: (element) => (element ? safeText(element.textContent, 2_000) : null),
  attribute: (element, name) => safeText(element.getAttribute(name), 500),
};

export interface AdapterOptions {
  selectors?: SelectorSet;
  maxRows?: number;
  maxBodyChars?: number;
}

export interface FolderInfo {
  folderKey: string;
  displayName: string;
}

const RELATIVE_DATE = /^\d{1,2}\/\d{1,2}\/\d{4}|^\d{4}-\d{2}-\d{2}|^\d{1,2}:\d{2}/;
const EMAIL_PATTERN = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

/** Datas no formato pt-BR dentro de texto: "Ter, 08/12/2026 13:57". */
const DATE_IN_TEXT = /(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/;

/**
 * Interpreta dd/mm/aaaa (com hora opcional) em qualquer posição do texto.
 * `Date.parse` do JS lê 08/12/2026 como mm/dd — por isso o parse é manual.
 */
export function parseDateInText(text: string | null): string | null {
  if (!text) return null;
  const match = DATE_IN_TEXT.exec(text);
  if (!match) {
    const iso = Date.parse(text);
    return Number.isNaN(iso) ? null : new Date(iso).toISOString();
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const hour = match[4] !== undefined ? Number(match[4]) : 0;
  const minute = match[5] !== undefined ? Number(match[5]) : 0;
  const date = new Date(year, month - 1, day, hour, minute);
  if (
    Number.isNaN(date.getTime()) ||
    date.getDate() !== day ||
    date.getMonth() !== month - 1 ||
    date.getFullYear() !== year
  ) {
    return null;
  }
  return date.toISOString();
}

/** data-testid do cabeçalho de data do novo Outlook; nunca é assunto. */
const SUBJECT_EXCLUDED_TESTIDS = ['SentReceivedSavedTime'];

const DETAIL_SUBJECT_FALLBACKS = [
  '[data-testid*="subject" i]',
  '[aria-label*="Assunto" i]',
  '[aria-label*="Subject" i]',
];
const DETAIL_SENDER_FALLBACKS = ['[data-testid*="from" i]', '[aria-label*="De:" i]', '[aria-label*="From:" i]'];

/** Leitura somente: nunca escreve, clica ou altera a página do Outlook. */
export class OutlookAdapter {
  private readonly selectors: SelectorSet;
  private readonly maxRows: number;
  private readonly maxBodyChars: number;

  constructor(
    private readonly reader: DomReader,
    options: AdapterOptions = {},
  ) {
    this.selectors = options.selectors ?? DEFAULT_SELECTORS;
    this.maxRows = options.maxRows ?? 200;
    this.maxBodyChars = options.maxBodyChars ?? 500_000;
  }

  isSupportedPage(url: string): boolean {
    try {
      const parsed = new URL(url);
      return SUPPORTED_OUTLOOK_HOSTS.includes(parsed.hostname as (typeof SUPPORTED_OUTLOOK_HOSTS)[number]);
    } catch {
      return false;
    }
  }

  getFolderInfo(document: Document, url: string): FolderInfo {
    const fromDom = this.readFolderName(document);
    if (fromDom) return { folderKey: slug(fromDom), displayName: fromDom };

    let fromUrl: string | null = null;
    try {
      const parts = new URL(url).pathname.split('/').filter(Boolean);
      const mailIndex = parts.findIndex((part) => part === 'mail');
      const candidate = mailIndex >= 0 ? parts[mailIndex + 1] : undefined;
      if (candidate && candidate !== 'id') {
        // Novo Outlook usa IDs opacos de pasta na URL: chave estável, nome derivado.
        // Sem sanitizeFolderName aqui: a limpeza de dígitos finais corromperia o ID.
        fromUrl = sanitizeDisplayName(/^[a-z]+$/i.test(candidate)
          ? decodeURIComponent(candidate)
          : `pasta ${candidate.slice(0, 12)}`);
      }
    } catch {
      // URL inválida: usa apenas o DOM.
    }

    const displayName = fromUrl ?? 'Caixa de entrada';
    return { folderKey: slug(displayName), displayName };
  }

  /**
   * Nome da pasta lido EXCLUSIVAMENTE do DOM (indicador da pasta atual).
   * `null` quando o indicador não existe ou ainda não renderizou — usado
   * pela varredura automática para NUNCA comparar a regra contra o fallback
   * de URL (IDs opacos do novo Outlook nunca casam com pastas cadastradas).
   */
  readFolderName(document: Document): string | null {
    const indicator = firstMatching(document, this.reader, this.selectors.folderIndicator);
    if (!indicator) return null;
    const raw = sanitizeDisplayName(
      this.reader.attribute(indicator, 'aria-label') ?? this.reader.text(indicator) ?? '',
    );
    return sanitizeFolderName(raw) || null;
  }

  detectCandidates(
    document: Document,
    url: string,
    detectedAt = new Date().toISOString(),
    options: { includeRows?: boolean } = {},
  ): DetectedEmailCandidate[] {
    if (!this.isSupportedPage(url)) return [];
    const folder = this.getFolderInfo(document, url);
    const body = this.readOpenedBody(document);
    const detail = this.readOpenedMessage(document, folder, body, detectedAt);

    // Linhas SEMPRE entram (metadados da lista; NUNCA recebem o corpo da
    // mensagem aberta — corpo alheio gerava registros errados). Quando existe
    // candidato de detalhe, ele vence na mesclagem por identidade.
    const includeRows = options.includeRows ?? true;
    const rows = includeRows ? allMatching(document, this.reader, this.selectors.messageRow).slice(0, this.maxRows) : [];
    const rowCandidates = rows.map((row) => this.readRow(row, folder, null, detectedAt));

    const byIdentity = new Map<string, DetectedEmailCandidate>();
    for (const candidate of [...detail, ...rowCandidates]) {
      if (candidate && !byIdentity.has(candidate.identityKey)) byIdentity.set(candidate.identityKey, candidate);
    }
    return [...byIdentity.values()];
  }

  /** Linhas da lista da pasta aberta (para leitura assistida/auto-open). */
  listRows(document: Document): Element[] {
    return allMatching(document, this.reader, this.selectors.messageRow).slice(0, this.maxRows);
  }

  /**
   * Melhor esforço para detectar NÃO LIDA na linha do novo Outlook:
   * 1. aria-label da linha (ou de elementos internos) mencionando
   *    "não lida"/"unread" (localização pt-BR/en);
   * 2. fallback: algum texto da linha em negrito (fontWeight ≥ 700),
   *    assinatura visual da mensagem não lida.
   */
  isRowUnread(row: Element): boolean {
    const labels = [
      row.getAttribute('aria-label') ?? '',
      ...[...row.querySelectorAll('[aria-label]')].map((el) => el.getAttribute('aria-label') ?? ''),
    ].join(' ').toLocaleLowerCase();
    if (/não lida|nao lida|unread/.test(labels)) return true;
    const htmlRow = row as HTMLElement;
    if (htmlRow && typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
      try {
        const bold = [...row.querySelectorAll<HTMLElement>('span,div')].some(
          (el) => Number(window.getComputedStyle(el).fontWeight) >= 700 && (el.textContent?.trim().length ?? 0) > 0,
        );
        if (bold) return true;
      } catch {
        // Ambiente sem getComputedStyle: fica no sinal do aria-label.
      }
    }
    return false;
  }

  /**
   * Contagens por grupo de seletores + estrutura do DOM (tags/classes/atributos,
   * sem conteúdo): mostra onde a leitura falhou e permite calibrar seletores.
   */
  diagnose(document: Document, url: string, detectedAt = new Date().toISOString()): ScanDiagnostics {
    const selectors: Record<string, number> = {};
    for (const [group, list] of Object.entries(this.selectors)) {
      for (const selector of list) {
        selectors[`${group}:${selector}`] = this.reader.queryAll(document, selector).length;
      }
    }
    const rows = allMatching(document, this.reader, this.selectors.messageRow);
    const bodyElement = this.findBodyElement(document);
    const body = this.readOpenedBody(document);
    const sample = this.readOpenedMessage(document, this.getFolderInfo(document, url), body, detectedAt)[0];

    return {
      scannedAt: detectedAt,
      rows: rows.length,
      body: Boolean(body),
      subject: Boolean(sample?.subject),
      sender: Boolean(sample?.sender.address ?? sample?.sender.name),
      sentAt: Boolean(sample?.sentAt),
      selectors,
      structure: {
        row: rows[0] ? this.describeElement(rows[0]) : '',
        body: bodyElement ? this.describeElement(bodyElement) : '',
        detail: bodyElement ? this.ancestry(bodyElement, 8) : '',
      },
    };
  }

  readOpenedBody(document: Document): string | null {
    const element = this.findBodyElement(document);
    const body = element ? this.reader.text(element) : null;
    if (body && body.trim().length >= 40) return safeText(body, this.maxBodyChars);

    // Fallback do painel de leitura: `[role="main"]` costuma conter o corpo,
    // mas pode trazer cabeçalhos da interface junto.
    const main = firstMatching(document, this.reader, ['[role="main"]', 'main']);
    const fallback = main ? this.reader.text(main) : null;
    if (fallback && fallback.trim().length >= 40) return safeText(fallback, Math.min(this.maxBodyChars, 2_000));
    return safeText(body, this.maxBodyChars);
  }

  /**
   * Corpo da mensagem aberta. No novo Outlook o ASSUNTO também usa
   * `.allowTextSelection`, então não basta o primeiro/último match:
   * 1. seletores explícitos de corpo, quando existirem;
   * 2. entre os `.allowTextSelection` do painel, escolhe o de MAIOR texto
   *    excluindo ancestrais de outros candidatos (o wrapper que inclui o
   *    assunto perde; o corpo vence o assunto por tamanho).
   */
  private findBodyElement(document: Document): Element | null {
    const explicit = firstMatching(document, this.reader, [
      '[data-testid="message-body-content"]',
      '[data-testid="message-body"]',
      '.rps_813c',
      '.message-body',
    ]);
    if (explicit && (this.reader.text(explicit) ?? '').trim().length >= 1) return explicit;

    const scope = firstMatching(document, this.reader, ['[role="main"]', 'main']) ?? document;
    const candidates = allMatching(scope, this.reader, ['.allowTextSelection'])
      .map((element) => ({ element, text: (this.reader.text(element) ?? '').trim() }))
      .filter((candidate) => candidate.text.length >= 40);

    const nonAncestors = candidates.filter(
      (candidate) => !candidates.some((other) => other !== candidate && candidate.element.contains(other.element)),
    );
    const pool = nonAncestors.length > 0 ? nonAncestors : candidates;
    return pool.sort((a, b) => b.text.length - a.text.length)[0]?.element ?? null;
  }

  private readRow(
    row: Element,
    folder: FolderInfo,
    body: string | null,
    detectedAt: string,
  ): DetectedEmailCandidate {    let senderText = this.readField(row, this.selectors.sender) ?? this.readSenderFromAttributes(row);
    let subject = this.readField(row, this.selectors.subject);
    let sentAt = this.readDate(row, this.selectors.sentAt);
    const recipientsText = this.readField(row, this.selectors.recipients);
    const attributes = this.readAttributes(row);

    // Linhas do OWA costumam resumir tudo no aria-label: "Nome, Assunto, data".
    // O assunto faltando é grave: colapsa linhas do mesmo remetente numa
    // identidade só (detecção de chegada e candidatos degeneram). Parse do
    // label SEMPRE que o assunto não veio dos seletores — não apenas quando
    // remetente e assunto faltam juntos.
    if (!subject) {
      const parsed = parseRowLabel(this.reader.attribute(row, 'aria-label'));
      subject = parsed.subject ?? subject;
      if (!senderText) senderText = parsed.sender;
      if (!sentAt) sentAt = parsed.sentAt;
    }

    return withIdentity({
      sourceMessageId: attributes['messageId'] ?? null,
      identityKey: '',
      identityConfidence: 'uncertain',
      folderKey: folder.folderKey,
      folderName: folder.displayName,
      sender: parseContact(senderText),
      recipients: recipientsText ? [parseContact(recipientsText)] : [],
      subject,
      sentAt,
      // A interface expõe uma única data da mensagem; é usada como recebimento
      // quando não há outra exposta (documento em FEASIBILITY.md).
      receivedAt: sentAt,
      bodyText: body,
      detectedAt,
      attributes,
    });
  }

  /**
   * Chave estável da linha (remetente|horário) para identidade de chegadas.
   * O HORÁRIO é absoluto e estável entre renders; o ASSUNTO oscila no OWA
   * real (o span do assunto renderiza de forma defasada) — usá-lo na chave
   * fazia a identidade da mesma mensagem mudar a cada render (chegadas
   * fantasma em loop) e colapsava linhas do mesmo remetente quando o
   * assunto faltava. `null` quando a linha não expõe remetente nem
   * horário.
   */
  /**
   * ID da MENSAGEM exposto pela linha (NÃO o id de conversa) — identidade
   * forte para chegadas quando o Outlook o expõe. Mesmo guard de
   * computeIdentity (identity.ts): ≥6 chars e não-`conversation`.
   */
  rowMessageId(row: Element): string | null {
    const attributes = this.readAttributes(row);
    const id = (attributes['messageId'] ?? attributes['itemId'] ?? '').trim();
    return id.length >= 6 && !/conversation/i.test(id) ? id : null;
  }

  /**
   * identityKey do CANDIDATO da mensagem aberta (mesma computação de
   * `readOpenedMessage` + `computeIdentity`) — a MESMA chave que o merge do
   * corpo (DETECTED_CANDIDATES) usa. Assim o registro de ciclo de vida e o
   * registro de extração são O MESMO registro: o "concluído" recebe o corpo.
   * `unknown:` (identidade volátil) → null — não inventar unicidade.
   */
  openedCandidateIdentityKey(document: Document, folder: FolderInfo): string | null {
    const body = this.readOpenedBody(document);
    const [candidate] = this.readOpenedMessage(document, folder, body, new Date().toISOString());
    if (!candidate) return null;
    return candidate.identityKey.startsWith('unknown:') ? null : candidate.identityKey;
  }

  rowStableKey(row: Element, folder: FolderInfo): string | null {
    const detail = this.readRow(row, folder, null, new Date().toISOString());
    const sender = detail.sender.address ?? detail.sender.name ?? '';
    const sentAt = detail.sentAt ?? '';
    // Exige remetente E horário: um só não identifica (sender| vira lixo de
    // aria-label como "Item 2 de 3"; |horário colide entre remetentes).
    if (!sender || !sentAt) return null;
    return `${sender}|${sentAt}`;
  }

  private readOpenedMessage(
    document: Document,
    folder: FolderInfo,
    body: string | null,
    detectedAt: string,
  ): DetectedEmailCandidate[] {
    const detail = this.findBodyElement(document);
    if (!detail || !body) return [];

    // Sobe do corpo até encontrar o cabeçalho (remetente ESTRUTURADO + assunto
    // válidos) ou um contêiner do painel. "Assunto" que na verdade é o próprio
    // corpo, e remetente via title/aria-label solto (ex.: chip dentro do corpo),
    // NÃO encerram a subida — só assim o escopo alcança `SentReceivedSavedTime`.
    const isBodySelfMatch = (candidate: string | null): boolean =>
      candidate !== null && candidate.slice(0, 80) === body.slice(0, 80);

    let scope: Element = detail;
    for (let level = 0; level < 12; level += 1) {
      const senderAt = this.readField(scope, this.selectors.sender);
      const subjectAt = this.readSubject(scope, this.selectors.subject, (candidate) => isBodySelfMatch(candidate));
      if (senderAt !== null && subjectAt !== null && !isBodySelfMatch(subjectAt)) break;
      const role = this.reader.attribute(scope, 'role');
      if (level > 0 && (role === 'main' || role === 'document' || role === 'complementary')) break;
      const parent = scope.parentElement;
      if (!parent) break;
      scope = parent;
    }

    let senderText =
      this.readField(scope, this.selectors.sender) ??
      this.readSenderFromAttributes(scope) ??
      this.readFieldOrLabel(scope, DETAIL_SENDER_FALLBACKS);
    let subject =
      this.readSubject(scope, this.selectors.subject, (candidate) => isBodySelfMatch(candidate)) ??
      this.readFieldOrLabel(scope, DETAIL_SUBJECT_FALLBACKS);

    // Sanidade: o assunto não pode ser o corpo nem um parágrafo enorme.
    if (subject && isBodySelfMatch(subject)) subject = null;
    if (subject && subject.length > 300) subject = null;
    if (!senderText && !subject) return [];
    if (!senderText) senderText = this.readSenderFromAttributes(scope);

    const attributes = this.readAttributes(scope);
    const sentAt = this.readDate(scope, this.selectors.sentAt);

    return [
      withIdentity({
        sourceMessageId: attributes['messageId'] ?? null,
        identityKey: '',
        identityConfidence: 'uncertain',
        folderKey: folder.folderKey,
        folderName: folder.displayName,
        sender: parseContact(senderText),
        recipients: this.readField(scope, this.selectors.recipients)
          ? [parseContact(this.readField(scope, this.selectors.recipients))]
          : [],
        subject,
        sentAt,
        receivedAt: sentAt,
        bodyText: body,
        detectedAt,
        attributes,
      }),
    ];
  }

  private readSenderFromAttributes(scope: Element): string | null {
    const candidates = this.reader.queryAll(scope, '[title*="@"], [aria-label*="@"]');
    for (const element of candidates.slice(0, 20)) {
      const labeled = safeText(element.getAttribute('title') ?? element.getAttribute('aria-label'), 300);
      if (labeled && EMAIL_PATTERN.test(labeled)) return labeled;
    }
    return null;
  }

  /** Texto do elemento; se vazio, usa aria-label/title (cabeçalhos podem ser só-ícone). */
  private readFieldOrLabel(root: ParentNode, selectors: readonly string[]): string | null {
    const element = firstMatching(root, this.reader, selectors);
    if (!element) return null;
    const text = safeText(this.reader.text(element)?.trim() ?? '', 1_000);
    if (text) return text;
    const labeled = this.reader.attribute(element, 'aria-label') ?? this.reader.attribute(element, 'title');
    return safeText(labeled, 1_000);
  }

  private readField(root: ParentNode, selectors: readonly string[]): string | null {
    const element = firstMatching(root, this.reader, selectors);
    return safeText(this.reader.text(element)?.trim() ?? '', 1_000) || null;
  }

  /**
   * Assunto: percorre os seletores em ordem e TODOS os matches de cada um,
   * ignorando elementos de data (o cabeçalho de data do novo Outlook também
   * usa `role="heading"`) e o próprio corpo quando informado.
   */
  private readSubject(
    root: ParentNode,
    selectors: readonly string[],
    isBodySelf?: (candidate: string) => boolean,
  ): string | null {
    for (const selector of selectors) {
      for (const element of this.reader.queryAll(root, selector)) {
        const testId = this.reader.attribute(element, 'data-testid');
        if (testId !== null && SUBJECT_EXCLUDED_TESTIDS.includes(testId)) continue;
        // Saneamento na origem: o textContent do elemento do assunto pode
        // incluir o rótulo do botão da IA colado ("…INC10723129Resumir este
        // email") — o registro grava o assunto SEM textos da UI.
        const text = safeText(stripUiButtonText(this.reader.text(element)?.trim() ?? ''), 1_000);
        if (!text) continue;
        if (isBodySelf?.(text)) continue;
        return text;
      }
    }
    return null;
  }

  private readDate(root: ParentNode, selectors: readonly string[]): string | null {
    const element = firstMatching(root, this.reader, selectors);
    const datetime = element ? this.reader.attribute(element, 'datetime') : null;
    if (datetime) {
      const parsedDate = parseDateInText(datetime);
      if (parsedDate) return parsedDate;
      const iso = Date.parse(datetime);
      return Number.isNaN(iso) ? null : new Date(iso).toISOString();
    }
    return parseDateInText(this.readField(root, selectors));
  }

  private readAttributes(element: Element): Record<string, string> {
    const output: Record<string, string> = {};
    for (const [source, target] of [
      ['data-message-id', 'messageId'],
      ['data-item-id', 'itemId'],
      ['data-conversation-id', 'conversationId'],
    ] as const) {
      const value = this.reader.attribute(element, source);
      if (value) output[target] = value;
    }
    return output;
  }

  /** Descreve um elemento sem conteúdo: tag, role, nomes de atributos e classes. */
  private describeElement(element: Element): string {
    const tag = element.tagName.toLowerCase();
    const parts: string[] = [];
    const role = this.reader.attribute(element, 'role');
    if (role) parts.push(`role=${role}`);
    for (const name of ['data-testid', 'data-item-id', 'data-message-id', 'data-convid', 'data-folder-id']) {
      if (this.reader.attribute(element, name)) parts.push(name);
    }
    if (this.reader.attribute(element, 'aria-label')) parts.push('aria-label');
    const classes = (this.reader.attribute(element, 'class') ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 4)
      .map((className) => `.${className.slice(0, 40)}`)
      .join('');
    return `${tag}${parts.length ? `[${parts.join(',')}]` : ''}${classes}`.slice(0, 300);
  }

  private ancestry(element: Element, levels: number): string {
    const parts: string[] = [];
    let current: Element | null = element;
    for (let level = 0; level < levels && current; level += 1) {
      parts.push(this.describeElement(current));
      current = current.parentElement;
    }
    return parts.join(' < ').slice(0, 600);
  }
}

/**
 * Sanitiza o nome da pasta vindo da barra lateral:
 * remove o estado do Fluent UI — com ou sem separadores/dígitos —
 * ("…FUST, 3 selecionado", "…FUSTselecionado3não lidas", "…selected"),
 * contagens ("FUST, 3", "FUST 3 itens") e o estado oculto concatenado.
 */
function sanitizeFolderName(raw: string): string | null {
  const firstSegment = raw.split('\n')[0].split(',')[0]?.trim() ?? '';
  const cleaned = firstSegment
    .replace(/selecionad[oa]s?\d*/gi, '')
    .replace(/(?:não lidas|nao lidas)\d*/gi, '')
    .replace(/\s*\d+\s*(itens?|items?)?\s*$/i, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return safeText(cleaned, 200) || null;
}

function parseContact(raw: string | null): { name: string | null; address: string | null } {
  if (!raw) return { name: null, address: null };
  const bracket = /<([^>]+)>/.exec(raw);
  if (bracket) {
    return { name: safeText(raw.slice(0, bracket.index).trim(), 300), address: safeText(bracket[1].trim(), 300) };
  }
  const email = EMAIL_PATTERN.exec(raw);
  if (email) return { name: safeText(raw.replace(email[0], '').trim(), 300) || null, address: email[0] };
  return { name: safeText(raw, 300), address: null };
}

/** "Item N de M" (posição na lista, pt-BR/en) — NUNCA é remetente/assunto. */
const ROW_POSITION_LABEL = /^item\s+\d+\s+(?:de|of)\s+\d+$/i;

/** Interpreta rótulos de linha do OWA: "Remetente, Assunto, 17/01/2026". */
export function parseRowLabel(label: string | null): { sender: string | null; subject: string | null; sentAt: string | null } {
  if (!label) return { sender: null, subject: null, sentAt: null };
  // O rótulo do OWA pode começar com a posição na lista ("Item 2 de 3"):
  // tratá-lo como remetente gerava identidade e regra com lixo.
  const parts = label
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== '' && !ROW_POSITION_LABEL.test(part));
  const sender = parts[0] ?? null;
  const subject = parts.length >= 2 ? parts[1] : null;
  let sentAt: string | null = null;
  for (const part of parts) {
    if (RELATIVE_DATE.test(part)) {
      sentAt = parseDateInText(part);
      break;
    }
  }
  return { sender: safeText(sender, 300), subject: safeText(subject, 1_000), sentAt };
}
