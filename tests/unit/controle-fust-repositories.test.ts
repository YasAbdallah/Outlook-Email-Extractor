import { describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import { applyMigration } from '@/persistence/migrations';
import { AppDB, DB_NAME, DB_VERSION, getDb } from '@/persistence/db';
import { makeEmail } from '../helpers';

function makeControle(overrides: Record<string, unknown> = {}) {
  const agora = new Date().toISOString();
  return {
    id: 'controle-1',
    emailId: 'email-1',
    emailIdentityKey: 'msg:msg-0001',
    chamadoId: null,
    statusCodigo: 'PENDENTE PREENCHIMENTO',
    createdAt: agora,
    updatedAt: agora,
    ...overrides,
  } as AppDB['controlesFust']['value'];
}

function makeChamado(overrides: Record<string, unknown> = {}) {
  const agora = new Date().toISOString();
  return {
    id: 'chamado-1',
    numeroChamadoVivo: 'INC-12345',
    inep: '00012345',
    escola: null,
    uf: null,
    municipio: null,
    dataVivo: null,
    escopo: null,
    statusCodigo: 'PENDENTE AGENDAMENTO',
    createdAt: agora,
    updatedAt: agora,
    ...overrides,
  } as AppDB['chamadosFust']['value'];
}

describe('migration v3 — stores do Controle FUST', () => {
  it('cria os 3 stores com os índices esperados', async () => {
    const db = await getDb();

    expect(db.objectStoreNames).toContain('controlesFust');
    expect(db.objectStoreNames).toContain('chamadosFust');
    expect(db.objectStoreNames).toContain('historicoStatusChamado');

    const tx = db.transaction(['controlesFust', 'chamadosFust', 'historicoStatusChamado']);

    const controleStore = tx.objectStore('controlesFust');
    expect(controleStore.index('by-identity').keyPath).toBe('emailIdentityKey');
    expect(controleStore.index('by-status').keyPath).toBe('statusCodigo');

    const chamadoStore = tx.objectStore('chamadosFust');
    expect(chamadoStore.index('by-numero').keyPath).toBe('numeroChamadoVivo');
    expect(chamadoStore.index('by-inep').keyPath).toBe('inep');

    const historicoStore = tx.objectStore('historicoStatusChamado');
    expect(historicoStore.index('by-chamado').keyPath).toBe('chamadoId');
  });

  it('índices by-identity e by-numero são únicos', async () => {
    const db = await getDb();
    const tx = db.transaction(['controlesFust', 'chamadosFust']);
    expect(tx.objectStore('controlesFust').index('by-identity').unique).toBe(true);
    expect(tx.objectStore('chamadosFust').index('by-numero').unique).toBe(true);
    expect(tx.objectStore('controlesFust').index('by-status').unique).toBe(false);
    expect(tx.objectStore('chamadosFust').index('by-inep').unique).toBe(false);
  });

  it('índice único rejeita controle duplicado para o mesmo e-mail', async () => {
    const db = await getDb();
    await db.put('controlesFust', makeControle());
    const duplicado = makeControle({ id: 'controle-2' });
    await expect(db.put('controlesFust', duplicado)).rejects.toThrow();
  });

  it('índice único rejeita chamado com numeroChamadoVivo duplicado', async () => {
    const db = await getDb();
    await db.put('chamadosFust', makeChamado());
    const duplicado = makeChamado({ id: 'chamado-2' });
    await expect(db.put('chamadosFust', duplicado)).rejects.toThrow();
  });

  it('grava e consulta histórico por chamado', async () => {
    const db = await getDb();
    const agora = new Date().toISOString();
    const historico = {
      id: 'historico-1',
      chamadoId: 'chamado-1',
      statusAnterior: null,
      statusNovo: 'PENDENTE AGENDAMENTO',
      observacao: null,
      createdAt: agora,
    } as AppDB['historicoStatusChamado']['value'];
    await db.put('historicoStatusChamado', historico);
    const lista = await db.getAllFromIndex('historicoStatusChamado', 'by-chamado', 'chamado-1');
    expect(lista).toHaveLength(1);
  });

  it('dados v1/v2 sobrevivem à migration v3', async () => {
    const v2 = await openDB<AppDB>(DB_NAME, 2, {
      upgrade(database, oldVersion) {
        for (let version = oldVersion + 1; version <= 2; version += 1) {
          applyMigration(version, database);
        }
      },
    });
    const email = makeEmail({ identityKey: 'msg:msg-0001' });
    await v2.put('emails', email);
    v2.close();

    const db = await getDb();
    expect(DB_VERSION).toBe(3);
    expect(db.objectStoreNames).toContain('controlesFust');
    expect(db.objectStoreNames).toContain('chamadosFust');
    expect(db.objectStoreNames).toContain('historicoStatusChamado');
    expect(await db.get('emails', email.id)).toEqual(email);
  });
});
