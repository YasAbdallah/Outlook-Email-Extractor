import type { ChamadoFustRecord } from '@/controle-fust/types';

/**
 * Erros tipados do Controle FUST — mesmo padrão de `src/persistence/errors.ts`
 * (subclasses de Error com `name` próprio, dados de contexto readonly).
 */

/** Índice único `by-numero` rejeitou um numeroChamadoVivo já existente. */
export class NumeroDuplicadoError extends Error {
  constructor(
    readonly numeroChamadoVivo: string,
    readonly existente: ChamadoFustRecord | null = null,
  ) {
    super(`Chamado já existe para o número ${numeroChamadoVivo}.`);
    this.name = 'NumeroDuplicadoError';
  }
}

/** Controle já está vinculado a um chamado diferente daquele da operação. */
export class ControleJaVinculadoError extends Error {
  constructor(
    readonly controleId: string,
    readonly chamadoIdAtual: string,
  ) {
    super(`Controle ${controleId} já está vinculado ao chamado ${chamadoIdAtual}.`);
    this.name = 'ControleJaVinculadoError';
  }
}

export class ControleNaoEncontradoError extends Error {
  constructor(readonly controleId: string) {
    super(`Controle FUST ${controleId} não encontrado.`);
    this.name = 'ControleNaoEncontradoError';
  }
}

export class ChamadoNaoEncontradoError extends Error {
  constructor(readonly numeroChamadoVivo: string) {
    super(`Chamado ${numeroChamadoVivo} não encontrado.`);
    this.name = 'ChamadoNaoEncontradoError';
  }
}

/**
 * Detecta violação de índice único do IndexedDB. Duck typing por `name` porque o
 * `ConstraintError` pode vir de implementações (fake-indexeddb incluída) cuja classe
 * `DOMException` não é a global — `instanceof` não é confiável aqui.
 */
export function isConstraintError(error: unknown): boolean {
  return (
    typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'ConstraintError'
  );
}
