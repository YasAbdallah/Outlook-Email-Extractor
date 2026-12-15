import { AuditService } from '@/audit/audit-service';
import {
  AssociarChamadoFustUseCase,
  AbrirControleFustUseCase,
  AtualizarStatusControleUseCase,
  CriarChamadoFustUseCase,
} from '@/controle-fust/use-cases';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { ControleFustRepository } from '@/controle-fust/repository-controle';
import { DetectEmailsUseCase } from '@/core/use-cases/detect-email';
import { DeleteEmailsUseCase } from '@/core/use-cases/delete-emails';
import { ProcessEmailUseCase } from '@/core/use-cases/process-email';
import { RecoverInterruptedUseCase } from '@/core/use-cases/recover-interrupted';
import { ReviewFieldsUseCase } from '@/core/use-cases/review-field';
import { createDefaultExtractors } from '@/extraction/orchestrator';
import { GraphSweepUseCase } from '@/graph/sweep';
import { notifyProcessed, refreshBadge } from '@/notifications';
import { createRepositories } from '@/persistence/repositories';

const repos = createRepositories();
const audit = new AuditService(repos.audit);
const extractors = createDefaultExtractors();

const processEmail = new ProcessEmailUseCase(repos, audit, extractors, (email) => notifyProcessed(repos, email));

const detectEmails = new DetectEmailsUseCase(repos, audit, async (emailId, correlationId) => {
  await processEmail.execute(emailId, correlationId);
});

const reviewFields = new ReviewFieldsUseCase(repos, audit);
const deleteEmails = new DeleteEmailsUseCase(repos, audit);
const recoverInterrupted = new RecoverInterruptedUseCase(repos, processEmail, audit);
const graphSweep = new GraphSweepUseCase(repos, audit, detectEmails);

const reposControleFust = new ControleFustRepository();
const reposChamadosFust = new ChamadosFustRepository();
const controleFust = {
  abrir: new AbrirControleFustUseCase(reposControleFust, audit),
  atualizarStatus: new AtualizarStatusControleUseCase(reposControleFust, audit),
  criarChamado: new CriarChamadoFustUseCase(reposControleFust, reposChamadosFust, audit),
  associar: new AssociarChamadoFustUseCase(reposControleFust, reposChamadosFust, audit),
};

export const services = {
  repos,
  audit,
  detectEmails,
  processEmail,
  reviewFields,
  deleteEmails,
  recoverInterrupted,
  graphSweep,
  controleFust,
  refreshBadge: () => refreshBadge(repos),
};

export type Services = typeof services;
