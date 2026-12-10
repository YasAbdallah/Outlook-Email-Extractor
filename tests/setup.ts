import 'fake-indexeddb/auto';
import { beforeEach } from 'vitest';
import { deleteDatabase } from '@/persistence/db';

beforeEach(async () => {
  await deleteDatabase();
});
