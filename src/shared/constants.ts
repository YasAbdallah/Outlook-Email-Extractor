import type { ExtensionSettings } from '@/shared/types';

export const SCHEMA_VERSION = 1;
export const ACCOUNT_KEY = 'local-account-1';

/** Campo sintético adicionado a toda execução com a data de recebimento da mensagem. */
export const RECEIVED_AT_FIELD_KEY = 'receivedAt';
export const RECEIVED_AT_FIELD_LABEL = 'Data de recebimento';

export const DEFAULT_SETTINGS: ExtensionSettings = {
  schemaVersion: SCHEMA_VERSION,
  monitoringEnabled: true,
  notificationsEnabled: false,
  badgeEnabled: true,
  backgroundRescanEnabled: true,
  autoOpenEnabled: false,
  autoOpenDelayMs: 1_500,
  autoOpenMaxMessages: 25,
  theme: 'dark',
  locale: 'pt-BR',
  externalAiEnabled: false,
  maxBodyChars: 500_000,
  detectionDebounceMs: 350,
  historyDefault: 'futureOnly',
  graphEnabled: false,
  graphClientId: '',
  graphTenant: 'common',
  bdApiBaseUrl: '',
  bdApiToken: '',
};

/** Microsoft Graph: endpoints, escopos e limites da varredura em massa. */
export const GRAPH_LOGIN_BASE = 'https://login.microsoftonline.com';
export const GRAPH_API_BASE = 'https://graph.microsoft.com/v1.0';
export const GRAPH_SCOPES = 'offline_access https://graph.microsoft.com/Mail.Read';
/** Páginas de 50 mensagens; limite de segurança para pastas gigantes. */
export const GRAPH_PAGE_SIZE = 50;
export const GRAPH_MAX_PAGES = 100;

export const SUPPORTED_OUTLOOK_HOSTS = [
  'outlook.office.com',
  'outlook.office365.com',
  'outlook.cloud.microsoft',
  'outlook.live.com',
] as const;
