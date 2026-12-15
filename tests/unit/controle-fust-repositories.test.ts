import { describe, expect, it } from 'vitest';
import { openDB, type IDBPDatabase } from 'idb';
import { applyMigration } from '@/persistence/migrations';
import { DB_NAME, DB_VERSION, getDb, type AppDB } from '@/persistence/db';
import {
  ChamadoNaoEncontradoError,
  ControleJaVinculadoError,
  ControleNaoEncontradoError,
  NumeroDuplicadoError,
} from '@/controle-fust/errors';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { ControleFustRepository } from '@/controle-fust/repository-controle';
import type {
  ChamadoFustRecord,
  ControleFustRecord,
  HistoricoStatusChamadoRecord,
} from '@/controle-fust/types';
import { makeEmail } from '../helpers';

function makeControle(overrides: Partial<ControleFustRecord> = {}): ControleFustRecord {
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
  };
}

function makeChamado(overrides: Partial<ChamadoFustRecord> = {}): ChamadoFustRecord {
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
  };
}

function makeHistorico(overrides: Partial<HistoricoStatusChamadoRecord> = {}): HistoricoStatusChamadoRecord {
  const agora = new Date().toISOString();
  return {
    id: 'historico-1',
    chamadoId: 'chamado-1',
    statusAnterior: null,
    statusNovo: 'PENDENTE AGENDAMENTO',
    observacao: null,
    createdAt: agora,
    ...overrides,
  };
}

async function capturarErro(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('esperava rejeição, mas a promise resolveu');
    },
    (error: unknown) => error,
  );
}

/** Banco que falha no 3º passo da transação (put do vínculo em controlesFust) para provar o rollback real. */
function dbComFalhaNoVinculo(db: IDBPDatabase<AppDB>): IDBPDatabase<AppDB> {
  const falha = new Error('falha simulada no vínculo do controle');
  return {
    transaction: (storeNames: never, mode: never) => {
      const tx = db.transaction(storeNames, mode);
      const objectStoreOriginal = tx.objectStore.bind(tx);
      const txProxy = {
        done: tx.done,
        objectStore: (name: string) => {
          const store = objectStoreOriginal(name as never);
          if (name !== 'controlesFust') return store;
          return {
            get: (id: string) => store.get(id as never),
            put: () => {
              tx.abort();
              return Promise.reject(falha);
            },
          };
        },
      };
      return txProxy as never;
    },
  } as unknown as IDBPDatabase<AppDB>;
}

async function gravarControle(overrides: Partial<ControleFustRecord> = {}): Promise<ControleFustRecord> {
  const db = await getDb();
  const controle = makeControle(overrides);
  await db.put('controlesFust', controle);
  return controle;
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

  it('índice único rejeita controle duplicado para o mesmo e-mail com ConstraintError', async () => {
    const db = await getDb();
    await db.put('controlesFust', makeControle());
    const duplicado = makeControle({ id: 'controle-2' });
    const erro = await capturarErro(db.put('controlesFust', duplicado));
    expect((erro as { name?: string }).name).toBe('ConstraintError');
  });

  it('índice único rejeita chamado com numeroChamadoVivo duplicado com ConstraintError', async () => {
    const db = await getDb();
    await db.put('chamadosFust', makeChamado());
    const duplicado = makeChamado({ id: 'chamado-2' });
    const erro = await capturarErro(db.put('chamadosFust', duplicado));
    expect((erro as { name?: string }).name).toBe('ConstraintError');
  });

  it('grava e consulta histórico por chamado', async () => {
    const db = await getDb();
    await db.put('historicoStatusChamado', makeHistorico());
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
    const email = makeEmail();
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

describe('ControleFustRepository', () => {
  it('abrirPorEmail cria somente o controle na 1ª vez, sem chamado (created: true)', async () => {
    const repo = new ControleFustRepository();
    const email = makeEmail();

    const { controle, created } = await repo.abrirPorEmail(email);

    expect(created).toBe(true);
    expect(controle.emailId).toBe(email.id);
    expect(controle.emailIdentityKey).toBe(email.identityKey);
    expect(controle.chamadoId).toBeNull();
    expect(controle.statusCodigo).toBe('PENDENTE PREENCHIMENTO');

    const db = await getDb();
    expect(await db.count('controlesFust')).toBe(1);
    expect(await db.count('chamadosFust')).toBe(0);
  });

  it('abrirPorEmail é idempotente: 2ª chamada devolve o MESMO controle (created: false)', async () => {
    const repo = new ControleFustRepository();
    const email = makeEmail();

    const primeira = await repo.abrirPorEmail(email);
    const segunda = await repo.abrirPorEmail(email);

    expect(segunda.created).toBe(false);
    expect(segunda.controle.id).toBe(primeira.controle.id);
    expect(await (await getDb()).count('controlesFust')).toBe(1);
  });

  it('abrirPorEmail é idempotente pela identityKey, mesmo com e-mails de id diferente (dedup/reconexão)', async () => {
    const repo = new ControleFustRepository();

    const primeira = await repo.abrirPorEmail(makeEmail());
    const segunda = await repo.abrirPorEmail(makeEmail({ id: 'email-outro' }));

    expect(segunda.created).toBe(false);
    expect(segunda.controle.id).toBe(primeira.controle.id);
    // O registro existente NÃO é sobrescrito: emailId original preservado.
    expect(segunda.controle.emailId).toBe(primeira.controle.emailId);
    expect(await (await getDb()).count('controlesFust')).toBe(1);
  });

  it('get devolve o controle por id ou null', async () => {
    const controle = await gravarControle();
    const repo = new ControleFustRepository();

    expect(await repo.get(controle.id)).toEqual(controle);
    expect(await repo.get('inexistente')).toBeNull();
  });

  it('getPorEmail encontra o controle por identityKey e por emailId', async () => {
    const controle = await gravarControle();
    const repo = new ControleFustRepository();

    expect(await repo.getPorEmail(controle.emailIdentityKey)).toEqual(controle);
    expect(await repo.getPorEmail(controle.emailId)).toEqual(controle);
    expect(await repo.getPorEmail('msg:desconhecida')).toBeNull();
  });

  it('listarPorEmails devolve um Map com 1 busca por lote (sem N+1)', async () => {
    const a = await gravarControle();
    const b = await gravarControle({ id: 'controle-2', emailId: 'email-2', emailIdentityKey: 'msg:msg-0002' });
    const repo = new ControleFustRepository();

    const mapa = await repo.listarPorEmails([a.emailId, b.emailId, 'email-fantasma']);

    expect(mapa.size).toBe(2);
    expect(mapa.get(a.emailId)).toEqual(a);
    expect(mapa.get(b.emailId)).toEqual(b);
    expect(mapa.has('email-fantasma')).toBe(false);
  });

  it('atualizarStatus muda statusCodigo manualmente e persiste', async () => {
    const controle = await gravarControle();
    const repo = new ControleFustRepository();

    const atualizado = await repo.atualizarStatus(controle.id, 'EM ANDAMENTO');

    expect(atualizado?.id).toBe(controle.id);
    expect(atualizado?.statusCodigo).toBe('EM ANDAMENTO');
    const noBanco = await (await getDb()).get('controlesFust', controle.id);
    expect(noBanco?.statusCodigo).toBe('EM ANDAMENTO');
  });

  it('atualizarStatus em controle inexistente devolve null e não grava nada', async () => {
    const repo = new ControleFustRepository();

    await expect(repo.atualizarStatus('inexistente', 'EM ANDAMENTO')).resolves.toBeNull();
    expect(await (await getDb()).count('controlesFust')).toBe(0);
  });
});

describe('ChamadosFustRepository — criarEVincular', () => {
  it('cria chamado + histórico inicial + vínculo em uma transação', async () => {
    const controle = await gravarControle();
    const repo = new ChamadosFustRepository();

    const chamado = await repo.criarEVincular({
      controleId: controle.id,
      numeroChamadoVivo: 'INC-12345',
      escopo: 'Falha na conexão',
    });

    expect(chamado.numeroChamadoVivo).toBe('INC-12345');
    expect(chamado.statusCodigo).toBe('PENDENTE AGENDAMENTO');

    const db = await getDb();
    const controleVinculado = await db.get('controlesFust', controle.id);
    expect(controleVinculado?.chamadoId).toBe(chamado.id);

    const historico = await db.getAllFromIndex('historicoStatusChamado', 'by-chamado', chamado.id);
    expect(historico).toHaveLength(1);
    expect(historico[0]).toMatchObject({
      chamadoId: chamado.id,
      statusAnterior: null,
      statusNovo: 'PENDENTE AGENDAMENTO',
    });
  });

  it('INEP "00012345" é armazenado intacto como texto de 8 caracteres (zeros à esquerda)', async () => {
    const controle = await gravarControle();
    const repo = new ChamadosFustRepository();

    const chamado = await repo.criarEVincular({
      controleId: controle.id,
      numeroChamadoVivo: 'INC-00001',
      inep: '00012345',
    });

    expect(chamado.inep).toBe('00012345');
    expect(typeof chamado.inep).toBe('string');
    const noBanco = await (await getDb()).get('chamadosFust', chamado.id);
    expect(noBanco?.inep).toBe('00012345');
  });

  it('falha no 3º passo (vínculo) aborta a transação: nada persistido', async () => {
    const controle = await gravarControle();
    const db = await getDb();
    const repo = new ChamadosFustRepository(async () => dbComFalhaNoVinculo(db));

    await expect(
      repo.criarEVincular({ controleId: controle.id, numeroChamadoVivo: 'INC-12345' }),
    ).rejects.toThrow('falha simulada no vínculo do controle');

    expect(await db.count('chamadosFust')).toBe(0);
    expect(await db.count('historicoStatusChamado')).toBe(0);
    expect((await db.get('controlesFust', controle.id))?.chamadoId).toBeNull();
  });

  it('número duplicado → NumeroDuplicadoError e nada é gravado ou vinculado', async () => {
    const controle1 = await gravarControle();
    const repo = new ChamadosFustRepository();
    await repo.criarEVincular({ controleId: controle1.id, numeroChamadoVivo: 'INC-12345' });

    const controle2 = await gravarControle({
      id: 'controle-2',
      emailId: 'email-2',
      emailIdentityKey: 'msg:msg-0002',
    });

    const erro = await capturarErro(
      repo.criarEVincular({ controleId: controle2.id, numeroChamadoVivo: 'INC-12345' }),
    );

    expect(erro).toBeInstanceOf(NumeroDuplicadoError);
    expect((erro as NumeroDuplicadoError).numeroChamadoVivo).toBe('INC-12345');

    const db = await getDb();
    expect(await db.count('chamadosFust')).toBe(1);
    expect((await db.get('controlesFust', controle2.id))?.chamadoId).toBeNull();
  });

  it('controle inexistente → ControleNaoEncontradoError, nada persistido', async () => {
    const repo = new ChamadosFustRepository();

    await expect(
      repo.criarEVincular({ controleId: 'inexistente', numeroChamadoVivo: 'INC-99999' }),
    ).rejects.toBeInstanceOf(ControleNaoEncontradoError);

    const db = await getDb();
    expect(await db.count('chamadosFust')).toBe(0);
    expect(await db.count('historicoStatusChamado')).toBe(0);
  });

  it('controle já vinculado a outro chamado → ControleJaVinculadoError', async () => {
    const controle = await gravarControle({ chamadoId: 'chamado-1' });
    await (await getDb()).put('chamadosFust', makeChamado({ id: 'chamado-1' }));
    const repo = new ChamadosFustRepository();

    await expect(
      repo.criarEVincular({ controleId: controle.id, numeroChamadoVivo: 'INC-77777' }),
    ).rejects.toBeInstanceOf(ControleJaVinculadoError);
    expect(await (await getDb()).count('chamadosFust')).toBe(1);
  });
});

describe('ChamadosFustRepository — associarExistente', () => {
  it('vincula chamado existente ao controle', async () => {
    const controle = await gravarControle();
    const chamado = makeChamado();
    await (await getDb()).put('chamadosFust', chamado);
    const repo = new ChamadosFustRepository();

    const vinculado = await repo.associarExistente(controle.id, chamado.numeroChamadoVivo);

    expect(vinculado.id).toBe(chamado.id);
    const noBanco = await (await getDb()).get('controlesFust', controle.id);
    expect(noBanco?.chamadoId).toBe(chamado.id);
  });

  it('é idempotente quando o controle já aponta para o mesmo chamado', async () => {
    const controle = await gravarControle({ chamadoId: 'chamado-1' });
    const chamado = makeChamado();
    await (await getDb()).put('chamadosFust', chamado);
    const repo = new ChamadosFustRepository();

    await expect(repo.associarExistente(controle.id, chamado.numeroChamadoVivo)).resolves.toMatchObject({
      id: 'chamado-1',
    });
  });

  it('controle já vinculado a OUTRO chamado → ControleJaVinculadoError e vínculo inalterado', async () => {
    const controle = await gravarControle({ chamadoId: 'chamado-1' });
    const db = await getDb();
    await db.put('chamadosFust', makeChamado({ id: 'chamado-1' }));
    await db.put('chamadosFust', makeChamado({ id: 'chamado-2', numeroChamadoVivo: 'INC-99999' }));
    const repo = new ChamadosFustRepository();

    await expect(repo.associarExistente(controle.id, 'INC-99999')).rejects.toBeInstanceOf(
      ControleJaVinculadoError,
    );
    expect((await db.get('controlesFust', controle.id))?.chamadoId).toBe('chamado-1');
  });

  it('chamado inexistente → ChamadoNaoEncontradoError', async () => {
    const controle = await gravarControle();
    const repo = new ChamadosFustRepository();

    await expect(repo.associarExistente(controle.id, 'INC-00000')).rejects.toBeInstanceOf(
      ChamadoNaoEncontradoError,
    );
  });

  it('controle inexistente → ControleNaoEncontradoError', async () => {
    await (await getDb()).put('chamadosFust', makeChamado());
    const repo = new ChamadosFustRepository();

    await expect(repo.associarExistente('inexistente', 'INC-12345')).rejects.toBeInstanceOf(
      ControleNaoEncontradoError,
    );
  });
});

describe('ChamadosFustRepository — buscarPorNumero, get, listarHistorico', () => {
  it('buscarPorNumero encontra pelo índice único ou devolve null', async () => {
    const chamado = makeChamado();
    await (await getDb()).put('chamadosFust', chamado);
    const repo = new ChamadosFustRepository();

    expect(await repo.buscarPorNumero('INC-12345')).toEqual(chamado);
    expect(await repo.buscarPorNumero('INC-00000')).toBeNull();
  });

  it('get devolve pelo id ou null', async () => {
    const chamado = makeChamado();
    await (await getDb()).put('chamadosFust', chamado);
    const repo = new ChamadosFustRepository();

    expect(await repo.get('chamado-1')).toEqual(chamado);
    expect(await repo.get('outro')).toBeNull();
  });

  it('listarHistorico devolve o histórico ordenado por createdAt ou vazio', async () => {
    const db = await getDb();
    await db.put('historicoStatusChamado', makeHistorico({ createdAt: '2026-01-02T00:00:00.000Z' }));
    await db.put(
      'historicoStatusChamado',
      makeHistorico({ id: 'historico-2', statusAnterior: 'PENDENTE AGENDAMENTO', statusNovo: 'AGENDADO', createdAt: '2026-01-03T00:00:00.000Z' }),
    );
    await db.put(
      'historicoStatusChamado',
      makeHistorico({ id: 'historico-3', chamadoId: 'chamado-outro' }),
    );
    const repo = new ChamadosFustRepository();

    const historico = await repo.listarHistorico('chamado-1');
    expect(historico.map((registro) => registro.id)).toEqual(['historico-1', 'historico-2']);
    expect(await repo.listarHistorico('chamado-fantasma')).toEqual([]);
  });
});
