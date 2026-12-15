/**
 * Fila serializada de chegadas (ETAPA 2 — plano de correção).
 *
 * Worker ÚNICO: uma tarefa por vez, na ordem de enfileiramento. Chegadas
 * detectadas DURANTE o processamento são acumuladas na mesma fila (nada é
 * descartado) e o teto de lote nunca remove identidades — o limite de
 * concorrência é serialização, não perda.
 *
 * Dedupe por identidade: a mesma identidade pendente/em processamento não é
 * enfileirada duas vezes; ao concluir (ou falhar), pode ser re-enfileirada
 * pelo próximo scan — o cooldown por identidade é quem decide a reabertura.
 */
export interface ArrivalQueueOptions<T> {
  worker: (payload: T, id: string) => Promise<void>;
  onError?: (id: string, error: unknown) => void;
}

interface QueueTask<T> {
  id: string;
  payload: T;
}

export class ArrivalQueue<T> {
  private readonly options: ArrivalQueueOptions<T>;
  private queue: QueueTask<T>[] = [];
  private seen = new Set<string>();
  private running = false;
  private cancelRequested = false;

  constructor(options: ArrivalQueueOptions<T>) {
    this.options = options;
  }

  get size(): number {
    return this.queue.length;
  }

  get processing(): boolean {
    return this.running;
  }

  /** False quando a identidade já está pendente/em processamento. */
  enqueue(id: string, payload: T): boolean {
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    this.queue.push({ id, payload });
    return true;
  }

  /** "Parar varredura": interrompe ENTRE mensagens; pendentes permanecem. */
  requestCancel(): void {
    this.cancelRequested = true;
  }

  /**
   * Processa toda a fila pendente (serial). Uma drenagem em andamento já
   * consome novas chegadas — a segunda chamada simplesmente não duplica.
   */
  async drainPending(): Promise<number> {
    if (this.running) return 0;
    this.running = true;
    this.cancelRequested = false;
    let processed = 0;
    try {
      while (this.queue.length > 0 && !this.cancelRequested) {
        const task = this.queue.shift() as QueueTask<T>;
        try {
          await this.options.worker(task.payload, task.id);
          processed += 1;
        } catch (error) {
          // Falha de UMA mensagem não trava a fila (log no onError).
          this.options.onError?.(task.id, error);
        } finally {
          // Concluída (ou falha): permite re-enfileiramento por scan futuro.
          this.seen.delete(task.id);
        }
      }
    } finally {
      this.running = false;
    }
    return processed;
  }
}
