import {
  GRAPH_API_BASE,
  GRAPH_LOGIN_BASE,
  GRAPH_SCOPES,
} from '@/shared/constants';
import type { Repositories } from '@/persistence/repositories';
import type { GraphAuthState } from '@/shared/types';
import { createId } from '@/shared/utils/id';

/** OAuth 2.0 + PKCE contra o Microsoft Entra ID (Azure AD) usando
 * `chrome.identity.launchWebAuthFlow`. O usuário registra um App ID no
 * Azure e cola em Configurações; o redirect URI da extensão
 * (`chrome.identity.getRedirectURL()`) precisa estar cadastrado no app.
 * O endpoint OAuth segue o tenant configurado (padrão `common`; apps
 * single-tenant precisam do ID/domínio do próprio tenant).
 * Nenhum e-mail sai da máquina: apenas a sessão oficial da própria caixa.
 */

interface TokenResponse {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
}

export interface GraphConnectionStatus {
  connected: boolean;
  accountEmail: string | null;
  clientId: string;
  tenant: string;
  redirectUri: string;
}

const TENANT_PATTERN = /^[a-z0-9][a-z0-9.-]*$/i;

/** Endpoint OAuth do tenant configurado (padrão `common`). */
export function graphAuthority(tenant: string | null | undefined): string {
  const value = (tenant ?? '').trim().toLowerCase();
  const safe = value && TENANT_PATTERN.test(value) ? value : 'common';
  return `${GRAPH_LOGIN_BASE}/${safe}/oauth2/v2.0`;
}

/** Redirect URI que precisa ser cadastrado no App do Azure AD. */
export function graphRedirectUri(): string {
  if (typeof chrome === 'undefined' || !chrome.identity) return 'chrome-extension://<id>/';
  return chrome.identity.getRedirectURL();
}

function base64url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  const verifierBytes = new Uint8Array(32);
  crypto.getRandomValues(verifierBytes);
  const verifier = base64url(verifierBytes);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return { verifier, challenge: base64url(new Uint8Array(digest)) };
}

function buildAuthUrl(
  authority: string,
  clientId: string,
  redirectUri: string,
  state: string,
  codeChallenge: string,
): string {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    response_mode: 'query',
    scope: GRAPH_SCOPES,
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${authority}/authorize?${params.toString()}`;
}

function extractQuery(redirectUrl: string): URLSearchParams {
  return new URL(redirectUrl).searchParams;
}

async function tokenRequest(authority: string, body: Record<string, string>): Promise<TokenResponse> {
  const response = await fetch(`${authority}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body).toString(),
  });
  const json = (await response.json()) as TokenResponse;
  if (!response.ok || json.error) {
    throw new Error(`Graph OAuth: ${json.error ?? response.status} — ${json.error_description ?? ''}`.slice(0, 300));
  }
  return json;
}

/** Fluxo interativo: janela de login da Microsoft → troca do código por tokens. */
export async function connectGraph(
  repos: Repositories,
  clientId: string,
  tenant = 'common',
): Promise<GraphAuthState> {
  if (typeof chrome === 'undefined' || !chrome.identity?.launchWebAuthFlow) {
    throw new Error('chrome.identity indisponível neste contexto');
  }
  const trimmed = clientId.trim();
  if (!trimmed) throw new Error('Informe o App ID (client) do Azure AD antes de conectar');
  const authority = graphAuthority(tenant);
  const redirectUri = graphRedirectUri();
  const state = createId();
  const { verifier, challenge } = await createPkcePair();
  const url = buildAuthUrl(authority, trimmed, redirectUri, state, challenge);

  const redirectResponse = await chrome.identity.launchWebAuthFlow({ url, interactive: true });
  if (!redirectResponse) throw new Error('Fluxo de autenticação cancelado');
  const query = extractQuery(redirectResponse);
  if (query.get('error')) {
    throw new Error(`Graph OAuth: ${query.get('error')} — ${query.get('error_description') ?? ''}`.slice(0, 300));
  }
  if (query.get('state') !== state) throw new Error('Resposta OAuth com state inválido');
  const code = query.get('code');
  if (!code) throw new Error('Resposta OAuth sem código de autorização');

  const tokens = await tokenRequest(authority, {
    client_id: trimmed,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: verifier,
    scope: GRAPH_SCOPES,
  });
  return persistTokens(repos, trimmed, tenant, tokens);
}

async function persistTokens(
  repos: Repositories,
  clientId: string,
  tenant: string,
  tokens: TokenResponse,
): Promise<GraphAuthState> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + (tokens.expires_in ?? 3_600) * 1_000).toISOString();
  let accountEmail: string | null = null;
  try {
    const me = (await fetch(`${GRAPH_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${tokens.access_token ?? ''}` },
    }).then((response) => (response.ok ? response.json() : null))) as { userPrincipalName?: string } | null;
    accountEmail = me?.userPrincipalName ?? null;
  } catch {
    accountEmail = null;
  }
  const state: GraphAuthState = {
    key: 'primary',
    clientId,
    tenant: (tenant ?? '').trim().toLowerCase() || 'common',
    accountEmail,
    accessToken: tokens.access_token ?? null,
    accessTokenExpiresAt: expiresAt,
    refreshToken: tokens.refresh_token ?? null,
    scope: tokens.scope ?? null,
    connectedAt: now.toISOString(),
  };
  return repos.graphAuth.save(state);
}

/** Garante um access token válido; renova com o refresh token quando preciso. */
export async function getValidAccessToken(repos: Repositories): Promise<string> {
  const state = await repos.graphAuth.get();
  if (!state?.accessToken) throw new Error('Microsoft Graph não conectado (conecte em Configurações)');
  const margin = new Date(Date.now() + 60_000).toISOString();
  if (state.accessTokenExpiresAt && state.accessTokenExpiresAt > margin) return state.accessToken;
  if (!state.refreshToken) throw new Error('Sessão do Microsoft Graph expirada — reconecte em Configurações');
  const authority = graphAuthority(state.tenant);
  const tokens = await tokenRequest(authority, {
    client_id: state.clientId,
    grant_type: 'refresh_token',
    refresh_token: state.refreshToken,
    scope: GRAPH_SCOPES,
  });
  const saved = await persistTokens(repos, state.clientId, state.tenant ?? 'common', tokens);
  if (!saved.accessToken) throw new Error('Renovação do token do Graph falhou');
  return saved.accessToken;
}

export async function disconnectGraph(repos: Repositories): Promise<void> {
  await repos.graphAuth.clear();
}

export async function graphStatus(repos: Repositories): Promise<GraphConnectionStatus> {
  const state = await repos.graphAuth.get();
  return {
    connected: Boolean(state?.refreshToken ?? state?.accessToken),
    accountEmail: state?.accountEmail ?? null,
    clientId: state?.clientId ?? '',
    tenant: state?.tenant ?? 'common',
    redirectUri: graphRedirectUri(),
  };
}
