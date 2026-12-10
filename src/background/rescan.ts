import { services } from '@/services';
import type { RuntimeRequest } from '@/shared/types';
import { createCorrelationId } from '@/shared/utils/id';

export const RESCAN_ALARM = 'oee-background-rescan';

/** Alarmes não sofrem o throttling aplicado a timers de abas ocultas/minimizadas. */
export const RESCAN_INTERVAL_MINUTES = 0.5;

export async function scheduleRescanAlarm(): Promise<void> {
  const api = typeof chrome !== 'undefined' ? chrome : undefined;
  if (!api?.alarms) return;
  await api.alarms.create(RESCAN_ALARM, {
    delayInMinutes: RESCAN_INTERVAL_MINUTES,
    periodInMinutes: RESCAN_INTERVAL_MINUTES,
  });
}

/**
 * Pede a cada aba carregada que reescaneie a pasta atualmente aberta.
 * Não navega entre pastas e não abre abas: se a aba do Outlook estiver
 * minimizada ou sem foco, o content script continua ativo e responde.
 */
export async function rescanOpenTabs(): Promise<number> {
  const settings = await services.repos.settings.get();
  if (!settings.monitoringEnabled || !settings.backgroundRescanEnabled) return 0;
  const request: RuntimeRequest = {
    type: 'RESCAN_REQUEST',
    payload: { correlationId: createCorrelationId() },
  };
  return sendToOpenTabs(request);
}

/** Entrega um pedido a todas as abas com content script ativo. */
export async function sendToOpenTabs(request: RuntimeRequest): Promise<number> {
  const api = typeof chrome !== 'undefined' ? chrome : undefined;
  if (!api?.tabs) return 0;

  let delivered = 0;
  for (const tab of await api.tabs.query({})) {
    if (tab.id === undefined) continue;
    try {
      await api.tabs.sendMessage(tab.id, request);
      delivered += 1;
    } catch {
      // Abas sem content script (ou em navegação) são ignoradas com segurança.
    }
  }
  return delivered;
}

/**
 * Pede às abas do Outlook para interromper a varredura em andamento
 * ("Parar varredura"): o content script para o loop entre uma mensagem
 * e a próxima e restaura a leitura do usuário.
 */
export async function cancelSweeps(): Promise<number> {
  return sendToOpenTabs({ type: 'SWEEP_CANCEL' });
}

const OUTLOOK_HOSTS = new Set([
  'outlook.office.com',
  'outlook.office365.com',
  'outlook.cloud.microsoft',
  'outlook.live.com',
]);

function hostOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/**
 * Dispara a leitura assistida (auto-open) nas abas do Outlook: o content
 * script abre cada mensagem da pasta aberta e extrai o conteúdo renderizado.
 * Se nenhuma aba responder (content script perdido após recarga da extensão),
 * o script é reinjetado via `scripting` (permissão + host já declaradas) e o
 * pedido é reenviado — o botão do popup sempre dispara a varredura.
 */
export async function sweepOpenTabs(): Promise<number> {
  const settings = await services.repos.settings.get();
  if (!settings.monitoringEnabled) return 0;
  const request: RuntimeRequest = { type: 'SWEEP_REQUEST' };
  const delivered = await sendToOpenTabs(request);
  if (delivered > 0) return delivered;

  const api = typeof chrome !== 'undefined' ? chrome : undefined;
  if (!api?.scripting || !api?.tabs) return 0;
  const outlookTabs = (await api.tabs.query({})).filter((tab) => OUTLOOK_HOSTS.has(hostOf(tab.url) ?? ''));
  for (const tab of outlookTabs) {
    if (tab.id === undefined) continue;
    try {
      await api.scripting.executeScript({ target: { tabId: tab.id }, files: ['content/outlook-content.js'] });
    } catch {
      // Aba em navegação ou sem acesso: ignorada com segurança.
    }
  }
  return sendToOpenTabs(request);
}
