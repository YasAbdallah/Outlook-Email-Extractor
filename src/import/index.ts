import type { ConfigRepository, BackupConflictPolicy } from '@/persistence/repositories';
import type { ConfigBackup } from '@/shared/types';

/** Valida o arquivo antes de qualquer escrita; conflitos seguem a política escolhida. */
export async function importConfigFile(
  config: ConfigRepository,
  text: string,
  policy: BackupConflictPolicy = 'skip',
): Promise<ConfigBackup> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch {
    throw new Error('Arquivo de backup inválido: JSON não pôde ser lido');
  }
  return config.import(parsed, policy);
}

export function serializeConfigBackup(backup: ConfigBackup): string {
  return JSON.stringify(backup, null, 2);
}
