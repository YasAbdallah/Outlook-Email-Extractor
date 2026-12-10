import { describe, expect, it, vi } from 'vitest';
import { sanitizeDetails } from '@/audit/audit-service';
import { assertTransition, canTransition } from '@/core/status/transitions';
import { debounce } from '@/shared/utils/debounce';
import { computeIdentity } from '@/shared/utils/identity';
import { buildNormalizedBody, normalizeBodyText } from '@/shared/utils/text';

describe('identidade da mensagem', () => {
  it('prefere ID exposto pela interface', () => {
    const identity = computeIdentity({
      sourceMessageId: 'AAMkAGI123456',
      attributes: {},
      sender: { address: 'a@b.com' },
      subject: 'x',
      sentAt: '2026-01-01T00:00:00Z',
      bodyText: 'corpo',
    });
    expect(identity.identityConfidence).toBe('strong');
    expect(identity.identityKey).toBe('msg:AAMkAGI123456');
  });

  it('rejeita conversation ID como ID de mensagem', () => {
    const identity = computeIdentity({
      sourceMessageId: 'conversation-123456',
      attributes: { conversationId: 'conv-999' },
      sender: { address: 'a@b.com' },
      subject: 'x',
      sentAt: '2026-01-01T00:00:00Z',
      bodyText: 'corpo',
    });
    expect(identity.identityConfidence).toBe('fallback');
    expect(identity.identityKey).toMatch(/^fp:/);
  });

  it('usa atributo DOM documentado quando disponível', () => {
    const identity = computeIdentity({
      sourceMessageId: null,
      attributes: { messageId: 'item-abcdef' },
      sender: { address: 'a@b.com' },
      subject: null,
      sentAt: null,
      bodyText: null,
    });
    expect(identity.identityConfidence).toBe('strong');
    expect(identity.identityKey).toBe('dom:item-abcdef');
  });

  it('marca identidade incerta quando não há campos estáveis', () => {
    const identity = computeIdentity({
      sourceMessageId: null,
      attributes: {},
      sender: { address: null },
      subject: null,
      sentAt: null,
      bodyText: null,
    });
    expect(identity.identityConfidence).toBe('uncertain');
  });

  it('fingerprint é independente do corpo (linha sem corpo == mensagem aberta)', () => {
    const base = {
      sourceMessageId: null,
      attributes: {},
      sender: { address: 'a@b.com' },
      subject: 'Assunto X',
      sentAt: '2026-12-08T10:00:00.000Z',
    };
    const semCorpo = computeIdentity({ ...base, bodyText: null });
    const comCorpo = computeIdentity({ ...base, bodyText: 'Corpo inteiro da mensagem' });
    expect(comCorpo.identityConfidence).toBe('fallback');
    expect(semCorpo.identityKey).toBe(comCorpo.identityKey);
  });
});

describe('normalização e transições', () => {
  it('normaliza sem alterar o original', () => {
    const original = 'Olá\u200B   mundo\r\n\r\n\r\nFim';
    expect(normalizeBodyText(original)).toBe('Olá mundo\n\nFim');
    expect(original).toContain('\u200B');
  });

  it('corpo tratado corta antes da assinatura (Atenciosamente/Att/--)', () => {
    const comAssinatura = 'Dados do chamado: INC-12345\nPrazo: amanhã\n\nAtenciosamente,\nJoão Silva\nTelefone 11 9999-0000';
    const tratado = buildNormalizedBody(comAssinatura);
    expect(tratado).toBe('Dados do chamado: INC-12345\nPrazo: amanhã');
    expect(tratado).not.toContain('João Silva');

    const comDelimitador = 'Corpo do e-mail com as informações do sistema.\n-- \nAssinatura automática';
    expect(buildNormalizedBody(comDelimitador)).toBe('Corpo do e-mail com as informações do sistema.');

    const semAssinatura = 'Mensagem sem assinatura no final.';
    expect(buildNormalizedBody(semAssinatura)).toBe('Mensagem sem assinatura no final.');

    // Assinatura colada ao início não pode apagar todo o corpo.
    expect(buildNormalizedBody('Atenciosamente, João')).toBe('Atenciosamente, João');

    // Citação de resposta também é cortada.
    const resposta = 'Concordo com o prazo.\n\n-----Mensagem original-----\nDe: Ana <ana@x.com>';
    expect(buildNormalizedBody(resposta)).toBe('Concordo com o prazo.');
  });

  it('apenas transições válidas de status', () => {
    expect(canTransition('pending', 'processing')).toBe(true);
    expect(canTransition('completed', 'processing')).toBe(true);
    expect(canTransition('ignored', 'completed')).toBe(false);
    expect(() => assertTransition('ignored', 'completed')).toThrow(/inválida/);
  });
});

describe('auditoria', () => {
  it('remove segredos, objetos aninhados e limita tamanho', () => {
    const details = sanitizeDetails({
      apiKey: 'segredo',
      token: 'abc',
      safe: 'ok',
      nested: { a: 1 },
      long: 'x'.repeat(2_000),
    });
    expect(details).not.toHaveProperty('apiKey');
    expect(details).not.toHaveProperty('token');
    expect(details).not.toHaveProperty('nested');
    expect(details.safe).toBe('ok');
    expect(String(details.long).length).toBe(1_000);
  });
});

describe('debounce', () => {
  it('executa apenas uma vez e permite cancelar', () => {
    vi.useFakeTimers();
    const fn = vi.fn();
    const debounced = debounce(fn, 100);
    debounced();
    debounced();
    vi.advanceTimersByTime(99);
    expect(fn).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(fn).toHaveBeenCalledTimes(1);
    debounced();
    debounced.cancel();
    vi.advanceTimersByTime(200);
    expect(fn).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
