import type { OutlookDomObserver } from '@/content/dom-observer';

/**
 * Gestão de instância do content script: takeover de instâncias antigas,
 * registro da instância ativa e lock COMPARTILHADO de varredura entre
 * contextos de script (sobrevive a re-injeções na mesma aba).
 */

/** Marcador do empacotamento: identifica a versão do script injetado no console. */
export const CONTENT_BUILD = 'iife-4';

const INSTANCE_KEY = '__oee_instance__';

interface ActiveInstance {
  build: string;
  stop: () => void;
}

function hostGlobals(): Record<string, unknown> {
  return globalThis as unknown as Record<string, unknown>;
}

/** True quando a MESMA build já está ativa nesta aba (ex.: re-injeção via scripting). */
function sameBuildActive(): boolean {
  const instance = hostGlobals()[INSTANCE_KEY] as ActiveInstance | undefined;
  return instance?.build === CONTENT_BUILD;
}
/** Assume o lugar de instâncias antigas (carga anterior da extensão). */
function takeoverOldInstance(): void {
  const instance = hostGlobals()[INSTANCE_KEY] as ActiveInstance | undefined;
  if (instance) {
    if (sameBuildActive()) {
      console.info('[OEE] build atual já presente: assumindo o comando da instância existente.');
    }
    try {
      instance.stop();
    } catch {
      // Instância antiga já pode estar morta; segue o jogo.
    }
  }
}

export function registerInstance(observer: OutlookDomObserver): void {
  hostGlobals()[INSTANCE_KEY] = { build: CONTENT_BUILD, stop: () => observer.stop() } satisfies ActiveInstance;
}

/** Lock COMPARTILHADO entre contextos de script (sobrevive a re-injeções na mesma aba). */
const SWEEPING_KEY = '__oee_sweeping__';

export function sharedSweeping(): boolean {
  return hostGlobals()[SWEEPING_KEY] === true;
}

export function setSharedSweeping(value: boolean): void {
  hostGlobals()[SWEEPING_KEY] = value;
}

export { takeoverOldInstance };
