import type { ExtractionFieldDefinition, ValidationStatus } from '@/shared/types';

export interface FieldValidation {
  status: ValidationStatus;
  message: string | null;
}

export function validateFieldValue(field: ExtractionFieldDefinition, value: string | null): FieldValidation {
  if (value === null || value.trim() === '') {
    return field.required
      ? { status: 'invalid', message: `Campo obrigatório ausente: ${field.label}` }
      : { status: 'missing', message: null };
  }

  const candidate = value.trim();

  if (field.type === 'number' && !isFinite(Number(candidate))) {
    return { status: 'invalid', message: `${field.label} deve ser um número` };
  }
  if (field.type === 'integer' && !/^[+-]?\d+$/.test(candidate)) {
    return { status: 'invalid', message: `${field.label} deve ser um inteiro` };
  }
  if (field.type === 'boolean' && !/^(true|false|sim|não|nao|1|0)$/i.test(candidate)) {
    return { status: 'invalid', message: `${field.label} deve ser verdadeiro ou falso` };
  }
  if (field.type === 'date' && !isAcceptedDate(candidate)) {
    return { status: 'invalid', message: `${field.label} deve ser uma data válida` };
  }
  if (field.type === 'enum' && field.allowedValues && !field.allowedValues.includes(candidate)) {
    return { status: 'invalid', message: `${field.label} não está na lista de valores permitidos` };
  }
  if (field.maxLength !== undefined && candidate.length > field.maxLength) {
    return { status: 'invalid', message: `${field.label} excede o tamanho máximo` };
  }
  if (field.validationPattern) {
    try {
      if (!new RegExp(field.validationPattern).test(candidate)) {
        return { status: 'invalid', message: `${field.label} não atende ao formato esperado` };
      }
    } catch {
      return { status: 'invalid', message: `Formato de validação inválido para ${field.label}` };
    }
  }

  return { status: 'valid', message: null };
}

function isAcceptedDate(value: string): boolean {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return !Number.isNaN(Date.parse(value));
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!br) return !Number.isNaN(Date.parse(value));
  const day = Number(br[1]);
  const month = Number(br[2]);
  const year = Number(br[3]);
  const date = new Date(year, month - 1, day);
  return date.getDate() === day && date.getMonth() === month - 1 && date.getFullYear() === year;
}
