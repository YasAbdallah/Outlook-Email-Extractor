import { AuditService } from '@/audit/audit-service';
import type { Repositories } from '@/persistence/repositories';
import { createCorrelationId } from '@/shared/utils/id';

/** Exclusão manual: nunca altera mensagens na conta Outlook. */
export class DeleteEmailsUseCase {
  constructor(
    private readonly repos: Repositories,
    private readonly audit: AuditService,
  ) {}

  async execute(ids: string[], correlationId = createCorrelationId()): Promise<number> {
    const unique = [...new Set(ids)];
    for (const id of unique) {
      await this.repos.runs.deleteByEmail(id);
      await this.repos.audit.deleteByEmail(id);
    }
    await this.repos.emails.deleteMany(unique);
    await this.audit.record({
      entityType: 'email',
      entityId: unique.join(',').slice(0, 100),
      eventType: 'emails-deleted',
      details: { count: unique.length },
      correlationId,
    });
    return unique.length;
  }

  /**
   * Exclui um container de extração (execução) do modal de detalhes.
   * Se o e-mail apontava para ele como última execução, o ponteiro passa
   * para a execução restante mais recente (ou nulo).
   */
  async deleteRun(runId: string, correlationId = createCorrelationId()): Promise<void> {
    const run = await this.repos.runs.get(runId);
    if (!run) return;
    await this.repos.runs.delete(runId);
    const email = await this.repos.emails.get(run.emailId);
    if (email && email.latestRunId === runId) {
      const remaining = await this.repos.runs.listByEmail(run.emailId);
      const now = new Date().toISOString();
      await this.repos.emails.save({
        ...email,
        latestRunId: remaining[0]?.id ?? null,
        updatedAt: now,
      });
    }
    await this.audit.record({
      emailId: run.emailId,
      entityType: 'run',
      entityId: runId,
      eventType: 'run-deleted',
      details: { profileId: run.profileId ?? '' },
      correlationId,
    });
  }

  async deleteAll(correlationId = createCorrelationId()): Promise<void> {
    await this.repos.runs.deleteAll();
    await this.repos.audit.deleteAll();
    await this.repos.emails.deleteAll();
    await this.audit.record({
      entityType: 'email',
      entityId: 'all',
      eventType: 'all-emails-deleted',
      correlationId,
    });
  }

  async deleteAllExtensionData(correlationId = createCorrelationId()): Promise<void> {
    await this.deleteAll(correlationId);
    await this.repos.rules.clear();
    await this.repos.profiles.clear();
    await this.repos.folders.clear();
    await this.repos.settings.clear();
    await this.repos.audit.deleteAll();
    await this.audit.record({
      entityType: 'settings',
      entityId: 'all',
      eventType: 'all-extension-data-deleted',
      correlationId,
    });
  }
}
