import { getDb } from '@/persistence/db';
import {
  CHAMADO_FUST_STATUS_DEFAULT,
  type ChamadoFustRecord,
  type ControleFustRecord,
  type HistoricoStatusChamadoRecord,
} from '@/controle-fust/types';
import {
  ChamadoNaoEncontradoError,
  ControleJaVinculadoError,
  ControleNaoEncontradoError,
  NumeroDuplicadoError,
  isConstraintError,
} from '@/controle-fust/errors';
import type { DbProvider } from '@/controle-fust/repository-controle';
import { createId } from '@/shared/utils/id';

export interface CriarEVincularInput {
  controleId: string;
  numeroChamadoVivo: string;
  /** Texto de 8 caracteres preservando zeros à esquerda ("00012345"), nunca número (Spec §6.1). */
  inep?: string | null;
  escola?: string | null;
  uf?: string | null;
  municipio?: string | null;
  /** ISO string. */
  dataVivo?: string | null;
  /** Descrição inicial: falha extraída do e-mail. */
  escopo?: string | null;
}

/** Stores da transação atômica: chamado + histórico + vínculo do controle (tudo ou nada). */
const STORES_TRANSACAO = ['chamadosFust', 'historicoStatusChamado', 'controlesFust'] as const;

export class ChamadosFustRepository {
  constructor(private readonly dbProvider: DbProvider = getDb) {}

  /** Todos os chamados salvos (exportação/backup — ordem de gravação). */
  async listarTodos(): Promise<ChamadoFustRecord[]> {
    const db = await this.dbProvider();
    return db.getAll('chamadosFust');
  }

  /**
   * Transação ÚNICA sobre [chamadosFust, historicoStatusChamado, controlesFust]:
   * cria o chamado + histórico inicial (statusAnterior null, statusNovo
   * 'PENDENTE AGENDAMENTO') + vincula ao controle. Violação do índice único
   * `by-numero` (número duplicado) aborta tudo e relança `NumeroDuplicadoError`.
   */
  async criarEVincular(input: CriarEVincularInput): Promise<ChamadoFustRecord> {
    const db = await this.dbProvider();
    const agora = new Date().toISOString();
    const chamado: ChamadoFustRecord = {
      id: createId(),
      numeroChamadoVivo: input.numeroChamadoVivo,
      inep: input.inep ?? null,
      escola: input.escola ?? null,
      uf: input.uf ?? null,
      municipio: input.municipio ?? null,
      dataVivo: input.dataVivo ?? null,
      escopo: input.escopo ?? null,
      statusCodigo: CHAMADO_FUST_STATUS_DEFAULT,
      createdAt: agora,
      updatedAt: agora,
    };

    const tx = db.transaction([...STORES_TRANSACAO], 'readwrite');
    try {
      const controle = await tx.objectStore('controlesFust').get(input.controleId);
      if (!controle) throw new ControleNaoEncontradoError(input.controleId);
      if (controle.chamadoId) throw new ControleJaVinculadoError(controle.id, controle.chamadoId);

      // Falha aqui (número duplicado) aborta a transação inteira — nada é persistido.
      await tx.objectStore('chamadosFust').put(chamado);

      const historico: HistoricoStatusChamadoRecord = {
        id: createId(),
        chamadoId: chamado.id,
        statusAnterior: null,
        statusNovo: chamado.statusCodigo,
        observacao: null,
        createdAt: agora,
      };
      await tx.objectStore('historicoStatusChamado').put(historico);

      // Status do controle é manual e não muda aqui (Spec §2.5).
      const vinculado: ControleFustRecord = { ...controle, chamadoId: chamado.id, updatedAt: agora };
      await tx.objectStore('controlesFust').put(vinculado);

      await tx.done;
      return chamado;
    } catch (error) {
      // Consome a rejeição de tx.done (o abort já foi observado) para não virar unhandled rejection.
      await tx.done.catch(() => undefined);
      if (isConstraintError(error)) {
        const existente = await this.buscarPorNumero(input.numeroChamadoVivo);
        throw new NumeroDuplicadoError(input.numeroChamadoVivo, existente);
      }
      throw error;
    }
  }

  /**
   * Transação única: vincula um chamado existente ao controle. Erro tipado se o
   * controle já está vinculado a OUTRO chamado; repetir com o mesmo chamado é
   * idempotente (no-op). Histórico não muda — associação não altera status.
   */
  async associarExistente(controleId: string, numeroChamadoVivo: string): Promise<ChamadoFustRecord> {
    const db = await this.dbProvider();
    const tx = db.transaction([...STORES_TRANSACAO], 'readwrite');
    try {
      const controle = await tx.objectStore('controlesFust').get(controleId);
      if (!controle) throw new ControleNaoEncontradoError(controleId);

      const chamado = await tx.objectStore('chamadosFust').index('by-numero').get(numeroChamadoVivo);
      if (!chamado) throw new ChamadoNaoEncontradoError(numeroChamadoVivo);

      if (controle.chamadoId && controle.chamadoId !== chamado.id) {
        throw new ControleJaVinculadoError(controle.id, controle.chamadoId);
      }

      if (controle.chamadoId !== chamado.id) {
        const vinculado: ControleFustRecord = {
          ...controle,
          chamadoId: chamado.id,
          updatedAt: new Date().toISOString(),
        };
        await tx.objectStore('controlesFust').put(vinculado);
      }

      await tx.done;
      return chamado;
    } catch (error) {
      await tx.done.catch(() => undefined);
      throw error;
    }
  }

  async buscarPorNumero(numero: string): Promise<ChamadoFustRecord | null> {
    const db = await this.dbProvider();
    const chamado = await db.getFromIndex('chamadosFust', 'by-numero', numero);
    return chamado ?? null;
  }

  async get(id: string): Promise<ChamadoFustRecord | null> {
    const registro = await (await this.dbProvider()).get('chamadosFust', id);
    return registro ?? null;
  }

  async listarHistorico(chamadoId: string): Promise<HistoricoStatusChamadoRecord[]> {
    const db = await this.dbProvider();
    const historico = await db.getAllFromIndex('historicoStatusChamado', 'by-chamado', chamadoId);
    return historico.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
}
