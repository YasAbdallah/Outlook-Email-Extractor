import { describe, expect, it } from 'vitest';
import { ArrivalQueue } from '@/content/arrival-queue';

const later = <T,>(value: T): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), 0));

describe('fila de chegadas (worker único, serializada — ETAPA 2)', () => {
  it('10 chegadas enfileiradas são processadas — nenhuma perdida (sem slice)', async () => {
    const processed: number[] = [];
    const queue = new ArrivalQueue<number>({ worker: async (n) => { processed.push(n); } });
    for (let i = 0; i < 10; i += 1) expect(queue.enqueue(`id-${i}`, i)).toBe(true);
    await queue.drainPending();
    expect(processed).toHaveLength(10);
    expect(queue.size).toBe(0);
  });

  it('duplicata (mesma identidade) NÃO é enfileirada duas vezes', async () => {
    const processed: string[] = [];
    const queue = new ArrivalQueue<string>({ worker: async (p) => { processed.push(p); } });
    expect(queue.enqueue('c:conv-1', 'a')).toBe(true);
    expect(queue.enqueue('c:conv-1', 'b')).toBe(false);
    await queue.drainPending();
    expect(processed).toEqual(['a']);
  });

  it('processamento é SERIAL: nunca duas tarefas simultâneas', async () => {
    let active = 0;
    let maxActive = 0;
    const queue = new ArrivalQueue<number>({
      worker: async (n) => {
        active += 1;
        maxActive = Math.max(maxActive, active);
        await later(n);
        active -= 1;
      },
    });
    for (let i = 0; i < 5; i += 1) queue.enqueue(`id-${i}`, i);
    await queue.drainPending();
    expect(maxActive).toBe(1);
  });

  it('chegada detectada DURANTE o processamento é acumulada na MESMA fila', async () => {
    const processed: string[] = [];
    const queue = new ArrivalQueue<string>({
      worker: async (payload) => {
        processed.push(payload);
        if (payload === 'primeira') queue.enqueue('c:nova', 'nova');
      },
    });
    queue.enqueue('c:primeira', 'primeira');
    await queue.drainPending();
    expect(processed).toEqual(['primeira', 'nova']);
  });

  it('cancelamento interrompe ENTRE mensagens; pendentes permanecem e a drenagem retoma', async () => {
    const processed: number[] = [];
    const queue = new ArrivalQueue<number>({
      worker: async (n) => {
        processed.push(n);
        if (n === 1) queue.requestCancel();
      },
    });
    queue.enqueue('a', 0);
    queue.enqueue('b', 1);
    queue.enqueue('c', 2);
    await queue.drainPending();
    expect(processed).toEqual([0, 1]);
    expect(queue.size).toBe(1);
    await queue.drainPending();
    expect(processed).toEqual([0, 1, 2]);
  });

  it('falha de UMA mensagem não trava a fila (erro reportado, restante processado)', async () => {
    const processed: number[] = [];
    const errors: string[] = [];
    const queue = new ArrivalQueue<number>({
      worker: async (n) => {
        if (n === 1) throw new Error('boom');
        processed.push(n);
      },
      onError: (_id, error) => errors.push(error instanceof Error ? error.message : String(error)),
    });
    for (let i = 0; i < 3; i += 1) queue.enqueue(`id-${i}`, i);
    await queue.drainPending();
    expect(processed).toEqual([0, 2]);
    expect(errors).toEqual(['boom']);
  });
});
