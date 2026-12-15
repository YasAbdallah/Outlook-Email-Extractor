import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';
import { browserDomReader, OutlookAdapter } from '@/content/outlook-adapter';
import { fixture } from '../helpers';

function dom(name: string, url: string): Document {
  return new JSDOM(fixture(name), { url }).window.document;
}

describe('adapter do Outlook (fixtures sintéticas)', () => {
  const adapter = new OutlookAdapter(browserDomReader);

  it('detecta linha NÃO LIDA pelo aria-label e pelo negrito', () => {
    const unread = new JSDOM(`<div role="option" aria-label="NOC FUST, Chamado, 10/12/2026, Não lida"><span>Chamado</span></div>`).window.document.body.firstElementChild!;
    const read = new JSDOM(`<div role="option" aria-label="NOC FUST, Relatório, 10/12/2026"><span>Relatório</span></div>`).window.document.body.firstElementChild!;
    const boldUnread = new JSDOM(`<div role="option"><span style="font-weight: 700">Chamado novo</span></div>`).window.document.body.firstElementChild!;
    expect(adapter.isRowUnread(unread)).toBe(true);
    expect(adapter.isRowUnread(read)).toBe(false);
    expect(adapter.isRowUnread(boldUnread)).toBe(true);
    void dom;
  });

  it('reconhece apenas hosts suportados', () => {
    expect(adapter.isSupportedPage('https://outlook.office.com/mail/folder/Inbox')).toBe(true);
    expect(adapter.isSupportedPage('https://outlook.cloud.microsoft/mail/folder/Inbox')).toBe(true);
    expect(adapter.isSupportedPage('https://outlook.live.com/mail/folder/Inbox')).toBe(true);
    expect(adapter.isSupportedPage('https://exemplo.com/')).toBe(false);
  });

  it('identifica a pasta atual pelo DOM', () => {
    const document = dom('outlook-list.html', 'https://outlook.office.com/mail/folder/Inbox');
    expect(adapter.getFolderInfo(document, 'https://outlook.office.com/mail/folder/Inbox')).toEqual({
      folderKey: 'caixa-de-entrada',
      displayName: 'Caixa de entrada',
    });
  });

  it('limpa estado do Fluent UI colado ao nome da pasta (selecionado + não lidas)', () => {
    const url = 'https://outlook.cloud.microsoft/mail/id/x';
    const html = `<div role="tree"><div role="treeitem" aria-selected="true">Projeto vivo FUSTselecionado3não lidas</div></div>`;
    const document = new JSDOM(html, { url }).window.document;
    expect(adapter.readFolderName(document)).toBe('Projeto vivo FUST');
    expect(adapter.getFolderInfo(document, url)).toEqual({
      folderKey: 'projeto-vivo-fust',
      displayName: 'Projeto vivo FUST',
    });
  });

  it('readFolderName devolve o nome do DOM e null sem indicador (sem fallback de URL)', () => {
    const withIndicator = dom('outlook-list.html', 'https://outlook.cloud.microsoft/mail/id/OpacoID123');
    expect(adapter.readFolderName(withIndicator)).toBe('Caixa de entrada');

    // Sem indicador: null (a varredura automática NUNCA usa fallback de URL —
    // a chave cairia no padrão "Caixa de entrada", que não casa com regras de
    // pastas específicas).
    const bare = new JSDOM('<html><body><div></div></body></html>', { url: 'https://outlook.cloud.microsoft/mail/id/OpacoID123' }).window.document;
    expect(adapter.readFolderName(bare)).toBeNull();
    expect(adapter.getFolderInfo(bare, 'https://outlook.cloud.microsoft/mail/id/OpacoID123').folderKey).toBe('caixa-de-entrada');
  });

  it('sanitiza glifos de ícone e caracteres invisíveis no nome da pasta', () => {
    const url = 'https://outlook.cloud.microsoft/mail/id/x';
    const html = `<div role="tree"><div role="treeitem" aria-selected="true">\uE0A0Projeto Vivo FUST\u200B, 3 selecionado</div></div>`;
    const document = new JSDOM(html, { url }).window.document;
    expect(adapter.getFolderInfo(document, url)).toEqual({
      folderKey: 'projeto-vivo-fust',
      displayName: 'Projeto Vivo FUST',
    });
  });

  it('identifica a pasta selecionada na barra lateral (novo Outlook)', () => {
    const url = 'https://outlook.cloud.microsoft/mail/AAMkAGYyNTk2ZjAx/id/AAQkAAA=';
    const document = dom('outlook-folder-sidebar.html', url);
    expect(adapter.getFolderInfo(document, url)).toEqual({
      folderKey: 'projeto-vivo-fust',
      displayName: 'Projeto Vivo FUST',
    });

    const candidates = adapter.detectCandidates(document, url);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.folderKey).toBe('projeto-vivo-fust');
    expect(candidates[0]?.sender.name).toBe('João Silva');
    expect(candidates[0]?.subject).toBe('Chamado INC-99999');
    expect(candidates[0]?.sentAt).toBe('2026-12-01T09:00:00.000Z');
  });

  it('usa o ID opaco da URL como chave estável quando o DOM não tem nome de pasta', () => {
    const url = 'https://outlook.cloud.microsoft/mail/AAMkAGYyNTk2ZjAx/id/AAQkAAA=';
    const document = new JSDOM('<body><div role="option"></div></body>', { url }).window.document;
    expect(adapter.getFolderInfo(document, url)).toEqual({
      folderKey: 'pasta-aamkagyyntk2',
      displayName: 'pasta AAMkAGYyNTk2',
    });
  });

  it('lê a data do cabeçalho SentReceivedSavedTime sem confundi-la com o assunto', () => {
    const url = 'https://outlook.cloud.microsoft/mail/id/AAQkAAA=';
    const html = `<div role="main">
      <div>
        <span data-testid="message-header-from-button"><span>Suporte &lt;suporte@empresa.com&gt;</span></span>
        <div data-testid="SentReceivedSavedTime" role="heading" aria-level="3">Ter, 08/12/2026 13:57</div>
      </div>
      <h2 class="allowTextSelection">Chamado 1234567</h2>
      <div class="allowTextSelection">Corpo suficientemente longo para o teste da data de recebimento do novo Outlook aqui.</div>
    </div>`;
    const document = new JSDOM(html, { url }).window.document;
    const candidates = adapter.detectCandidates(document, url);
    expect(candidates[0]?.sentAt?.slice(0, 10)).toBe('2026-12-08');
    expect(candidates[0]?.receivedAt?.slice(0, 10)).toBe('2026-12-08');
    expect(candidates[0]?.subject).toBe('Chamado 1234567');
  });

  it('lê linhas com data-testid e linhas apenas com aria-label', () => {
    const url = 'https://outlook.office.com/mail/folder/Inbox';
    const document = dom('outlook-list.html', url);
    const candidates = adapter.detectCandidates(document, url);
    expect(candidates).toHaveLength(3);

    const first = candidates[0];
    expect(first?.sourceMessageId).toBe('msg-0001');
    expect(first?.identityConfidence).toBe('strong');
    expect(first?.sender.address).toBe('joao@empresa.com');
    expect(first?.subject).toBe('Chamado INC-12345 aberto');
    expect(first?.sentAt).toBe('2026-01-15T10:00:00.000Z');
    expect(new Set(candidates.map((item) => item.identityKey)).size).toBe(3);

    const fromLabel = candidates.find((candidate) => candidate.subject === 'Ata da reunião');
    expect(fromLabel?.sender.name).toBe('Pedro Alves');
    expect(fromLabel?.identityConfidence).toBe('fallback');
    expect(fromLabel?.bodyText).toBeNull();
  });

  it('lê o painel de leitura com seletores reais do OWA', () => {
    const url = 'https://outlook.office.com/mail/folder/Archive';
    const document = dom('outlook-message.html', url);
    const candidates = adapter.detectCandidates(document, url);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.bodyText).toContain('INC-54321');
    expect(candidates[0]?.bodyText?.startsWith('Número do chamado')).toBe(true);
    expect(candidates[0]?.identityConfidence).toBe('fallback');
    expect(candidates[0]?.sender.address).toBe('suporte@empresa.com');
    expect(candidates[0]?.subject).toBe('Chamado INC-54321');
    expect(candidates[0]?.sentAt).toBe('2026-02-01T08:00:00.000Z');
    expect(candidates[0]?.receivedAt).toBe('2026-02-01T08:00:00.000Z');
  });

  it('prefere o corpo (maior texto) quando o assunto também usa .allowTextSelection', () => {
    const url = 'https://outlook.cloud.microsoft/mail/id/AAQkAAA=';
    const html = `<div role="main">
      <div><div class="allowTextSelection">Assunto: Reunião de alinhamento</div><div>meta</div></div>
      <div><div class="allowTextSelection">Corpo longo da mensagem com bastante conteúdo para passar do limite mínimo de quarenta caracteres com folga.</div></div>
    </div>`;
    const document = new JSDOM(html, { url }).window.document;
    const candidates = adapter.detectCandidates(document, url);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.subject).toBe('Assunto: Reunião de alinhamento');
    expect(candidates[0]?.bodyText?.startsWith('Corpo longo da mensagem')).toBe(true);
    expect(candidates[0]?.bodyText).not.toContain('Assunto: Reunião');
  });

  it('diagnóstico de varredura mostra contagens por grupo de seletores', () => {
    const listDocument = dom('outlook-list.html', 'https://outlook.office.com/mail/folder/Inbox');
    const listDiagnostics = adapter.diagnose(listDocument, 'https://outlook.office.com/mail/folder/Inbox');
    expect(listDiagnostics.rows).toBe(3);
    expect(listDiagnostics.body).toBe(false);
    expect(listDiagnostics.selectors['messageRow:[role="option"]']).toBe(3);

    const messageDocument = dom('outlook-message.html', 'https://outlook.office.com/mail/folder/Archive');
    const messageDiagnostics = adapter.diagnose(messageDocument, 'https://outlook.office.com/mail/folder/Archive');
    expect(messageDiagnostics.body).toBe(true);
    expect(messageDiagnostics.subject).toBe(true);
    expect(messageDiagnostics.sender).toBe(true);
    expect(messageDiagnostics.sentAt).toBe(true);
    // h1 e div têm classes allowTextSelection; ambos são "last-of-type" entre irmãos do mesmo tipo.
    expect(messageDiagnostics.selectors['body:.allowTextSelection:last-of-type']).toBe(2);
    expect(listDiagnostics.structure?.row).toContain('role=option');
    expect(messageDiagnostics.structure?.body).toContain('.allowTextSelection');
    expect(messageDiagnostics.structure?.detail).toContain('<');
  });

  it('extrai remetente/assunto por title e headings quando o cabeçalho varia', () => {
    const url = 'https://outlook.office.com/mail/id/xyz';
    const html = `<div role="main">
      <div><span title="Ana &lt;ana@corp.com&gt;"></span><h2>Assunto X</h2></div>
      <div class="allowTextSelection">corpo suficientemente longo para o teste de fallback do painel de leitura</div>
    </div>`;
    const document = new JSDOM(html, { url }).window.document;
    const candidates = adapter.detectCandidates(document, url);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.sender.address).toBe('ana@corp.com');
    expect(candidates[0]?.subject).toBe('Assunto X');
    expect(candidates[0]?.bodyText).toContain('corpo suficientemente longo');
  });

  it('linhas são sempre varridas (sem corpo alheio) e o detalhe vence na mesclagem', () => {
    const url = 'https://outlook.cloud.microsoft/mail/id/AAQkAAA=';
    const html = `<div role="main">
      <div><span data-testid="message-header-from-button"><span>Suporte &lt;suporte@empresa.com&gt;</span></span></div>
      <div class="allowTextSelection">Corpo da mensagem aberta com conteúdo suficiente para o teste de mesclagem de candidatos.</div>
    </div>
    <div role="option" data-convid="conv-1">
      <span data-testid="message-sender">Suporte &lt;suporte@empresa.com&gt;</span>
      <span data-testid="message-subject">Chamado INC-77777</span>
    </div>`;
    const document = new JSDOM(`<body>${html}</body>`, { url }).window.document;
    const candidates = adapter.detectCandidates(document, url);
    // Linha e detalhe da MESMA mensagem compartilham identidade → detalhe (com corpo) vence.
    const fromRow = candidates.find((candidate) => candidate.bodyText === null);
    const detail = candidates.find((candidate) => candidate.bodyText !== null);
    expect(fromRow).toBeDefined();
    expect(detail?.bodyText).toContain('Corpo da mensagem aberta');
  });

  it('não retorna candidatos em página não suportada', () => {
    const document = dom('outlook-list.html', 'https://exemplo.com/');
    expect(adapter.detectCandidates(document, 'https://exemplo.com/')).toEqual([]);
  });
});
