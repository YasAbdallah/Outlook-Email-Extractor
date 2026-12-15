import { describe, expect, it } from 'vitest';
import { ArrivalState } from '@/content/arrival-state';
import { emailStatusFor, lifecycleMayCreate } from '@/content/arrival-lifecycle';

describe('mapeamento ciclo de vida da chegada → EmailStatus persistido (ETAPA 6)', () => {
  it('DETECTED/QUEUED/RETRY_PENDING → pending (identificada não é extraída)', () => {
    expect(emailStatusFor(ArrivalState.DETECTED)).toBe('pending');
    expect(emailStatusFor(ArrivalState.QUEUED)).toBe('pending');
    expect(emailStatusFor(ArrivalState.RETRY_PENDING)).toBe('pending');
  });

  it('PROCESSING → processing (recuperável pelo RecoverInterrupted)', () => {
    expect(emailStatusFor(ArrivalState.PROCESSING)).toBe('processing');
  });

  it('COMPLETED → completed (conclusão corresponde à extração)', () => {
    expect(emailStatusFor(ArrivalState.COMPLETED)).toBe('completed');
  });

  it('FAILED → error (falha permanece registrada)', () => {
    expect(emailStatusFor(ArrivalState.FAILED)).toBe('error');
  });

  it('IGNORED → ignored', () => {
    expect(emailStatusFor(ArrivalState.IGNORED)).toBe('ignored');
  });
});

describe('lifecycleMayCreate (registro vazio "Concluído" NÃO pode ser fabricado)', () => {
  it('somente PROCESSING cria registro (marcador de recuperação)', () => {
    expect(lifecycleMayCreate('processing')).toBe(true);
  });

  it('queued/completed/failed/ignored são update-only: registro pertence ao pipeline de candidatos', () => {
    expect(lifecycleMayCreate('queued')).toBe(false);
    expect(lifecycleMayCreate('completed')).toBe(false);
    expect(lifecycleMayCreate('failed')).toBe(false);
    expect(lifecycleMayCreate('ignored')).toBe(false);
  });
});
