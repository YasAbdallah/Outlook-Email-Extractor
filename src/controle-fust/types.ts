/**
 * Domínio do Controle FUST (Spec v2 — docs/formulario_controle).
 * Constantes de status em módulo próprio: prontas para ajuste sem tocar componentes (Spec §8).
 */

export const CONTROLE_FUST_STATUSES = [
  'PENDENTE PREENCHIMENTO',
  'EM ANDAMENTO',
  'CONCLUIDO',
  'CANCELADO',
] as const;
export type ControleFustStatus = (typeof CONTROLE_FUST_STATUSES)[number];
export const CONTROLE_FUST_STATUS_DEFAULT: ControleFustStatus = 'PENDENTE PREENCHIMENTO';

/** Domínio de status de chamado: espelha o schema documentado (referência, não SQL). */
export const CHAMADO_FUST_STATUSES = [
  'AGENDADO',
  'CONCLUIDO',
  'IMPRODUTIVA CLIENTE',
  'IMPRODUTIVA EQUIPAMENTO',
  'NORMALIZADO',
  'PENDENTE AGENDAMENTO',
] as const;
export type ChamadoFustStatus = (typeof CHAMADO_FUST_STATUSES)[number];
export const CHAMADO_FUST_STATUS_DEFAULT: ChamadoFustStatus = 'PENDENTE AGENDAMENTO';

/** Leitura sobre o EmailRecord original — o e-mail nunca é modificado (Spec §12). */
export interface ControleFustRecord {
  id: string; // createId() existente
  emailId: string; // EmailRecord.id
  /** EmailRecord.identityKey — referência persistente ao e-mail original. */
  emailIdentityKey: string;
  /** null até associação explícita (Spec §4) — abrir e-mail nunca cria chamado. */
  chamadoId: string | null;
  /** Manual, nunca inferido do status do e-mail ou do chamado (Spec §2.5). */
  statusCodigo: ControleFustStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ChamadoFustRecord {
  id: string;
  /** Único — índice `by-numero` com unique: true. */
  numeroChamadoVivo: string;
  /** Texto de 8 caracteres preservando zeros à esquerda ("00012345"), nunca número (Spec §6.1). */
  inep: string | null;
  escola: string | null;
  uf: string | null;
  municipio: string | null;
  /** ISO string. */
  dataVivo: string | null;
  /** Descrição inicial: falha extraída do e-mail. */
  escopo: string | null;
  statusCodigo: ChamadoFustStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HistoricoStatusChamadoRecord {
  id: string;
  chamadoId: string;
  statusAnterior: ChamadoFustStatus | null;
  statusNovo: ChamadoFustStatus;
  observacao: string | null;
  createdAt: string;
}
