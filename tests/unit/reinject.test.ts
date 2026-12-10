import { describe, expect, it, vi } from 'vitest';
import { reinjectIntoOpenTabs } from '@/background/reinject';

describe('re-injeção do content script', () => {
  it('injeta em todas as abas do Outlook abertas', async () => {
    const executeScript = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('chrome', {
      scripting: { executeScript },
      tabs: { query: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }, {}]) },
    });

    expect(await reinjectIntoOpenTabs()).toBe(2);
    expect(executeScript).toHaveBeenCalledWith(
      expect.objectContaining({ files: ['content/outlook-content.js'] }),
    );
  });

  it('conta apenas abas em que a injeção succeeds', async () => {
    const executeScript = vi
      .fn()
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('não permitido'));
    vi.stubGlobal('chrome', {
      scripting: { executeScript },
      tabs: { query: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]) },
    });

    expect(await reinjectIntoOpenTabs()).toBe(1);
  });
});
