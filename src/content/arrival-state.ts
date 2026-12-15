/**
 * Ciclo de vida EXPLÍCITO do processamento de uma chegada (por identidade).
 * Detecção e extração passam a ser independentes: uma mensagem IDENTIFICADA
 * não é considerada extraída (AUDIT.md P7 — plano ETAPA 0).
 *
 * Transições válidas:
 *   detected      → queued | ignored
 *   queued        → processing | ignored
 *   processing    → completed | failed | retry_pending
 *   retry_pending → queued | ignored | failed
 *   failed        → queued | retry_pending | ignored
 *   completed, ignored — terminais.
 */
export const ArrivalState = {
  DETECTED: 'detected',
  QUEUED: 'queued',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  RETRY_PENDING: 'retry_pending',
  IGNORED: 'ignored',
} as const;

export type ArrivalStateValue = (typeof ArrivalState)[keyof typeof ArrivalState];

/** Teto de tentativas por identidade: recusa reprocessamento infinito. */
export const ARRIVAL_MAX_ATTEMPTS = 3;

const VALID: Record<ArrivalStateValue, readonly ArrivalStateValue[]> = {
  detected: [ArrivalState.QUEUED, ArrivalState.IGNORED],
  queued: [ArrivalState.PROCESSING, ArrivalState.IGNORED],
  processing: [ArrivalState.COMPLETED, ArrivalState.FAILED, ArrivalState.RETRY_PENDING],
  retry_pending: [ArrivalState.QUEUED, ArrivalState.IGNORED, ArrivalState.FAILED],
  failed: [ArrivalState.QUEUED, ArrivalState.IGNORED, ArrivalState.RETRY_PENDING],
  completed: [],
  ignored: [],
};

export function canTransition(from: ArrivalStateValue, to: ArrivalStateValue): boolean {
  return VALID[from].includes(to);
}

export function transition(from: ArrivalStateValue, to: ArrivalStateValue): ArrivalStateValue {
  if (!canTransition(from, to)) {
    throw new Error(`transição inválida de estado de chegada: ${from} → ${to}`);
  }
  return to;
}

export function isTerminal(state: ArrivalStateValue): boolean {
  return VALID[state].length === 0;
}

/** A fila recusa reprocessamento após o teto de tentativas. */
export function canEnqueue(state: ArrivalStateValue, attempts: number): boolean {
  if (state !== ArrivalState.RETRY_PENDING && state !== ArrivalState.FAILED) return true;
  return attempts < ARRIVAL_MAX_ATTEMPTS;
}
