import type { AuditRepository } from '@/persistence/repositories';
import type { AuditEvent } from '@/shared/types';
import { createId } from '@/shared/utils/id';

export interface AuditInput {
  emailId?: string | null;
  entityType: AuditEvent['entityType'];
  entityId: string;
  eventType: string;
  details?: Record<string, unknown>;
  correlationId: string;
}

const SENSITIVE_KEY = /token|password|secret|authorization|cookie|apikey|api_key/i;

/** Sanitização: primitivos curtos, sem corpo/assunto de e-mail e sem segredos. */
export function sanitizeDetails(details: Record<string, unknown> | undefined): AuditEvent['details'] {
  const output: AuditEvent['details'] = {};
  if (!details) return output;
  let count = 0;
  for (const [key, value] of Object.entries(details)) {
    if (SENSITIVE_KEY.test(key) || count >= 20) continue;
    if (value === null || typeof value === 'boolean' || typeof value === 'number') {
      output[key.slice(0, 60)] = value;
      count += 1;
    } else if (typeof value === 'string') {
      output[key.slice(0, 60)] = value.slice(0, 1_000);
      count += 1;
    }
  }
  return output;
}

export class AuditService {
  constructor(private readonly repository: AuditRepository) {}

  async record(input: AuditInput): Promise<AuditEvent> {
    return this.repository.append({
      id: createId(),
      emailId: input.emailId ?? null,
      entityType: input.entityType,
      entityId: input.entityId,
      eventType: input.eventType.slice(0, 120),
      timestamp: new Date().toISOString(),
      details: sanitizeDetails(input.details),
      correlationId: input.correlationId,
    });
  }
}
