/**
 * Espera CONDICIONAL pelo corpo do painel de leitura (ETAPA 5).
 *
 * A presença do elemento no DOM NÃO basta: só um texto válido (≥40 chars,
 * mesmo critério de `readOpenedBody`) encerra a espera. Polling com backoff
 * progressivo dentro de uma janela configurável; o esgotamento é reportado
 * (e o chamador registra a falha) em vez de gravar um registro sem corpo.
 */
export interface BodyWaitOptions {
  /** Janela total de espera (default 8 s). */
  timeoutMs?: number;
  /** Passo inicial; cresce progressivamente (1×, 2×, 3×…). */
  intervalMs?: number;
}

export interface BodyWaitResult {
  ok: boolean;
  attempts: number;
}

const MIN_BODY_CHARS = 40;

export async function waitForBody(
  read: () => string | null,
  options: BodyWaitOptions = {},
): Promise<BodyWaitResult> {
  const timeoutMs = options.timeoutMs ?? 8_000;
  const intervalMs = options.intervalMs ?? 600;
  const start = Date.now();
  let attempts = 0;
  let delay = intervalMs;
  while (Date.now() - start < timeoutMs) {
    attempts += 1;
    const text = read();
    if (text !== null && text.trim().length >= MIN_BODY_CHARS) {
      return { ok: true, attempts };
    }
    if (Date.now() - start + delay >= timeoutMs) break;
    await new Promise((resolve) => setTimeout(resolve, delay));
    delay *= 2;
  }
  return { ok: false, attempts };
}
