import type { ExtractionInput, FieldExtractor, MethodResult } from '@/extraction/contracts';
import { safeText } from '@/shared/utils/text';
import { VisualMethodSchema } from '@/shared/schemas';

interface VisualMethod {
  mode: 'afterLabel' | 'beforeLabel' | 'betweenMarkers' | 'lineContaining';
  label?: string;
  startMarker?: string;
  endMarker?: string;
  caseSensitive?: boolean;
}

export class VisualExtractor implements FieldExtractor {
  readonly type = 'visual' as const;

  extract(input: ExtractionInput, method: unknown, _fieldKey: string): MethodResult {
    const parsed = VisualMethodSchema.safeParse(method);
    if (!parsed.success) {
      return { value: null, rawValue: null, method: 'visual', error: 'Configuração visual inválida' };
    }
    return { ...this.apply(input.bodyText, parsed.data), method: 'visual' };
  }

  private apply(text: string, method: VisualMethod): Omit<MethodResult, 'method'> {
    const source = method.caseSensitive ? text : text.toLocaleLowerCase('pt-BR');
    const label = (method.label ?? '').trim();
    const labelSource = method.caseSensitive ? label : label.toLocaleLowerCase('pt-BR');

    if (method.mode === 'betweenMarkers') {
      // Marcadores podem ser whitespace legítimo (ex.: quebra de linha); não aplicar trim.
      const start = method.startMarker ?? '';
      const end = method.endMarker ?? '';
      const startSource = method.caseSensitive ? start : start.toLocaleLowerCase('pt-BR');
      const endSource = method.caseSensitive ? end : end.toLocaleLowerCase('pt-BR');
      if (!startSource || !endSource) return { value: null, rawValue: null };
      const from = source.indexOf(startSource);
      if (from === -1) return { value: null, rawValue: null };
      const valueStart = from + startSource.length;
      const to = source.indexOf(endSource, valueStart);
      if (to === -1) return { value: null, rawValue: null };
      return { value: clean(text.slice(valueStart, to)), rawValue: text.slice(valueStart, to) };
    }

    if (!labelSource) return { value: null, rawValue: null };

    if (method.mode === 'lineContaining') {
      const line = text.split('\n').find((candidate) => {
        const compare = method.caseSensitive ? candidate : candidate.toLocaleLowerCase('pt-BR');
        return compare.includes(labelSource);
      });
      if (!line) return { value: null, rawValue: null };
      return { value: clean(line), rawValue: line };
    }

    const at = source.indexOf(labelSource);
    if (at === -1) return { value: null, rawValue: null };
    const lineStart = text.lastIndexOf('\n', at) + 1;
    const lineEndIndex = text.indexOf('\n', at);
    const lineEnd = lineEndIndex === -1 ? text.length : lineEndIndex;
    const line = text.slice(lineStart, lineEnd);
    const relativeAt = at - lineStart;

    if (method.mode === 'afterLabel') {
      const raw = line.slice(relativeAt + labelSource.length);
      return { value: clean(raw), rawValue: raw };
    }

    const raw = line.slice(0, relativeAt);
    return { value: clean(raw), rawValue: raw };
  }
}

function clean(raw: string): string | null {
  const value = raw.replace(/^\s*[:;=\-–]\s*/, '').replace(/\s{2,}/g, ' ').trim();
  return safeText(value, 2_000);
}
