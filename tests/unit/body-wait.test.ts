import { describe, expect, it } from 'vitest';
import { waitForBody } from '@/content/body-wait';

describe('waitForBody (espera condicional do painel de leitura, ETAPA 5)', () => {
  it('corpo válido na 1ª leitura → ok, 1 tentativa (sem espera desnecessária)', async () => {
    let reads = 0;
    const result = await waitForBody(() => {
      reads += 1;
      return 'Texto do corpo da mensagem com mais de quarenta caracteres, claro.'.slice(0, 60);
    }, { timeoutMs: 200, intervalMs: 10 });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(1);
    expect(reads).toBe(1);
  });

  it('corpo que demora a renderizar → retry automático até ficar válido', async () => {
    let reads = 0;
    const result = await waitForBody(() => {
      reads += 1;
      return reads >= 3 ? 'Corpo renderizado tardiamente com texto suficiente para ser válido.' : null;
    }, { timeoutMs: 500, intervalMs: 10 });
    expect(result.ok).toBe(true);
    expect(result.attempts).toBe(3);
  });

  it('corpo que NUNCA renderiza → falha registrada após a janela, com tentativas contadas', async () => {
    const result = await waitForBody(() => null, { timeoutMs: 120, intervalMs: 30 });
    expect(result.ok).toBe(false);
    expect(result.attempts).toBeGreaterThan(1);
  });

  it('elemento existe mas texto curto NÃO conta como válido (não é só presença no DOM)', async () => {
    const result = await waitForBody(() => 'oi', { timeoutMs: 120, intervalMs: 30 });
    expect(result.ok).toBe(false);
  });
});
