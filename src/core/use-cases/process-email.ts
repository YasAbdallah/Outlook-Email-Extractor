import { AuditService } from '@/audit/audit-service';
import { effectiveProfileIds, subjectMatchesPattern } from '@/core/rules/matcher';
import { runExtraction, type ExtractorMap } from '@/extraction/orchestrator';
import type { Repositories } from '@/persistence/repositories';
import { RECEIVED_AT_FIELD_KEY, RECEIVED_AT_FIELD_LABEL } from '@/shared/constants';
import type { EmailRecord, ExtractedField, ExtractionProfile } from '@/shared/types';
import { createId } from '@/shared/utils/id';
import { buildNormalizedBody } from '@/shared/utils/text';

interface PendingRun {
  profile: ExtractionProfile;
  results: ExtractedField[];
  methodSummary: string[];
  validationSummary: { valid: number; invalid: number; missing: number };
  errorSummary: string | null;
  primaryValue: string | null;
}

export class ProcessEmailUseCase {
  constructor(
    private readonly repos: Repositories,
    private readonly audit: AuditService,
    private readonly extractors: ExtractorMap,
    private readonly onProcessed?: (email: EmailRecord) => void | Promise<void>,
  ) {}

  /**
   * Executa a extração com TODOS os perfis associados à regra que casou —
   * uma execução por perfil, todas no mesmo registro. E-mails ignorados
   * (duplicado ou nenhum perfil casando com o assunto) NÃO são salvos:
   * o registro é removido e fica apenas o rastro na auditoria.
   */
  async execute(emailId: string, correlationId: string): Promise<EmailRecord> {
    const email = await this.repos.emails.get(emailId);
    if (!email) throw new Error('Registro de e-mail não encontrado');

    const rule = email.matchedRuleId ? await this.repos.rules.get(email.matchedRuleId) : undefined;
    const profileIds = rule ? effectiveProfileIds(rule) : [];
    if (profileIds.length === 0 && email.activeProfileId) profileIds.push(email.activeProfileId);
    const profiles: ExtractionProfile[] = [];
    for (const id of profileIds) {
      const profile = await this.repos.profiles.get(id);
      if (profile) profiles.push(profile);
    }

    const settings = await this.repos.settings.get();
    const startedAt = new Date().toISOString();

    await this.audit.record({
      emailId: email.id,
      entityType: 'run',
      entityId: email.id,
      eventType: 'extraction-started',
      details: {
        profileId: profiles[0]?.id ?? 'none',
        profileVersion: profiles[0]?.version ?? 0,
        profileCount: profiles.length,
      },
      correlationId,
    });

    if (profiles.length === 0) {
      return this.discard(email, 'Nenhum perfil de extração associado à regra', correlationId);
    }

    let duplicate: EmailRecord | undefined;
    let dedupeKey: string | null = null;
    const pending: PendingRun[] = [];

    for (const profile of profiles) {
      /**
       * Padrão de título do perfil (opcional): o perfil só extrai quando o
       * assunto casa (case-insensitive; `^` exige o início). Sem padrão,
       * extrai para qualquer assunto.
       */
      if (!subjectMatchesPattern(profile.subjectPattern, email.subject)) {
        await this.audit.record({
          emailId: email.id,
          entityType: 'run',
          entityId: email.id,
          eventType: 'profile-subject-skipped',
          details: { profileId: profile.id, pattern: profile.subjectPattern ?? '' },
          correlationId,
        });
        continue;
      }

      const outcome = await runExtraction(
        {
          email: {
            originalBodyText: email.originalBodyText?.slice(0, settings.maxBodyChars) ?? null,
            subject: email.subject,
            sender: email.sender,
          },
          profile,
          externalAiEnabled: settings.externalAiEnabled,
          adapters: new Map(),
        },
        this.extractors,
      );

      // Campo sintético: a data de recebimento acompanha sempre os dados extraídos,
      // formatada como dd/mm/aaaa (o registro mantém o ISO completo).
      const receivedValue = email.receivedAt ?? email.sentAt ?? null;
      const receivedField: ExtractedField = {
        key: RECEIVED_AT_FIELD_KEY,
        label: RECEIVED_AT_FIELD_LABEL,
        value: formatReceivedDate(receivedValue),
        rawValue: receivedValue,
        originalValue: formatReceivedDate(receivedValue),
        method: 'system:receivedAt',
        validationStatus: 'valid',
        manuallyEdited: false,
        editedAt: null,
      };
      const results = [...outcome.results, receivedField];
      const validationSummary = { ...outcome.validationSummary, valid: outcome.validationSummary.valid + 1 };

      /**
       * Filtro anti-duplicado por valor extraído (ex.: INC/INEP): o primeiro
       * valor extraído (≠ recebimento, ≥ 4 caracteres) identifica a mensagem.
       * E-mails diferentes com o mesmo valor são descartados — nada é salvo.
       */
      const primaryValue = results.find(
        (field) => field.key !== RECEIVED_AT_FIELD_KEY && field.value !== null && field.value.trim().length >= 4,
      )?.value?.trim() ?? null;
      if (dedupeKey === null && primaryValue) dedupeKey = primaryValue;
      if (!duplicate && primaryValue) {
        const all = await this.repos.emails.list();
        duplicate = all.find(
          (candidate) => candidate.id !== email.id && candidate.attributes['oeeDedupeKey'] === primaryValue,
        );
      }

      pending.push({
        profile,
        results,
        methodSummary: outcome.methodSummary,
        validationSummary,
        errorSummary: outcome.errorSummary ?? null,
        primaryValue,
      });

      if (duplicate) break;
    }

    if (duplicate) {
      await this.audit.record({
        emailId: email.id,
        entityType: 'run',
        entityId: email.id,
        eventType: 'duplicate-extraction-skipped',
        details: { duplicateOf: duplicate.id, dedupeKey: dedupeKey ?? '' },
        correlationId,
      });
      return this.discard(email, `Extração ignorada: valor duplicado (${dedupeKey}) já extraído anteriormente.`, correlationId);
    }

    const executedProfiles = pending.length;
    if (executedProfiles === 0) {
      return this.discard(email, 'Nenhum perfil casou com o assunto do e-mail (padrão de título)', correlationId);
    }

    let status: EmailRecord['status'] = 'completed';
    const errorParts: string[] = [];
    let lastRunId: string | null = null;

    for (const item of pending) {
      const finishedAt = new Date().toISOString();
      const run = await this.repos.runs.save({
        id: createId(),
        emailId: email.id,
        profileId: item.profile.id,
        profileVersion: item.profile.version,
        startedAt,
        finishedAt,
        status: item.errorSummary ? 'error' : 'completed',
        methodSummary: item.methodSummary,
        results: item.results,
        validationSummary: item.validationSummary,
        errorSummary: item.errorSummary,
      });
      lastRunId = run.id;
      if (item.errorSummary) {
        status = 'error';
        errorParts.push(`${item.profile.name}: ${item.errorSummary}`);
      }
      await this.audit.record({
        emailId: email.id,
        entityType: 'run',
        entityId: run.id,
        eventType: item.errorSummary ? 'extraction-error' : 'extraction-finished',
        details: {
          profileId: item.profile.id,
          profileVersion: item.profile.version,
          valid: item.validationSummary.valid,
          invalid: item.validationSummary.invalid,
          missing: item.validationSummary.missing,
        },
        correlationId,
      });
    }

    const finishedAt = new Date().toISOString();
    const lastError = errorParts.join(' | ').slice(0, 1_000) || null;

    const saved = await this.repos.emails.save({
      ...email,
      normalizedBodyText: buildNormalizedBody(email.originalBodyText),
      attributes: dedupeKey ? { ...email.attributes, oeeDedupeKey: dedupeKey } : email.attributes,
      status,
      lastProcessedAt: finishedAt,
      lastError,
      latestRunId: lastRunId,
      updatedAt: finishedAt,
    });

    await this.audit.record({
      emailId: saved.id,
      entityType: 'run',
      entityId: lastRunId ?? saved.id,
      eventType: 'extraction-finished',
      details: {
        profileCount: profiles.length,
        executedProfiles,
        profiles: profiles.map((profile) => profile.id).join(',') || 'none',
      },
      correlationId,
    });

    await this.onProcessed?.(saved);
    return saved;
  }

  /**
   * Descarta o registro: e-mail ignorado não é listado nem salvo —
   * fica apenas o evento correspondente na auditoria.
   */
  private async discard(email: EmailRecord, reason: string, correlationId: string): Promise<EmailRecord> {
    await this.repos.runs.deleteByEmail(email.id);
    await this.repos.emails.delete(email.id);
    await this.audit.record({
      emailId: email.id,
      entityType: 'email',
      entityId: email.id,
      eventType: 'email-discarded',
      details: { reason },
      correlationId,
    });
    return { ...email, status: 'ignored', lastError: reason };
  }
}

function formatReceivedDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('pt-BR');
}
