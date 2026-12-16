/** Converte entrada não confiável em texto curto e seguro para exibição/armazenamento. */
export function safeText(value: unknown, maxLength = 1_000): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return truncate(value, maxLength);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return null;
}

export function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}

/**
 * Normalização derivada: nunca modifica o texto original.
 * Remove caracteres invisíveis, unifica quebras de linha e espaços e aplica NFC.
 */
export function normalizeBodyText(value: string | null): string | null {
  if (value === null) return null;
  return value
    .replace(/\r\n?/g, '\n')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .normalize('NFC')
    .split('\n')
    .map((line) => line.replace(/[\t\u00A0]+/g, ' ').replace(/ {2,}/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Marcadores de assinatura (pt-BR/en) e de citação de resposta. */
const SIGNATURE_MARKERS: RegExp[] = [
  /^-{2,}\s*$/, // delimitador padrão de assinatura ("--")
  /^_{5,}$/,
  /^atenciosamente\b/i,
  /^at\.?\s?te[.,]?$/i,
  /^att[.,]?$/i,
  /^abra[cç]os\b/i,
  /^cumprimentos\b/i,
  /^sauda[cç][oõ]es\b/i,
  /^best regards\b/i,
  /^kind regards\b/i,
  /^regards\b/i,
  /^sent from (my|the|outlook)/i,
  /^enviado (do|da|usando|com)\b/i,
  /^get outlook/i,
  /^-{3,}\s*mensagem original/i,
  /^de:\s.+\b@\b/i, // cabeçalho de citação de resposta ("De: Nome <a@b.c>")
];

/**
 * Remove a assinatura do remetente: corta na primeira linha que casar com um
 * marcador. Proteções: exige ao menos uma linha de conteúdo antes e um mínimo
 * de 20 caracteres antes do corte — senão mantém o texto integral.
 */
export function stripSignature(text: string | null): string | null {
  if (text === null) return null;
  const lines = text.split('\n');
  for (let index = 1; index < lines.length; index += 1) {
    const line = lines[index]?.trim() ?? '';
    if (line === '') continue;
    if (!SIGNATURE_MARKERS.some((marker) => marker.test(line))) continue;
    const before = lines.slice(0, index).join('\n').trim();
    if (before.length >= 20) return before;
    break;
  }
  return text.trim();
}

/** "Corpo tratado": normalização + corte da assinatura (derivado, regenerável). */
export function buildNormalizedBody(value: string | null): string | null {
  return stripSignature(normalizeBodyText(value));
}

/** Hash determinístico e rápido para fingerprint; não é criptográfico. */
export function fnv1a(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Limpa nomes vindos do DOM (pastas, etc.): remove glifos de ícones em áreas de
 * uso privado Unicode, caracteres zero-width/controle e espaços duplicados.
 */
export function sanitizeDisplayName(raw: string): string {
  return raw
    .replace(/[\uE000-\uF8FF\u{F0000}-\u{FFFFD}\u{100000}-\u{10FFFF}]/gu, '')
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Textos de botões da UI do Outlook que podem vir COLADOS ao texto real lido
 * do DOM (ex.: chip "Resumir este email" da IA no painel de leitura — o
 * textContent do elemento do assunto inclui o rótulo do botão adjacente).
 */
const UI_BUTTON_TEXTS = [
  'Resumir este email',
  'Resumir este e-mail',
  'Summarize this email',
];

/** Remove textos de botões da UI colados ao conteúdo e normaliza espaços. */
export function stripUiButtonText(text: string): string {
  let clean = text;
  for (const junk of UI_BUTTON_TEXTS) {
    // O rótulo pode estar colado ao conteúdo real (sem espaço): remover em
    // qualquer posição. Ex.: "INC10723129Resumir este email" → "INC10723129".
    clean = clean.split(junk).join(' ');
  }
  return clean.replace(/\s{2,}/g, ' ').trim();
}
