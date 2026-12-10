import type { IDBPDatabase } from 'idb';
import { getDb, type AppDB } from '@/persistence/db';
import { DEFAULT_SETTINGS, SCHEMA_VERSION } from '@/shared/constants';
import {
  AuditEventSchema,
  ConfigBackupSchema,
  EmailRecordSchema,
  ExtractionProfileSchema,
  ExtractionRunSchema,
  ExtensionSettingsSchema,
  FolderStateSchema,
  GraphAuthStateSchema,
  MonitoringRuleSchema,
} from '@/shared/schemas';
import type {
  AuditEvent,
  ConfigBackup,
  EmailRecord,
  ExtractionProfile,
  ExtractionRun,
  ExtensionSettings,
  FolderState,
  GraphAuthState,
  MonitoringRule,
} from '@/shared/types';

type EmailStatusValue = EmailRecord['status'];

export class EmailsRepository {
  async get(id: string): Promise<EmailRecord | undefined> {
    return (await getDb()).get('emails', id);
  }

  async findByIdentityKey(identityKey: string): Promise<EmailRecord | undefined> {
    const matches = await (await getDb()).getAllFromIndex('emails', 'by-identity', identityKey);
    return matches[0];
  }

  async list(): Promise<EmailRecord[]> {
    const all = await (await getDb()).getAll('emails');
    return all.sort((a, b) => latestTime(b).localeCompare(latestTime(a)));
  }

  async listByStatus(status: EmailStatusValue): Promise<EmailRecord[]> {
    return (await getDb()).getAllFromIndex('emails', 'by-status', status);
  }

  async listProcessing(): Promise<EmailRecord[]> {
    return this.listByStatus('processing');
  }

  async save(record: EmailRecord): Promise<EmailRecord> {
    const parsed = EmailRecordSchema.parse(record);
    await (await getDb()).put('emails', parsed);
    return parsed;
  }

  async delete(id: string): Promise<void> {
    await (await getDb()).delete('emails', id);
  }

  async deleteMany(ids: string[]): Promise<void> {
    const db = await getDb();
    const tx = db.transaction('emails', 'readwrite');
    await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
  }

  async deleteAll(): Promise<void> {
    await (await getDb()).clear('emails');
  }

  async count(): Promise<number> {
    return (await getDb()).count('emails');
  }
}

function latestTime(record: EmailRecord): string {
  return record.receivedAt ?? record.sentAt ?? record.createdAt;
}

export class RulesRepository {
  async get(id: string): Promise<MonitoringRule | undefined> {
    return (await getDb()).get('rules', id);
  }

  async list(): Promise<MonitoringRule[]> {
    const all = await (await getDb()).getAll('rules');
    return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async save(rule: MonitoringRule): Promise<MonitoringRule> {
    const parsed = MonitoringRuleSchema.parse(rule);
    await (await getDb()).put('rules', parsed);
    return parsed;
  }

  async delete(id: string): Promise<void> {
    await (await getDb()).delete('rules', id);
  }

  async clear(): Promise<void> {
    await (await getDb()).clear('rules');
  }
}

export class ProfilesRepository {
  async get(id: string): Promise<ExtractionProfile | undefined> {
    return (await getDb()).get('profiles', id);
  }

  async list(): Promise<ExtractionProfile[]> {
    const all = await (await getDb()).getAll('profiles');
    return all.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async save(profile: ExtractionProfile): Promise<ExtractionProfile> {
    const parsed = ExtractionProfileSchema.parse(profile);
    await (await getDb()).put('profiles', parsed);
    return parsed;
  }

  async delete(id: string): Promise<void> {
    await (await getDb()).delete('profiles', id);
  }

  async clear(): Promise<void> {
    await (await getDb()).clear('profiles');
  }
}

export class RunsRepository {
  async get(id: string): Promise<ExtractionRun | undefined> {
    return (await getDb()).get('extractionRuns', id);
  }

  async listByEmail(emailId: string): Promise<ExtractionRun[]> {
    const runs = await (await getDb()).getAllFromIndex('extractionRuns', 'by-email', emailId);
    return runs.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  async listAll(): Promise<ExtractionRun[]> {
    return (await getDb()).getAll('extractionRuns');
  }

  async delete(id: string): Promise<void> {
    await (await getDb()).delete('extractionRuns', id);
  }

  async save(run: ExtractionRun): Promise<ExtractionRun> {
    const parsed = ExtractionRunSchema.parse(run);
    await (await getDb()).put('extractionRuns', parsed);
    return parsed;
  }

  async deleteByEmail(emailId: string): Promise<void> {
    const db = await getDb();
    const keys = await db.getAllKeysFromIndex('extractionRuns', 'by-email', emailId);
    const tx = db.transaction('extractionRuns', 'readwrite');
    await Promise.all([...keys.map((key) => tx.store.delete(key)), tx.done]);
  }

  async deleteAll(): Promise<void> {
    await (await getDb()).clear('extractionRuns');
  }
}

export class AuditRepository {
  async append(event: AuditEvent): Promise<AuditEvent> {
    const parsed = AuditEventSchema.parse(event);
    await (await getDb()).put('auditEvents', parsed);
    return parsed;
  }

  async listByEmail(emailId: string): Promise<AuditEvent[]> {
    const events = await (await getDb()).getAllFromIndex('auditEvents', 'by-email', emailId);
    return events.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  async listAll(limit = 500): Promise<AuditEvent[]> {
    const events = await (await getDb()).getAll('auditEvents');
    return events.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, limit);
  }

  async deleteByEmail(emailId: string): Promise<void> {
    const db = await getDb();
    const keys = await db.getAllKeysFromIndex('auditEvents', 'by-email', emailId);
    const tx = db.transaction('auditEvents', 'readwrite');
    await Promise.all([...keys.map((key) => tx.store.delete(key)), tx.done]);
  }

  async deleteAll(): Promise<void> {
    await (await getDb()).clear('auditEvents');
  }
}

export class SettingsRepository {
  async get(): Promise<ExtensionSettings> {
    const row = await (await getDb()).get('settings', 'global');
    if (!row) return { ...DEFAULT_SETTINGS };
    return ExtensionSettingsSchema.parse(row.value);
  }

  async save(settings: ExtensionSettings): Promise<ExtensionSettings> {
    const parsed = ExtensionSettingsSchema.parse(settings);
    await (await getDb()).put('settings', { key: 'global', value: parsed });
    return parsed;
  }

  async clear(): Promise<void> {
    await (await getDb()).clear('settings');
  }
}

export class FolderStatesRepository {
  async list(): Promise<FolderState[]> {
    return (await getDb()).getAll('folderStates');
  }

  async get(folderKey: string): Promise<FolderState | undefined> {
    return (await getDb()).get('folderStates', folderKey);
  }

  async save(state: FolderState): Promise<FolderState> {
    const parsed = FolderStateSchema.parse(state);
    await (await getDb()).put('folderStates', parsed);
    return parsed;
  }

  async setEnabled(folderKey: string, enabled: boolean): Promise<FolderState> {
    const existing = await this.get(folderKey);
    return this.save({
      folderKey,
      displayName: existing?.displayName ?? folderKey,
      enabled,
      lastVisitedAt: existing?.lastVisitedAt ?? null,
      lastObservedAt: existing?.lastObservedAt ?? null,
      cursorHint: existing?.cursorHint ?? null,
    });
  }

  async clear(): Promise<void> {
    await (await getDb()).clear('folderStates');
  }
}

/** Estado de autenticação do Microsoft Graph (registro único 'primary'). */
export class GraphAuthRepository {
  async get(): Promise<GraphAuthState | undefined> {
    const row = await (await getDb()).get('graphAuth', 'primary');
    return row ? GraphAuthStateSchema.parse(row) : undefined;
  }

  async save(state: GraphAuthState): Promise<GraphAuthState> {
    const parsed = GraphAuthStateSchema.parse(state);
    await (await getDb()).put('graphAuth', parsed);
    return parsed;
  }

  async clear(): Promise<void> {
    await (await getDb()).delete('graphAuth', 'primary');
  }
}

export type BackupConflictPolicy = 'skip' | 'overwrite';

export class ConfigRepository {
  async export(): Promise<ConfigBackup> {
    const db = await getDb();
    const [rules, profiles, settings, folderStates] = await Promise.all([
      db.getAll('rules'),
      db.getAll('profiles'),
      new SettingsRepository().get(),
      db.getAll('folderStates'),
    ]);
    return {
      kind: 'config',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      rules,
      profiles,
      settings,
      folderStates,
    };
  }

  /** Importação validada antes da escrita e executada em uma única transação. */
  async import(raw: unknown, policy: BackupConflictPolicy): Promise<ConfigBackup> {
    const backup = ConfigBackupSchema.parse(raw);
    if (backup.schemaVersion > SCHEMA_VERSION) {
      throw new Error('Versão do backup é mais recente que a versão suportada pela extensão');
    }

    const db: IDBPDatabase<AppDB> = await getDb();
    const tx = db.transaction(['rules', 'profiles', 'settings', 'folderStates'], 'readwrite');
    const [ruleStore, profileStore, settingsStore, folderStore] = [
      tx.objectStore('rules'),
      tx.objectStore('profiles'),
      tx.objectStore('settings'),
      tx.objectStore('folderStates'),
    ];

    for (const rule of backup.rules) {
      if (policy === 'overwrite') await ruleStore.put(rule);
      else if (!(await ruleStore.getKey(rule.id))) await ruleStore.put(rule);
    }
    for (const profile of backup.profiles) {
      if (policy === 'overwrite') await profileStore.put(profile);
      else if (!(await profileStore.getKey(profile.id))) await profileStore.put(profile);
    }
    for (const folder of backup.folderStates) {
      if (policy === 'overwrite') await folderStore.put(folder);
      else if (!(await folderStore.getKey(folder.folderKey))) await folderStore.put(folder);
    }
    if (policy === 'overwrite') {
      await settingsStore.put({ key: 'global', value: backup.settings });
    } else if (!(await settingsStore.getKey('global'))) {
      await settingsStore.put({ key: 'global', value: backup.settings });
    }

    await tx.done;
    return backup;
  }
}

export interface Repositories {
  emails: EmailsRepository;
  rules: RulesRepository;
  profiles: ProfilesRepository;
  runs: RunsRepository;
  audit: AuditRepository;
  settings: SettingsRepository;
  folders: FolderStatesRepository;
  graphAuth: GraphAuthRepository;
  config: ConfigRepository;
}

export function createRepositories(): Repositories {
  return {
    emails: new EmailsRepository(),
    rules: new RulesRepository(),
    profiles: new ProfilesRepository(),
    runs: new RunsRepository(),
    audit: new AuditRepository(),
    settings: new SettingsRepository(),
    folders: new FolderStatesRepository(),
    graphAuth: new GraphAuthRepository(),
    config: new ConfigRepository(),
  };
}
