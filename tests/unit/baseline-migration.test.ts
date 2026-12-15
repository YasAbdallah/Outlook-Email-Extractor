import { describe, expect, it } from 'vitest';
import { baselineReadOrder } from '@/background/baseline-migration';

describe('ordem de leitura do baseline (migração cru → slug, ETAPA 3)', () => {
  it('chave canônica (slug) primeiro; nome cru legado como fallback de leitura', () => {
    expect(baselineReadOrder('caixa-de-entrada', 'Caixa de Entrada')).toEqual([
      'caixa-de-entrada',
      'Caixa de Entrada',
    ]);
  });

  it('legado IGUAL à chave canônica não duplica a busca', () => {
    expect(baselineReadOrder('inbox', 'inbox')).toEqual(['inbox']);
  });

  it('sem nome legado: apenas a chave canônica', () => {
    expect(baselineReadOrder('arquivo', undefined)).toEqual(['arquivo']);
    expect(baselineReadOrder('arquivo', null)).toEqual(['arquivo']);
  });

  it('legado vazio/whitespace é ignorado', () => {
    expect(baselineReadOrder('arquivo', '   ')).toEqual(['arquivo']);
  });

  it('nunca devolve a chave canônica duplicada com o legado', () => {
    const keys = baselineReadOrder('k', 'k');
    expect(new Set(keys).size).toBe(keys.length);
  });
});
