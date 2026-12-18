import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiBancoError,
  listarChamadosDoBanco,
  origemDaApi,
  salvarChamadoNoBanco,
  testarConexaoBanco,
} from '@/services/bd-api';
import { makeSettings } from '../helpers';
import { ExtensionSettingsSchema } from '@/shared/schemas';

/** Resposta da API com o formato real do servidor (api/server.mjs). */
const RESPOSTA = {
  chamados: [
    {
      numeroChamadoVivo: 'INC10723129',
      dataVivo: '2026-12-15',
      statusCodigo: 'NORMALIZADO',
      descricaoProblema: 'Equipamento normalizado após intervenção.',
      observacao: null,
      inep: '24296317',
      nomeEscola: 'CMEI JOANITA ARRUDA CAMARA',
      uf: 'DF',
      municipio: 'Brasília',
      createdAt: '2026-12-15T10:00:00.000Z',
      updatedAt: '2026-12-16T08:00:00.000Z',
    },
  ],
};

afterEach(() => vi.unstubAllGlobals());

describe('listarChamadosDoBanco', () => {
  it('GET /chamados com o token no header e resposta validada por Zod', async () => {
    const fetchMocado = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(RESPOSTA), { status: 200, headers: { 'content-type': 'application/json' } }),
    );
    vi.stubGlobal('fetch', fetchMocado);

    const chamados = await listarChamadosDoBanco('http://localhost:3000/', 'segredo');
    expect(chamados).toHaveLength(1);
    expect(chamados[0]?.numeroChamadoVivo).toBe('INC10723129');
    expect(fetchMocado).toHaveBeenCalledWith(
      'http://localhost:3000/chamados',
      expect.objectContaining({ headers: { 'x-api-token': 'segredo' } }),
    );
  });

  it('ignora placeholders da importação PAC (PAC-CSV-* e RITM sem chamado real)', async () => {
    const real = RESPOSTA.chamados[0]!;
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({
          chamados: [
            real,
            {
              ...real,
              numeroChamadoVivo: 'PAC-CSV-0002',
              observacao: 'Chamado placeholder criado pela importação PAC (registro CSV 2).',
            },
            {
              ...real,
              numeroChamadoVivo: 'RITM6280420',
              observacao: 'Chamado placeholder criado pela importação PAC (registro CSV 408).',
            },
            {
              ...real,
              numeroChamadoVivo: 'PAC-CSV-9999',
              observacao: null,
            },
          ],
        }), { status: 200 }),
      ),
    );

    const chamados = await listarChamadosDoBanco('http://localhost:3000', 'segredo');
    expect(chamados.map((chamado) => chamado.numeroChamadoVivo)).toEqual(['INC10723129']);
  });

  it('erro HTTP → ApiBancoError com o detalhe da API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(
        () => new Response(JSON.stringify({ error: 'Token inválido.' }), { status: 401 }),
      ),
    );
    await expect(listarChamadosDoBanco('http://localhost:3000', 'errado')).rejects.toThrow(ApiBancoError);
    await expect(listarChamadosDoBanco('http://localhost:3000', 'errado')).rejects.toThrow('401 — Token inválido.');
  });

  it('sem configuração → erro claro (não chama fetch)', async () => {
    const fetchMocado = vi.fn();
    vi.stubGlobal('fetch', fetchMocado);
    await expect(listarChamadosDoBanco('   ', 'token')).rejects.toThrow('não configurada');
    expect(fetchMocado).not.toHaveBeenCalled();
  });

  it('resposta fora do schema (dado externo) → rejeita', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ chamados: [{ numeroChamadoVivo: '' }] }), { status: 200 }),
      ),
    );
    await expect(listarChamadosDoBanco('http://localhost:3000', 't')).rejects.toThrow();
  });
});

describe('salvarChamadoNoBanco (modal → POST)', () => {
  it('POST com payload completo e resposta validada', async () => {
    const fetchMocado = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ ok: true, numero: 'INC10723129', statusCodigo: 'PENDENTE AGENDAMENTO' }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMocado);

    const resultado = await salvarChamadoNoBanco('http://localhost:3000', 'segredo', {
      numeroChamadoVivo: 'INC10723129',
      inep: '24296317',
      escola: 'CMEI JOANITA ARRUDA CAMARA',
      uf: 'DF',
      municipio: 'Brasília',
      dataVivo: '2026-12-15',
      statusCodigo: 'PENDENTE AGENDAMENTO',
      descricaoProblema: 'FW Down, favor verificar infra.',
    });
    expect(resultado.numero).toBe('INC10723129');
    expect(fetchMocado).toHaveBeenCalledWith(
      'http://localhost:3000/chamados',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ 'x-api-token': 'segredo', 'content-type': 'application/json' }),
      }),
    );
  });

  it('conflito/FK (409) → ApiBancoError com o motivo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: 'Gravação recusada: FK' }), { status: 409 }),
      ),
    );
    await expect(
      salvarChamadoNoBanco('http://localhost:3000', 't', {
        numeroChamadoVivo: 'INC1',
        inep: null,
        escola: null,
        uf: null,
        municipio: null,
        dataVivo: null,
        statusCodigo: 'PENDENTE AGENDAMENTO',
        descricaoProblema: null,
      }),
    ).rejects.toThrow('409');
  });
});

describe('testarConexaoBanco / origemDaApi', () => {
  it('testar devolve a quantidade de chamados', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(RESPOSTA), { status: 200 }),
      ),
    );
    expect(await testarConexaoBanco('http://localhost:3000', 't')).toBe(1);
  });

  it('origemDaApi extrai a origem; inválida → null', () => {
    expect(origemDaApi('http://localhost:3000/')).toBe('http://localhost:3000');
    expect(origemDaApi('não é url')).toBeNull();
  });
});

describe('configurações da API no schema', () => {
  it('defaults vazios quando ausentes (instalação existente)', () => {
    const settings = ExtensionSettingsSchema.parse(makeSettings());
    expect(settings.bdApiBaseUrl).toBe('');
    expect(settings.bdApiToken).toBe('');
  });
});
