import { isQuotaError } from '@/persistence/db';
import { describeError } from '@/shared/types';

export class StorageError extends Error {
  constructor(
    message: string,
    readonly quotaExceeded: boolean,
  ) {
    super(message);
    this.name = 'StorageError';
  }
}

export function toStorageError(error: unknown): StorageError {
  const quotaExceeded = isQuotaError(error);
  return new StorageError(
    quotaExceeded
      ? 'Armazenamento local cheio. Nenhum registro foi removido automaticamente; exporte ou exclua manualmente.'
      : describeError(error),
    quotaExceeded,
  );
}
