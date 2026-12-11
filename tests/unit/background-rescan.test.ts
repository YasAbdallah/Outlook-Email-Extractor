import { afterEach, describe, expect, it, vi } from 'vitest';
import { rescanOpenTabs, scheduleRescanAlarm } from '@/background/rescan';
import { services } from '@/services';import { DEFAULT_SETTINGS } from '@/shared/constants';
import { ExtensionSettingsSchema, RuntimeRequestSchema } from '@/shared/schemas';
import type { RuntimeRequest } from '@/shared/types';

afterEach(() => vi.unstubAllGlobals());

describe('verificação em segundo plano', () => {
  it('o schema aceita a solicitação de revarredura', () => {
    const request: RuntimeRequest = { type: 'RESCAN_REQUEST', payload: { correlationId: 'corr-1' } };
    expect(RuntimeRequestSchema.safeParse(request).success).toBe(true);
    expect(RuntimeRequestSchema.safeParse({ type: 'RESCAN_REQUEST' }).success).toBe(false);
    expect(RuntimeRequestSchema.safeParse({ type: 'SWEEP_CANCEL' }).success).toBe(true);
    expect(ExtensionSettingsSchema.parse(DEFAULT_SETTINGS).backgroundRescanEnabled).toBe(true);
  });

  it('SWEEP_CANCEL entrega o pedido de interrupção às abas', async () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('chrome', {
      tabs: { query: vi.fn().mockResolvedValue([{ id: 7 }, { id: 8 }]), sendMessage },
    });
    const { handleRequest } = await import('@/background/message-router');

    const response = await handleRequest({ type: 'SWEEP_CANCEL' });
    expect(response).toEqual({ ok: true, data: { delivered: 2 } });
    expect(sendMessage).toHaveBeenCalledWith(7, expect.objectContaining({ type: 'SWEEP_CANCEL' }));
    expect(sendMessage).toHaveBeenCalledWith(8, expect.objectContaining({ type: 'SWEEP_CANCEL' }));
    const events = await services.repos.audit.listAll();
    expect(events.some((event) => event.eventType === 'sweep-cancel-requested')).toBe(true);
  });

  it('agenda alarme com periodicidade curta', async () => {
    const create = vi.fn();
    vi.stubGlobal('chrome', { alarms: { create } });
    await scheduleRescanAlarm();
    expect(create).toHaveBeenCalledWith(
      'oee-background-rescan',
      expect.objectContaining({ periodInMinutes: 0.5 }),
    );
  });

  it('envia revarredura para abas carregadas quando habilitado', async () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('chrome', {
      tabs: {
        query: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }, {}]),
        sendMessage,
      },
    });
    await services.repos.settings.save({ ...DEFAULT_SETTINGS, monitoringEnabled: true, backgroundRescanEnabled: true });

    expect(await rescanOpenTabs()).toBe(2);
    expect(sendMessage).toHaveBeenCalledTimes(2);
    expect(sendMessage).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ type: 'RESCAN_REQUEST', payload: expect.objectContaining({ correlationId: expect.any(String) }) }),
    );
  });

  it('não envia nada quando desabilitado', async () => {
    const sendMessage = vi.fn();
    vi.stubGlobal('chrome', {
      tabs: { query: vi.fn().mockResolvedValue([{ id: 1 }]), sendMessage },
    });
    await services.repos.settings.save({ ...DEFAULT_SETTINGS, backgroundRescanEnabled: false });

    expect(await rescanOpenTabs()).toBe(0);
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('SWEEP_FOLDER reseta o contador e entrega SWEEP_REQUEST às abas (modo DOM)', async () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('chrome', {
      tabs: { query: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]), sendMessage },
    });
    const { addSweepExtracted, getSweepExtracted } = await import('@/background/scan-stats');
    const { handleRequest } = await import('@/background/message-router');

    addSweepExtracted(5);
    expect(getSweepExtracted()).toBe(5);

    // Graph desabilitado por padrão: modo DOM, resposta com a quantidade de abas.
    const response = await handleRequest({ type: 'SWEEP_FOLDER' });
    expect(response).toEqual({ ok: true, data: { delivered: 2, mode: 'dom' } });
    expect(getSweepExtracted()).toBe(0);
    expect(sendMessage).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ type: 'SWEEP_REQUEST' }),
    );
  });
});
