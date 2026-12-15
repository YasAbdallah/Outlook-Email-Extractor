import type { z } from 'zod';
import type {
  AuditEventSchema,
  ConfigBackupSchema,
  DataExportSchema,
  DetectedCandidatesPayloadSchema,
  DetectedEmailCandidateSchema,
  EmailRecordSchema,
  EmailStatusSchema,
  ExtractionFieldDefinitionSchema,
  ExtractionProfileSchema,
  ExtractionRunSchema,
  ExtractedFieldSchema,
  ExtensionSettingsSchema,
  FieldTypeSchema,
  FolderStateSchema,
  HistoryModeSchema,
  IdentityConfidenceSchema,
  MatchTypeSchema,
  MonitoringRuleSchema,
  NormalizerSchema,
  ProcessingModeSchema,
  RuntimeRequestSchema,
  RuntimeResponseSchema,
  ScanDiagnosticsSchema,
  GraphAuthStateSchema,
  ValidationStatusSchema,
} from '@/shared/schemas';

type Infer<T extends z.ZodType> = z.infer<T>;

export type IdentityConfidence = Infer<typeof IdentityConfidenceSchema>;
export type EmailStatus = Infer<typeof EmailStatusSchema>;
export type MatchType = Infer<typeof MatchTypeSchema>;
export type ProcessingMode = Infer<typeof ProcessingModeSchema>;
export type HistoryMode = Infer<typeof HistoryModeSchema>;
export type FieldType = Infer<typeof FieldTypeSchema>;
export type ValidationStatus = Infer<typeof ValidationStatusSchema>;
export type Normalizer = Infer<typeof NormalizerSchema>;
export type Contact = Infer<typeof DetectedEmailCandidateSchema>['sender'];
export type DetectedEmailCandidate = Infer<typeof DetectedEmailCandidateSchema>;
export type EmailRecord = Infer<typeof EmailRecordSchema>;
export type MonitoringRule = Infer<typeof MonitoringRuleSchema>;
export type ExtractionFieldDefinition = Infer<typeof ExtractionFieldDefinitionSchema>;
export type ExtractionProfile = Infer<typeof ExtractionProfileSchema>;
export type ExtractedField = Infer<typeof ExtractedFieldSchema>;
export type ExtractionRun = Infer<typeof ExtractionRunSchema>;
export type AuditEvent = Infer<typeof AuditEventSchema>;
export type ExtensionSettings = Infer<typeof ExtensionSettingsSchema>;
export type FolderState = Infer<typeof FolderStateSchema>;
export type ConfigBackup = Infer<typeof ConfigBackupSchema>;
export type DataExport = Infer<typeof DataExportSchema>;
export type DetectedCandidatesPayload = Infer<typeof DetectedCandidatesPayloadSchema>;
export type ScanDiagnostics = Infer<typeof ScanDiagnosticsSchema>;
export type RuntimeRequest = Infer<typeof RuntimeRequestSchema>;
export type RuntimeResponse = Infer<typeof RuntimeResponseSchema>;
export type GraphAuthState = Infer<typeof GraphAuthStateSchema>;

// Domínio do Controle FUST (constantes de status + registros dos stores v3).
export * from '@/controle-fust/types';

export interface Result<T> {
  ok: true;
  data: T;
}

export interface Failure {
  ok: false;
  error: string;
}

export type OperationResult<T> = Result<T> | Failure;

export function success<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function failure(error: string): Failure {
  return { ok: false, error };
}

export function describeError(error: unknown): string {
  if (error instanceof Error) return `${error.name}: ${error.message}`.slice(0, 1_000);
  return 'Erro desconhecido';
}
