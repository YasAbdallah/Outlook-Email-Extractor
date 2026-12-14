import { describe, expect, it } from 'vitest';
import { diffArrivals } from '@/content/arrival-diff';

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

  it('poda conversas que saíram da lista visível', () => {
    const known = new Map<string, string>([['antiga', 'h-antiga']]);
    diffArrivals([row('nova', 'h-nova')], known, true);
    expect(known.has('antiga')).toBe(false);
    expect(known.has('nova')).toBe(true);
  });

  it('preserva os elementos anexados às linhas de chegada (para reabrir)', () => {
    const known = new Map<string, string>([['a', 'h-a']]);
    const result = diffArrivals([row('novo', 'h-novo', 'elemento-dom')], known, true);
    expect(result.arrivals[0]?.element).toBe('elemento-dom');
  });
});
