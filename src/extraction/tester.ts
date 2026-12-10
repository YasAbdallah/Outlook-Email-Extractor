import { createDefaultExtractors } from '@/extraction/orchestrator';
import { ExtractionFieldDefinitionSchema } from '@/shared/schemas';
import type { ExtractionFieldDefinition } from '@/shared/types';
import { z } from 'zod';

export interface PatternTestResult {
  fieldKey: string;
  fieldLabel: string;
  method: string;
  value: string | null;
  error: string | null;
}

export type PatternTestOutcome =
  | { ok: true; results: PatternTestResult[] }
  | { ok: false; error: string };

const fieldsSchema = z.array(ExtractionFieldDefinitionSchema);

/**
 * Testa os padrões de um perfil (JSON dos campos) contra uma amostra de texto,
 * com os mesmos extratores usados na extração real (visual/regex; IA não roda aqui).
 * Espelha a ordem da orquestração: para no primeiro valor válido por campo.
 */
export async function testProfileFields(fieldsJson: string, sample: string): Promise<PatternTestOutcome> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fieldsJson) as unknown;
  } catch {
    return { ok: false, error: 'JSON inválido' };
  }
  const fields = fieldsSchema.safeParse(parsed);
  if (!fields.success) {
    return { ok: false, error: fields.error.issues[0]?.message ?? 'Campos fora do esquema do perfil' };
  }

  const extractors = createDefaultExtractors();
  const results: PatternTestResult[] = [];
  for (const field of fields.data as ExtractionFieldDefinition[]) {
    let matched = false;
    for (const method of field.methods) {
      if (method.type === 'ai') {
        results.push({ fieldKey: field.key, fieldLabel: field.label, method: 'ai', value: null, error: 'IA não testável no editor' });
        continue;
      }
      const extractor = extractors[method.type];
      try {
        const outcome = await Promise.resolve(
          extractor.extract(
            { bodyText: sample, subject: null, sender: { name: null, address: null }, fieldKey: field.key },
            method,
            field.key,
          ),
        );
        results.push({
          fieldKey: field.key,
          fieldLabel: field.label,
          method: outcome.method,
          value: outcome.value,
          error: outcome.value ? null : outcome.error ?? 'não encontrado na amostra',
        });
        if (outcome.value) {
          matched = true;
          break;
        }
      } catch (error) {
        results.push({
          fieldKey: field.key,
          fieldLabel: field.label,
          method: method.type,
          value: null,
          error: error instanceof Error ? error.message.slice(0, 300) : 'falha no extrator',
        });
      }
    }
    if (!matched && field.methods.length === 0) {
      results.push({ fieldKey: field.key, fieldLabel: field.label, method: 'none', value: null, error: 'campo sem métodos' });
    }
  }
  return { ok: true, results };
}
