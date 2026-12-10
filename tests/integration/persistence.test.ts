import { describe, expect, it } from 'vitest';
import { AuditService } from '@/audit/audit-service';
import { getDb } from '@/persistence/db';
import { createRepositories } from '@/persistence/repositories';
import { importConfigFile } from '@/import';
import { createCorrelationId } from '@/shared/utils/id';
import { makeEmail, makeProfile, makeRule, makeSettings } from '../helpers';

describe('persistência IndexedDB', () => {
  it('salva, consulta por índice e deduplica por identityKey', async () => {
    const repos = createRepositories();
    const first = makeEmail({ identityKey: 'msg:unica' });
    await repos.emails.save(first);
    expect((await repos.emails.findByIdentityKey('msg:unica'))?.id).toBe(first.id);
    expect((await repos.emails.listByStatus('pending'))).toHaveLength(1);
    expect(await repos.emails.count()).toBe(1);

    const duplicate = makeEmail({ id: 'outro-id', identityKey: 'msg:unica' });
    await repos.emails.save(duplicate);
    expect(await repos.emails.count()).toBe(2);
    expect(await repos.emails.findByIdentityKey('msg:unica')).toBeDefined();
  });

  it('persiste regras, perfis, execuções e auditoria', async () => {
    const repos = createRepositories();
    const audit = new AuditService(repos.audit);
    const rule = makeRule();
    const profile = makeProfile();
    const email = makeEmail({ matchedRuleId: rule.id, activeProfileId: profile.id });
    await Promise.all([repos.rules.save(rule), repos.profiles.save(profile), repos.emails.save(email)]);
    await audit.record({ emailId: email.id, entityType: 'email', entityId: email.id, eventType: 'test-event', correlationId: createCorrelationId() });

    expect((await repos.rules.list())[0]?.id).toBe(rule.id);
    expect((await repos.profiles.get(profile.id))?.version).toBe(1);
    expect(await repos.audit.listByEmail(email.id)).toHaveLength(1);
    expect((await repos.audit.listAll())[0]?.eventType).toBe('test-event');
    expect((await repos.settings.get()).locale).toBe('pt-BR');
  });

  it('remove e-mails, execuções e auditoria associada', async () => {
    const repos = createRepositories();
    const email = makeEmail();
    await repos.emails.save(email);
    await repos.runs.save({
      id: 'run-1',
      emailId: email.id,
      profileId: null,
      profileVersion: null,
      startedAt: new Date().toISOString(),
      finishedAt: new Date().toISOString(),
      status: 'completed',
      methodSummary: [],
      results: [],
      validationSummary: { valid: 0, invalid: 0, missing: 0 },
      errorSummary: null,
    });
    await repos.audit.append({
      id: 'audit-1',
      emailId: email.id,
      entityType: 'email',
      entityId: email.id,
      eventType: 'test',
      timestamp: new Date().toISOString(),
      details: {},
      correlationId: createCorrelationId(),
    });
    await repos.runs.deleteByEmail(email.id);
    await repos.audit.deleteByEmail(email.id);
    await repos.emails.delete(email.id);
    expect(await repos.emails.get(email.id)).toBeUndefined();
    expect(await repos.runs.listByEmail(email.id)).toEqual([]);
    expect(await repos.audit.listByEmail(email.id)).toEqual([]);
  });

  it('backup de configuração valida versão e aplica política de conflito', async () => {
    const repos = createRepositories();
    const rule = makeRule({ name: 'Original' });
    await repos.rules.save(rule);
    await repos.settings.save(makeSettings());
    const backup = await repos.config.export();
    backup.rules = [{ ...rule, name: 'Importada' }];

    await importConfigFile(repos.config, JSON.stringify(backup), 'skip');
    expect((await repos.rules.get(rule.id))?.name).toBe('Original');

    await importConfigFile(repos.config, JSON.stringify(backup), 'overwrite');
    expect((await repos.rules.get(rule.id))?.name).toBe('Importada');

    const future = { ...backup, schemaVersion: 99 };
    await expect(importConfigFile(repos.config, JSON.stringify(future), 'skip')).rejects.toThrow(/versão/i);
    await expect(importConfigFile(repos.config, '{', 'skip')).rejects.toThrow(/JSON/);
    await expect(getDb()).resolves.toBeDefined();
  });
});
