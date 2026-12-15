import { describe, expect, it } from 'vitest';
import { parseRowLabel } from '@/content/outlook-adapter';

describe('parseRowLabel (bug: "Item N de M" lido como remetente)', () => {
  it('rótulo com posição na lista: posição NÃO é remetente', () => {
    const parsed = parseRowLabel('Item 2 de 3, Ana Silva, Relatório mensal, 15/12/2026');
    expect(parsed.sender).toBe('Ana Silva');
    expect(parsed.subject).toBe('Relatório mensal');
    expect(parsed.sentAt).not.toBeNull();
  });

  it('rótulo APENAS com posição: nenhum campo é inventado', () => {
    expect(parseRowLabel('Item 2 de 3')).toEqual({ sender: null, subject: null, sentAt: null });
  });

  it('posição com outra grafia (sem espaços / em inglês) também é rejeitada', () => {
    expect(parseRowLabel('item 3 de 7, ana@x.com, Assunto')?.sender).toBe('ana@x.com');
    expect(parseRowLabel('Item 1 of 2')?.sender).toBeNull();
  });

  it('rótulo sem posição continua funcionando (comportamento anterior)', () => {
    const parsed = parseRowLabel('Ana Silva, Relatório mensal, 15/12/2026 14:26');
    expect(parsed.sender).toBe('Ana Silva');
    expect(parsed.subject).toBe('Relatório mensal');
    expect(parsed.sentAt).not.toBeNull();
  });
});
