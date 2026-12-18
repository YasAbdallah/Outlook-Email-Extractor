import { z } from 'zod';

/**
 * Cliente da API do Banco de dados `projeto_fust` (serviço `api` do
 * docker-compose). Configuração vem de Configurações (URL + token).
 * A RESPOSTA é validada com Zod — dado externo é entrada não confiável
 * (docs/AGENTS.md §Padrões). O token vai no header `x-api-token`.
 */

export const ChamadoBancoSchema = z.object({
  numeroChamadoVivo: z.string().min(1),
  dataVivo: z.string().nullable(),
  statusCodigo: z.string().min(1),
  descricaoProblema: z.string().nullable(),
  observacao: z.string().nullable(),
  inep: z.string().nullable(),
  nomeEscola: z.string().nullable(),
  uf: z.string().nullable(),
  municipio: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const ChamadosDoBancoSchema = z.object({
  chamados: z.array(ChamadoBancoSchema),
});

export type ChamadoBanco = z.infer<typeof ChamadoBancoSchema>;

/**
 * Placeholders criados pela importação da Planilha PAC apenas para satisfazer
 * `pac.id_chamado`. Não são chamados operacionais: ficam fora da listagem do
 * Controle FUST (o servidor já os exclui; o filtro no cliente protege contra
 * uma API desatualizada).
 */
export const MARCADOR_PLACEHOLDER_PAC = 'Chamado placeholder criado pela importação PAC';

export function ehChamadoPlaceholderPac(
  chamado: Pick<ChamadoBanco, 'numeroChamadoVivo' | 'observacao'>,
): boolean {
  return (
    chamado.numeroChamadoVivo.startsWith('PAC-CSV-') ||
    (chamado.observacao ?? '').startsWith(MARCADOR_PLACEHOLDER_PAC)
  );
}

/** Gravação (modal Controle FUST → POST /chamados, upsert por INC). */
export interface GravacaoChamado {
  numeroChamadoVivo: string;
  inep: string | null;
  escola: string | null;
  uf: string | null;
  municipio: string | null;
  dataVivo: string | null;
  statusCodigo: string;
  descricaoProblema: string | null;
}

const GravacaoSchema = z.object({ ok: z.literal(true), numero: z.string(), statusCodigo: z.string() });

function urlBase(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, '');
}

export class ApiBancoError extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
    this.name = 'ApiBancoError';
  }
}

async function pedir(url: string, token: string, init?: RequestInit): Promise<Response> {
  const resposta = await fetch(url, {
    ...init,
    headers: { 'x-api-token': token, ...(init?.headers ?? {}) },
    // Rede pendurada não pode deixar a UI sem resposta: timeout de 10 s.
    signal: AbortSignal.timeout(10_000),
  });
  if (!resposta.ok) {
    let detalhe = '';
    try {
      const corpo = (await resposta.json()) as { error?: string };
      detalhe = corpo.error ? ` — ${corpo.error}` : '';
    } catch {
      // corpo sem JSON: usa só o status
    }
    throw new ApiBancoError(`API ${resposta.status}${detalhe}`, resposta.status);
  }
  return resposta;
}

/** Lista os chamados do banco (aba Controle FUST). */
export async function listarChamadosDoBanco(
  baseUrl: string,
  token: string,
): Promise<ChamadoBanco[]> {
  if (!urlBase(baseUrl)) throw new ApiBancoError('API do banco não configurada.', null);
  const resposta = await pedir(`${urlBase(baseUrl)}/chamados`, token);
  return ChamadosDoBancoSchema.parse(await resposta.json())
    .chamados.filter((chamado) => !ehChamadoPlaceholderPac(chamado));
}

/** Salva (upsert) um chamado no banco — usado pelo modal ao salvar. */
export async function salvarChamadoNoBanco(
  baseUrl: string,
  token: string,
  gravacao: GravacaoChamado,
): Promise<{ numero: string; statusCodigo: string }> {
  if (!urlBase(baseUrl)) throw new ApiBancoError('API do banco não configurada.', null);
  const resposta = await pedir(`${urlBase(baseUrl)}/chamados`, token, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(gravacao),
  });
  return GravacaoSchema.parse(await resposta.json());
}

/** Testa a conexão (botão em Configurações): GET /chamados com o token. */
export async function testarConexaoBanco(
  baseUrl: string,
  token: string,
): Promise<number> {
  const chamados = await listarChamadosDoBanco(baseUrl, token);
  return chamados.length;
}

/** Origem da URL configurada (para chrome.permissions.request). */
export function origemDaApi(baseUrl: string): string | null {
  try {
    return new URL(urlBase(baseUrl)).origin;
  } catch {
    return null;
  }
}
