import { describe, expect, it } from 'vitest';
import { arrivalIdentity, diffArrivals, resolveArrivalIdentity } from '@/content/arrival-diff';

describe('resolveArrivalIdentity (resolução centralizada, ETAPA 4)', () => {
  it('id de MENSAGEM exposto → identidade FORTE (msg:) com aliases c:/k:', () => {
    const resolved = resolveArrivalIdentity({
      messageId: 'AAMkAGI=',
      domId: 'conv-1',
      stableKey: 'noc@empresa.com|10:57',
    });
    expect(resolved?.id).toBe('msg:AAMkAGI=');
    expect(resolved?.strength).toBe('strong');
    expect(resolved?.aliasIds).toEqual(['c:conv-1', 'k:noc@empresa.com|10:57']);
  });

  it('id de CONVERSA é REJEITADO como id de mensagem (nunca confundir)', () => {
    const resolved = resolveArrivalIdentity({
      messageId: 'conversation:abc123',
      domId: 'conv-1',
      stableKey: null,
    });
    expect(resolved?.id).toBe('c:conv-1');
    expect(resolved?.strength).toBe('weak');
  });

  it('sem id de mensagem: c: (fraco) com k: como alias', () => {
    const resolved = resolveArrivalIdentity({ messageId: null, domId: 'conv-2', stableKey: 'noc|10:57' });
    expect(resolved?.id).toBe('c:conv-2');
    expect(resolved?.strength).toBe('weak');
    expect(resolved?.aliasIds).toEqual(['k:noc|10:57']);
  });

  it('k: é o último recurso (sem msg: e sem c:)', () => {
    const resolved = resolveArrivalIdentity({ messageId: null, domId: null, stableKey: 'noc|10:57' });
    expect(resolved?.id).toBe('k:noc|10:57');
    expect(resolved?.strength).toBe('weak');
    expect(resolved?.aliasIds).toEqual([]);
  });

  it('sem identificador confiável → null (não inventar unicidade)', () => {
    expect(resolveArrivalIdentity({ messageId: null, domId: null, stableKey: null })).toBeNull();
  });

  it('stableKey degenerado "|" não gera k: (colisão remetente sem horário)', () => {
    expect(resolveArrivalIdentity({ messageId: null, domId: null, stableKey: '|' })).toBeNull();
  });

  it('identificadores são normalizados (trim)', () => {
    const resolved = resolveArrivalIdentity({ messageId: null, domId: ' conv-3 ', stableKey: null });
    expect(resolved?.id).toBe('c:conv-3');
  });

  it('arrivalIdentity (compatibilidade) segue devolvendo {id, signature} simples', () => {
    expect(arrivalIdentity('conv-1', 'noc|10:57')).toEqual({ id: 'c:conv-1', signature: 's:noc|10:57' });
  });
});

describe('diffArrivals com aliases (oscilação de identidade NÃO duplica)', () => {
  it('c: conhecido no baseline e linha re-renderizada como k: → SEM chegada (alias)', () => {
    const known = new Map([['c:conv-1', 's:noc|10:57']]);
    const row = { id: 'k:noc|10:57', signature: 's:noc|10:57', aliasIds: ['c:conv-1'] };
    const result = diffArrivals([row], known, true);
    expect(result.arrivals).toEqual([]);
    // Baseline sincroniza TODOS os aliases (nenhum entra em estado divergente).
    expect(known.get('k:noc|10:57')).toBe('s:noc|10:57');
    expect(known.get('c:conv-1')).toBe('s:noc|10:57');
  });

  it('baseline legado com c: reconhece linha agora exposta como msg: (compat, sem reabertura em massa)', () => {
    const known = new Map([['c:conv-1', 's:noc|10:57']]);
    const row = { id: 'msg:AAMkAGI=', signature: 's:noc|10:57', aliasIds: ['c:conv-1', 'k:noc|10:57'] };
    const result = diffArrivals([row], known, true);
    expect(result.arrivals).toEqual([]);
  });

  it('resposta real na thread (assinatura nova) CONTINUA sendo chegada', () => {
    const known = new Map([['c:conv-1', 's:noc|10:00']]);
    const row = { id: 'c:conv-1', signature: 's:noc|11:30', aliasIds: [] };
    const result = diffArrivals([row], known, true);
    expect(result.arrivals).toHaveLength(1);
  });

  it('sem aliasIds, comportamento anterior é preservado (chegada nova)', () => {
    const known = new Map([['a', 'h-a']]);
    const result = diffArrivals([{ id: 'b', signature: 'h-b' }], known, true);
    expect(result.arrivals).toHaveLength(1);
    expect(result.arrivals[0]?.id).toBe('b');
  });
});
