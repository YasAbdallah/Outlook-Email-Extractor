import { beforeEach, describe, expect, it } from 'vitest';
import { AuditService } from '@/audit/audit-service';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { ControleFustRepository } from '@/controle-fust/repository-controle';
import { CHAMADO_FUST_STATUS_DEFAULT } from '@/controle-fust/types';
import {
  AbrirControleFustUseCase,
  AtualizarStatusControleUseCase,
  CriarChamadoFustUseCase,
} from '@/controle-fust/use-cases';
import { getDb } from '@/persistence/db';
import { AuditRepository, createRepositories } from '@/persistence/repositories';
import { makeEmail } from '../helpers';
import type { EmailRecord } from '@/shared/types';

/**
 * Teste de travessia ponta a ponta da fatia vertical Controle FUST (Review Focus 7):
 * e-mail real no store `emails` → abrir 2× → status manual → criar chamado
 * (INEP "00012345") → reabrir. Comporta-se como os testes anteriores:
 * fake-indexeddb de verdade, contagens de store — sem mocks.
 * Invariantes da spec: 1 controle, 1 chamado, 1 histórico e o e-mail original
 * INTACTO — o store `emails` é somente leitura para o Controle FUST (Spec §12).
 */

let controles: ControleFustRepository;
let chamados: ChamadosFustRepository;
let audit: AuditService;
let abrir: AbrirControleFustUseCase;
let atualizarStatus: AtualizarStatusControleUseCase;
let criarChamado: CriarChamadoFustUseCase;

beforeEach(() => {
  controles = new ControleFustRepository();
  chamados = new ChamadosFustRepository();
  audit = new AuditService(new AuditRepository());
  abrir = new AbrirControleFustUseCase(controles, audit);
  atualizarStatus = new AtualizarStatusControleUseCase(controles, audit);
  criarChamado = new CriarChamadoFustUseCase(controles, chamados, audit);
});

async function contar(
  store: 'emails' | 'controlesFust' | 'chamadosFust' | 'historicoStatusChamado',
): Promise<number> {
  return (await (await getDb()).getAll(store)).length;
}

describe('Travessia ponta a ponta — Controle FUST', () => {
  it('abrir 2× → status manual → criar chamado → reabrir: 1 controle, 1 chamado, 1 histórico, e-mail intacto', async () => {
    const repos = createRepositories();
    const email = makeEmail();
    await repos.emails.save(email);
    // Referência do e-mail original ANTES de qualquer operação do Controle FUST.
    const salvo: EmailRecord | undefined = await (await getDb()).get('emails', email.id);
    if (!salvo) throw new Error('e-mail fixture deveria estar no store `emails`');
    const eEmailAntes: EmailRecord = salvo;

    // 1. Abrir o mesmo e-mail duas vezes (duplo clique / auto-refresh / reconexão).
    const primeira = await abrir.execute(email);
    expect(primeira.created).toBe(true);

    const segunda = await abrir.execute(email);
    expect(segunda.created).toBe(false);
    expect(segunda.controle.id).toBe(primeira.controle.id);

    // Abrir NUNCA cria chamado nem histórico (Spec §2.1/§10).
    expect(await contar('controlesFust')).toBe(1);
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);

    // 2. Status do controle é manual (Spec §2.5).
    const atualizado = await atualizarStatus.execute(primeira.controle.id, 'EM ANDAMENTO');
    expect(atualizado.statusCodigo).toBe('EM ANDAMENTO');

    // Atualizar status também NUNCA toca em chamados/histórico.
    expect(await contar('chamadosFust')).toBe(0);
    expect(await contar('historicoStatusChamado')).toBe(0);

    // 3. Criação EXPLÍCITA de chamado com INEP preservando zeros à esquerda (Spec §6.1).
    const chamado = await criarChamado.execute(primeira.controle.id, {
      numeroChamadoVivo: 'INC-77777',
      inep: '00012345',
      escola: 'Escola Municipal Exemplo',
      uf: 'SP',
      municipio: 'São Paulo',
    });
    expect(chamado.inep).toBe('00012345');
    expect(chamado.inep).toHaveLength(8);
    expect(chamado.statusCodigo).toBe(CHAMADO_FUST_STATUS_DEFAULT);

    // 4. Reabrir o e-mail: recupera o MESMO controle, já atualizado e vinculado.
    const terceira = await abrir.execute(email);
    expect(terceira.created).toBe(false);
    expect(terceira.controle.id).toBe(primeira.controle.id);
    expect(terceira.controle.statusCodigo).toBe('EM ANDAMENTO');
    expect(terceira.controle.chamadoId).toBe(chamado.id);

    // 5. Estado final do banco: exatamente 1 de cada.
    expect(await contar('controlesFust')).toBe(1);
    expect(await contar('chamadosFust')).toBe(1);
    expect(await contar('historicoStatusChamado')).toBe(1);

    // 6. O e-mail original NUNCA é modificado (Spec §12) — comparação profunda
    //    contra o snapshot do store `emails` capturado antes do fluxo.
    expect(await contar('emails')).toBe(1);
    const salvoDepois: EmailRecord | undefined = await (await getDb()).get('emails', email.id);
    if (!salvoDepois) throw new Error('e-mail fixture deveria continuar no store `emails`');
    const emailDepois: EmailRecord = salvoDepois;
    expect(emailDepois).toEqual(eEmailAntes);
    expect(emailDepois).toEqual(email);

    // 7. O histórico registra o nascimento do chamado com o status inicial.
    const historico = await (await getDb()).getAll('historicoStatusChamado');
    expect(historico).toHaveLength(1);
    expect(historico[0]).toMatchObject({
      chamadoId: chamado.id,
      statusAnterior: null,
      statusNovo: CHAMADO_FUST_STATUS_DEFAULT,
    });
  });
});
