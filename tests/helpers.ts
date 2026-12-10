import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { DEFAULT_SETTINGS, ACCOUNT_KEY } from '@/shared/constants';
import type {
  DetectedEmailCandidate,
  EmailRecord,
  ExtractionProfile,
  MonitoringRule,
} from '@/shared/types';
import { createId } from '@/shared/utils/id';

export function fixture(name: string): string {
  return readFileSync(resolve(process.cwd(), 'tests', 'fixtures', name), 'utf-8');
}

const now = '2026-01-01T00:00:00.000Z';

export function makeCandidate(overrides: Partial<DetectedEmailCandidate> = {}): DetectedEmailCandidate {
  return {
    sourceMessageId: 'msg-0001',
    identityKey: 'msg:msg-0001',
    identityConfidence: 'strong',
    folderKey: 'caixa-de-entrada',
    folderName: 'Caixa de entrada',
    sender: { name: 'João', address: 'joao@empresa.com' },
    recipients: [{ name: 'Equipe', address: 'equipe@empresa.com' }],
    subject: 'Chamado INC-12345',
    sentAt: '2026-01-15T10:00:00.000Z',
    receivedAt: '2026-01-15T10:01:00.000Z',
    bodyText: 'Número do chamado: INC-12345\nStatus: aberto',
    detectedAt: now,
    attributes: {},
    ...overrides,
  };
}

export function makeEmail(overrides: Partial<EmailRecord> = {}): EmailRecord {
  const candidate = makeCandidate();
  return {
    id: createId(),
    accountKey: ACCOUNT_KEY,
    sourceMessageId: candidate.sourceMessageId,
    identityKey: candidate.identityKey,
    identityConfidence: candidate.identityConfidence,
    folderKey: candidate.folderKey,
    folderName: candidate.folderName,
    sender: candidate.sender,
    recipients: candidate.recipients,
    subject: candidate.subject,
    sentAt: candidate.sentAt,
    receivedAt: candidate.receivedAt,
    originalBodyText: candidate.bodyText,
    normalizedBodyText: candidate.bodyText,
    status: 'pending',
    matchedRuleId: null,
    activeProfileId: null,
    attributes: {},
    createdAt: now,
    updatedAt: now,
    lastProcessedAt: null,
    lastError: null,
    latestRunId: null,
    ...overrides,
  };
}

export function makeRule(overrides: Partial<MonitoringRule> = {}): MonitoringRule {
  return {
    id: createId(),
    name: 'Regra empresa',
    matchType: 'domain',
    matchValue: 'empresa.com',
    enabled: true,
    processingMode: 'confirmation',
    historyMode: 'futureOnly',
    folderKeys: [],
    profileId: null,
    priority: null,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: now,
    ...overrides,
  };
}

export function makeProfile(overrides: Partial<ExtractionProfile> = {}): ExtractionProfile {
  return {
    id: createId(),
    name: 'Chamados',
    description: 'Extrai número do chamado',
    version: 1,
    fields: [
      {
        key: 'ticketNumber',
        label: 'Número do chamado',
        required: true,
        type: 'string',
        methods: [{ type: 'regex', pattern: '\\bINC-\\d{5}\\b', flags: 'i' }],
      },
    ],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

export function makeSettings() {
  return { ...DEFAULT_SETTINGS };
}
