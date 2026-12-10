import { AuditService } from '@/audit/audit-service';
import { validateFieldValue } from '@/extraction/validators';
import type { Repositories } from '@/persistence/repositories';
import type { ExtractionFieldDefinition, ExtractionRun } from '@/shared/types';
import { createCorrelationId } from '@/shared/utils/id';
import { safeText } from '@/shared/utils/text';

/** Preserva sempre o valor produzido pelo mecanismo e registra a correção manual. */
export class ReviewFieldsUseCase {
  constructor(
    private readonly repos: Repositories,
    private readonly audit: AuditService,
  ) {}

  async edit(runId: string, fieldKey: string, inputValue: string | null, correlationId = createCorrelationId()): Promise<ExtractionRun> {
    const run = await this.requireRun(runId);
    const field = run.results.find((item) => item.key === fieldKey);
    if (!field) throw new Error('Campo não encontrado nesta execução');

    const value = safeText(inputValue, 2_000);
    const validation = validateFieldValue(await this.definitionFor(run, fieldKey), value);
    const now = new Date().toISOString();
    const updated: ExtractionRun = {
      ...run,
      results: run.results.map((item) =>
        item.key === fieldKey
          ? {
              ...item,
              originalValue: item.originalValue ?? item.value,
              value,
              manuallyEdited: true,
              editedAt: now,
              validationStatus: validation.status,
            }
          : item,
      ),
    };
    const saved = await this.repos.runs.save(updated);
    await this.audit.record({
      emailId: run.emailId,
      entityType: 'run',
      entityId: run.id,
      eventType: 'field-manually-edited',
      details: { fieldKey, method: field.method, length: value?.length ?? 0, validation: validation.status },
      correlationId,
    });
    await this.maybeCompleteAfterReview(run.emailId, correlationId);
    return saved;
  }

  async restore(runId: string, fieldKey: string, correlationId = createCorrelationId()): Promise<ExtractionRun> {
    const run = await this.requireRun(runId);
    const field = run.results.find((item) => item.key === fieldKey);
    if (!field) throw new Error('Campo não encontrado nesta execução');

    const value = field.originalValue ?? field.rawValue;
    const validation = validateFieldValue(await this.definitionFor(run, fieldKey), value);
    const updated: ExtractionRun = {
      ...run,
      results: run.results.map((item) =>
        item.key === fieldKey
          ? {
              ...item,
              value,
              manuallyEdited: false,
              editedAt: null,
              validationStatus: validation.status,
            }
          : item,
      ),
    };
    const saved = await this.repos.runs.save(updated);
    await this.audit.record({
      emailId: run.emailId,
      entityType: 'run',
      entityId: run.id,
      eventType: 'field-restored',
      details: { fieldKey },
      correlationId,
    });
    await this.maybeCompleteAfterReview(run.emailId, correlationId);
    return saved;
  }

  /**
   * E-mail com status `error` que o usuário completou manualmente: quando
   * TODOS os campos obrigatórios dos perfis executados ficam válidos, o
   * status passa para `completed` e o erro é limpo.
   */
  private async maybeCompleteAfterReview(emailId: string, correlationId: string): Promise<void> {
    const email = await this.repos.emails.get(emailId);
    if (!email || email.status !== 'error') return;
    const runs = await this.repos.runs.listByEmail(emailId);
    for (const run of runs) {
      const profile = run.profileId ? await this.repos.profiles.get(run.profileId) : undefined;
      if (!profile) continue;
      for (const definition of profile.fields) {
        if (!definition.required) continue;
        const field = run.results.find((item) => item.key === definition.key);
        if (validateFieldValue(definition, field?.value ?? null).status !== 'valid') return;
      }
    }
    const now = new Date().toISOString();
    await this.repos.emails.save({ ...email, status: 'completed', lastError: null, updatedAt: now });
    await this.audit.record({
      emailId,
      entityType: 'email',
      entityId: emailId,
      eventType: 'email-completed-manually',
      details: { reason: 'campos obrigatórios preenchidos manualmente' },
      correlationId,
    });
  }

  private async requireRun(runId: string): Promise<ExtractionRun> {
    const run = await this.repos.runs.get(runId);
    if (!run) throw new Error('Execução de extração não encontrada');
    return run;
  }

  /** Usa a definição real do perfil; nunca reinventa regras de validação na edição. */
  private async definitionFor(run: ExtractionRun, fieldKey: string): Promise<ExtractionFieldDefinition> {
    const email = await this.repos.emails.get(run.emailId);
    const profile = email?.activeProfileId ? await this.repos.profiles.get(email.activeProfileId) : undefined;
    const definition = profile?.fields.find((field) => field.key === fieldKey);
    return definition ?? fallbackDefinition(fieldKey);
  }
}

function fallbackDefinition(fieldKey: string): ExtractionFieldDefinition {
  return {
    key: fieldKey,
    label: fieldKey,
    required: false,
    type: 'string',
    methods: [],
  };
}
