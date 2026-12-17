import { ArrivalState, type ArrivalStateValue } from '@/content/arrival-state';

/** Status persistido no registro de e-mail (EmailStatusSchema). */
export type EmailStatusValue = 'pending' | 'processing' | 'completed' | 'error' | 'ignored';

/**
 * Mapeamento do ciclo de vida da chegada (ETAPA 6) para o status persistido:
 * DETECTED/QUEUED/RETRY_PENDING → `pending` (identificada NÃO é extraída);
 * PROCESSING → `processing` (recuperável pelo RecoverInterrupted);
 * COMPLETED → `completed` (conclusão = extração efetiva);
 * FAILED → `error` (falha permanece registrada); IGNORED → `ignored`.
 */
export function emailStatusFor(state: ArrivalStateValue): EmailStatusValue {
  switch (state) {
    case ArrivalState.DETECTED:
    case ArrivalState.QUEUED:
    case ArrivalState.RETRY_PENDING:
      return 'pending';
    case ArrivalState.PROCESSING:
      return 'processing';
    case ArrivalState.COMPLETED:
      return 'completed';
    case ArrivalState.FAILED:
      return 'error';
    case ArrivalState.IGNORED:
      return 'ignored';
  }
}

/** Estados que o ARRIVAL_STATE pode REPORTAR (payload do schema). */
export type ReportedArrivalState =
  | 'queued'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'ignored'
  | 'retry_pending';

/**
 * Criação de registro de ciclo de vida: SOMENTE `processing` cria (marcador
 * de recuperação). Os demais estados são update-only: o registro de extração
 * pertence ao pipeline de candidatos (regra + perfis) — fabricar registro
 * vazio marcado "Concluído" escondia falha de regra/perfil (registro sem
 * corpo e sem campos, exatamente o bug reportado).
 */
export function lifecycleMayCreate(state: ReportedArrivalState): boolean {
  return state === 'processing';
}
