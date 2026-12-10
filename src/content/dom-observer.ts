export interface ObserverCallbacks {
  getFolderKey(): string;
  onMutation(): void | Promise<void>;
  onRouteChange(folderKey: string): void | Promise<void>;
}

/**
 * Observador único e debounced. Monitora apenas mudanças do DOM — não é API de eventos
 * de e-mail e não pressupõe que todas as mensagens da pasta estejam carregadas.
 *
 * O controle de instância única fica no host (content script) via `__oee_instance__`,
 * permitindo que uma nova carga da extensão assuma (takeover) o observador antigo.
 */
export class OutlookDomObserver {
  private observer: MutationObserver | undefined;
  private currentRoute = '';
  private disposed = false;
  private unsubscribe: (() => void) | undefined;

  start(callbacks: ObserverCallbacks, debounceMs: number): void {
    if (this.observer) return;
    this.currentRoute = callbacks.getFolderKey();
    this.disposed = false;

    const schedule = debounce(() => void this.handle(callbacks), debounceMs);

    this.observer = new MutationObserver(() => schedule());
    this.observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'aria-label', 'data-testid', 'aria-current', 'title'],
    });

    const onPopState = (): void => schedule();
    window.addEventListener('popstate', onPopState);
    this.unsubscribe = () => {
      window.removeEventListener('popstate', onPopState);
      schedule.cancel();
    };
  }

  stop(): void {
    this.disposed = true;
    this.observer?.disconnect();
    this.observer = undefined;
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  private async handle(callbacks: ObserverCallbacks): Promise<void> {
    if (this.disposed) return;
    const route = callbacks.getFolderKey();
    if (route !== this.currentRoute) {
      this.currentRoute = route;
      await callbacks.onRouteChange(route);
    }
    await callbacks.onMutation();
  }
}

function debounce<T extends (...args: never[]) => void>(fn: T, waitMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastArgs: Parameters<T> | undefined;

  const wrapped = (...args: Parameters<T>): void => {
    lastArgs = args;
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      if (lastArgs) fn(...lastArgs);
      lastArgs = undefined;
    }, waitMs);
  };

  wrapped.cancel = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    lastArgs = undefined;
  };

  return wrapped;
}
