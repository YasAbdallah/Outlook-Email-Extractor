import { describe, expect, it } from 'vitest';
import { testProfileFields } from '@/extraction/tester';

describe('teste de padrões no editor de perfil', () => {
  const fields = JSON.stringify([
    {
      key: 'ticketNumber',
      label: 'Número do chamado',
      required: true,
      type: 'string',
      methods: [{ type: 'regex', pattern: '\\bINC-\\d{5}\\b', flags: 'i' }],
    },
    {
      key: 'protocolo',
      label: 'Protocolo',
      required: false,
      type: 'string',
      methods: [
        { type: 'visual', mode: 'afterLabel', label: 'Protocolo:' },
        { type: 'ai', instruction: 'extraia' },
      ],
    },
  ]);

  it('extrai o valor do regex na amostra', async () => {
    const outcome = await testProfileFields(fields, 'Número do chamado: INC-12345\nStatus: aberto');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const ticket = outcome.results.find((result) => result.fieldKey === 'ticketNumber');
    expect(ticket?.value).toBe('INC-12345');
    expect(ticket?.method).toBe('regex');
  });

  it('testa fallback visual; métodos seguintes não rodam após match', async () => {
    const outcome = await testProfileFields(fields, 'Protocolo: AB-991');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const results = outcome.results.filter((result) => result.fieldKey === 'protocolo');
    expect(results).toHaveLength(1);
    expect(results[0]?.value).toBe('AB-991');
    expect(results[0]?.method).toBe('visual');
  });

  it('marca IA como não testável quando é o único método', async () => {
    const aiOnly = JSON.stringify([
      { key: 'resumo', label: 'Resumo', required: false, type: 'string', methods: [{ type: 'ai', instruction: 'extraia' }] },
    ]);
    const outcome = await testProfileFields(aiOnly, 'qualquer texto');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.results[0]?.error).toContain('não testável');
  });

  it('informa não encontrado quando a amostra não casa', async () => {
    const outcome = await testProfileFields(fields, 'sem chamado aqui');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    const ticket = outcome.results.find((result) => result.fieldKey === 'ticketNumber');
    expect(ticket?.value).toBeNull();
    expect(ticket?.error).toContain('não encontrado');
  });

  it('recusa JSON inválido e ReDoS', async () => {
    expect(await testProfileFields('{', 'amostra')).toEqual({ ok: false, error: 'JSON inválido' });

    const dangerous = JSON.stringify([
      { key: 'x', label: 'X', required: false, type: 'string', methods: [{ type: 'regex', pattern: '(a+)+' }] },
    ]);
    const outcome = await testProfileFields(dangerous, 'aaa');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.results[0]?.error).toContain('ReDoS');
  });
});
