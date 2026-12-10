import { describe, expect, it, vi } from 'vitest';
import { AuditService } from '@/audit/audit-service';
import { DeleteEmailsUseCase } from '@/core/use-cases/delete-emails';
import { DetectEmailsUseCase } from '@/core/use-cases/detect-email';
import { ProcessEmailUseCase } from '@/core/use-cases/process-email';
import { ReviewFieldsUseCase } from '@/core/use-cases/review-field';
import { createDefaultExtractors } from '@/extraction/orchestrator';
import { createRepositories } from '@/persistence/repositories';
import { createCorrelationId } from '@/shared/utils/id';
import { makeCandidate, makeEmail, makeProfile, makeRule } from '../helpers';

function setup() {
  const repos = createRepositories();
  const audit = new AuditService(repos.audit);
  const extractors = createDefaultExtractors();
  const process = new ProcessEmailUseCase(repos, audit, extractors);
  const processSpy = vi.fn(async (emailId: string, correlationId: string) => {
    await process.execute(emailId, correlationId);
  });
  const detect = new DetectEmailsUseCase(repos, audit, processSpy);
  return { repos, audit, detect, process, processSpy };
}

function payloadOf(candidate = makeCandidate()) {
  return {
    candidates: [candidate],
    folderKey: candidate.folderKey,
    folderName: candidate.folderName,
    pageUrl: 'https://outlook.office.com/mail/folder/Inbox',
    correlationId: createCorrelationId(),
  };
}

describe('fluxo de detecção e processamento', () => {
  it('cria pendência no modo confirmação e não duplica ao reobservar', async () => {
    const { repos, detect, processSpy } = setup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.rules.save(makeRule({ profileId: profile.id, processingMode: 'confirmation' }));

    const first = await detect.execute(payloadOf());
    expect(first.created).toBe(1);
    expect(processSpy).not.toHaveBeenCalled();
    expect((await repos.emails.list())[0]?.status).toBe('pending');

    const second = await detect.execute(payloadOf());
    expect(second.created).toBe(0);
    expect(second.updated).toBe(1);
    expect(await repos.emails.count()).toBe(1);
  });

  it('processa automaticamente e preserva o corpo original', async () => {
    const { repos, detect } = setup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.rules.save(makeRule({ profileId: profile.id, processingMode: 'automatic' }));

    const summary = await detect.execute(payloadOf());
    expect(summary.created).toBe(1);
    const email = (await repos.emails.list())[0]!;
    expect(email.status).toBe('completed');
    expect(email.originalBodyText).toContain('INC-12345');
    const runs = await repos.runs.listByEmail(email.id);
    expect(runs).toHaveLength(1);
    expect(runs[0]?.results[0]?.value).toBe('INC-12345');
    expect(runs[0]?.results.some((field) => field.key === 'receivedAt' && /^\d{2}\/\d{2}\/\d{4}$/.test(field.value ?? ''))).toBe(true);
    expect(email.latestRunId).toBe(runs[0]?.id);
  });

  it('regra com múltiplos perfis executa uma extração por perfil', async () => {
    const { repos, detect } = setup();
    const perfilInc = makeProfile({ id: 'perfil-inc', name: 'Perfil INC' });
    const perfilStatus = makeProfile({
      id: 'perfil-status',
      name: 'Perfil Status',
      fields: [
        {
          key: 'status',
          label: 'Status',
          required: true,
          type: 'string',
          methods: [{ type: 'regex', pattern: 'Status:\\s*(\\S+)', flags: 'i', captureGroup: 1 }],
        },
      ],
    });
    await repos.profiles.save(perfilInc);
    await repos.profiles.save(perfilStatus);
    await repos.rules.save(
      makeRule({
        id: 'regra-multi',
        profileId: 'perfil-inc',
        profileIds: ['perfil-inc', 'perfil-status'],
        processingMode: 'automatic',
      }),
    );

    const summary = await detect.execute(payloadOf());
    expect(summary.created).toBe(1);
    const email = (await repos.emails.list())[0]!;
    expect(email.activeProfileId).toBe('perfil-inc');
    const allRuns = await repos.runs.listByEmail(email.id);
    expect(allRuns).toHaveLength(2);
    const byProfile = new Map(allRuns.map((run) => [run.profileId, run]));
    expect(byProfile.get('perfil-inc')?.results[0]?.value).toBe('INC-12345');
    expect(byProfile.get('perfil-status')?.results[0]?.value).toBe('aberto');
    expect(email.status).toBe('completed');
  });

  it('cada perfil executa conforme o padrão de título do e-mail', async () => {
    const { repos, detect } = setup();
    const perfilChamado = makeProfile({
      id: 'perfil-chamado',
      name: 'chamadosFustVivo',
      subjectPattern: '^Chamado',
    });
    const perfilCancelado = makeProfile({
      id: 'perfil-cancelado',
      name: 'canceladosFustVivo',
      subjectPattern: '^CANCELAMENTO DE VISITA TÉCNICA',
      fields: [
        {
          key: 'status',
          label: 'Status',
          required: true,
          type: 'string',
          methods: [{ type: 'regex', pattern: 'Status:\\s*(\\S+)', flags: 'i', captureGroup: 1 }],
        },
      ],
    });
    await repos.profiles.save(perfilChamado);
    await repos.profiles.save(perfilCancelado);
    await repos.rules.save(
      makeRule({
        id: 'regra-assunto',
        profileIds: ['perfil-chamado', 'perfil-cancelado'],
        processingMode: 'automatic',
      }),
    );

    // Assunto "Chamado …": só o perfil de chamados extrai.
    await detect.execute(payloadOf());
    const primeiro = (await repos.emails.list())[0]!;
    const runsChamado = await repos.runs.listByEmail(primeiro.id);
    expect(runsChamado).toHaveLength(1);
    expect(runsChamado[0]?.profileId).toBe('perfil-chamado');
    expect(primeiro.status).toBe('completed');
    expect((await repos.audit.listAll()).some((event) => event.eventType === 'profile-subject-skipped')).toBe(true);

    // Assunto "CANCELAMENTO …": só o perfil de cancelados extrai.
    await detect.execute(payloadOf(makeCandidate({
      sourceMessageId: 'msg-cancel',
      identityKey: 'msg:msg-cancel',
      subject: 'CANCELAMENTO DE VISITA TÉCNICA INC-12345',
    })));
    const segundo = (await repos.emails.list()).find((email) => email.identityKey === 'msg:msg-cancel')!;
    const runsCancelado = await repos.runs.listByEmail(segundo.id);
    expect(runsCancelado).toHaveLength(1);
    expect(runsCancelado[0]?.profileId).toBe('perfil-cancelado');
    expect(runsCancelado[0]?.results.find((field) => field.key === 'status')?.value).toBe('aberto');
  });

  it('nenhum perfil casando com o assunto descarta o registro (não é salvo)', async () => {
    const { repos, detect } = setup();
    const perfil = makeProfile({ subjectPattern: '^NÃO EXISTE NO ASSUNTO' });
    await repos.profiles.save(perfil);
    await repos.rules.save(makeRule({ profileIds: [perfil.id], processingMode: 'automatic' }));

    const summary = await detect.execute(payloadOf());
    expect(summary.created).toBe(1);
    // Nada é salvo: registro removido, sem execuções, rastro apenas na auditoria.
    expect(await repos.emails.list()).toHaveLength(0);
    const events = await repos.audit.listAll();
    expect(events.some((event) => event.eventType === 'email-discarded')).toBe(true);
    expect(events.some((event) => event.eventType === 'profile-subject-skipped')).toBe(true);
  });

  it('revisão manual completa e-mail com erro quando os obrigatórios ficam válidos', async () => {
    const { repos } = setup();
    const audit = new AuditService(repos.audit);
    const review = new ReviewFieldsUseCase(repos, audit);
    const profile = makeProfile();
    await repos.profiles.save(profile);
    // Registro em erro com campo obrigatório vazio.
    const email = makeEmail({ id: 'email-erro', status: 'error', lastError: 'campo faltando', activeProfileId: profile.id });
    await repos.emails.save(email);
    const run = await repos.runs.save({
      id: 'run-erro',
      emailId: 'email-erro',
      profileId: profile.id,
      profileVersion: 1,
      startedAt: '2026-01-15T10:00:00.000Z',
      finishedAt: '2026-01-15T10:00:01.000Z',
      status: 'error',
      methodSummary: [],
      results: [
        { key: 'ticketNumber', label: 'Número do chamado', value: null, rawValue: null, originalValue: null, method: 'regex', validationStatus: 'missing', manuallyEdited: false, editedAt: null },
      ],
      validationSummary: { valid: 0, invalid: 0, missing: 1 },
      errorSummary: 'missing',
    });

    await review.edit(run.id, 'ticketNumber', 'INC-12345');

    const after = (await repos.emails.list())[0]!;
    expect(after.status).toBe('completed');
    expect(after.lastError).toBeNull();
    expect((await repos.audit.listAll()).some((event) => event.eventType === 'email-completed-manually')).toBe(true);
  });

  it('excluir um container de extração atualiza o ponteiro da última execução', async () => {
    const { repos } = setup();
    const audit = new AuditService(repos.audit);
    const deleter = new DeleteEmailsUseCase(repos, audit);
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.emails.save(makeEmail({ id: 'email-del', status: 'completed', activeProfileId: profile.id }));
    await repos.runs.save({
      id: 'run-antiga',
      emailId: 'email-del',
      profileId: profile.id,
      profileVersion: 1,
      startedAt: '2026-01-15T10:00:00.000Z',
      finishedAt: '2026-01-15T10:00:01.000Z',
      status: 'completed',
      methodSummary: [],
      results: [],
      validationSummary: { valid: 0, invalid: 0, missing: 0 },
      errorSummary: null,
    });
    await repos.runs.save({
      id: 'run-recente',
      emailId: 'email-del',
      profileId: profile.id,
      profileVersion: 1,
      startedAt: '2026-01-15T11:00:00.000Z',
      finishedAt: '2026-01-15T11:00:01.000Z',
      status: 'completed',
      methodSummary: [],
      results: [],
      validationSummary: { valid: 0, invalid: 0, missing: 0 },
      errorSummary: null,
    });
    await repos.emails.save({ ...(await repos.emails.get('email-del'))!, latestRunId: 'run-recente' });

    await deleter.deleteRun('run-recente');

    const runs = await repos.runs.listByEmail('email-del');
    expect(runs.map((run) => run.id)).toEqual(['run-antiga']);
    expect((await repos.emails.get('email-del'))?.latestRunId).toBe('run-antiga');
    expect((await repos.audit.listAll()).some((event) => event.eventType === 'run-deleted')).toBe(true);
  });

  it('não registra mensagens sem regra correspondente', async () => {
    const { repos, detect } = setup();
    const summary = await detect.execute(payloadOf(makeCandidate({ sender: { name: null, address: 'outro@externo.com' } })));
    expect(summary.ignored).toBe(1);
    expect(await repos.emails.count()).toBe(0);
    expect((await repos.audit.listAll()).some((event) => event.eventType === 'no-rule-matched')).toBe(true);
  });

  it('registra relatório de varredura completa e expõe no status', async () => {
    const { repos, audit } = setup();
    const { handleRequest } = await import('@/background/message-router');
    const { getLastSweep } = await import('@/background/scan-stats');

    await handleRequest({
      type: 'SWEEP_REPORT',
      payload: { folderKey: 'projeto-vivo-fust', opened: 9, skipped: 0 },
    });

    expect(getLastSweep()).toMatchObject({ folderKey: 'projeto-vivo-fust', opened: 9 });
    const events = (await repos.audit.listAll()).filter((event) => event.eventType === 'sweep-completed');
    expect(events).toHaveLength(1);
    expect(events[0]?.details.opened).toBe(9);
    void audit;
  });

  it('ignora extração duplicada por valor extraído (INC/INEP)', async () => {
    const { repos, detect } = setup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.rules.save(makeRule({ profileId: profile.id, processingMode: 'automatic' }));

    // Primeiro e-mail com o mesmo INC no corpo.
    const first = makeCandidate({ sourceMessageId: 'msg-dup-1', identityKey: 'msg:msg-dup-1', bodyText: 'Chamado INC-12345 aberto hoje' });
    await detect.execute(payloadOf(first));
    const emailsAfterFirst = await repos.emails.list();
    expect(emailsAfterFirst).toHaveLength(1);
    expect(emailsAfterFirst[0]?.status).toBe('completed');

    // Segundo e-mail (resposta/encaminhamento) com o MESMO INC e corpo diferente.
    const second = makeCandidate({
      sourceMessageId: 'msg-dup-2',
      identityKey: 'msg:msg-dup-2',
      subject: 'RE: Chamado INC-12345',
      bodyText: 'Encaminhando. Chamado INC-12345 segue em análise com atualizações.',
    });
    await detect.execute(payloadOf(second));

    // Registro duplicado NÃO é salvo: fica apenas o rastro na auditoria.
    const emails = await repos.emails.list();
    expect(emails).toHaveLength(1);
    expect(emails[0]?.identityKey).toBe('msg:msg-dup-1');
    const events = await repos.audit.listAll();
    expect(events.some((event) => event.eventType === 'duplicate-extraction-skipped')).toBe(true);
    expect(events.some((event) => event.eventType === 'email-discarded')).toBe(true);
  });

  it('SWEEP_CHECK permite apenas pastas cobertas por regras ativas (normalização slug)', async () => {
    const { repos } = setup();
    const { handleRequest } = await import('@/background/message-router');
    // Nome de exibição com espaços/caixa diferentes da chave da pasta.
    await repos.rules.save(makeRule({ folderKeys: ['Projeto Vivo FUST'] }));

    const covered = await handleRequest({ type: 'SWEEP_CHECK', payload: { folderKey: 'projeto-vivo-fust' } });
    expect(covered).toEqual({ ok: true, data: { allowed: true, activeRules: 1, historyMode: 'futureOnly' } });

    const notCovered = await handleRequest({ type: 'SWEEP_CHECK', payload: { folderKey: 'caixa-de-entrada' } });
    expect((notCovered as { data: { allowed: boolean } }).data.allowed).toBe(false);
  });

  it('SWEEP_CHECK define o escopo temporal: acervo completo ou apenas não lidas', async () => {
    const { repos } = setup();
    const { handleRequest } = await import('@/background/message-router');
    await repos.rules.save(makeRule({ id: 'regra-historico', folderKeys: ['cancelados'], historyMode: 'accessibleHistory' }));

    const historico = await handleRequest({ type: 'SWEEP_CHECK', payload: { folderKey: 'cancelados' } });
    expect((historico as { data: { historyMode: string } }).data.historyMode).toBe('accessibleHistory');

    // Uma segunda regra futureOnly NÃO rebaixa o escopo da pasta.
    await repos.rules.save(makeRule({ id: 'regra-futura', folderKeys: ['cancelados'], historyMode: 'futureOnly' }));
    const aindaCompleto = await handleRequest({ type: 'SWEEP_CHECK', payload: { folderKey: 'cancelados' } });
    expect((aindaCompleto as { data: { historyMode: string } }).data.historyMode).toBe('accessibleHistory');
  });

  it('mescla o corpo em registro conhecido como linha e extrai (novo e-mail)', async () => {
    const { repos, detect, processSpy } = setup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    await repos.rules.save(makeRule({ profileId: profile.id, processingMode: 'automatic' }));

    // 1ª observação: chega como LINHA (sem corpo) → registro criado sem corpo.
    const rowOnly = makeCandidate({
      sourceMessageId: null,
      identityKey: 'fp:mesma-mensagem',
      identityConfidence: 'fallback',
      bodyText: null,
    });
    const first = await detect.execute(payloadOf(rowOnly));
    expect(first.created).toBe(1);
    const stored = (await repos.emails.list())[0]!;
    expect(stored.originalBodyText).toBeNull();

    // 2ª observação: mensagem aberta → corpo chega com a MESMA identidade → mescla e extrai.
    const opened = { ...rowOnly, bodyText: 'Chamado INC-12345 aberto e em análise.' };
    const second = await detect.execute(payloadOf(opened));
    expect(second.created).toBe(0);
    expect(second.updated).toBe(1);

    const after = (await repos.emails.list()).find((email) => email.identityKey === 'fp:mesma-mensagem');
    expect(after?.originalBodyText).toContain('INC-12345');
    expect(after?.status).toBe('completed');
    expect(processSpy).toHaveBeenCalled();
  });

  it('baseline de chegadas persiste por pasta (sobrevive ao desligamento)', async () => {
    const { repos } = setup();
    const { handleRequest } = await import('@/background/message-router');
    const folderKey = 'projeto-vivo-fust';

    await handleRequest({
      type: 'SAVE_FOLDER_BASELINE',
      payload: { folderKey, baseline: { 'conv-1': 'a1b2c3d4', 'conv-2': 'e5f6a7b8' } },
    });
    const saved = await repos.folders.get(folderKey);
    expect(saved?.cursorHint).toContain('conv-1');

    const response = await handleRequest({ type: 'GET_FOLDER_BASELINE', payload: { folderKey } });
    expect((response as { data: { baseline: Record<string, string> } }).data.baseline['conv-1']).toBe('a1b2c3d4');

    // Nova sessão: conversa ausente no baseline persistido = chegada.
    await repos.folders.save({ ...(await repos.folders.get(folderKey))!, cursorHint: JSON.stringify({ 'conv-1': 'a1b2c3d4' }) });
    const afterReboot = await handleRequest({ type: 'GET_FOLDER_BASELINE', payload: { folderKey } });
    expect((afterReboot as { data: { baseline: Record<string, string> } }).data.baseline['conv-2']).toBeUndefined();
  });

  it('audita ausência de candidatos com limite de taxa', async () => {
    const { repos, detect } = setup();
    const empty = { ...payloadOf(), candidates: [] };
    await detect.execute(empty);
    await detect.execute(empty);

    const events = (await repos.audit.listAll()).filter((event) => event.eventType === 'no-candidates-detected');
    expect(events).toHaveLength(1);
    expect(events[0]?.details.folderKey).toBe('caixa-de-entrada');
    expect(events[0]?.details.host).toBe('outlook.office.com');
  });

  it('reprocessa sem criar novo registro nem apagar a execução anterior', async () => {
    const { repos, process } = setup();
    const profile = makeProfile();
    await repos.profiles.save(profile);
    const email = makeEmailStub(profile.id);
    await repos.emails.save(email);
    await process.execute(email.id, createCorrelationId());
    await process.execute(email.id, createCorrelationId());
    expect(await repos.emails.count()).toBe(1);
    expect(await repos.runs.listByEmail(email.id)).toHaveLength(2);
  });
});

function makeEmailStub(profileId: string) {
  const candidate = makeCandidate();
  return {
    id: 'email-reprocess',
    accountKey: 'local-account-1',
    sourceMessageId: candidate.sourceMessageId,
    identityKey: candidate.identityKey,
    identityConfidence: candidate.identityConfidence,
    folderKey: candidate.folderKey,
    folderName: candidate.folderName,
    sender: candidate.sender,
    recipients: candidate.recipients,
    subject: candidate.subject,
    sentAt: candidate.sentAt,
    receivedAt: candidate.receivedAt,
    originalBodyText: candidate.bodyText,
    normalizedBodyText: candidate.bodyText,
    status: 'pending' as const,
    matchedRuleId: null,
    activeProfileId: profileId,
    attributes: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastProcessedAt: null,
    lastError: null,
    latestRunId: null,
  };
}
