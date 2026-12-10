import { describe, expect, it } from 'vitest';
import { effectiveProfileIds, evaluateRules, extractAddressDomain, selectRule, subjectMatchesPattern } from '@/core/rules/matcher';
import { makeCandidate, makeRule } from '../helpers';

const candidate = makeCandidate();

describe('correspondência de regras', () => {
  it('extrai domínio de endereço com nome de exibição', () => {
    expect(extractAddressDomain('João <joao@sub.empresa.com>')).toBe('sub.empresa.com');
    expect(extractAddressDomain('sem-arroba')).toBeNull();
  });

  it('endereço exato tem precedência sobre domínio', () => {
    const domain = makeRule({ id: 'domain', name: 'Domínio', matchValue: 'empresa.com' });
    const exact = makeRule({ id: 'exact', name: 'Exato', matchType: 'email', matchValue: 'joao@empresa.com' });
    const matches = evaluateRules([domain, exact], candidate);
    expect(matches.map((match) => match.rule.id)).toEqual(['exact', 'domain']);
    expect(selectRule([domain, exact], candidate)?.id).toBe('exact');
  });

  it('domínio cobre subdomínios', () => {
    const rule = makeRule({ matchValue: 'empresa.com' });
    expect(selectRule([rule], makeCandidate({ sender: { name: null, address: 'a@sub.empresa.com' } }))?.id).toBe(rule.id);
  });

  it('respeita pasta e escopo temporal', () => {
    const otherFolder = makeRule({ id: 'other', folderKeys: ['arquivados'] });
    const old = makeRule({ id: 'old', createdAt: '2030-01-01T00:00:00.000Z' });
    expect(selectRule([otherFolder, old], candidate)).toBeNull();
    expect(selectRule([makeRule({ id: 'historico', historyMode: 'accessibleHistory', createdAt: '2030-01-01T00:00:00.000Z' })], candidate)?.id).toBe('historico');
  });

  it('normaliza chaves de pasta (nome de exibição ou chave)', () => {
    const rule = makeRule({ id: 'fust', folderKeys: ['Projeto Vivo FUST'] });
    const candidateFust = makeCandidate({
      folderKey: 'projeto-vivo-fust',
      folderName: 'Projeto Vivo FUST',
      sourceMessageId: 'msg-fust',
      identityKey: 'msg:msg-fust',
    });
    expect(selectRule([rule], candidateFust)?.id).toBe('fust');
  });

  it('prioridade configurável desempata regras de mesma especificidade', () => {
    const low = makeRule({ id: 'low', priority: 1 });
    const high = makeRule({ id: 'high', priority: 9 });
    expect(selectRule([low, high], candidate)?.id).toBe('high');
  });

  it('regras desativadas não correspondem', () => {
    expect(selectRule([makeRule({ enabled: false })], candidate)).toBeNull();
  });
});

describe('perfis efetivos da regra', () => {
  it('regra antiga com apenas profileId continua valendo', () => {
    const rule = makeRule({ profileId: 'perfil-a' });
    expect(effectiveProfileIds(rule)).toEqual(['perfil-a']);
    expect(effectiveProfileIds(makeRule({ profileId: null }))).toEqual([]);
  });

  it('profileIds prevalece, sem duplicatas, com fallback do profileId fora da lista', () => {
    const rule = makeRule({ profileId: 'perfil-a', profileIds: ['perfil-b', 'perfil-a', 'perfil-c', ''] });
    expect(effectiveProfileIds(rule)).toEqual(['perfil-b', 'perfil-a', 'perfil-c']);
  });

  it('lista vazia cai no profileId', () => {
    expect(effectiveProfileIds(makeRule({ profileId: 'perfil-a', profileIds: [] }))).toEqual(['perfil-a']);
  });
});

describe('padrão de título do perfil', () => {
  const assunto = 'MANUTENÇÃO - SPREAD INC-12345';

  it('casa case-insensitive e sem diferenciar acentuação do usuário', () => {
    expect(subjectMatchesPattern('^MANUTENÇÃO - SPREAD', assunto)).toBe(true);
    expect(subjectMatchesPattern('^manutenção - spread', assunto)).toBe(true);
    expect(subjectMatchesPattern('INC-\\d{5}', assunto)).toBe(true);
  });

  it('^ exige o início do assunto', () => {
    expect(subjectMatchesPattern('^CANCELAMENTO DE VISITA TÉCNICA', assunto)).toBe(false);
    expect(subjectMatchesPattern('^MANUTENÇÃO', assunto)).toBe(true);
  });

  it('padrão vazio casa sempre; padrão inválido não casa', () => {
    expect(subjectMatchesPattern(undefined, assunto)).toBe(true);
    expect(subjectMatchesPattern('', assunto)).toBe(true);
    expect(subjectMatchesPattern('([inválido', assunto)).toBe(false);
    expect(subjectMatchesPattern('^MANUTENÇÃO', null)).toBe(false);
  });
});
