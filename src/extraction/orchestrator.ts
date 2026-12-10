import type {
  ExtractionContext,
  ExtractionOutcome,
  FieldExtractor,
  MethodResult,
} from '@/extraction/contracts';
import { emptyFieldResult } from '@/extraction/contracts';
import { AiExtractor } from '@/extraction/ai/adapter';
import { RegexExtractor } from '@/extraction/regex/extractor';
import { VisualExtractor } from '@/extraction/visual/extractor';
import { validateFieldValue } from '@/extraction/validators';
import type { ExtractedField, Normalizer } from '@/shared/types';
import { normalizeBodyText, safeText } from '@/shared/utils/text';

export type ExtractorMap = Record<'visual' | 'regex' | 'ai', FieldExtractor>;

export function createDefaultExtractors(): ExtractorMap {
  return {
    visual: new VisualExtractor(),
    regex: new RegexExtractor(),
    ai: new AiExtractor(),
  };
}

export function applyNormalizer(value: string, normalizer: Normalizer | undefined): string {
  switch (normalizer ?? 'trim') {
    case 'none':
      return value;
    case 'lower':
      return value.trim().toLocaleLowerCase('pt-BR');
    case 'upper':
      return value.trim().toLocaleUpperCase('pt-BR');
    case 'nfc':
      return value.trim().normalize('NFC');
    case 'collapseWhitespace':
      return normalizeBodyText(value) ?? value;
    case 'trim':
    default:
      return value.trim();
  }
}

/**
 * Remove o rótulo do próprio campo do início do valor extraído — ex.:
 * campo "Descrição da falha" com valor "Descrição da falha: Simetbox…"
 * → "Simetbox…". Métodos que devolvem a linha inteira (lineContaining)
 * ou regex sem capture group trazem o rótulo junto; o conteúdo real é
 * o que interessa. Se o resto ficar vazio, o valor original é mantido.
 */
export function stripLabelPrefix(label: string, value: string): string {
  const trimmedLabel = label.trim();
  if (!trimmedLabel) return value;
  const escaped = trimmedLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^\\s*${escaped}\\s*[:;=\\-–—]?\\s*`, 'i');
  const stripped = value.replace(pattern, '').trim();
  return stripped !== '' ? stripped : value;
}

/** Ordem explícita: método primário → validação → fallback → normalização → validação final. */
export async function runExtraction(
  context: ExtractionContext,
  extractors: ExtractorMap = createDefaultExtractors(),
): Promise<ExtractionOutcome> {
  const results: ExtractedField[] = [];
  const methodSummary: string[] = [];
  const errors: string[] = [];
  const validationSummary = { valid: 0, invalid: 0, missing: 0 };

  for (const field of context.profile.fields) {
    let accepted: MethodResult | null = null;
    let fieldError: string | null = null;

    for (const method of field.methods) {
      if (method.type === 'ai' && !context.externalAiEnabled) {
        fieldError = 'IA externa desabilitada nas configurações';
        continue;
      }
      const extractor = extractors[method.type];
      if (!extractor) continue;

      let result: MethodResult;
      try {
        result = await extractor.extract(
          {
            bodyText: context.email.originalBodyText ?? '',
            subject: context.email.subject,
            sender: context.email.sender,
            fieldKey: field.key,
          },
          method,
          field.key,
        );
      } catch (error) {
        fieldError = error instanceof Error ? error.message.slice(0, 300) : 'Falha no extrator';
        continue;
      }

      if (result.error && !result.value) fieldError = result.error;
      if (!result.value) continue;
      if (validateFieldValue(field, result.value).status === 'invalid') {
        fieldError = `Valor extraído rejeitado pela validação: ${field.label}`;
        continue;
      }
      accepted = result;
      methodSummary.push(`${field.key}:${result.method}`);
      break;
    }

    let value = accepted?.value ?? safeText(field.fallbackValue ?? null, 2_000);
    if (value !== null) value = stripLabelPrefix(field.label, value);
    if (value !== null) value = applyNormalizer(value, field.normalizer);
    const validation = validateFieldValue(field, value);
    if (validation.message) errors.push(validation.message);
    validationSummary[validation.status] += 1;

    results.push({
      ...emptyFieldResult(field),
      value,
      rawValue: accepted?.rawValue ?? null,
      originalValue: value,
      method: accepted?.method ?? (fieldError ? 'error' : 'none'),
      confidence: isAiMethod(accepted?.method) ? (accepted?.confidence ?? null) : null,
      validationStatus: validation.status,
    });

    if (fieldError && !accepted) errors.push(`${field.key}: ${fieldError}`);
  }

  return {
    results,
    methodSummary,
    validationSummary,
    errorSummary: errors.length ? errors.join(' | ').slice(0, 1_000) : null,
    profileVersion: context.profile.version,
  };
}

function isAiMethod(method: string | null | undefined): boolean {
  return typeof method === 'string' && method.startsWith('ai:');
}
