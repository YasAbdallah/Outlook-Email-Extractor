import { describe, expect, it } from 'vitest';
import {
  REOPEN_COOLDOWN_MS,
  arrivalIdentity,
  diffArrivals,
  isLegacyBaseline,
  reopenAllowed,
} from '@/content/arrival-diff';

function row(id: string, signature: string, element = `el-${id}`) {
  return { id, signature, element };
}

describe('diff de chegadas (baseline da pasta)', () => {
  it('população inicial NÃO é chegada: baseline vazio marca tudo como conhecido', () => {
    const known = new Map<string, string>();
    const result = diffArrivals([row('a', 'h-a'), row('b', 'h-b')], known, false);
    expect(result.arrivals).toEqual([]);
    expect(result.ready).toBe(true); // baseline formado a partir de agora
    expect(known.get('a')).toBe('h-a');
    expect(known.get('b')).toBe('h-b');
  });

  it('conversa nova APÓS o baseline pronto é chegada (mesma sessão, baseline vazio ao carregar)', () => {
    const known = new Map<string, string>([['a', 'h-a']]);
    const result = diffArrivals([row('a', 'h-a'), row('novo', 'h-novo')], known, false);
    expect(result.arrivals).toHaveLength(1);
    expect(result.arrivals[0]?.id).toBe('novo');
    expect(result.ready).toBe(true);
  });

  it('linha conhecida com assinatura alterada (resposta na thread) é chegada', () => {
    const known = new Map<string, string>([['a', 'h-antigo']]);
    const result = diffArrivals([row('a', 'h-novo')], known, true);
    expect(result.arrivals).toEqual([row('a', 'h-novo')]);
  });

  it('linha SEM id de conversa (hash do texto) ainda assim cria identidade estável', () => {
    const known = new Map<string, string>();
    diffArrivals([row('hash:abc', 'hash:abc')], known, false);
    expect(known.has('hash:abc')).toBe(true);
    // Re-render com o mesmo texto: mesma identidade, sem chegada.
    const segundo = diffArrivals([row('hash:abc', 'hash:abc')], known, true);
    expect(segundo.arrivals).toEqual([]);
  });

  it('sem poda: linha que sai da lista virtualizada e volta NÃO re-chega (nada é reaberto)', () => {
    const known = new Map<string, string>([['antiga', 'h-antiga']]);
    diffArrivals([row('nova', 'h-nova')], known, true);
    // O baseline ACUMULA: a linha 'antiga' permanece conhecida mesmo fora da
    // lista visível — a poda antiga re-chegava linhas virtualizadas (loop).
    expect(known.has('antiga')).toBe(true);
    expect(known.has('nova')).toBe(true);
    const volta = diffArrivals([row('nova', 'h-nova'), row('antiga', 'h-antiga')], known, true);
    expect(volta.arrivals).toEqual([]);
  });

  it('preserva os elementos anexados às linhas de chegada (para reabrir)', () => {
    const known = new Map<string, string>([['a', 'h-a']]);
    const result = diffArrivals([row('novo', 'h-novo', 'elemento-dom')], known, true);
    expect(result.arrivals[0]?.element).toBe('elemento-dom');
  });
});

describe('arrivalIdentity (identidade estável da linha)', () => {
  it('com id de conversa: id imutável e assinatura = remetente|horário (pega respostas na thread)', () => {
    expect(arrivalIdentity('conv-1', 'noc@empresa.com|10:57')).toEqual({
      id: 'c:conv-1',
      signature: 's:noc@empresa.com|10:57',
    });
  });

  it('sem id de conversa: remetente|horário como id E assinatura — imune a jitter de texto', () => {
    expect(arrivalIdentity(null, 'noc@empresa.com|10:57')).toEqual({
      id: 'k:noc@empresa.com|10:57',
      signature: 's:noc@empresa.com|10:57',
    });
  });

  it('a identidade NÃO muda quando o assunto oscila entre renders (causa do loop)', () => {
    const primeira = arrivalIdentity(null, 'noc@empresa.com|10:57');
    expect(arrivalIdentity(null, 'noc@empresa.com|10:57')).toEqual(primeira);
    expect(primeira?.id).not.toContain('Assunto');
  });

  it('linha não identificável fica FORA do baseline (sem chegadas fantasma)', () => {
    expect(arrivalIdentity(null, null)).toBeNull();
  });

  it('id de conversa vence a chave estável quando ambos existem', () => {
    expect(arrivalIdentity('conv-2', 'noc@empresa.com|10:57')?.id).toBe('c:conv-2');
  });
});

describe('isLegacyBaseline (migração de formato)', () => {
  it('baseline com formato atual (c:/k:) é válido', () => {
    expect(isLegacyBaseline({ 'c:conv-1': 't:h', 'k:noc|Assunto': 'k:noc|Assunto' })).toBe(false);
  });

  it('baseline legado (ids derivados do texto puro) é descartado', () => {
    expect(isLegacyBaseline({ 'hash:abc': 'hash:abc', 'msg-0001': 'hash-x' })).toBe(true);
  });

  it('baseline vazio não é legado', () => {
    expect(isLegacyBaseline({})).toBe(false);
  });
});

describe('reopenAllowed (cooldown de reabertura POR identidade)', () => {
  it('identidade nunca aberta é sempre reaberta (cooldown não bloqueia chegada nova)', () => {
    expect(reopenAllowed(undefined, 0)).toBe(true);
  });

  it('mesma identidade DENTRO da janela não é reaberta (mata o loop de reabertura)', () => {
    expect(reopenAllowed(1_000, 1_000 + REOPEN_COOLDOWN_MS - 1)).toBe(false);
  });

  it('no instante exato do fim da janela a reabertura volta a ser permitida', () => {
    expect(reopenAllowed(1_000, 1_000 + REOPEN_COOLDOWN_MS)).toBe(true);
  });

  it('resposta legítima da MESMA identidade minutos depois não é bloqueada', () => {
    expect(reopenAllowed(1_000, 1_000 + REOPEN_COOLDOWN_MS + 60_000)).toBe(true);
  });
});
