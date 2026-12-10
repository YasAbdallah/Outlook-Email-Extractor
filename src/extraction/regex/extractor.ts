import type { ExtractionInput, FieldExtractor, MethodResult } from '@/extraction/contracts';
import { RegexMethodSchema } from '@/shared/schemas';
import { safeText } from '@/shared/utils/text';

const MAX_INPUT_CHARS = 100_000;
const MAX_MATCHES = 200;
const ALLOWED_FLAGS = new Set(['g', 'i', 'm', 's', 'u']);

export interface PatternValidation {
  valid: boolean;
  error?: string;
}

/** Barreiras anti-ReDoS: padrões longos, quantificadores aninhados e entrada ilimitada. */
export function validatePattern(pattern: string, flags = ''): PatternValidation {
  if (pattern.length > 500) return { valid: false, error: 'Padrão muito longo (máximo 500 caracteres)' };
  for (const flag of flags) {
    if (!ALLOWED_FLAGS.has(flag)) return { valid: false, error: `Flag não permitida: ${flag}` };
  }
  if (/\(\s*(?:\?[:!]?)?[^)]*[+*][^)]*\)\s*[+*{]/.test(pattern)) {
    return { valid: false, error: 'Quantificador aninhado detectado (risco de ReDoS)' };
  }
  if (/\(\s*\\d\s*\+\s*\)\s*[+*]|\(\s*\\w\s*\*\s*\)\s*[+*]/.test(pattern)) {
    return { valid: false, error: 'Quantificador aninhado detectado (risco de ReDoS)' };
  }
  try {
    new RegExp(pattern, flags.includes('g') ? flags : `${flags}g`);
  } catch (error) {
    return { valid: false, error: error instanceof Error ? error.message : 'Regex inválida' };
  }
  return { valid: true };
}

export class RegexExtractor implements FieldExtractor {
  readonly type = 'regex' as const;

  extract(input: ExtractionInput, method: unknown, _fieldKey: string): MethodResult {
    const parsed = RegexMethodSchema.safeParse(method);
    if (!parsed.success) {
      return { value: null, rawValue: null, method: 'regex', error: 'Configuração de Regex inválida' };
    }
    const flags = parsed.data.flags ?? 'i';
    const validation = validatePattern(parsed.data.pattern, flags);
    if (!validation.valid) {
      return { value: null, rawValue: null, method: 'regex', error: validation.error ?? 'Regex inválida' };
    }

    const source = input.bodyText.slice(0, MAX_INPUT_CHARS);
    const expression = new RegExp(parsed.data.pattern, flags.includes('g') ? flags : `${flags}g`);
    const group = parsed.data.captureGroup ?? 0;
    let match: RegExpExecArray | null;
    let count = 0;
    let first: string | null = null;
    let truncated = false;

    while ((match = expression.exec(source)) !== null) {
      count += 1;
      if (count === 1) {
        const selected = match[group];
        first = selected ?? null;
      }
      if (match[0].length === 0) expression.lastIndex += 1;
      if (count >= MAX_MATCHES) {
        truncated = true;
        break;
      }
    }

    return {
      value: safeText(first, 2_000),
      rawValue: safeText(first, 2_000),
      method: 'regex',
      error: truncated ? 'Limite de correspondências atingido' : undefined,
    };
  }
}
