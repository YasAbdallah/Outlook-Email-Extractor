import { copyFileSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { Marked } from 'marked';

/**
 * Gera uma wiki estática dentro de dist/wiki/ a partir de docs/wiki/*.md.
 * Também copia os .md brutos para consulta. Conteúdo é local e de confiança:
 * ainda assim, HTML cru encontrado no Markdown é escapado na renderização.
 */
const root = process.cwd();
const sourceDir = resolve(root, 'docs', 'wiki');
const outDir = resolve(root, 'dist', 'wiki');
mkdirSync(outDir, { recursive: true });

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const marked = new Marked({ gfm: true });
marked.use({
  renderer: {
    html(token) {
      return escapeHtml(token.text ?? '');
    },
  },
});

const wikiFiles = readdirSync(sourceDir).filter((file) => file.endsWith('.md')).sort();
const pages = wikiFiles.map((file) => {
  const source = readFileSync(resolve(sourceDir, file), 'utf-8');
  return {
    slug: basename(file, '.md'),
    file,
    source,
    label: /^#\s+(.+)$/m.exec(source)?.[1]?.trim() ?? basename(file, '.md'),
    markdownPath: resolve(sourceDir, file),
  };
});

// Relatório de viabilidade é incluído porque a wiki o referencia.
const feasibilityPath = resolve(root, 'docs', 'FEASIBILITY.md');
pages.push({
  slug: 'FEASIBILITY',
  file: 'FEASIBILITY.md',
  source: readFileSync(feasibilityPath, 'utf-8'),
  label: 'Relatório de viabilidade',
  markdownPath: feasibilityPath,
});

const css = `:root { color-scheme: light dark; }
* { box-sizing: border-box; }
body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; line-height: 1.6; }
.layout { display: flex; min-height: 100vh; }
aside { width: 270px; flex-shrink: 0; padding: 20px 14px; border-right: 1px solid #cbd5e1; background: #f8fafc; overflow-y: auto; }
.brand { font-weight: 700; font-size: 15px; margin: 0 8px 4px; }
.brand small { display: block; font-weight: 400; color: #64748b; }
nav { display: flex; flex-direction: column; gap: 2px; margin-top: 16px; }
.nav-link { display: block; padding: 7px 10px; border-radius: 6px; color: #334155; text-decoration: none; font-size: 14px; }
.nav-link:hover { background: #e2e8f0; }
.nav-link.active { background: #2563eb; color: #fff; }
main { min-width: 0; flex: 1; }
article { max-width: 900px; padding: 28px 36px 64px; margin: 0 auto; }
h1 { font-size: 28px; line-height: 1.25; border-bottom: 1px solid #cbd5e1; padding-bottom: 10px; }
h2 { font-size: 21px; margin-top: 32px; }
h3 { font-size: 17px; }
a { color: #2563eb; }
pre { background: #0f172a; color: #e2e8f0; padding: 14px 16px; border-radius: 8px; overflow-x: auto; }
code { font-family: ui-monospace, "Cascadia Code", Consolas, monospace; font-size: 0.92em; }
:not(pre) > code { background: #e2e8f0; padding: 2px 5px; border-radius: 4px; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; display: block; overflow-x: auto; }
th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
th { background: #f1f5f9; }
blockquote { margin: 16px 0; padding: 8px 16px; border-left: 4px solid #2563eb; background: #eff6ff; }
ul, ol { padding-left: 24px; }
hr { border: 0; border-top: 1px solid #cbd5e1; margin: 28px 0; }
@media (prefers-color-scheme: dark) {
  body { background: #0f172a; color: #e2e8f0; }
  aside { background: #1e293b; border-color: #334155; }
  .brand small, .nav-link { color: #cbd5e1; }
  .nav-link:hover { background: #334155; }
  h1, hr { border-color: #334155; }
  th { background: #1e293b; }
  th, td { border-color: #334155; }
  :not(pre) > code { background: #334155; }
  blockquote { background: #172554; }
}`;
writeFileSync(resolve(outDir, 'wiki.css'), css, 'utf-8');

for (const page of pages) {
  const rendered = marked.parse(page.source);
  // Links internos .md viram páginas .html; o ../ dos documentos em docs/ é removido.
  const body = rendered
    .replace(/(href="[^"]+)\.md"/g, '$1.html"')
    .replace(/href="\.\.\//g, 'href="');

  const nav = pages
    .map((item) => `<a class="nav-link${item.slug === page.slug ? ' active' : ''}" href="${item.slug}.html">${escapeHtml(item.label)}</a>`)
    .join('\n    ');

  const html = `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(page.label)} --- Wiki</title>
    <link rel="stylesheet" href="wiki.css" />
  </head>
  <body>
    <div class="layout">
      <aside>
        <p class="brand">Outlook Email Extractor<small>Wiki de uso · v0.1.0</small></p>
        <nav aria-label="Páginas da wiki">
    ${nav}
        </nav>
      </aside>
      <main>
        <article>
${body}
        </article>
      </main>
    </div>
  </body>
</html>
`;

  writeFileSync(resolve(outDir, `${page.slug}.html`), html, 'utf-8');
  copyFileSync(page.markdownPath, resolve(outDir, `${page.slug}.md`));
}

console.log(`Wiki gerada em dist/wiki: ${pages.length} páginas HTML + Markdown`);
