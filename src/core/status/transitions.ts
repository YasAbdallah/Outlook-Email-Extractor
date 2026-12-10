import type { EmailStatus } from '@/shared/types';

const ALLOWED: Record<EmailStatus, readonly EmailStatus[]> = {
  pending: ['processing', 'ignored', 'error'],
  processing: ['pending', 'completed', 'error'],
  completed: ['processing', 'error'],
  error: ['pending', 'processing', 'ignored'],
  ignored: ['pending', 'processing'],
};

export function canTransition(from: EmailStatus, to: EmailStatus): boolean {
  return from === to || ALLOWED[from].includes(to);
}

export function assertTransition(from: EmailStatus, to: EmailStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Transição de status inválida: ${from} -> ${to}`);
  }
}
