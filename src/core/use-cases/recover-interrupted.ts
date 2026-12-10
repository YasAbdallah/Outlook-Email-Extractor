import { AuditService } from '@/audit/audit-service';
import type { ProcessEmailUseCase } from '@/core/use-cases/process-email';
import type { Repositories } from '@/persistence/repositories';
import { createCorrelationId } from '@/shared/utils/id';

/** Reenfileira registros que ficaram em "processando" após reinício do service worker. */
export class RecoverInterruptedUseCase {
  constructor(
    private readonly repos: Repositories,
    private readonly processEmail: ProcessEmailUseCase,
    private readonly audit: AuditService,
  ) {}

  async execute(correlationId = createCorrelationId()): Promise<number> {
    const interrupted = await this.repos.emails.listProcessing();
    let recovered = 0;
    for (const email of interrupted) {
      try {
        await this.processEmail.execute(email.id, correlationId);
        recovered += 1;
      } catch (error) {
        await this.audit.record({
          emailId: email.id,
          entityType: 'email',
          entityId: email.id,
          eventType: 'recovery-failed',
          details: { reason: error instanceof Error ? error.message.slice(0, 300) : 'unknown' },
          correlationId,
        });
      }
    }
    return recovered;
  }
}
