import { describe, expect, it } from 'vitest';
import { pickSweepRows } from '@/content/sweep-scope';

function candidate(id: string, unread: boolean) {
  return { row: { id, unread }, unread };
}

describe('seleção de linhas da varredura pelo Escopo temporal', () => {
  const linhas = [candidate('lida-1', false), candidate('nao-lida-1', true), candidate('lida-2', false), candidate('nao-lida-2', true)];

  it('Somente futuras (futureOnly): APENAS as não lidas', () => {
    const rows = pickSweepRows(linhas, 'futureOnly');
    expect(rows.map((row) => row.id)).toEqual(['nao-lida-1', 'nao-lida-2']);
  });

  it('Histórico acessível (accessibleHistory): TODAS as linhas carregadas', () => {
    const rows = pickSweepRows(linhas, 'accessibleHistory');
    expect(rows.map((row) => row.id)).toEqual(['lida-1', 'nao-lida-1', 'lida-2', 'nao-lida-2']);
  });

  it('sem não lidas no modo futureOnly, a varredura não abre nada', () => {
    const rows = pickSweepRows([candidate('lida', false)], 'futureOnly');
    expect(rows).toEqual([]);
  });

  it('lista vazia devolve lista vazia nos dois escopos', () => {
    expect(pickSweepRows([], 'futureOnly')).toEqual([]);
    expect(pickSweepRows([], 'accessibleHistory')).toEqual([]);
  });
});
