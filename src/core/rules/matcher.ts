import type { Contact, MonitoringRule } from '@/shared/types';
import { slug } from '@/shared/utils/slug';

export interface RuleMatch {
  rule: MonitoringRule;
  specificity: 'exact' | 'domain';
}

export interface RuleCandidate {
  sender: Contact;
  folderKey: string;
  sentAt: string | null;
  detectedAt: string;
}

export function extractAddressDomain(address: string | null): string | null {
  if (!address) return null;
  const normalized = address.trim().toLowerCase();
  const bracket = /<([^>]+)>/.exec(normalized);
  const value = bracket ? bracket[1] : normalized;
  const at = value.lastIndexOf('@');
  return at > 0 && at < value.length - 1 ? value.slice(at + 1) : null;
}

function normalizedAddress(address: string | null): string {
  if (!address) return '';
  const bracket = /<([^>]+)>/.exec(address.trim().toLowerCase());
  return bracket ? bracket[1].trim() : address.trim().toLowerCase();
}

/** Escopo temporal: histórico só é incluído quando explicitamente habilitado. */
export function isWithinTimeScope(rule: MonitoringRule, candidate: RuleCandidate): boolean {
  if (rule.historyMode === 'accessibleHistory') return true;
  if (!candidate.sentAt) return true; // sem data, não é possível provar que é antiga
  return Date.parse(candidate.sentAt) >= Date.parse(rule.createdAt);
}

function matches(rule: MonitoringRule, candidate: RuleCandidate): 'exact' | 'domain' | null {
  if (!rule.enabled) return null;
  // Chaves de pasta são comparadas normalizadas: "Projeto Vivo FUST" == "projeto-vivo-fust".
  const folderKeys = rule.folderKeys.map((key) => slug(key));
  if (folderKeys.length > 0 && !folderKeys.includes(candidate.folderKey)) return null;
  if (!isWithinTimeScope(rule, candidate)) return null;

  const value = rule.matchValue.trim().toLowerCase();
  if (rule.matchType === 'email') {
    return normalizedAddress(candidate.sender.address) === value ? 'exact' : null;
  }
  const domain = extractAddressDomain(candidate.sender.address);
  if (!domain) return null;
  return domain === value || domain.endsWith(`.${value}`) ? 'domain' : null;
}

/**
 * Precedência documentada (RF-005): endereço exato > domínio; depois prioridade
 * configurável (maior primeiro); empate final é resolvido de forma determinística
 * pela data de criação e pelo ID, e sinalizado como ambíguo pela camada superior.
 */
export function evaluateRules(rules: readonly MonitoringRule[], candidate: RuleCandidate): RuleMatch[] {
  return rules
    .map((rule) => ({ rule, specificity: matches(rule, candidate) }))
    .filter((entry): entry is RuleMatch => entry.specificity !== null)
    .sort((a, b) => {
      if (a.specificity !== b.specificity) return a.specificity === 'exact' ? -1 : 1;
      const priorityA = a.rule.priority ?? 0;
      const priorityB = b.rule.priority ?? 0;
      if (priorityA !== priorityB) return priorityB - priorityA;
      const created = a.rule.createdAt.localeCompare(b.rule.createdAt);
      return created !== 0 ? created : a.rule.id.localeCompare(b.rule.id);
    });
}

export function selectRule(rules: readonly MonitoringRule[], candidate: RuleCandidate): MonitoringRule | null {
  return evaluateRules(rules, candidate)[0]?.rule ?? null;
}

/**
 * Perfis associados à regra, em ordem, sem duplicatas. Regras antigas com
 * apenas `profileId` continuam valendo; quando `profileIds` existe, ele
 * prevalece e `profileId` só é usado se ausente da lista.
 */
export function effectiveProfileIds(rule: MonitoringRule): string[] {
  const ids: string[] = [];
  for (const id of rule.profileIds ?? []) {
    if (id && !ids.includes(id)) ids.push(id);
  }
  if (ids.length === 0 && rule.profileId && rule.profileId !== '') ids.push(rule.profileId);
  return ids;
}

/**
 * O padrão de título do perfil é uma regex case-insensitive aplicada ao
 * assunto cru. Padrão vazio/inválido não bloqueia; `^` ancora no início
 * (ex.: `^MANUTENÇÃO - SPREAD` exige assunto iniciando com esse texto).
 */
export function subjectMatchesPattern(pattern: string | null | undefined, subject: string | null): boolean {
  if (!pattern || pattern.trim() === '') return true;
  if (!subject) return false;
  try {
    return new RegExp(pattern, 'i').test(subject);
  } catch {
    return false;
  }
}
