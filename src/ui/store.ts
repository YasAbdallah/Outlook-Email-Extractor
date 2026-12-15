import { create } from 'zustand';
import { translate, type TranslationKey } from '@/i18n';
import { services } from '@/services';
import { DEFAULT_SETTINGS } from '@/shared/constants';
import { assertTransition } from '@/core/status/transitions';
import type {
  AuditEvent,
  EmailRecord,
  EmailStatus,
  ExtensionSettings,
  ExtractionProfile,
  ExtractionRun,
  FolderState,
  MonitoringRule,
} from '@/shared/types';
import { createCorrelationId } from '@/shared/utils/id';

export type PageId = 'dashboard' | 'emails' | 'controle-fust' | 'rules' | 'profiles' | 'audit' | 'export' | 'settings';

interface UiState {
  ready: boolean;
  error: string | null;
  notice: string | null;
  settings: ExtensionSettings;
  emails: EmailRecord[];
  rules: MonitoringRule[];
  profiles: ExtractionProfile[];
  runs: ExtractionRun[];
  auditEvents: AuditEvent[];
  folders: FolderState[];
  page: PageId;
  selectedEmailId: string | null;
  search: string;
  statusFilter: EmailStatus | 'all';
  folderFilter: string;
  /** Período de "Recebido em" (yyyy-mm-dd). */
  dateFrom: string;
  dateTo: string;
  sortKey: 'subject' | 'sender' | 'folder' | 'receivedAt' | 'status';
  sortDir: 'asc' | 'desc';
  checkedIds: string[];
  loadAll: () => Promise<void>;
  setPage: (page: PageId) => void;
  setSearch: (value: string) => void;
  setStatusFilter: (value: EmailStatus | 'all') => void;
  setFolderFilter: (value: string) => void;
  setDateRange: (dateFrom: string, dateTo: string) => void;
  clearFilters: () => void;
  toggleSort: (key: 'subject' | 'sender' | 'folder' | 'receivedAt' | 'status') => void;
  toggleChecked: (id: string) => void;
  setCheckedIds: (ids: string[]) => void;
  clearChecked: () => void;
  selectEmail: (id: string | null) => void;
  updateSettings: (patch: Partial<ExtensionSettings>) => Promise<void>;
  setMonitoring: (enabled: boolean) => Promise<void>;
  saveRule: (rule: MonitoringRule) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  saveProfile: (profile: ExtractionProfile) => Promise<void>;
  deleteProfile: (id: string) => Promise<void>;
  processEmail: (id: string) => Promise<void>;
  ignoreEmail: (id: string) => Promise<void>;
  editField: (runId: string, fieldKey: string, value: string | null) => Promise<void>;
  restoreField: (runId: string, fieldKey: string) => Promise<void>;
  deleteRun: (runId: string) => Promise<void>;
  deleteEmails: (ids: string[]) => Promise<void>;
  deleteAllData: () => Promise<void>;
  clearNotice: () => void;
  /** Atualização ao vivo: recarrega os dados a cada 10 s (aba visível) e ao voltar o foco. */
  startAutoRefresh: () => () => void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 500) : 'Erro desconhecido';
}

export const useUiStore = create<UiState>((set, get) => ({
  ready: false,
  error: null,
  notice: null,
  settings: { ...DEFAULT_SETTINGS },
  emails: [],
  rules: [],
  profiles: [],
  runs: [],
  auditEvents: [],
  folders: [],
  page: 'dashboard',
  selectedEmailId: null,
  search: '',
  statusFilter: 'all',
  folderFilter: 'all',
  dateFrom: '',
  dateTo: '',
  sortKey: 'receivedAt',
  sortDir: 'desc',
  checkedIds: [],

  loadAll: async () => {
    try {
      const [settings, emails, rules, profiles, runs, auditEvents, folders] = await Promise.all([
        services.repos.settings.get(),
        services.repos.emails.list(),
        services.repos.rules.list(),
        services.repos.profiles.list(),
        services.repos.runs.listAll(),
        services.repos.audit.listAll(),
        services.repos.folders.list(),
      ]);
      set({ settings, emails, rules, profiles, runs, auditEvents, folders, ready: true, error: null });
    } catch (error) {
      set({ error: errorMessage(error), ready: true });
    }
  },

  setPage: (page) => set({ page }),
  setSearch: (search) => set({ search }),
  setStatusFilter: (statusFilter) => set({ statusFilter }),
  setFolderFilter: (folderFilter) => set({ folderFilter }),
  setDateRange: (dateFrom, dateTo) => set({ dateFrom, dateTo }),
  clearFilters: () => set({ search: '', statusFilter: 'all', folderFilter: 'all', dateFrom: '', dateTo: '' }),
  toggleSort: (key) =>
    set((state) => ({
      sortKey: key,
      sortDir: state.sortKey === key && state.sortDir === 'desc' ? 'asc' : 'desc',
    })),
  toggleChecked: (id) =>
    set((state) => ({
      checkedIds: state.checkedIds.includes(id) ? state.checkedIds.filter((item) => item !== id) : [...state.checkedIds, id],
    })),
  setCheckedIds: (ids) => set({ checkedIds: ids }),
  clearChecked: () => set({ checkedIds: [] }),
  selectEmail: (selectedEmailId) => set({ selectedEmailId }),

  updateSettings: async (patch) => {
    try {
      const saved = await services.repos.settings.save({ ...get().settings, ...patch });
      set({ settings: saved, notice: 'Alterações salvas.', error: null });
      await services.refreshBadge();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  setMonitoring: async (enabled) => {
    await get().updateSettings({ monitoringEnabled: enabled });
  },

  saveRule: async (rule) => {
    try {
      await services.repos.rules.save(rule);
      await get().loadAll();
      set({ notice: 'Alterações salvas.' });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  deleteRule: async (id) => {
    try {
      await services.repos.rules.delete(id);
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  saveProfile: async (profile) => {
    try {
      await services.repos.profiles.save(profile);
      await get().loadAll();
      set({ notice: 'Alterações salvas.' });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  deleteProfile: async (id) => {
    try {
      await services.repos.profiles.delete(id);
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  processEmail: async (id) => {
    try {
      await services.processEmail.execute(id, createCorrelationId());
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  ignoreEmail: async (id) => {
    try {
      const email = await services.repos.emails.get(id);
      if (!email) return;
      assertTransition(email.status, 'ignored');
      await services.repos.emails.save({ ...email, status: 'ignored', updatedAt: new Date().toISOString() });
      await services.audit.record({
        emailId: id,
        entityType: 'email',
        entityId: id,
        eventType: 'email-ignored',
        correlationId: createCorrelationId(),
      });
      await services.refreshBadge();
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  editField: async (runId, fieldKey, value) => {
    try {
      await services.reviewFields.edit(runId, fieldKey, value);
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  restoreField: async (runId, fieldKey) => {
    try {
      await services.reviewFields.restore(runId, fieldKey);
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  deleteRun: async (runId) => {
    try {
      await services.deleteEmails.deleteRun(runId);
      await get().loadAll();
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  deleteEmails: async (ids) => {
    try {
      await services.deleteEmails.execute(ids);
      await get().loadAll();
      get().clearChecked();
      if (ids.includes(get().selectedEmailId ?? '')) set({ selectedEmailId: null });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  deleteAllData: async () => {
    try {
      await services.deleteEmails.deleteAllExtensionData();
      await get().loadAll();
      set({ selectedEmailId: null, checkedIds: [], notice: 'Alterações salvas.' });
    } catch (error) {
      set({ error: errorMessage(error) });
    }
  },

  clearNotice: () => set({ notice: null }),

  startAutoRefresh: () => {
    const tick = (): void => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void get().loadAll();
      }
    };
    tick();
    const timer = window.setInterval(tick, 10_000);
    const onVisible = (): void => {
      if (document.visibilityState === 'visible') void get().loadAll();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  },
}));

export function useT(): (key: TranslationKey) => string {
  const locale = useUiStore((state) => state.settings.locale);
  return (key: TranslationKey) => translate(locale, key);
}
