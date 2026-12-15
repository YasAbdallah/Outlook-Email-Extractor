import { describe, expect, it } from 'vitest';
import { OutlookAdapter, browserDomReader } from '@/content/outlook-adapter';
import { waitForBody } from '@/content/body-wait';

const adapter = new OutlookAdapter(browserDomReader);
const folder = { folderKey: 'pasta', displayName: 'Pasta' };

function rowWith(innerHTML: string, ariaLabel?: string): HTMLElement {
  const row = document.createElement('div');
  row.setAttribute('role', 'option');
  if (ariaLabel) row.setAttribute('aria-label', ariaLabel);
  row.innerHTML = innerHTML;
  document.body.appendChild(row);
  return row;
}

describe('rowStableKey (bug: identidade com lixo "Item 2 de 3|")', () => {
  it('exige remetente E horário: linha com aria-label só de posição fica FORA do baseline', () => {
    const row = rowWith('', 'Item 2 de 3');
    expect(adapter.rowStableKey(row, folder)).toBeNull();
  });

  it('remetente sem horário NÃO gera identidade (não inventa unicidade)', () => {
    const row = rowWith('<span class="sender">ana@x.com</span>');
    expect(adapter.rowStableKey(row, folder)).toBeNull();
  });

  it('remetente + horário geram a chave estável (comportamento válido preservado)', () => {
    const row = rowWith(
      '<span class="sender">ana@x.com</span><time datetime="2026-12-15T14:26:00Z"></time>',
    );
    const key = adapter.rowStableKey(row, folder);
    expect(key).not.toBeNull();
    expect(key?.startsWith('ana@x.com|')).toBe(true);
  });
});

describe('openedCandidateIdentityKey (registro de ciclo de vida = registro do candidato)', () => {
  it('mensagem aberta com remetente+assunto → identityKey do candidato (não unknown:)', () => {
    document.body.innerHTML = `
      <main>
        <span aria-label="De: ana@x.com">ana@x.com</span>
        <h2>Assunto da mensagem aberta</h2>
        <div class="allowTextSelection">Corpo suficientemente longo para ser considerado um corpo válido de mensagem aqui.</div>
      </main>`;
    const key = adapter.openedCandidateIdentityKey(document, folder);
    expect(key).not.toBeNull();
    expect(key?.startsWith('unknown:')).toBe(false);
  });

  it('painel sem campos identificáveis → null (não inventa identidade volátil)', () => {
    document.body.innerHTML = '<main><div>Sem remetente nem assunto aqui.</div></main>';
    expect(adapter.openedCandidateIdentityKey(document, folder)).toBeNull();
  });
});

describe('regressão: waitForBody continua exigindo texto válido', () => {
  it('corpo curto não é válido', async () => {
    expect((await waitForBody(() => 'oi', { timeoutMs: 60, intervalMs: 20 })).ok).toBe(false);
  });
});
