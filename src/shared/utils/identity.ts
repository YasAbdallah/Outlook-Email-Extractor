import type { DetectedEmailCandidate, IdentityConfidence } from '@/shared/types';
import { fnv1a } from './text';

export interface Identity {
  identityKey: string;
  identityConfidence: IdentityConfidence;
  sourceMessageId: string | null;
  reason: string;
}

/**
 * Ordem de preferência (DATABASE.md §5):
 * 1. ID exposto pela interface; 2. atributo DOM documentado/visível validado;
 * 3. fingerprint composto (fallback, sujeito a colisões).
 * Conversation IDs são Explicitamente rejeitados como ID de mensagem.
 *
 * O fingerprint usa apenas metadados (remetente/data/assunto), SEM o corpo:
 * assim a mesma mensagem tem a mesma identidade vista como linha da lista
 * (sem corpo) e aberta no painel (com corpo), permitindo a mesclagem.
 */
export function computeIdentity(candidate: {
  sourceMessageId: string | null;
  attributes: Record<string, string>;
  sender: { address: string | null };
  subject: string | null;
  sentAt: string | null;
  bodyText: string | null;
}): Identity {
  const exposed = candidate.sourceMessageId?.trim() ?? '';
  if (exposed.length >= 6 && !/conversation/i.test(exposed)) {
    return {
      identityKey: `msg:${exposed}`,
      identityConfidence: 'strong',
      sourceMessageId: exposed,
      reason: 'id exposto pela interface',
    };
  }

  const attributeId = (candidate.attributes['messageId'] ?? candidate.attributes['itemId'] ?? '').trim();
  if (attributeId.length >= 6 && !/conversation/i.test(attributeId)) {
    return {
      identityKey: `dom:${attributeId}`,
      identityConfidence: 'strong',
      sourceMessageId: attributeId,
      reason: 'atributo DOM documentado',
    };
  }

  const sender = candidate.sender.address?.trim().toLowerCase() ?? '';
  const subject = candidate.subject?.trim().toLowerCase() ?? '';
  const sentAt = candidate.sentAt?.trim() ?? '';

  if (!sender && !subject && !sentAt) {
    return {
      identityKey: `unknown:${fnv1a(new Date().toISOString())}`,
      identityConfidence: 'uncertain',
      sourceMessageId: null,
      reason: 'sem campos estáveis; identidade incerta',
    };
  }

  return {
    identityKey: `fp:${fnv1a([sender, sentAt, subject].join('\u001f'))}`,
    identityConfidence: 'fallback',
    sourceMessageId: null,
    reason: 'fingerprint composto (remetente/data/assunto; pode colidir)',
  };
}

/** Reutilizada ao atualizar um candidato já normalizado. */
export function withIdentity(candidate: DetectedEmailCandidate): DetectedEmailCandidate {
  const identity = computeIdentity(candidate);
  return {
    ...candidate,
    identityKey: identity.identityKey,
    identityConfidence: identity.identityConfidence,
    sourceMessageId: identity.sourceMessageId,
  };
}
