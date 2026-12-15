import { beforeEach, describe, expect, it } from 'vitest';
import { AuditService } from '@/audit/audit-service';
import {
  ControleNaoEncontradoError,
  NumeroDuplicadoError,
} from '@/controle-fust/errors';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { ControleFustRepository } from '@/controle-fust/repository-controle';
import { CONTROLE_FUST_STATUS_DEFAULT } from '@/controle-fust/types';
import {
  AbrirControleFustUseCase,
  AssociarChamadoFustUseCase,
  AtualizarStatusControleUseCase,
  CriarChamadoFustUseCase,
} from '@/controle-fust/use-cases';
import { getDb } from '@/persistence/db';
import { AuditRepository } from '@/persistence/repositories';
import { makeEmail } from '../helpers';
import type { AuditEvent } from '@/shared/types';
import type { ControleFustRecord } from '@/controle-fust/types';

/**
 * Testes dos use-cases do Controle FUST — comportamento REAL sobre fake-indexeddb
 * (contagens de store, não mocks): Spec §2.1/§10 — abrir e-mail NUNCA cria chamado;
 * status é manual; criação/associação de chamado é explícita e auditada.
 */

let controles: ControleFustRepository;
let chamados: ChamadosFustRepository;
let audit: AuditService;
let abrir: AbrirControleFustUseCase;
let atualizarStatus: AtualizarStatusControleUseCase;
let criarChamado: CriarChamadoFustUseCase;
let associarChamado: AssociarChamadoFustUseCase;

beforeEach(() => {
  controles = new ControleFustRepository();
  chamados = new ChamadosFustRepository();
  audit = new AuditService(new AuditRepository());
  abrir = new AbrirControleFustUseCase(controles, audit);
  atualizarStatus = new AtualizarStatusControleUseCase(controles, audit);
  criarChamado = new CriarChamadoFustUseCase(controles, chamados, audit);
  associarChamado = new AssociarChamadoFustUseCase(controles, chamados, audit);
});

async function contar(store: 'controlesFust' | 'chamadosFust' | 'historicoStatusChamado'): Promise<number> {
  return (await (await getDb()).getAll(store)).length;
}

async function eventos(tipo?: string): Promise<AuditEvent[]> {
  const todos = await (await getDb()).getAll('auditEvents');
  return tipo ? todos.filter((evento) => evento.eventType === tipo) : todos;
}

async function controleNoBanco(id: string): Promise<ControleFustRecord> {
  const registro = await (await getDb()).get('controlesFust', id);
  if (!registro) throw new Error(`controle ${id} deveria existir no banco`);
  return registro;
}

describe('AbrirControleFustUseCase', () => {
  it('abrir e-mail cria APENAS o controle — zero chamados e zero histórico', async () => {
    const email = makeEmail();

    const { controle, created } = await abrir.execute(email);

    expect(created).toBe(true);
    expect(controle.statusCodigo).toBe(CONTROLE_FUST_STATUS_DEFAULT);
    expect(controle.chamadoId).toBeNull();
    expect(controle.emailId).toBe(email.id);
    expect(controle.emailIdentityKey).toBe(email.identityKey);

    // A regra da spec: o store de chamados permanece VAZIO.
    expect(await contar('controlesFust')).toBe(1);
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);
  });

  it('reabrir o mesmo e-mail devolve o MESMO controle — nada duplicado, nada implicitamente criado', async () => {
    const email = makeEmail();

    const primeira = await abrir.execute(email);
    expect(await eventos('controle-fust-aberto')).toHaveLength(1);

    const segunda = await abrir.execute(email);

    expect(segunda.created).toBe(false);
    expect(segunda.controle.id).toBe(primeira.controle.id);
    // Reabrir não é mudança real — nenhum evento novo de auditoria.
    expect(await eventos('controle-fust-aberto')).toHaveLength(1);
    expect(await eventos()).toHaveLength(1);
    expect(await contar('controlesFust')).toBe(1);
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);
  });

  it('audita a abertura com details somente primitivos', async () => {
    const email = makeEmail();
    const { controle } = await abrir.execute(email);

    const eventosAbertura = await eventos('controle-fust-aberto');
    expect(eventosAbertura).toHaveLength(1);
    expect(eventosAbertura[0].emailId).toBe(email.id);
    expect(eventosAbertura[0].details).toMatchObject({
      created: true,
      controleId: controle.id,
    });
    for (const valor of Object.values(eventosAbertura[0].details)) {
      expect(['string', 'number', 'boolean']).toContain(typeof valor);
    }
  });
});

describe('AtualizarStatusControleUseCase', () => {
  it('status manual válido atualiza o controle e audita — sem tocar em chamados', async () => {
    const email = makeEmail();
    const { controle } = await abrir.execute(email);

    const atualizado = await atualizarStatus.execute(controle.id, 'EM ANDAMENTO');

    expect(atualizado.statusCodigo).toBe('EM ANDAMENTO');
    expect((await controleNoBanco(controle.id)).statusCodigo).toBe('EM ANDAMENTO');
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);

    const eventosStatus = await eventos('controle-fust-status');
    expect(eventosStatus).toHaveLength(1);
    expect(eventosStatus[0].details).toMatchObject({
      controleId: controle.id,
      statusAnterior: CONTROLE_FUST_STATUS_DEFAULT,
      statusNovo: 'EM ANDAMENTO',
    });
  });

  it('status FORA do domínio rejeita e não altera nada', async () => {
    const email = makeEmail();
    const { controle } = await abrir.execute(email);
    const antes = await controleNoBanco(controle.id);

    await expect(
      // valor fora do domínio em runtime — impossível via tipos, por isso o cast
      atualizarStatus.execute(controle.id, 'STATUS INVENTADO' as never),
    ).rejects.toThrow();

    const depois = await controleNoBanco(controle.id);
    expect(depois.statusCodigo).toBe(CONTROLE_FUST_STATUS_DEFAULT);
    expect(depois.updatedAt).toBe(antes.updatedAt);
    expect(await eventos('controle-fust-status')).toHaveLength(0);
    expect(await contar('chamadosFust')).toBe(0);
  });

  it('controle inexistente rejeita (ControleNaoEncontradoError) e não cria nada', async () => {
    await expect(atualizarStatus.execute('controle-fantasma', 'EM ANDAMENTO')).rejects.toBeInstanceOf(
      ControleNaoEncontradoError,
    );
    expect(await contar('controlesFust')).toBe(0);
    expect(await contar('chamadosFust')).toBe(0);
    expect(await eventos('controle-fust-status')).toHaveLength(0);
  });

  it('status igual ao atual → retorna o registro intacto, sem evento e sem tocar updatedAt', async () => {
    const email = makeEmail();
    const { controle } = await abrir.execute(email);

    const resultado = await atualizarStatus.execute(controle.id, CONTROLE_FUST_STATUS_DEFAULT);

    expect(resultado.statusCodigo).toBe(CONTROLE_FUST_STATUS_DEFAULT);
    const depois = await controleNoBanco(controle.id);
    expect(depois.updatedAt).toBe(controle.updatedAt);
    expect(await eventos('controle-fust-status')).toHaveLength(0);
  });
});

describe('CriarChamadoFustUseCase', () => {
  it('criação explícita cria chamado, vincula o controle e audita o evento', async () => {
    const email = makeEmail();
    const { controle } = await abrir.execute(email);
    expect(await contar('chamadosFust')).toBe(0);

    const chamado = await criarChamado.execute(controle.id, {
      numeroChamadoVivo: 'INC-12345',
      inep: '00012345',
    });

    expect(chamado.numeroChamadoVivo).toBe('INC-12345');
    expect(chamado.inep).toBe('00012345'); // zeros à esquerda preservados como texto
    expect(chamado.statusCodigo).toBe('PENDENTE AGENDAMENTO');
    expect((await controleNoBanco(controle.id)).chamadoId).toBe(chamado.id);
    expect(await contar('chamadosFust')).toBe(1);
    expect(await contar('historicoStatusChamado')).toBe(1);

    const eventosCriacao = await eventos('chamado-fust-criado');
    expect(eventosCriacao).toHaveLength(1);
    expect(eventosCriacao[0].details).toMatchObject({
      controleId: controle.id,
      chamadoId: chamado.id,
      numeroChamadoVivo: 'INC-12345',
    });
  });

  it('INEP fora de 8 caracteres é rejeitado no zod ANTES de qualquer escrita', async () => {
    const { controle } = await abrir.execute(makeEmail());

    // Spec §6.1: "texto de 8 caracteres preservando zeros à esquerda" — 3 e 9 caracteres violam.
    await expect(
      criarChamado.execute(controle.id, { numeroChamadoVivo: 'INC-12345', inep: '123' }),
    ).rejects.toThrow();
    await expect(
      criarChamado.execute(controle.id, { numeroChamadoVivo: 'INC-12345', inep: '000123456' }),
    ).rejects.toThrow();

    // Nada gravado: nem chamado, nem histórico, nem vínculo, nem auditoria.
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);
    expect((await controleNoBanco(controle.id)).chamadoId).toBeNull();
    expect(await eventos('chamado-fust-criado')).toHaveLength(0);
  });

  it('INEP válido de 8 caracteres com zeros à esquerda continua aceito como texto', async () => {
    const { controle } = await abrir.execute(makeEmail());

    const chamado = await criarChamado.execute(controle.id, {
      numeroChamadoVivo: 'INC-99999',
      inep: '00012345',
    });

    expect(chamado.inep).toBe('00012345'); // texto, zeros à esquerda preservados
    expect(await contar('chamadosFust')).toBe(1);
  });

  it('INEP com espaços nas bordas é aparado antes da checagem de 8 caracteres', async () => {
    const { controle } = await abrir.execute(makeEmail());

    const chamado = await criarChamado.execute(controle.id, {
      numeroChamadoVivo: 'INC-88888',
      inep: ' 00012345 ',
    });

    expect(chamado.inep).toBe('00012345');
  });

  it('numeroChamadoVivo só de espaços é rejeitado e nada se altera', async () => {
    const { controle } = await abrir.execute(makeEmail());

    await expect(criarChamado.execute(controle.id, { numeroChamadoVivo: '   ' })).rejects.toThrow();

    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);
    expect((await controleNoBanco(controle.id)).chamadoId).toBeNull();
    expect(await eventos('chamado-fust-criado')).toHaveLength(0);
  });

  it('numeroChamadoVivo duplicado propaga NumeroDuplicadoError e nada se altera', async () => {
    const primeiro = await abrir.execute(makeEmail());
    await criarChamado.execute(primeiro.controle.id, { numeroChamadoVivo: 'INC-12345' });

    const segundo = await abrir.execute(
      makeEmail({ sourceMessageId: 'msg-0002', identityKey: 'msg:msg-0002' }),
    );
    await expect(
      criarChamado.execute(segundo.controle.id, { numeroChamadoVivo: 'INC-12345' }),
    ).rejects.toBeInstanceOf(NumeroDuplicadoError);

    expect(await contar('chamadosFust')).toBe(1);
    expect(await contar('historicoStatusChamado')).toBe(1);
    expect((await controleNoBanco(segundo.controle.id)).chamadoId).toBeNull();
    expect(await eventos('chamado-fust-criado')).toHaveLength(1); // só o primeiro
  });
});

describe('AssociarChamadoFustUseCase', () => {
  it('associa chamado existente ao controle e audita — sem criar outro chamado', async () => {
    const primeiro = await abrir.execute(makeEmail());
    const chamadoOriginal = await criarChamado.execute(primeiro.controle.id, {
      numeroChamadoVivo: 'INC-12345',
    });

    const segundo = await abrir.execute(
      makeEmail({ sourceMessageId: 'msg-0002', identityKey: 'msg:msg-0002' }),
    );
    const associado = await associarChamado.execute(segundo.controle.id, 'INC-12345');

    expect(associado.id).toBe(chamadoOriginal.id);
    expect((await controleNoBanco(segundo.controle.id)).chamadoId).toBe(chamadoOriginal.id);
    expect(await contar('chamadosFust')).toBe(1); // nenhum chamado novo

    const eventosAssociacao = await eventos('chamado-fust-associado');
    expect(eventosAssociacao).toHaveLength(1);
    expect(eventosAssociacao[0].details).toMatchObject({
      controleId: segundo.controle.id,
      chamadoId: chamadoOriginal.id,
      numeroChamadoVivo: 'INC-12345',
    });
  });

  it('reassociar o mesmo chamado ao mesmo controle é idempotente', async () => {
    const primeiro = await abrir.execute(makeEmail());
    await criarChamado.execute(primeiro.controle.id, { numeroChamadoVivo: 'INC-12345' });

    await expect(associarChamado.execute(primeiro.controle.id, 'INC-12345')).resolves.toMatchObject({
      numeroChamadoVivo: 'INC-12345',
    });
    expect(await contar('chamadosFust')).toBe(1);
    expect(await eventos('chamado-fust-associado')).toHaveLength(0); // no-op não audita
  });
});
