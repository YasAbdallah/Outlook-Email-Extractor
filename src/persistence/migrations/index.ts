import type { IDBPDatabase } from 'idb';
import type { AppDB } from '@/persistence/db';

/**
 * Migrações versionadas. Cada versão é aplicada em transação de upgrade pelo IndexedDB.
 * Nunca descartar stores ou campos sem uma migração explícita (DATABASE.md §7).
 */
export function applyMigration(version: number, database: IDBPDatabase<AppDB>): void {
  switch (version) {
    case 1:
      createV1(database);
      return;
    case 2:
      createV2(database);
      return;
    case 3:
      createV3(database);
      return;
    default:
      throw new Error(`Migração de esquema ${version} não implementada`);
  }
}

function createV1(database: IDBPDatabase<AppDB>): void {
  const emails = database.createObjectStore('emails', { keyPath: 'id' });
  emails.createIndex('by-identity', 'identityKey');
  emails.createIndex('by-status', 'status');
  emails.createIndex('by-receivedAt', 'receivedAt');
  emails.createIndex('by-sender', 'sender.address');
  emails.createIndex('by-folder', 'folderKey');
  emails.createIndex('by-rule', 'matchedRuleId');

  database.createObjectStore('rules', { keyPath: 'id' });
  database.createObjectStore('profiles', { keyPath: 'id' });

  const runs = database.createObjectStore('extractionRuns', { keyPath: 'id' });
  runs.createIndex('by-email', 'emailId');

  const audit = database.createObjectStore('auditEvents', { keyPath: 'id' });
  audit.createIndex('by-email', 'emailId');
  audit.createIndex('by-timestamp', 'timestamp');

  database.createObjectStore('settings', { keyPath: 'key' });
  database.createObjectStore('folderStates', { keyPath: 'folderKey' });
}

function createV2(database: IDBPDatabase<AppDB>): void {
  // Autenticação do Microsoft Graph (token de acesso + refresh) por instalação.
  database.createObjectStore('graphAuth', { keyPath: 'key' });
}

function createV3(database: IDBPDatabase<AppDB>): void {
  // Stores do Controle FUST: migração apenas cria stores/índices — nunca descarta (DATABASE.md §7).
  // Idempotência por índice único, não por "consultar antes de inserir" (Spec §10).
  const controles = database.createObjectStore('controlesFust', { keyPath: 'id' });
  controles.createIndex('by-identity', 'emailIdentityKey', { unique: true });
  controles.createIndex('by-status', 'statusCodigo');

  const chamados = database.createObjectStore('chamadosFust', { keyPath: 'id' });
  chamados.createIndex('by-numero', 'numeroChamadoVivo', { unique: true });
  chamados.createIndex('by-inep', 'inep');

  const historico = database.createObjectStore('historicoStatusChamado', { keyPath: 'id' });
  historico.createIndex('by-chamado', 'chamadoId');
}
