import { unzipSync } from 'fflate';
import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { sanitizeDetails } from '@/audit/audit-service';
import { browserDomReader, OutlookAdapter } from '@/content/outlook-adapter';
import { toCsv, toXlsx } from '@/export';
import { makeEmail } from '../helpers';

describe('conteúdo de e-mail como entrada não confiável', () => {
  it('lê texto literal sem executar HTML do e-mail', () => {
    const html = `<!doctype html><html><body>
      <div data-testid="folder-name">Caixa de entrada</div>
      <div data-testid="message-list-item" data-message-id="msg-malicioso">
        <span data-testid="message-sender">&lt;script&gt;window.__pwned=1&lt;/script&gt; &lt;a@b.com&gt;</span>
        <span data-testid="message-subject">&lt;img src=x onerror=alert(1)&gt; Assunto</span>
      </div>
    </body></html>`;
    const dom = new JSDOM(html, { url: 'https://outlook.office.com/mail/folder/Inbox', runScripts: 'dangerously' });
    const adapter = new OutlookAdapter(browserDomReader);
    const candidates = adapter.detectCandidates(dom.window.document, 'https://outlook.office.com/mail/folder/Inbox');

    expect(candidates[0]?.subject).toContain('<img src=x onerror=alert(1)>');
    expect((dom.window as unknown as Record<string, unknown>)['__pwned']).toBeUndefined();
  });

  it('escapa caracteres especiais na exportação', () => {
    const email = makeEmail({ subject: '<script>&"aspas"</script>' });
    expect(toCsv([email])).toContain('"<script>&""aspas""</script>"');
    const sheet = unzipSync(toXlsx([email]))['xl/worksheets/sheet1.xml'];
    expect(new TextDecoder().decode(sheet)).toContain('&lt;script&gt;');
    expect(new TextDecoder().decode(sheet)).not.toContain('<script>');
  });

  it('não grava segredos em detalhes de auditoria', () => {
    expect(sanitizeDetails({ password: 'x', authorization: 'Bearer y', safe: 'ok' })).toEqual({ safe: 'ok' });
  });
});
