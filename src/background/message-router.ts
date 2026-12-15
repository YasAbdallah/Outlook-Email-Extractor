import {
  addSweepExtracted,
  getLastScan,
  getLastSweep,
  getSweepExtracted,
  resetSweepExtracted,
  setLastScan,
  setLastSweep,
} from '@/background/scan-stats';
import { sweepOpenTabs, sendToOpenTabs } from '@/background/rescan';
import { baselineReadOrder } from '@/background/baseline-migration';
import { services } from '@/services';
import { RuntimeRequestSchema } from '@/shared/schemas';
import { emailStatusFor, lifecycleMayCreate } from '@/content/arrival-lifecycle';
import type { EmailRecord } from '@/shared/types';
import type { RuntimeRequest, RuntimeResponse } from '@/shared/types';
import { describeError } from '@/shared/types';
import { slug } from '@/shared/utils/slug';

export async function handleRequest(raw: RuntimeRequest): Promise<RuntimeResponse> {
  const request = RuntimeRequestSchema.parse(raw);

  switch (request.type) {
    case 'PING':
      return { ok: true, data: { status: 'ok' }, correlationId: undefined };

    case 'GET_STATUS': {
      const [settings, pending] = await Promise.all([
        services.repos.settings.get(),
        services.repos.emails.listByStatus('pending'),
      ]);
      return {
        ok: true,
        data: {
          monitoringEnabled: settings.monitoringEnabled,
          debounceMs: settings.detectionDebounceMs,
          theme: settings.theme,
          locale: settings.locale,
          pending: pending.length,
          autoOpenEnabled: settings.autoOpenEnabled,
          autoOpenDelayMs: settings.autoOpenDelayMs,
          autoOpenMaxMessages: settings.autoOpenMaxMessages,
          lastScan: getLastScan(),
          lastSweep: getLastSweep(),
          sweepExtracted: getSweepExtracted(),
        },
      };
    }

    case 'SWEEP_FOLDER': {
      // Contador da execução recomeça a cada varredura disparada.
      resetSweepExtracted();
      // Preferência: varredura em massa via Microsoft Graph (silenciosa, acervo
      // completo ou não lidas conforme o Escopo temporal das regras). O
      // processamento é longo: responde já e roda em segundo plano; sem Graph
      // conectado (ou em falha), cai para a varredura pelo DOM.
      const [settings, graphStatus] = await Promise.all([
        services.repos.settings.get(),
        import('@/graph/auth').then((module) => module.graphStatus(services.repos)),
      ]);
      const useGraph = settings.graphEnabled && settings.graphClientId.trim() !== '' && graphStatus.connected;
      if (useGraph) {
        void services.graphSweep.execute().then(async (graph) => {
          if (graph.skipped) {
            await sweepOpenTabs();
            return;
          }
          await services.refreshBadge();
        }).catch(async (error: unknown) => {
          // Falha do Graph (sessão expirada, API): cai para o DOM e audita o motivo.
          try {
            await sweepOpenTabs();
          } catch {
            // Sem abas disponíveis: nada a fazer.
          }
          await services.audit.record({
            entityType: 'email',
            entityId: 'graph',
            eventType: 'graph-sweep-failed',
            details: { reason: describeError(error).slice(0, 300) },
            correlationId: new Date().toISOString(),
          });
        });
        return { ok: true, data: { started: true, mode: 'graph' } };
      }
      const delivered = await sweepOpenTabs();
      return { ok: true, data: { delivered, mode: 'dom' } };
    }

    case 'SWEEP_CANCEL': {
      // Interrompe a varredura em andamento (botão "Parar varredura" do popup).
      const delivered = await sendToOpenTabs({ type: 'SWEEP_CANCEL' });
      await services.audit.record({
        entityType: 'email',
        entityId: 'sweep',
        eventType: 'sweep-cancel-requested',
        details: { delivered },
        correlationId: new Date().toISOString(),
      });
      return { ok: true, data: { delivered } };
    }

    case 'SWEEP_CHECK': {
      // Varredura completa apenas em pastas cobertas por regras ativas,
      // com comparação normalizada (slug) — "Projeto Vivo FUST" == "projeto-vivo-fust".
      // O escopo temporal vem das regras que cobrem a pasta: se alguma regra
      // coberta usa Histórico acessível, a varredura é do acervo completo;
      // caso contrário (Somente futuras), apenas as mensagens NÃO LIDAS.
      const activeRules = (await services.repos.rules.list()).filter((rule) => rule.enabled);
      const target = slug(request.payload.folderKey);
      const covering = activeRules.filter((rule) =>
        rule.folderKeys.length === 0 ||
        rule.folderKeys.some((key) => slug(key) === target),
      );
      const allowed = activeRules.length > 0 && covering.length > 0;
      const historyMode = covering.some((rule) => rule.historyMode === 'accessibleHistory')
        ? 'accessibleHistory'
        : 'futureOnly';
      return { ok: true, data: { allowed, activeRules: activeRules.length, historyMode } };
    }

    case 'GET_FOLDER_BASELINE': {
      // Baseline de conversas persistido no cursorHint da pasta (DATABASE.md):
      // sobrevive a reinício do navegador e permite detectar chegadas
      // ocorridas enquanto o computador estava desligado.
      // Migração P6: lê a chave canônica (slug) e, se vazia, o nome cru
      // legado — dados antigos são herdados sem duplicar e sem perder.
      for (const key of baselineReadOrder(request.payload.folderKey, request.payload.legacyFolderKey)) {
        const state = await services.repos.folders.get(key);
        let baseline: Record<string, string> = {};
        try {
          baseline = state?.cursorHint ? (JSON.parse(state.cursorHint) as Record<string, string>) : {};
        } catch {
          baseline = {};
        }
        if (Object.keys(baseline).length > 0) return { ok: true, data: { baseline } };
      }
      return { ok: true, data: { baseline: {} } };
    }

    case 'SAVE_FOLDER_BASELINE': {
      const state = await services.repos.folders.get(request.payload.folderKey);
      await services.repos.folders.save({
        folderKey: request.payload.folderKey,
        displayName: state?.displayName ?? request.payload.folderKey,
        enabled: state?.enabled ?? true,
        lastVisitedAt: state?.lastVisitedAt ?? new Date().toISOString(),
        lastObservedAt: new Date().toISOString(),
        cursorHint: JSON.stringify(request.payload.baseline),
      });
      return { ok: true };
    }

    case 'ARRIVAL_STATE': {
      // Ciclo de vida persistido da chegada (ETAPA 6): registrar a chegada e
      // concluir a extração deixam de ser a mesma operação. Upsert por
      // identityKey; PROCESSING é recuperável pelo RecoverInterrupted no
      // boot do service worker.
      const { identityKey, folderKey, state, attempts, errorMessage } = request.payload;
      const emailStatus = emailStatusFor(state);
      const now = new Date().toISOString();
      const existing = await services.repos.emails.findByIdentityKey(identityKey);
      // Update-only para conclusão/falha/ignorado (bug do registro vazio
      // "Concluído"): o registro de extração é criado pelo pipeline de
      // candidatos (regra casou + perfis). Sem registro, só o rastro de
      // auditoria (`no-rule-matched`) explica o porquê.
      if (!existing && !lifecycleMayCreate(state)) {
        return { ok: true, data: { skipped: 'no-record' } };
      }
      const terminal = emailStatus === 'completed' || emailStatus === 'error';
      const record: EmailRecord = existing ?? {
        id: `arrival:${identityKey}`,
        accountKey: 'outlook-web',
        sourceMessageId: null,
        identityKey,
        identityConfidence: 'fallback',
        folderKey,
        folderName: null,
        sender: { address: null, name: null },
        recipients: [],
        subject: null,
        sentAt: null,
        receivedAt: null,
        originalBodyText: null,
        normalizedBodyText: null,
        status: emailStatus,
        matchedRuleId: null,
        activeProfileId: null,
        attributes: {},
        createdAt: now,
        updatedAt: now,
        lastProcessedAt: null,
        lastError: null,
        latestRunId: null,
      };
      await services.repos.emails.save({
        ...record,
        status: emailStatus,
        updatedAt: now,
        lastError: errorMessage ?? record.lastError,
        lastProcessedAt: terminal ? now : record.lastProcessedAt,
        attributes: { ...record.attributes, arrivalAttempts: String(attempts) },
      });
      return { ok: true };
    }

    case 'SWEEP_REPORT': {
      const { folderKey, opened, skipped } = request.payload;
      const now = new Date().toISOString();
      setLastSweep({ folderKey, opened, skipped, startedAt: now, finishedAt: now });
      await services.audit.record({
        entityType: 'email',
        entityId: folderKey,
        eventType: 'sweep-completed',
        details: { folderKey, opened, skipped },
        correlationId: now,
      });
      await services.refreshBadge();
      return { ok: true };
    }

    case 'SET_MONITORING': {
      const settings = await services.repos.settings.get();
      const saved = await services.repos.settings.save({ ...settings, monitoringEnabled: request.payload.enabled });
      await services.refreshBadge();
      return { ok: true, data: { monitoringEnabled: saved.monitoringEnabled } };
    }

    case 'FOLDER_OBSERVED': {
      const { folderKey, displayName, correlationId } = request.payload;
      const existing = await services.repos.folders.get(folderKey);
      await services.repos.folders.save({
        folderKey,
        displayName,
        enabled: existing?.enabled ?? true,
        lastVisitedAt: existing?.lastVisitedAt ?? new Date().toISOString(),
        lastObservedAt: new Date().toISOString(),
        cursorHint: existing?.cursorHint ?? null,
      });
      return { ok: true, correlationId };
    }

    case 'DETECTED_CANDIDATES': {
      const { payload } = request;
      const settings = await services.repos.settings.get();
      if (!settings.monitoringEnabled) return { ok: true, data: { skipped: 'disabled' }, correlationId: payload.correlationId };
      if (payload.diagnostics) {
        setLastScan({
          ...payload.diagnostics,
          folderKey: payload.folderKey,
          folderName: payload.folderName,
          candidates: payload.candidates.length,
        });
      }
      const summary = await services.detectEmails.execute(payload);
      if (summary.created > 0) addSweepExtracted(summary.created);
      await services.refreshBadge();
      return { ok: true, data: summary, correlationId: payload.correlationId };
    }

    default:
      return { ok: false, error: 'Mensagem não suportada' };
  }
}

export function toErrorResponse(error: unknown): RuntimeResponse {
  return { ok: false, error: describeError(error).slice(0, 500) };
}
