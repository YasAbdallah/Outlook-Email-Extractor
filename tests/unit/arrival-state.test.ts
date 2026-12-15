import { describe, expect, it } from 'vitest';
import {
  ARRIVAL_MAX_ATTEMPTS,
  ArrivalState,
  canEnqueue,
  canTransition,
  isTerminal,
  transition,
} from '@/content/arrival-state';

describe('máquina de estados do processamento de chegada (arrival-state)', () => {
  it('ciclo completo: detected → queued → processing → completed', () => {
    expect(canTransition(ArrivalState.DETECTED, ArrivalState.QUEUED)).toBe(true);
    expect(canTransition(ArrivalState.QUEUED, ArrivalState.PROCESSING)).toBe(true);
    expect(canTransition(ArrivalState.PROCESSING, ArrivalState.COMPLETED)).toBe(true);
  });

  it('transição inválida é rejeitada: detected → completed (identificada NÃO é extraída)', () => {
    expect(canTransition(ArrivalState.DETECTED, ArrivalState.COMPLETED)).toBe(false);
    expect(() => transition(ArrivalState.DETECTED, ArrivalState.COMPLETED)).toThrow(/transição inválida/);
  });

  it('falha sai do PROCESSING e volta para a fila via RETRY_PENDING', () => {
    expect(canTransition(ArrivalState.PROCESSING, ArrivalState.FAILED)).toBe(true);
    expect(canTransition(ArrivalState.FAILED, ArrivalState.RETRY_PENDING)).toBe(true);
    expect(canTransition(ArrivalState.RETRY_PENDING, ArrivalState.QUEUED)).toBe(true);
  });

  it('tentativas acima do teto recusam reprocessamento (sem loop silencioso)', () => {
    expect(canEnqueue(ArrivalState.RETRY_PENDING, ARRIVAL_MAX_ATTEMPTS)).toBe(false);
    expect(canEnqueue(ArrivalState.RETRY_PENDING, ARRIVAL_MAX_ATTEMPTS - 1)).toBe(true);
    expect(canEnqueue(ArrivalState.DETECTED, ARRIVAL_MAX_ATTEMPTS)).toBe(true);
  });

  it('COMPLETED e IGNORED são terminais', () => {
    expect(isTerminal(ArrivalState.COMPLETED)).toBe(true);
    expect(isTerminal(ArrivalState.IGNORED)).toBe(true);
    expect(isTerminal(ArrivalState.PROCESSING)).toBe(false);
  });
});
