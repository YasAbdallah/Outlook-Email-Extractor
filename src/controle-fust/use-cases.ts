import { AuditService } from '@/audit/audit-service';
import { ControleNaoEncontradoError } from '@/controle-fust/errors';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { ControleFustRepository } from '@/controle-fust/repository-controle';
import {
  CONTROLE_FUST_STATUSES,
  type ChamadoFustRecord,
  type ControleFustRecord,
  type ControleFustStatus,
} from '@/controle-fust/types';
import { z } from 'zod';
import type { EmailRecord } from '@/shared/types';
import { createCorrelationId } from '@/shared/utils/id';

/**
 * Regras da spec sobre os repositórios (Spec v2 §2.1, §2.5, §10):
 * - Abrir e-mail cria SOMENTE o Controle FUST — NUNCA cria chamado.
 * - Status do controle é manual e validado contra as constantes do domínio
 *   (lista proposta não definitiva — nunca strings hardcoded fora do módulo).
 * - Chamado nasce apenas de criação/associação EXPLÍCITA, sempre auditada.
 * Padrão dos use-cases existentes (DeleteEmailsUseCase): repos + AuditService,
 * correlação gerada aqui se não informada, details somente primitivos.
 */

/** Valida contra o módulo de constantes — ajustar a lista nunca toca estes use-cases. */
const StatusControleSchema = z.enum(CONTROLE_FUST_STATUSES);

const CriarChamadoInputSchema = z.object({
  /** Aparado antes das regras: "   " e " INC-1 " não passam nem violam o índice único. */
  numeroChamadoVivo: z.string().trim().min(1),
  /**
   * Spec §6.1: "texto de 8 caracteres preservando zeros à esquerda" — SEMPRE string
   * (nunca coerção/numérica, zeros à esquerda são significativos), exatamente 8
   * caracteres DEPOIS do trim. Nulo/ausente permanece permitido (campo opcional).
   */
  inep: z.string().trim().length(8).nullable().optional(),
  escola: z.string().nullable().optional(),
  uf: z.string().nullable().optional(),
  municipio: z.string().nullable().optional(),
  /** ISO string. */
  dataVivo: z.string().nullable().optional(),
  /** Descrição inicial: falha extraída do e-mail (informada pelo modal — Spec §10). */
  escopo: z.string().nullable().optional(),
});

export type CriarChamadoFustInput = z.input<typeof CriarChamadoInputSchema>;

/**
 * Spec §4: 1º acesso cria o controle; reabrir carrega o existente (idempotência
 * garantida pelo índice único `by-identity`); NUNCA cria chamado.
 */
export class AbrirControleFustUseCase {
  constructor(
    private readonly controles: ControleFustRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    email: EmailRecord,
    correlationId = createCorrelationId(),
  ): Promise<{ controle: ControleFustRecord; created: boolean }> {
    const { controle, created } = await this.controles.abrirPorEmail(email);
    // Reabrir não é mudança real — duplo clique/auto-refresh/reconexão não geram ruído de auditoria.
    if (created) {
      await this.audit.record({
        emailId: email.id,
        entityType: 'email',
        entityId: email.id,
        eventType: 'controle-fust-aberto',
        details: { created, controleId: controle.id, statusCodigo: controle.statusCodigo },
        correlationId,
      });
    }
    return { controle, created };
  }
}

/** Spec §2.5: status manual — nunca inferido do e-mail ou do chamado. */
export class AtualizarStatusControleUseCase {
  constructor(
    private readonly controles: ControleFustRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    controleId: string,
    statusCodigo: ControleFustStatus,
    correlationId = createCorrelationId(),
  ): Promise<ControleFustRecord> {
    // Rejeita valor fora do domínio ANTES de qualquer escrita (nada é alterado).
    const status = StatusControleSchema.parse(statusCodigo);

    const atual = await this.controles.get(controleId);
    if (!atual) throw new ControleNaoEncontradoError(controleId);

    // Regra "nenhum evento sem mudança real": repetir o status atual não toca
    // updatedAt nem audita.
    if (atual.statusCodigo === status) return atual;

    const atualizado = await this.controles.atualizarStatus(controleId, status);
    if (!atualizado) throw new ControleNaoEncontradoError(controleId);

    await this.audit.record({
      emailId: atual.emailId,
      entityType: 'email',
      entityId: atual.emailId,
      eventType: 'controle-fust-status',
      details: { controleId: atual.id, statusAnterior: atual.statusCodigo, statusNovo: status },
      correlationId,
    });
    return atualizado;
  }
}

/** Spec §10: criação de chamado é ação EXPLÍCITA do usuário, sempre auditada. */
export class CriarChamadoFustUseCase {
  constructor(
    private readonly controles: ControleFustRepository,
    private readonly chamados: ChamadosFustRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    controleId: string,
    input: CriarChamadoFustInput,
    correlationId = createCorrelationId(),
  ): Promise<ChamadoFustRecord> {
    const dados = CriarChamadoInputSchema.parse(input);
    const controle = await this.controles.get(controleId);
    if (!controle) throw new ControleNaoEncontradoError(controleId);

    // Transação única no repositório: chamado + histórico + vínculo (tudo ou nada).
    // Violação do índice único `by-numero` propaga NumeroDuplicadoError intacta
    // para a UI transformar em "chamado já existe — associar?".
    const chamado = await this.chamados.criarEVincular({ ...dados, controleId });

    await this.audit.record({
      emailId: controle.emailId,
      entityType: 'email',
      entityId: controle.emailId,
      eventType: 'chamado-fust-criado',
      details: {
        controleId,
        chamadoId: chamado.id,
        numeroChamadoVivo: chamado.numeroChamadoVivo,
        statusCodigo: chamado.statusCodigo,
      },
      correlationId,
    });
    return chamado;
  }
}

/** Spec §10: se o chamado já existe, associar em vez de criar. */
export class AssociarChamadoFustUseCase {
  constructor(
    private readonly controles: ControleFustRepository,
    private readonly chamados: ChamadosFustRepository,
    private readonly audit: AuditService,
  ) {}

  async execute(
    controleId: string,
    numeroChamadoVivo: string,
    correlationId = createCorrelationId(),
  ): Promise<ChamadoFustRecord> {
    const controle = await this.controles.get(controleId);
    if (!controle) throw new ControleNaoEncontradoError(controleId);

    // Repetir a associação do mesmo chamado é no-op idempotente no repositório.
    const chamado = await this.chamados.associarExistente(controleId, numeroChamadoVivo);

    // No-op (vínculo já existente) não audita — nenhum evento sem mudança real.
    if (controle.chamadoId !== chamado.id) {
      await this.audit.record({
        emailId: controle.emailId,
        entityType: 'email',
        entityId: controle.emailId,
        eventType: 'chamado-fust-associado',
        details: { controleId, chamadoId: chamado.id, numeroChamadoVivo: chamado.numeroChamadoVivo },
        correlationId,
      });
    }
    return chamado;
  }
}
