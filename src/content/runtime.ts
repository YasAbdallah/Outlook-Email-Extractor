import { OutlookDomObserver } from '@/content/dom-observer';
import { browserDomReader, OutlookAdapter } from '@/content/outlook-adapter';
import { RuntimeResponseSchema } from '@/shared/schemas';
import type { RuntimeRequest } from '@/shared/types';

/**
 * Plumbing do content script: adapter/observer, mensagens para o service
 * worker, status e o gate de varredura (scanOnce). SEM lógica de página —
 * a orquestração real (scan) fica no outlook-content.ts, registrado aqui
 * via bindScan para evitar ciclo de import.
 */

export interface StatusData {
  monitoringEnabled: boolean;
  debounceMs: number;
  autoOpenEnabled: boolean;
  autoOpenDelayMs: number;
  autoOpenMaxMessages: number;
  folderKey?: string;
}

const statusSchema = RuntimeResponseSchema;
export const adapter = new OutlookAdapter(browserDomReader);
export const observer = new OutlookDomObserver();
let scanning = false;
let contextWarned = false;

/** Janela curta em que mutações geradas pela própria abertura não disparam scan. */
let suppressMutationsUntil = 0;
const MUTATION_SUPPRESS_MS = 2_000;

/** Registra a janela de supressão (abertura de mensagem em chegadas.ts). */
export function suppressMutations(): void {
  suppressMutationsUntil = Date.now() + MUTATION_SUPPRESS_MS;
}

export function contextValid(): boolean {
  try {
    return Boolean(chrome?.runtime?.id);
  } catch {
    return false;
  }
}

export function warnContext(): void {
  if (contextWarned) return;
  contextWarned = true;
  // Sem conteúdo de e-mail nos logs: apenas metadados de operação.
  console.warn(
    '[OEE] contexto da extensão invalidado (a extensão foi recarregada). ' +
      'A nova versão será reinjetada automaticamente; se não for, recarregue a aba do Outlook (F5).',
  );
  observer.stop();
}

export async function send(request: RuntimeRequest): Promise<unknown> {
  if (!contextValid()) {
    warnContext();
    throw new Error('contexto da extensão invalidado');
  }
  const raw = await chrome.runtime.sendMessage(request);
  const parsed = statusSchema.safeParse(raw);
  if (!parsed.success) return null;
  // Resposta de ERRO do background ({ ok: false, error }): PROPAGA — seguir
  // em frente retornava undefined e "pausava" o monitoramento silenciosamente.
  if (parsed.data.ok === false) {
    throw new Error(
      typeof parsed.data.error === 'string' && parsed.data.error
        ? parsed.data.error
        : 'o background recusou a requisição',
    );
  }
  return parsed.data.data;
}

export async function getStatus(): Promise<StatusData> {
  const data = await send({ type: 'GET_STATUS' });
  if (typeof data === 'object' && data !== null) {
    const candidate = data as Partial<StatusData>;
    return {
      monitoringEnabled: candidate.monitoringEnabled !== false,
      debounceMs: typeof candidate.debounceMs === 'number' ? candidate.debounceMs : 350,
      autoOpenEnabled: candidate.autoOpenEnabled === true,
      autoOpenDelayMs:
        typeof candidate.autoOpenDelayMs === 'number' && candidate.autoOpenDelayMs >= 300
          ? candidate.autoOpenDelayMs
          : 1_500,
      autoOpenMaxMessages:
        typeof candidate.autoOpenMaxMessages === 'number' && candidate.autoOpenMaxMessages >= 1
          ? candidate.autoOpenMaxMessages
          : 25,
    };
  }
  return { monitoringEnabled: false, debounceMs: 350, autoOpenEnabled: false, autoOpenDelayMs: 1_500, autoOpenMaxMessages: 25 };
}

// Inversão de dependência: scanOnce (base) executa o scan real, que fica no
// orquestrador porque orquestra chegadas/varredura (e ele importa runtime).
// O orquestrador registra o scan aqui — runtime continua sendo a base, sem
// ciclo de import.
let scanRunner: (includeRows: boolean) => Promise<void> = async () => undefined;

export function bindScan(runner: (includeRows: boolean) => Promise<void>): void {
  scanRunner = runner;
}

export async function runScan(includeRows: boolean): Promise<void> {
  await scanRunner(includeRows);
}

/** Evita varreduras concorrentes entre observer, alarme e mudança de visibilidade. */
export async function scanOnce(includeRows = true): Promise<void> {
  if (scanning) return;
  // Mutações geradas pela PRÓPRIA abertura (openRow) não disparam varredura:
  // sem esta supressão, openRow → mutação → scan realimentava o loop (P1).
  if (Date.now() < suppressMutationsUntil) return;
  scanning = true;
  try {
    await runScan(includeRows);
  } catch (error) {
    if (error instanceof Error && error.message.includes('invalidado')) {
      warnContext();
      return;
    }
    console.warn('[OEE] falha na varredura:', error instanceof Error ? error.message.slice(0, 200) : error);
  } finally {
    scanning = false;
  }
}
