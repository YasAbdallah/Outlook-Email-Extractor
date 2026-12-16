import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuditService } from '@/audit/audit-service';
import { DetectEmailsUseCase } from '@/core/use-cases/detect-email';
import { ProcessEmailUseCase } from '@/core/use-cases/process-email';
import { createDefaultExtractors } from '@/extraction/orchestrator';
import { connectGraph, getValidAccessToken, graphStatus } from '@/graph/auth';
import { htmlToText, matchGraphFolder, messagesUrl } from '@/graph/client';
import { GraphSweepUseCase } from '@/graph/sweep';
import { createRepositories } from '@/persistence/repositories';
import { makeProfile, makeRule } from '../helpers';

afterEach(() => vi.unstubAllGlobals());

function graphJson(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

describe('Microsoft Graph — cliente', () => {
  it('converte corpo HTML em texto preservando blocos e entidades', () => {
    const html = '<html><head><style>p{color:red}</style></head><body><div>Descrição:&nbsp;falha de <b>gerência</b></div><p>Segunda linha</p><br><p>Terceira</p></body></html>';
    const text = htmlToText(html);
    expect(text).toContain('Descrição: falha de gerência');
    expect(text).toContain('\nSegunda linha');
    expect(text).toContain('\nTerceira');
    expect(text).not.toContain('<');
  });

  it('casa pasta Graph pelo nome normalizado', () => {
    const folders = [
      { id: 'A', displayName: 'Projeto Vivo FUST' },
      { id: 'B', displayName: 'Cancelados' },
    ];
    expect(matchGraphFolder(folders, 'projeto-vivo-fust')?.id).toBe('A');
    expect(matchGraphFolder(folders, 'cancelados')?.id).toBe('B');
    expect(matchGraphFolder(folders, 'inexistente')).toBeUndefined();
  });

  it('URL de mensagens inclui corpo e filtro de não lidas quando futureOnly', () => {
    const completa = decodeURIComponent(messagesUrl('folder-1', false));
    expect(completa).toContain('$select=');
    expect(completa).toContain('body');
    expect(completa).not.toContain('isRead eq false');
    const naoLidas = decodeURIComponent(messagesUrl('folder-1', true)).replace(/\+/g, ' ');
    expect(naoLidas).toContain('$filter=isRead eq false');
  });
});

describe('Microsoft Graph — autenticação', () => {
  it('status indica desconectado e expõe o redirect URI', async () => {
    vi.stubGlobal('chrome', { identity: { getRedirectURL: () => 'https://abcdef.chromiumapp.org/' } });
    const repos = createRepositories();
    const status = await graphStatus(repos);
    expect(status.connected).toBe(false);
    expect(status.redirectUri).toBe('https://abcdef.chromiumapp.org/');
  });

  it('fluxo de conexão troca o código por tokens e persiste o estado (endpoint do tenant)', async () => {
    // O redirect do Chrome traz os parâmetros na query; o mock ecoa o state gerado
    // e registra a URL de autorização para verificar o endpoint do tenant.
    let authorizeUrl = '';
    const launchWebAuthFlow = vi.fn(async (options: { url: string }) => {
      authorizeUrl = options.url;
      const url = new URL(options.url);
      return `https://abcdef.chromiumapp.org/?code=auth-code-1&state=${url.searchParams.get('state')}`;
    });
    vi.stubGlobal('chrome', { identity: { getRedirectURL: () => 'https://abcdef.chromiumapp.org/', launchWebAuthFlow } });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(graphJson({ access_token: 'at-1', refresh_token: 'rt-1', expires_in: 3_600, scope: 'Mail.Read' }))
      .mockResolvedValueOnce(graphJson({ userPrincipalName: 'noc@telefonica.com' }));
    vi.stubGlobal('fetch', fetchMock);

    const repos = createRepositories();
    const state = await connectGraph(repos, 'client-id-1', 'suaempresa.onmicrosoft.com');
    // App single-tenant (AADSTS50194): endpoint específico do tenant, não /common.
    expect(authorizeUrl).toContain('/suaempresa.onmicrosoft.com/oauth2/v2.0/authorize');
    expect(state.accessToken).toBe('at-1');
    expect(state.refreshToken).toBe('rt-1');
    expect(state.tenant).toBe('suaempresa.onmicrosoft.com');
    expect(state.accountEmail).toBe('noc@telefonica.com');

    const status = await graphStatus(repos);
    expect(status.connected).toBe(true);
    expect(status.tenant).toBe('suaempresa.onmicrosoft.com');

    // Token ainda válido: reuso sem nova requisição.
    const token = await getValidAccessToken(repos);
    expect(token).toBe('at-1');
    // Renovação (se necessária) usaria o mesmo tenant persistido.
  });
});

describe('Microsoft Graph — varredura em massa', () => {
  function graphSetup() {
    const repos = createRepositories();
    const audit = new AuditService(repos.audit);
    const extractors = createDefaultExtractors();
    const process = new ProcessEmailUseCase(repos, audit, extractors);
    const detect = new DetectEmailsUseCase(repos, audit, async (emailId, correlationId) => {
      await process.execute(emailId, correlationId);
    });
    const sweep = new GraphSweepUseCase(repos, audit, detect);
    return { repos, audit, detect, sweep };
  }

  function message(id: string, body: string, overrides: Record<string, unknown> = {}) {
    return {
      id,
      conversationId: `conv-${id}`,
      subject: 'Chamado INC-12345',
      body: { content: `<p>Número do chamado: INC-12345</p><p>Status: aberto</p>${body}` },
      from: { emailAddress: { name: 'NOC', address: 'noc@empresa.com' } },
      receivedDateTime: '2026-01-15T10:00:00Z',
      isRead: false,
      ...overrides,
    };
  }

  it('desabilitado por padrão: nada é buscado', async () => {
    const { repos, sweep } = graphSetup();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const result = await sweep.execute();
    expect(result.skipped).toBe('graph-disabled');
    expect(fetchMock).not.toHaveBeenCalled();
    void repos;
  });

  it('busca mensagens com corpo em lote e roda o pipeline normal (regra + perfil)', async () => {
    const { repos, sweep } = graphSetup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.rules.save(
      makeRule({ profileId: profile.id, processingMode: 'automatic', folderKeys: ['Cancelados'] }),
    );
    await repos.settings.save({ ...defaultSettings(), graphEnabled: true, graphClientId: 'client-1' });

    const tokenState = await repos.graphAuth.get();
    // Estado de auth válido injetado diretamente (o fluxo OAuth é testado acima).
    await repos.graphAuth.save({
      key: 'primary',
      clientId: 'client-1',
      accountEmail: 'noc@telefonica.com',
      accessToken: 'token-teste',
      accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      refreshToken: 'rt',
      scope: null,
      connectedAt: new Date().toISOString(),
    });
    void tokenState;

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(graphJson({ value: [{ id: 'A', displayName: 'Cancelados', parentFolderId: null }] }))
      .mockResolvedValueOnce(graphJson({ value: [] })) // childFolders (nível 2) vazio
      .mockResolvedValueOnce(graphJson({ value: [message('m-1', 'primeiro')] }))
      .mockResolvedValueOnce(graphJson({ value: [] }));
    vi.stubGlobal('fetch', fetchMock);

    const result = await sweep.execute();
    expect(result.folders).toBe(1);
    expect(result.fetched).toBe(1);
    expect(fetchMock.mock.calls.some((call) => String(call[0]).includes('/me/mailFolders/A/messages'))).toBe(true);

    // Pipeline completo: registro criado e extraído pelo perfil.
    const email = (await repos.emails.list())[0]!;
    expect(email.status).toBe('completed');
    expect(email.originalBodyText).toContain('INC-12345');
    const runs = await repos.runs.listByEmail(email.id);
    expect(runs[0]?.results[0]?.value).toBe('INC-12345');
  });

  it('escopo temporal futureOnly busca apenas não lidas; accessibleHistory busca tudo', async () => {
    const { repos, sweep } = graphSetup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.rules.save(
      makeRule({ profileId: profile.id, processingMode: 'automatic', folderKeys: ['Cancelados'], historyMode: 'accessibleHistory' }),
    );
    await repos.settings.save({ ...defaultSettings(), graphEnabled: true, graphClientId: 'client-1' });
    await repos.graphAuth.save({
      key: 'primary',
      clientId: 'client-1',
      accountEmail: null,
      accessToken: 'token-teste',
      accessTokenExpiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      refreshToken: null,
      scope: null,
      connectedAt: new Date().toISOString(),
    });

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(graphJson({ value: [{ id: 'A', displayName: 'Cancelados', parentFolderId: null }] }))
      .mockResolvedValueOnce(graphJson({ value: [] })) // childFolders (nível 2) vazio
      .mockResolvedValueOnce(graphJson({ value: [message('m-1', '', { isRead: true })] }))
      .mockResolvedValueOnce(graphJson({ value: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await sweep.execute();
    const messagesCall = fetchMock.mock.calls.find((call) => String(call[0]).includes('/messages'))![0] as string;
    // Histórico acessível: SEM filtro de não lidas (acervo completo).
    expect(decodeURIComponent(messagesCall)).not.toContain('isRead eq false');
  });
});

function defaultSettings() {
  return {
    schemaVersion: 1,
    monitoringEnabled: true,
    notificationsEnabled: false,
    badgeEnabled: true,
    backgroundRescanEnabled: true,
    autoOpenEnabled: false,
    autoOpenDelayMs: 1500,
    autoOpenMaxMessages: 25,
    theme: 'dark' as const,
    locale: 'pt-BR' as const,
    externalAiEnabled: false,
    maxBodyChars: 500_000,
    detectionDebounceMs: 350,
    historyDefault: 'futureOnly' as const,
    graphEnabled: false,
    graphClientId: '',
    graphTenant: 'common',
    bdApiBaseUrl: '',
    bdApiToken: '',
  };
}
