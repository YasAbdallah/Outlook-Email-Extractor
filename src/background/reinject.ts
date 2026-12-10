import { SUPPORTED_OUTLOOK_HOSTS } from '@/shared/constants';

function browserApi(): typeof chrome | undefined {
  return typeof chrome !== 'undefined' ? chrome : undefined;
}

function urlPatterns(): string[] {
  return SUPPORTED_OUTLOOK_HOSTS.map((host) => `https://${host}/*`);
}

/**
 * Re-injeta o content script nas abas do Outlook já abertas quando a extensão
 * é instalada/recarregada/reiniciada. Sem isso, abas abertas continuam com o
 * script da carga anterior (contexto invalidado) até um F5 manual.
 *
 * O script é idempotente: a mesma build já ativa em uma aba não executa duas vezes.
 */
export async function reinjectIntoOpenTabs(): Promise<number> {
  const api = browserApi();
  if (!api?.scripting?.executeScript || !api.tabs) return 0;

  let injected = 0;
  for (const tab of await api.tabs.query({ url: urlPatterns() })) {
    if (tab.id === undefined) continue;
    try {
      await api.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/outlook-content.js'],
      });
      injected += 1;
    } catch {
      // Abas em navegação, restritas ou sem permissão são ignoradas com segurança.
    }
  }
  return injected;
}
