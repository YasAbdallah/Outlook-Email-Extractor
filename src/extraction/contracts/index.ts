import type { Contact, ExtractedField, ExtractionProfile } from '@/shared/types';
import type { z } from 'zod';

export interface ExtractionInput {
  bodyText: string;
  subject: string | null;
  sender: Contact;
  fieldKey: string;
}

export interface MethodResult {
  value: string | null;
  rawValue: string | null;
  method: string;
  confidence?: number | null;
  error?: string;
}

export interface FieldExtractor {
  readonly type: 'visual' | 'regex' | 'ai';
  extract(input: ExtractionInput, method: unknown, fieldKey: string): Promise<MethodResult> | MethodResult;
}

export interface ExtractionModelAdapter {
  id: string;
  displayName: string;
  isAvailable(): Promise<boolean>;
  extract(input: ExtractionInput, schema: z.ZodType<unknown>, systemInstruction: string): Promise<unknown>;
}

export interface ExtractionOutcome {
  results: ExtractedField[];
  methodSummary: string[];
  validationSummary: { valid: number; invalid: number; missing: number };
  errorSummary: string | null;
  profileVersion: number;
}

export interface ExtractionContext {
  email: {
    originalBodyText: string | null;
    subject: string | null;
    sender: Contact;
  };
  profile: ExtractionProfile;
  externalAiEnabled: boolean;
  adapters: ReadonlyMap<string, ExtractionModelAdapter>;
}

/** Campo neutro usado como fallback e para tipar o resultado da orquestração. */
export function emptyFieldResult(field: { key: string; label: string }) {
  return {
    key: field.key,
    label: field.label,
    value: null,
    rawValue: null,
    originalValue: null,
    method: 'none',
    confidence: null,
    validationStatus: 'missing' as const,
    manuallyEdited: false,
    editedAt: null,
  };
}
