import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { ChamadoFustRecord, ControleFustRecord, HistoricoStatusChamadoRecord } from '@/controle-fust/types';
import { applyMigration } from '@/persistence/migrations';
import type {
  AuditEvent,
  EmailRecord,
  ExtractionProfile,
  ExtractionRun,
  ExtensionSettings,
  FolderState,
  GraphAuthState,
  MonitoringRule,
} from '@/shared/types';

export interface SettingRow {
  key: string;
  value: ExtensionSettings;
}

export interface AppDB extends DBSchema {
  emails: {
    key: string;
    value: EmailRecord;
    indexes: {
      'by-identity': string;
      'by-status': string;
      'by-receivedAt': string;
      'by-sender': string;
      'by-folder': string;
      'by-rule': string;
    };
  };
  rules: { key: string; value: MonitoringRule };
  profiles: { key: string; value: ExtractionProfile };
  extractionRuns: { key: string; value: ExtractionRun; indexes: { 'by-email': string } };
  auditEvents: {
    key: string;
    value: AuditEvent;
    indexes: { 'by-email': string; 'by-timestamp': string };
  };
  settings: { key: string; value: SettingRow };
  folderStates: { key: string; value: FolderState };
  /** Estado de autenticação do Microsoft Graph (chave única 'primary'). */
  graphAuth: { key: string; value: GraphAuthState };
  /** Controle FUST — leitura sobre o e-mail original, nunca o modifica (Spec §12). */
  controlesFust: {
    key: string;
    value: ControleFustRecord;
    indexes: { 'by-identity': string; 'by-status': string }; // by-identity UNIQUE (emailIdentityKey)
  };
  chamadosFust: {
    key: string;
    value: ChamadoFustRecord;
    indexes: { 'by-numero': string; 'by-inep': string }; // by-numero UNIQUE (numeroChamadoVivo)
  };
  historicoStatusChamado: {
    key: string;
    value: HistoricoStatusChamadoRecord;
    indexes: { 'by-chamado': string };
  };
}

export const DB_NAME = 'outlook-email-extractor';
export const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<AppDB>> | undefined;

export function getDb(): Promise<IDBPDatabase<AppDB>> {
  if (!dbPromise) {
    dbPromise = openDB<AppDB>(DB_NAME, DB_VERSION, {
      upgrade(database, oldVersion) {
        for (let version = oldVersion + 1; version <= DB_VERSION; version += 1) {
          applyMigration(version, database);
        }
      },
      blocked() {
        // Outra aba mantém a versão antiga aberta; o usuário será informado pela UI.
      },
    }).catch((error: unknown) => {
      dbPromise = undefined;
      throw error;
    });
  }
  return dbPromise;
}

export async function closeDb(): Promise<void> {
  if (!dbPromise) return;
  const db = await dbPromise;
  db.close();
  dbPromise = undefined;
}

/** Uso exclusivo em testes e na opção "excluir todos os dados". */
export async function deleteDatabase(): Promise<void> {
  await closeDb();
  await deleteDB(DB_NAME);
}

export function isQuotaError(error: unknown): boolean {
  if (!(error instanceof DOMException)) return false;
  return error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED' || error.code === 22;
}
