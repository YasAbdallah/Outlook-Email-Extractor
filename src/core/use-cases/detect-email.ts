import { AuditService } from '@/audit/audit-service';
import { effectiveProfileIds, evaluateRules } from '@/core/rules/matcher';
import type { Repositories } from '@/persistence/repositories';
import { ACCOUNT_KEY } from '@/shared/constants';
import { DetectedEmailCandidateSchema } from '@/shared/schemas';
import type { DetectedCandidatesPayload, EmailRecord } from '@/shared/types';
import { createId } from '@/shared/utils/id';
import { buildNormalizedBody, fnv1a } from '@/shared/utils/text';

export interface DetectionSummary {
  created: number;
  updated: number;
  ignored: number;
  errors: number;
  records: EmailRecord[];
}

/** Recebe candidatos já normalizados pelo content script e aplica regras + deduplicação. */
export class DetectEmailsUseCase {
  /** Limita auditoria de duplicatas em revarreduras periódicas (evita crescimento infinito). */
  private readonly lastDuplicateAudit = new Map<string, number>();
  private readonly lastNoCandidateAudit = new Map<string, number>();

  constructor(
    private readonly repos: Repositories,
    private readonly audit: AuditService,
    private readonly processEmail: (emailId: string, correlationId: string) => Promise<void>,
  ) {}

  async execute(payload: DetectedCandidatesPayload): Promise<DetectionSummary> {
    const summary: DetectionSummary = { created: 0, updated: 0, ignored: 0, errors: 0, records: [] };
    const rules = await this.repos.rules.list();

    if (payload.candidates.length === 0) {
      const folder = payload.folderKey || 'unknown';
      const last = this.lastNoCandidateAudit.get(folder) ?? 0;
      if (Date.now() - last > 5 * 60_000) {
        this.lastNoCandidateAudit.set(folder, Date.now());
        await this.audit.record({
          entityType: 'email',
          entityId: folder,
          eventType: 'no-candidates-detected',
          details: { folderKey: folder, host: safeHost(payload.pageUrl) },
          correlationId: payload.correlationId,
        });
      }
      return summary;
    }

    for (const raw of payload.candidates) {
      const parsed = DetectedEmailCandidateSchema.safeParse(raw);
      if (!parsed.success) {
        summary.errors += 1;
        await this.audit.record({
          entityType: 'email',
          entityId: 'unknown',
          eventType: 'invalid-candidate',
          details: { reason: 'schema', correlationId: payload.correlationId },
          correlationId: payload.correlationId,
        });
        continue;
      }
      const candidate = parsed.data;

      const folderState = await this.repos.folders.get(candidate.folderKey);
      if (folderState && !folderState.enabled) {
        summary.ignored += 1;
        continue;
      }

      const matches = evaluateRules(rules, candidate);
      if (matches.length > 1) {
        await this.audit.record({
          entityType: 'rule',
          entityId: matches[0]?.rule.id ?? '',
          eventType: 'ambiguous-rule-match',
          details: { matches: matches.length, folderKey: candidate.folderKey },
          correlationId: payload.correlationId,
        });
      }
      const rule = matches[0]?.rule;
      if (!rule) {
        summary.ignored += 1;
        await this.audit.record({
          entityType: 'email',
          entityId: candidate.identityKey,
          eventType: 'no-rule-matched',
          details: { folderKey: candidate.folderKey },
          correlationId: payload.correlationId,
        });
        continue;
      }

      let identityKey = candidate.identityKey;
      const existing = await this.findExisting(identityKey, candidate);
      const normalized = buildNormalizedBody(candidate.bodyText);

      if (
        existing &&
        existing.identityConfidence !== 'strong' &&
        existing.normalizedBodyText !== null &&
        normalized !== null &&
        existing.normalizedBodyText !== normalized
      ) {
        // Fingerprint pode colidir: cria registro separado em vez de sobrescrever o original.
        identityKey = `${identityKey}:split-${fnv1a(normalized)}`;
        await this.audit.record({
          emailId: existing.id,
          entityType: 'email',
          entityId: existing.id,
          eventType: 'identity-collision-suspected',
          details: { confidence: candidate.identityConfidence },
          correlationId: payload.correlationId,
        });
      }

      if (existing && identityKey === candidate.identityKey) {
        // Chegou o corpo de uma mensagem já conhecida (vista antes como linha
        // sem corpo): mescla e extrai, em vez de descartar como duplicata.
        const bodyArrived =
          candidate.bodyText !== null && (existing.originalBodyText === null || existing.originalBodyText === '');
        if (bodyArrived) {
          const now = new Date().toISOString();
          const merged = await this.repos.emails.save({
            ...existing,
            originalBodyText: candidate.bodyText,
            normalizedBodyText: normalized,
            recipients: candidate.recipients.length > 0 ? candidate.recipients : existing.recipients,
            sentAt: candidate.sentAt ?? existing.sentAt,
            receivedAt: candidate.receivedAt ?? existing.receivedAt,
            subject: existing.subject ?? candidate.subject,
            matchedRuleId: rule.id,
            activeProfileId: effectiveProfileIds(rule)[0] ?? null,
            updatedAt: now,
          });
          summary.updated += 1;
          await this.audit.record({
            emailId: merged.id,
            entityType: 'email',
            entityId: merged.id,
            eventType: 'email-body-captured',
            details: { ruleId: rule.id, mode: rule.processingMode },
            correlationId: payload.correlationId,
          });
          if (rule.processingMode === 'automatic') {
            try {
              await this.processEmail(merged.id, payload.correlationId);
            } catch (error) {
              summary.errors += 1;
              await this.audit.record({
                emailId: merged.id,
                entityType: 'email',
                entityId: merged.id,
                eventType: 'automatic-processing-failed',
                details: { reason: error instanceof Error ? error.message.slice(0, 300) : 'unknown' },
                correlationId: payload.correlationId,
              });
            }
          }
          continue;
        }

        summary.updated += 1;
        const lastAudit = this.lastDuplicateAudit.get(existing.id) ?? 0;
        if (Date.now() - lastAudit > 5 * 60_000) {
          this.lastDuplicateAudit.set(existing.id, Date.now());
          await this.audit.record({
            emailId: existing.id,
            entityType: 'email',
            entityId: existing.id,
            eventType: 'duplicate-detected',
            details: { confidence: candidate.identityConfidence, ruleId: rule.id },
            correlationId: payload.correlationId,
          });
        }
        continue;
      }

      const now = new Date().toISOString();
      const record: EmailRecord = {
        id: createId(),
        accountKey: ACCOUNT_KEY,
        sourceMessageId: candidate.sourceMessageId,
        identityKey,
        identityConfidence: candidate.identityConfidence,
        folderKey: candidate.folderKey,
        folderName: candidate.folderName,
        sender: candidate.sender,
        recipients: candidate.recipients,
        subject: candidate.subject,
        sentAt: candidate.sentAt,
        receivedAt: candidate.receivedAt ?? candidate.sentAt,
        originalBodyText: candidate.bodyText,
        normalizedBodyText: normalized,
        status: rule.processingMode === 'automatic' ? 'processing' : 'pending',
        matchedRuleId: rule.id,
        activeProfileId: effectiveProfileIds(rule)[0] ?? null,
        attributes: candidate.attributes,
        createdAt: now,
        updatedAt: now,
        lastProcessedAt: null,
        lastError: null,
        latestRunId: null,
      };

      const saved = await this.repos.emails.save(record);
      summary.created += 1;
      summary.records.push(saved);
      await this.audit.record({
        emailId: saved.id,
        entityType: 'email',
        entityId: saved.id,
        eventType: 'email-detected',
        details: {
          ruleId: rule.id,
          profileId: effectiveProfileIds(rule)[0] ?? 'none',
          profileCount: effectiveProfileIds(rule).length,
          mode: rule.processingMode,
          confidence: candidate.identityConfidence,
        },
        correlationId: payload.correlationId,
      });

      if (rule.processingMode === 'automatic') {
        try {
          await this.processEmail(saved.id, payload.correlationId);
        } catch (error) {
          summary.errors += 1;
          await this.audit.record({
            emailId: saved.id,
            entityType: 'email',
            entityId: saved.id,
            eventType: 'automatic-processing-failed',
            details: { reason: error instanceof Error ? error.message.slice(0, 300) : 'unknown' },
            correlationId: payload.correlationId,
          });
        }
      }
    }
    return summary;
  }

  /**
   * Localiza registro existente: primeiro pela identityKey; se não achar e o
   * candidato for de confiança fallback (sem ID forte), tenta casar por
   * metadados (remetente + assunto + data) — mantém compatibilidade com
   * registros criados antes da mudança de fingerprint.
   */
  private async findExisting(
    identityKey: string,
    candidate: { identityConfidence: string; sender: { address: string | null }; subject: string | null; sentAt: string | null },
  ): Promise<EmailRecord | undefined> {
    const byKey = await this.repos.emails.findByIdentityKey(identityKey);
    if (byKey) return byKey;
    if (candidate.identityConfidence !== 'fallback') return undefined;
    if (!candidate.sender.address || candidate.subject === null || candidate.sentAt === null) return undefined;
    const all = await this.repos.emails.list();
    return all.find(
      (record) =>
        record.identityConfidence === 'fallback' &&
        record.sender.address?.toLowerCase() === candidate.sender.address?.toLowerCase() &&
        record.subject === candidate.subject &&
        record.sentAt === candidate.sentAt,
    );
  }
}

function safeHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'unknown';
  }
}
