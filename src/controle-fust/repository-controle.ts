import type { IDBPDatabase } from 'idb';
import { getDb, type AppDB } from '@/persistence/db';
import {
  CONTROLE_FUST_STATUS_DEFAULT,
  type ControleFustRecord,
  type ControleFustStatus,
} from '@/controle-fust/types';
import { isConstraintError } from '@/controle-fust/errors';
import type { EmailRecord } from '@/shared/types';
import { createId } from '@/shared/utils/id';

/** Fonte da conexão IndexedDB — injetável para testes que precisam simular falhas. */
export type DbProvider = () => Promise<IDBPDatabase<AppDB>>;

export class ControleFustRepository {
  constructor(private readonly dbProvider: DbProvider = getDb) {}

  /**
   * Idempotente: a guarda é o índice único `by-identity` (Spec §10) — NUNCA
   * "consultar antes de inserir". Em violação (ConstraintError), re-seleciona
   * e devolve o controle existente com `created: false`.
   */
  async abrirPorEmail(email: EmailRecord): Promise<{ controle: ControleFustRecord; created: boolean }> {
    const db = await this.dbProvider();
    const agora = new Date().toISOString();
    const novo: ControleFustRecord = {
      id: createId(),
      emailId: email.id,
      emailIdentityKey: email.identityKey,
      // Abrir e-mail NUNCA cria chamado (Spec §2.1) — vínculo só por criação/associação explícita.
      chamadoId: null,
      statusCodigo: CONTROLE_FUST_STATUS_DEFAULT,
      createdAt: agora,
      updatedAt: agora,
    };

    try {
      await db.put('controlesFust', novo);
      return { controle: novo, created: true };
    } catch (error) {
      if (!isConstraintError(error)) throw error;
      const existente = await this.getPorEmail(email.identityKey);
      if (!existente) throw error;
      return { controle: existente, created: false };
    }
  }

  async get(id: string): Promise<ControleFustRecord | null> {
    const registro = await (await this.dbProvider()).get('controlesFust', id);
    return registro ?? null;
  }

  /**
   * Busca o controle de um e-mail. O índice único indexa `emailIdentityKey` (a
   * identidade estável do e-mail); o parâmetro também aceita o `emailId` direto.
   */
  async getPorEmail(emailId: string): Promise<ControleFustRecord | null> {
    const db = await this.dbProvider();
    const porIdentityKey = await db.getFromIndex('controlesFust', 'by-identity', emailId);
    if (porIdentityKey) return porIdentityKey;
    const todos = await db.getAll('controlesFust');
    return todos.find((controle) => controle.emailId === emailId) ?? null;
  }

  /** Status atual dos controles por e-mail — 1 busca por lote, sem N+1. */
  async listarPorEmails(emailIds: string[]): Promise<Map<string, ControleFustRecord>> {
    const db = await this.dbProvider();
    const alvo = new Set(emailIds);
    const todos = await db.getAll('controlesFust');
    const mapa = new Map<string, ControleFustRecord>();
    for (const controle of todos) {
      if (alvo.has(controle.emailId)) mapa.set(controle.emailId, controle);
    }
    return mapa;
  }

  /** Status do controle é manual, nunca inferido (Spec §2.5). */
  async atualizarStatus(id: string, statusCodigo: ControleFustStatus): Promise<ControleFustRecord | null> {
    const db = await this.dbProvider();
    const tx = db.transaction('controlesFust', 'readwrite');
    try {
      const atual = await tx.store.get(id);
      if (!atual) {
        await tx.done;
        return null;
      }
      const atualizado: ControleFustRecord = { ...atual, statusCodigo, updatedAt: new Date().toISOString() };
      await tx.store.put(atualizado);
      await tx.done;
      return atualizado;
    } catch (error) {
      await tx.done.catch(() => undefined);
      throw error;
    }
  }
}
