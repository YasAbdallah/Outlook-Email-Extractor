import { z } from 'zod';

/**
 * MV3 proíbe `new Function`/`eval` nas páginas da extensão. Sem esta configuração,
 * o Zod executa uma sonda de JIT que gera violação de CSP (mesmo capturada).
 * O modo jitless é adequado: os volumes aqui são pequenos.
 */
z.config({ jitless: true });

/** Todas as fronteiras de dados da extensão são validadas com estes schemas. */
export const IdentityConfidenceSchema = z.enum(['strong', 'fallback', 'uncertain']);
export const EmailStatusSchema = z.enum(['pending', 'processing', 'completed', 'error', 'ignored']);
export const MatchTypeSchema = z.enum(['email', 'domain']);
export const ProcessingModeSchema = z.enum(['automatic', 'confirmation']);
export const HistoryModeSchema = z.enum(['futureOnly', 'accessibleHistory']);
export const FieldTypeSchema = z.enum(['string', 'number', 'integer', 'date', 'boolean', 'enum']);
export const ValidationStatusSchema = z.enum(['valid', 'invalid', 'missing']);
export const NormalizerSchema = z.enum(['none', 'trim', 'collapseWhitespace', 'lower', 'upper', 'nfc']);
export const ThemeSchema = z.enum(['light', 'dark', 'system']);
export const LocaleSchema = z.enum(['pt-BR', 'en']);

export const ContactSchema = z.object({
  name: z.string().nullable(),
  address: z.string().nullable(),
});

const LimitedTextSchema = z.string().max(2_000_000);

export const DetectedEmailCandidateSchema = z.object({
  sourceMessageId: z.string().nullable(),
  identityKey: z.string().min(1),
  identityConfidence: IdentityConfidenceSchema,
  folderKey: z.string().min(1),
  folderName: z.string().nullable(),
  sender: ContactSchema,
  recipients: z.array(ContactSchema).max(200),
  subject: LimitedTextSchema.nullable(),
  sentAt: z.string().nullable(),
  receivedAt: z.string().nullable(),
  bodyText: LimitedTextSchema.nullable(),
  detectedAt: z.string(),
  /** Atributos DOM já filtrados e limitados; nunca HTML integral. */
  attributes: z.record(z.string(), z.string().max(500)),
});

export const MonitoringRuleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  matchType: MatchTypeSchema,
  matchValue: z.string().min(1).max(500),
  enabled: z.boolean(),
  processingMode: ProcessingModeSchema,
  historyMode: HistoryModeSchema,
  folderKeys: z.array(z.string()),
  profileId: z.string().nullable(),
  /**
   * Perfis adicionais: a regra extrai com TODOS os perfis associados (um
   * campo pode sair de perfis diferentes). Opcional para manter compatível
   * com registros criados antes da mudança — sem o campo, vale `profileId`.
   */
  profileIds: z.array(z.string()).optional(),
  priority: z.number().int().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const VisualMethodSchema = z.object({
  type: z.literal('visual'),
  mode: z.enum(['afterLabel', 'beforeLabel', 'betweenMarkers', 'lineContaining']),
  label: z.string().max(300).optional(),
  startMarker: z.string().max(300).optional(),
  endMarker: z.string().max(300).optional(),
  caseSensitive: z.boolean().optional(),
});

export const RegexMethodSchema = z.object({
  type: z.literal('regex'),
  pattern: z.string().min(1).max(500),
  flags: z.string().max(5).optional(),
  captureGroup: z.number().int().min(0).max(20).optional(),
});

export const AiMethodSchema = z.object({
  type: z.literal('ai'),
  adapterId: z.string().nullable().optional(),
  instruction: z.string().min(1).max(2_000),
  maxInputChars: z.number().int().min(100).max(100_000).optional(),
});

export const ExtractionMethodSchema = z.discriminatedUnion('type', [
  VisualMethodSchema,
  RegexMethodSchema,
  AiMethodSchema,
]);

export const ExtractionFieldDefinitionSchema = z.object({
  key: z.string().regex(/^[A-Za-z][A-Za-z0-9_]*$/, 'Chave inválida'),
  label: z.string().min(1).max(200),
  description: z.string().max(1_000).optional(),
  required: z.boolean(),
  type: FieldTypeSchema,
  methods: z.array(ExtractionMethodSchema).min(1),
  allowedValues: z.array(z.string().max(300)).optional(),
  validationPattern: z.string().max(500).optional(),
  maxLength: z.number().int().positive().optional(),
  normalizer: NormalizerSchema.optional(),
  fallbackValue: z.string().max(1_000).nullable().optional(),
});

export const ExtractionProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(200),
  description: z.string().max(2_000),
  version: z.number().int().positive(),
  fields: z.array(ExtractionFieldDefinitionSchema),
  /**
   * Padrão do título (regex, opcional): o perfil só extrai quando o assunto do
   * e-mail casa (case-insensitive). Use `^` para exigir o início do assunto.
   * Vazio/ausente = extrai para qualquer assunto.
   */
  subjectPattern: z.string().max(500).optional(),
  /**
   * Molde do título na lista (opcional): `{chaveDoCampo}` é substituído pelo
   * valor extraído — ex.: `CHAMADO - {ticketNumber}` → `CHAMADO - INC10657587`.
   * Ausente = título como os valores extraídos, como antes.
   */
  titleTemplate: z.string().max(300).optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ExtractedFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string().nullable(),
  rawValue: z.string().nullable(),
  originalValue: z.string().nullable(),
  method: z.string(),
  confidence: z.number().min(0).max(1).nullable().optional(),
  validationStatus: ValidationStatusSchema,
  manuallyEdited: z.boolean(),
  editedAt: z.string().nullable(),
});

export const ExtractionRunSchema = z.object({
  id: z.string().min(1),
  emailId: z.string().min(1),
  profileId: z.string().nullable(),
  profileVersion: z.number().int().nullable(),
  startedAt: z.string(),
  finishedAt: z.string(),
  status: z.enum(['completed', 'error']),
  methodSummary: z.array(z.string()),
  results: z.array(ExtractedFieldSchema),
  validationSummary: z.object({ valid: z.number(), invalid: z.number(), missing: z.number() }),
  errorSummary: z.string().nullable(),
});

export const EmailRecordSchema = z.object({
  id: z.string().min(1),
  accountKey: z.string().min(1),
  sourceMessageId: z.string().nullable(),
  identityKey: z.string().min(1),
  identityConfidence: IdentityConfidenceSchema,
  folderKey: z.string().min(1),
  folderName: z.string().nullable(),
  sender: ContactSchema,
  recipients: z.array(ContactSchema),
  subject: z.string().nullable(),
  sentAt: z.string().nullable(),
  receivedAt: z.string().nullable(),
  originalBodyText: z.string().nullable(),
  normalizedBodyText: z.string().nullable(),
  status: EmailStatusSchema,
  matchedRuleId: z.string().nullable(),
  activeProfileId: z.string().nullable(),
  attributes: z.record(z.string(), z.string()),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastProcessedAt: z.string().nullable(),
  lastError: z.string().nullable(),
  latestRunId: z.string().nullable(),
});

/** Detalhes de auditoria aceitam somente primitivos: nenhum corpo de e-mail é armazenado aqui. */
export const AuditDetailValueSchema = z.union([z.string().max(1_000), z.number(), z.boolean(), z.null()]);

export const AuditEventSchema = z.object({
  id: z.string().min(1),
  emailId: z.string().nullable(),
  entityType: z.enum(['email', 'rule', 'profile', 'settings', 'run', 'backup']),
  entityId: z.string(),
  eventType: z.string().min(1).max(120),
  timestamp: z.string(),
  details: z.record(z.string(), AuditDetailValueSchema),
  correlationId: z.string(),
});

export const ExtensionSettingsSchema = z.object({
  schemaVersion: z.number().int().positive(),
  monitoringEnabled: z.boolean(),
  notificationsEnabled: z.boolean(),
  badgeEnabled: z.boolean(),
  /** Continua reescaneando a pasta aberta mesmo quando a aba está minimizada/sem foco. */
  backgroundRescanEnabled: z.boolean(),
  /** Leitura assistida: abre mensagens da pasta aberta para extrair o corpo. */
  autoOpenEnabled: z.boolean(),
  autoOpenDelayMs: z.number().int().min(300).max(10_000),
  autoOpenMaxMessages: z.number().int().min(1).max(100),
  theme: ThemeSchema,
  locale: LocaleSchema,
  externalAiEnabled: z.boolean(),
  maxBodyChars: z.number().int().min(10_000).max(2_000_000),
  detectionDebounceMs: z.number().int().min(50).max(5_000),
  historyDefault: HistoryModeSchema,
  /**
   * Microsoft Graph: varredura em massa silenciosa (lista + corpos em lote,
   * sem abrir mensagens). Requer App ID (client) registrado no Azure AD com
   * permissão delegada Mail.Read e o redirect URI da extensão.
   */
  graphEnabled: z.boolean(),
  graphClientId: z.string().max(100),
  /** Tenant do endpoint OAuth: `common`, `organizations`, `consumers` ou o ID/domínio do tenant. */
  graphTenant: z.string().max(100).default('common'),
  /**
   * API do Banco de dados (MySQL `projeto_fust` via HTTP — docker-compose,
   * serviço `api`). A aba Controle FUST exibe os dados DELES quando
   * configurados; o token autentica via header `x-api-token`.
   */
  bdApiBaseUrl: z.string().max(300).default(''),
  bdApiToken: z.string().max(300).default(''),
});

/** Estado de autenticação do Microsoft Graph (token + refresh, um por instalação). */
export const GraphAuthStateSchema = z.object({
  key: z.literal('primary'),
  clientId: z.string(),
  tenant: z.string().max(100).optional(),
  accountEmail: z.string().nullable(),
  accessToken: z.string().nullable(),
  accessTokenExpiresAt: z.string().nullable(),
  refreshToken: z.string().nullable(),
  scope: z.string().nullable(),
  connectedAt: z.string(),
});

export const FolderStateSchema = z.object({
  folderKey: z.string().min(1),
  displayName: z.string(),
  enabled: z.boolean(),
  lastVisitedAt: z.string().nullable(),
  lastObservedAt: z.string().nullable(),
  cursorHint: z.string().nullable(),
});

export const ConfigBackupSchema = z.object({
  kind: z.literal('config'),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  rules: z.array(MonitoringRuleSchema),
  profiles: z.array(ExtractionProfileSchema),
  settings: ExtensionSettingsSchema,
  folderStates: z.array(FolderStateSchema),
});

export const DataExportSchema = z.object({
  kind: z.literal('records'),
  schemaVersion: z.number().int().positive(),
  exportedAt: z.string(),
  emails: z.array(EmailRecordSchema),
  runs: z.array(ExtractionRunSchema),
  auditEvents: z.array(AuditEventSchema),
});

export const ScanDiagnosticsSchema = z.object({
  scannedAt: z.string(),
  rows: z.number().int().min(0),
  body: z.boolean(),
  subject: z.boolean(),
  sender: z.boolean(),
  sentAt: z.boolean(),
  selectors: z.record(z.string(), z.number().int().min(0)),
  /** Estrutura do DOM (tags/classes/atributos) sem conteúdo de e-mail. */
  structure: z
    .object({
      row: z.string().max(600),
      body: z.string().max(600),
      detail: z.string().max(600),
    })
    .optional(),
});

export const DetectedCandidatesPayloadSchema = z.object({
  candidates: z.array(DetectedEmailCandidateSchema),
  diagnostics: ScanDiagnosticsSchema.optional(),
  folderKey: z.string(),
  folderName: z.string().nullable(),
  pageUrl: z.string(),
  correlationId: z.string(),
});

export const RuntimeRequestSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('PING') }),
  z.object({ type: z.literal('DETECTED_CANDIDATES'), payload: DetectedCandidatesPayloadSchema }),
  z.object({
    type: z.literal('FOLDER_OBSERVED'),
    payload: z.object({
      folderKey: z.string(),
      displayName: z.string(),
      pageUrl: z.string(),
      correlationId: z.string(),
    }),
  }),
  z.object({ type: z.literal('GET_FOLDER_BASELINE'), payload: z.object({ folderKey: z.string(), legacyFolderKey: z.string().optional() }) }),
  z.object({
    type: z.literal('SAVE_FOLDER_BASELINE'),
    payload: z.object({ folderKey: z.string(), baseline: z.record(z.string(), z.string().max(80)) }),
  }),
  z.object({
    type: z.literal('ARRIVAL_STATE'),
    payload: z.object({
      identityKey: z.string().min(1),
      folderKey: z.string().min(1),
      state: z.enum(['queued', 'processing', 'completed', 'failed', 'ignored', 'retry_pending']),
      attempts: z.number().int().min(1).optional(),
      errorMessage: z.string().max(300).nullable().optional(),
    }),
  }),
  z.object({ type: z.literal('GET_STATUS') }),
  z.object({ type: z.literal('RESCAN_REQUEST'), payload: z.object({ correlationId: z.string() }) }),
  z.object({ type: z.literal('SWEEP_FOLDER') }),
  z.object({ type: z.literal('SWEEP_CANCEL') }),
  z.object({ type: z.literal('SWEEP_REQUEST') }),
  z.object({ type: z.literal('SWEEP_CHECK'), payload: z.object({ folderKey: z.string() }) }),
  z.object({
    type: z.literal('SWEEP_REPORT'),
    payload: z.object({ folderKey: z.string(), opened: z.number().int().min(0), skipped: z.number().int().min(0) }),
  }),
  z.object({ type: z.literal('SET_MONITORING'), payload: z.object({ enabled: z.boolean() }) }),
]);

export const RuntimeResponseSchema = z.object({
  ok: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
  correlationId: z.string().optional(),
});
