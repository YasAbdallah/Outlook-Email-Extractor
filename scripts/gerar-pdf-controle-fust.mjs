// Gera o PDF da pagina wiki da aba Controle FUST (impressao A4, sidebar oculta).
import { chromium } from '@playwright/test';
import { resolve } from 'node:path';

const html = resolve(process.cwd(), 'dist', 'wiki', '17-controle-fust.html');
const out = resolve(process.cwd(), 'docs', 'pdf', 'aba-controle-fust.pdf');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto('file:///' + html.replace(/\\/g, '/'));
await page.addStyleTag({
  content: 'aside { display: none !important; } body { background: #fff !important; color: #0f172a !important; } article { max-width: 100%; padding: 0; } :not(pre) > code { background: #e2e8f0 !important; } th { background: #f1f5f9 !important; } th, td { border-color: #cbd5e1 !important; } a { color: #1d4ed8 !important; }',
});
await page.pdf({ path: out, format: 'A4', margin: { top: '16mm', bottom: '16mm', left: '14mm', right: '14mm' }, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="width:100%;font-size:8px;color:#64748b;text-align:center;padding:0 14mm;">Outlook Email Extractor — Aba Controle FUST — página <span class="pageNumber"></span>/<span class="totalPages"></span></div>' });
await browser.close();
console.log('PDF gerado: ' + out);
