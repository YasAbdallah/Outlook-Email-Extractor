import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  ChevronsUpDown,
  Download,
  FileUp,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  availableColumns,
  buildEmailTitle,
  buildExtractedRows,
  downloadBlob,
  profileNamesForEmail,
  rowsToCsv,
  rowsToXlsx,
  toCsv,
  toJson,
  toXlsx,
  type ExportColumn,
} from '@/export';
import { chamadosToMysqlDump, emailsToMysqlDump, estruturaExportacaoMysql } from '@/export/mysql';
import { origemDaApi, testarConexaoBanco } from '@/services/bd-api';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { effectiveProfileIds } from '@/core/rules/matcher';
import { WayBand, WayCount } from '@/ui/components';
import { services } from '@/services';
import { importConfigFile, serializeConfigBackup } from '@/import';
import { useT, useUiStore } from '@/ui/store';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  Field,
  Input,
  Label,
  Select,
  statusLabelKeys,
  StatusBadge,
  Switch,
  Textarea,
  cn,
} from '@/ui/components';
import { SCHEMA_VERSION } from '@/shared/constants';
import { ExtractionProfileSchema } from '@/shared/schemas';
import type {
  AuditEvent,
  EmailRecord,
  EmailStatus,
  ExtractionProfile,
  ExtractionRun,
  MonitoringRule,
} from '@/shared/types';
import { createId } from '@/shared/utils/id';
import { fnv1a } from '@/shared/utils/text';
import { validatePattern } from '@/extraction/regex/extractor';
import { connectGraph, disconnectGraph, graphStatus, type GraphConnectionStatus } from '@/graph/auth';
import { testProfileFields, type PatternTestResult } from '@/extraction/tester';
import { filterAndSortEmails } from '@/dashboard/email-filters';

const statusOptions: EmailStatus[] = ['pending', 'processing', 'completed', 'error', 'ignored'];

/** Paleta de cores para distinguir os filtros (perfis) na lista de e-mails. */
const PROFILE_COLORS = [
  '#14b8a6', // teal (acento)
  '#f59e0b', // âmbar
  '#6366f1', // índigo
  '#ec4899', // rosa
  '#0ea5e9', // céu
  '#84cc16', // lima
  '#a855f7', // roxo
  '#f97316', // laranja
] as const;

/** Cor determinística por nome de perfil: o mesmo filtro tem sempre a mesma cor. */
function profileColor(name: string): string {
  const index = parseInt(fnv1a(name), 16) % PROFILE_COLORS.length;
  return PROFILE_COLORS[index] ?? PROFILE_COLORS[0]!;
}

/** Corpo tratado exibido no modal: apenas o texto extraído pelos perfis (rótulo: valor). */
function treatedBodyFromRuns(runs: ExtractionRun[]): string | null {
  const blocks = [...runs]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((run) =>
      run.results
        .filter((field) => field.value !== null && field.value.trim() !== '')
        .map((field) => `${field.label}: ${field.value!.trim()}`)
        .join('\n'),
    )
    .filter((block) => block !== '');
  return blocks.length > 0 ? blocks.join('\n\n') : null;
}

/** Título da lista: usa o molde do perfil executado (ex.: `CHAMADO - {INC}`); sem molde, os valores extraídos. */
function extractedTitle(emailId: string, runs: ExtractionRun[], profiles: ExtractionProfile[]): string | null {
  return buildEmailTitle(emailId, runs, profiles);
}

export function DashboardPage() {
  const t = useT();
  const emails = useUiStore((state) => state.emails);
  const setPage = useUiStore((state) => state.setPage);
  const selectEmail = useUiStore((state) => state.selectEmail);
  const counts = useMemo(() => {
    const result = { total: emails.length, pending: 0, completed: 0, error: 0, processing: 0, ignored: 0 };
    for (const email of emails) result[email.status] += 1;
    return result;
  }, [emails]);

  // Bandas de wayfinding: uma decisão por linha, contagem monumental à direita.
  const bands = [
    { key: 'total', label: t('total'), count: counts.total, tone: 'text-primary' },
    { key: 'pending', label: t('pending'), count: counts.pending, tone: 'text-amber-500' },
    { key: 'completed', label: t('completed'), count: counts.completed, tone: 'text-emerald-500' },
    { key: 'errors', label: t('errors'), count: counts.error, tone: 'text-rose-500' },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="grid gap-2">
        {bands.map((band) => (
          <WayBand key={band.key} onClick={() => setPage('emails')} ariaLabel={band.label}>
            <span className="font-medium">{band.label}</span>
            <span className="flex items-center gap-3">
              <WayCount value={band.count} className={cn('text-2xl', band.tone)} />
              <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
            </span>
          </WayBand>
        ))}
      </div>

      <DiagnosticsCard />

      <Card>
        <CardHeader>
          <CardTitle>{t('emails')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {emails.slice(0, 8).map((email) => (
            <button
              key={email.id}
              className="flex w-full items-center justify-between gap-4 rounded-lg border border-border/60 p-3 text-left text-sm transition-colors hover:border-primary/30 hover:bg-secondary/50"
              onClick={() => {
                selectEmail(email.id);
                setPage('emails');
              }}
            >
              <span className="truncate">{email.subject ?? t('none')}</span>
              <StatusBadge status={email.status} />
            </button>
          ))}
          {emails.length === 0 ? <p className="text-sm text-muted-foreground">{t('noRecords')}</p> : null}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">{t('limitationNote')}</p>
    </div>
  );
}

interface DiagnosticItem {
  label: string;
  ok: boolean;
  hint?: string;
}

interface LastScanView {
  scannedAt: string;
  folderKey?: string;
  rows?: number;
  candidates?: number;
  body?: boolean;
  subject?: boolean;
  sender?: boolean;
  structure?: {
    row?: string;
    body?: string;
    detail?: string;
  };
  selectors?: Record<string, number>;
}

interface LastSweepView {
  folderKey: string;
  opened: number;
  skipped: number;
  finishedAt: string;
}

function DiagnosticsCard() {
  const t = useT();
  const settings = useUiStore((state) => state.settings);
  const rules = useUiStore((state) => state.rules);
  const profiles = useUiStore((state) => state.profiles);
  const auditEvents = useUiStore((state) => state.auditEvents);
  const [lastScan, setLastScan] = useState<LastScanView | null>(null);
  const [lastSweep, setLastSweep] = useState<LastSweepView | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async (): Promise<void> => {
      if (typeof chrome === 'undefined' || !chrome.runtime) return;
      try {
        const response = (await chrome.runtime.sendMessage({ type: 'GET_STATUS' })) as
          | { data?: { lastScan?: LastScanView; lastSweep?: LastSweepView } }
          | undefined;
        if (!cancelled) {
          if (response?.data?.lastScan) setLastScan(response.data.lastScan);
          if (response?.data?.lastSweep) setLastSweep(response.data.lastSweep);
        }
      } catch {
        // Service worker indisponível ou contexto sem extensão: ignora.
      }
    };
    void load();
    const timer = window.setInterval(() => void load(), 10_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const activeRules = rules.filter((rule) => rule.enabled);
  const withoutProfile = activeRules.filter((rule) => effectiveProfileIds(rule).length === 0).length;
  const detected = auditEvents.some((event) => event.eventType === 'email-detected');
  const noCandidates = auditEvents.some((event) => event.eventType === 'no-candidates-detected');

  const items: DiagnosticItem[] = [
    {
      label: t('monitoring'),
      ok: settings.monitoringEnabled,
      hint: t('monitoringPaused'),
    },
    {
      label: t('backgroundRescan'),
      ok: settings.backgroundRescanEnabled,
      hint: t('backgroundRescanHint'),
    },
    {
      label: `${t('rules')}: ${activeRules.length} ${t('enabled')}`,
      ok: activeRules.length > 0,
      hint: t('noRecords'),
    },
    {
      label: `${t('rulesWithProfile')}${withoutProfile ? ` (${withoutProfile})` : ''}`,
      ok: withoutProfile === 0,
      hint: t('profile'),
    },
    {
      label: `${t('profiles')}: ${profiles.length}`,
      ok: profiles.length > 0,
      hint: t('noRecords'),
    },
    {
      label: t('recentDetections'),
      ok: detected,
      hint: t('diagnosticsHint'),
    },
    {
      label: t('noCandidates'),
      ok: !noCandidates,
      hint: t('diagnosticsHint'),
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('diagnostics')}</CardTitle>
        <p className="text-xs text-muted-foreground">{t('diagnosticsHint')}</p>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-2">
        {lastScan ? (
          <div className="space-y-2 sm:col-span-2">
            <p className="text-xs text-muted-foreground">
              {t('lastScan')}: {new Date(lastScan.scannedAt).toLocaleTimeString('pt-BR')} · pasta {lastScan.folderKey} ·{' '}
              {lastScan.rows ?? 0} linhas · {lastScan.candidates ?? 0} candidatos · corpo: {lastScan.body ? 'sim' : 'não'} ·
              assunto: {lastScan.subject ? 'sim' : 'não'} · remetente: {lastScan.sender ? 'sim' : 'não'}
            </p>
            {lastScan.structure ? (
              <details className="scroll-thin rounded-md border bg-muted/50 p-2 font-mono text-[11px]">
                <summary className="cursor-pointer">{t('diagnosticsStructure')}</summary>
                <div className="mt-1 space-y-0.5 overflow-x-auto">
                  <p className="truncate">{t('diagnosticsRow')}: {lastScan.structure.row || '—'}</p>
                  <p className="truncate">{t('diagnosticsBody')}: {lastScan.structure.body || '—'}</p>
                  <p className="truncate">{t('diagnosticsChain')}: {lastScan.structure.detail || '—'}</p>
                </div>
              </details>
            ) : null}
            {lastScan.selectors ? (
              <details className="scroll-thin rounded-md border bg-muted/50 p-2 font-mono text-[11px]">
                <summary className="cursor-pointer">
                  {t('selectorsMatched')}: {Object.values(lastScan.selectors).filter((count) => count > 0).length}
                </summary>
                <div className="mt-1 max-h-40 space-y-0.5 overflow-y-auto">
                  {Object.entries(lastScan.selectors)
                    .filter(([, count]) => count > 0)
                    .map(([selector, count]) => (
                      <p key={selector} className="truncate">
                        {selector}: {count}
                      </p>
                    ))}
                </div>
              </details>
            ) : null}
            {lastSweep ? (
              <p className="text-xs text-muted-foreground sm:col-span-2">
                {t('lastSweep')}: {new Date(lastSweep.finishedAt).toLocaleTimeString('pt-BR')} · pasta{' '}
                {lastSweep.folderKey} · abertas: {lastSweep.opened} · puladas: {lastSweep.skipped}
              </p>
            ) : null}
          </div>
        ) : null}
        {items.map((item) => (
          <div key={item.label} className="flex items-start gap-2 rounded-md border p-2 text-sm">
            {item.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden />
            )}
            <div>
              <p className={item.ok ? '' : 'font-medium'}>{item.label}</p>
              {!item.ok && item.hint ? <p className="text-xs text-muted-foreground">{item.hint}</p> : null}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function EmailsPage() {
  const t = useT();
  const emails = useUiStore((state) => state.emails);
  const runs = useUiStore((state) => state.runs);
  const profiles = useUiStore((state) => state.profiles);
  const auditEvents = useUiStore((state) => state.auditEvents);
  const folders = useUiStore((state) => state.folders);
  const search = useUiStore((state) => state.search);
  const statusFilter = useUiStore((state) => state.statusFilter);
  const folderFilter = useUiStore((state) => state.folderFilter);
  const dateFrom = useUiStore((state) => state.dateFrom);
  const dateTo = useUiStore((state) => state.dateTo);
  const sortKey = useUiStore((state) => state.sortKey);
  const sortDir = useUiStore((state) => state.sortDir);
  const checkedIds = useUiStore((state) => state.checkedIds);
  const selectedEmailId = useUiStore((state) => state.selectedEmailId);
  const setSearch = useUiStore((state) => state.setSearch);
  const setStatusFilter = useUiStore((state) => state.setStatusFilter);
  const setFolderFilter = useUiStore((state) => state.setFolderFilter);
  const setDateRange = useUiStore((state) => state.setDateRange);
  const clearFilters = useUiStore((state) => state.clearFilters);
  const toggleSort = useUiStore((state) => state.toggleSort);
  const toggleChecked = useUiStore((state) => state.toggleChecked);
  const setCheckedIds = useUiStore((state) => state.setCheckedIds);
  const selectEmail = useUiStore((state) => state.selectEmail);
  const processEmail = useUiStore((state) => state.processEmail);
  const ignoreEmail = useUiStore((state) => state.ignoreEmail);
  const deleteEmails = useUiStore((state) => state.deleteEmails);
  const deleteRun = useUiStore((state) => state.deleteRun);
  const [confirmIds, setConfirmIds] = useState<string[] | null>(null);

  const filtered = useMemo(() => {
    // E-mails ignorados não são listados (legados também; ficam só na auditoria).
    const visibleEmails = emails.filter((email) => email.status !== 'ignored');
    const titles = new Map(visibleEmails.map((email) => [email.id, extractedTitle(email.id, runs, profiles) ?? email.subject ?? '']));
    return filterAndSortEmails(visibleEmails, {
      filters: { search, status: statusFilter, folder: folderFilter, dateFrom, dateTo, sortKey, sortDir },
      titles,
    });
  }, [emails, runs, profiles, search, statusFilter, folderFilter, dateFrom, dateTo, sortKey, sortDir]);

  const selected = emails.find((email) => email.id === selectedEmailId) ?? null;
  const selectedRuns = runs.filter((run) => run.emailId === selected?.id);
  const selectedAudit = auditEvents.filter((event) => event.emailId === selected?.id);

  const allSelected = filtered.length > 0 && filtered.every((email) => checkedIds.includes(email.id));
  const someSelected = checkedIds.length > 0 && !allSelected;
  const toggleSelectAll = (): void => {
    setCheckedIds(allSelected ? [] : filtered.map((email) => email.id));
  };

  /** Paginação: página atual + quantidade de itens por página (10/25/50/100). */
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPageIndex(0), [search, statusFilter, folderFilter, dateFrom, dateTo, sortKey, sortDir]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const pageItems = filtered.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
  const changePageSize = (size: number): void => {
    setPageSize(size);
    setPageIndex(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Button
          size="sm"
          variant={checkedIds.length > 0 ? 'secondary' : 'outline'}
          onClick={toggleSelectAll}
          disabled={filtered.length === 0}
        >
          {allSelected ? t('clearSelection') : `${t('selectAll')} (${filtered.length})`}
        </Button>
        <Input className="max-w-xs" placeholder={t('search')} value={search} onChange={(event) => setSearch(event.target.value)} />
        <Select className="w-auto" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as EmailStatus | 'all')}>
          <option value="all">{t('all')}</option>
          {statusOptions.map((status) => <option key={status} value={status}>{t(statusLabelKeys[status])}</option>)}
        </Select>
        <Select className="w-auto" value={folderFilter} onChange={(event) => setFolderFilter(event.target.value)}>
          <option value="all">{t('all')} ({t('folder')})</option>
          {folders.map((folder) => <option key={folder.folderKey} value={folder.folderKey}>{folder.displayName}</option>)}
        </Select>
        <Field label={t('receivedFrom')}>
          <Input type="date" className="w-auto" value={dateFrom} onChange={(event) => setDateRange(event.target.value, dateTo)} />
        </Field>
        <Field label={t('receivedUntil')}>
          <Input type="date" className="w-auto" value={dateTo} onChange={(event) => setDateRange(dateFrom, event.target.value)} />
        </Field>
        {search || statusFilter !== 'all' || folderFilter !== 'all' || dateFrom || dateTo ? (
          <Button size="sm" variant="ghost" onClick={clearFilters}>{t('clearFilters')}</Button>
        ) : null}
        <Button
          className="ml-auto"
          variant="destructive"
          size="sm"
          disabled={checkedIds.length === 0}
          onClick={() => setConfirmIds(checkedIds)}
        >
          <Trash2 className="h-4 w-4" /> {t('removeSelected')} ({checkedIds.length})
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onChange={toggleSelectAll}
                    ariaLabel={t('selectAll')}
                  />
                </th>
                {([
                  ['sender', t('sender')],
                  ['subject', t('extractedTitle')],
                  ['folder', t('folder')],
                  ['receivedAt', t('receivedAt')],
                  ['status', t('status')],
                ] as const).map(([key, label]) => (
                  <th key={key} className="p-3">
                    <button
                      className="inline-flex items-center gap-1 uppercase hover:text-foreground"
                      onClick={() => toggleSort(key)}
                      aria-label={`${label} (${sortKey === key ? sortDir : 'sem ordenação'})`}
                    >
                      {label}
                      {sortKey === key ? (
                        sortDir === 'asc' ? <ArrowUp className="h-3 w-3" aria-hidden /> : <ArrowDown className="h-3 w-3" aria-hidden />
                      ) : (
                        <ChevronsUpDown className="h-3 w-3 opacity-50" aria-hidden />
                      )}
                    </button>
                  </th>
                ))}
                <th className="p-3">{t('extractedAt')}</th>
                <th className="p-3">{t('filter')}</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((email) => {
                const emailFilters = profileNamesForEmail(email.id, runs, profiles);
                const rowColor = emailFilters.length > 0 ? profileColor(emailFilters[0]!) : null;
                return (
                  <tr
                    key={email.id}
                    className="cursor-pointer border-t hover:bg-secondary/50"
                    style={rowColor ? { boxShadow: `inset 3px 0 0 ${rowColor}` } : undefined}
                    onClick={() => selectEmail(email.id)}
                    title={t('view')}
                  >
                    <td className="p-3" onClick={(event) => event.stopPropagation()}>
                      <Checkbox checked={checkedIds.includes(email.id)} onChange={() => toggleChecked(email.id)} ariaLabel="Selecionar" />
                    </td>
                    <td className="max-w-48 truncate p-2">{email.sender.address ?? email.sender.name ?? '—'}</td>
                    <td className="max-w-64 truncate p-2">{extractedTitle(email.id, runs, profiles) ?? email.subject ?? '—'}</td>
                    <td className="p-2">{email.folderName ?? email.folderKey}</td>
                    <td className="p-2">{formatDate(email.receivedAt ?? email.sentAt)}</td>
                    <td className="p-2"><StatusBadge status={email.status} /></td>
                    <td className="p-2">{email.lastProcessedAt ? formatDate(email.lastProcessedAt) : '—'}</td>
                    <td className="p-2" onClick={(event) => event.stopPropagation()}>
                      {emailFilters.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-1">
                          {emailFilters.map((name) => (
                            <span
                              key={name}
                              className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
                              style={{ borderColor: `${profileColor(name)}55`, color: profileColor(name), backgroundColor: `${profileColor(name)}14` }}
                            >
                              <span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: profileColor(name) }} />
                              {name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </Card>

      {filtered.length > 0 ? (
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {t('itemsPerPage')}
            <Select
              className="w-auto"
              value={String(pageSize)}
              onChange={(event) => changePageSize(Number(event.target.value))}
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </Select>
          </label>
          <span className="text-xs text-muted-foreground">
            {t('pageOf').replace('{atual}', String(currentPage + 1)).replace('{total}', String(pageCount))} · {filtered.length}
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={currentPage === 0} onClick={() => setPageIndex(currentPage - 1)}>
              {t('previous')}
            </Button>
            <Button size="sm" variant="outline" disabled={currentPage >= pageCount - 1} onClick={() => setPageIndex(currentPage + 1)}>
              {t('next')}
            </Button>
          </div>
        </div>
      ) : null}

      {selected ? (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) selectEmail(null);
          }}
          title={extractedTitle(selected.id, runs, profiles) ?? selected.subject ?? t('view')}
          wide
        >
          <EmailDetail
            email={selected}
            runs={selectedRuns}
            profiles={profiles}
            audit={selectedAudit}
            onProcess={() => void processEmail(selected.id)}
            onIgnore={() => void ignoreEmail(selected.id)}
            onDelete={() => setConfirmIds([selected.id])}
            onDeleteRun={(runId) => void deleteRun(runId)}
          />
        </Dialog>
      ) : null}

      <Dialog open={confirmIds !== null} onOpenChange={(open) => !open && setConfirmIds(null)} title={t('remove')}>
        <p className="text-sm text-muted-foreground">{confirmIds?.length} registro(s) serão excluídos localmente.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmIds(null)}>{t('cancel')}</Button>
          <Button variant="destructive" onClick={() => { if (confirmIds) void deleteEmails(confirmIds); setConfirmIds(null); }}>
            {t('confirm')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

function EmailDetail({ email, runs, profiles, audit, onProcess, onIgnore, onDelete, onDeleteRun }: {
  email: EmailRecord;
  runs: ExtractionRun[];
  profiles: ExtractionProfile[];
  audit: AuditEvent[];
  onProcess: () => void;
  onIgnore: () => void;
  onDelete: () => void;
  onDeleteRun: (runId: string) => void;
}) {
  const t = useT();
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2">
          <CardTitle>{extractedTitle(email.id, runs, profiles) ?? email.subject ?? t('none')}</CardTitle>
          {runs.length > 1 ? <Badge tone="warning">{t('reprocessed')}</Badge> : null}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={onProcess}><RefreshCw className="h-4 w-4" />{t('reprocess')}</Button>
          {email.status === 'pending' ? <Button size="sm" variant="outline" onClick={onIgnore}>{t('ignore')}</Button> : null}
          <Button size="sm" variant="destructive" onClick={onDelete}><Trash2 className="h-4 w-4" />{t('remove')}</Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-2 text-sm sm:grid-cols-2">
          <Meta label={t('sender')} value={email.sender.address ?? email.sender.name} />
          <Meta label={t('receivedAt')} value={formatDate(email.receivedAt ?? email.sentAt)} />
          <Meta label={t('folder')} value={email.folderName ?? email.folderKey} />
          <Meta label={t('status')} value={<StatusBadge status={email.status} />} />
          <Meta label="Identity" value={`${email.identityConfidence} · ${email.identityKey.slice(0, 40)}`} />
          <Meta label="Rule" value={email.matchedRuleId ?? t('none')} />
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div>
            <Label>{t('originalBody')}</Label>
            <pre className="scroll-thin mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md border bg-muted p-3 text-xs">{email.originalBodyText ?? '—'}</pre>
          </div>
          <div>
            <Label>{t('normalizedBody')}</Label>
            <pre className="scroll-thin mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-md border bg-muted p-3 text-xs">
              {treatedBodyFromRuns(runs) ?? email.normalizedBodyText ?? '—'}
            </pre>
          </div>
        </div>
        <div>
          <Label>{t('extractedFields')}</Label>
          {runs.length === 0 ? <p className="mt-1 text-sm text-muted-foreground">{t('noRecords')}</p> : null}
          {runs.map((run) => (
            <div key={run.id} className="mt-2 space-y-2 rounded-md border p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge>{run.profileId ?? t('none')}</Badge>
                <Badge>v{run.profileVersion ?? 0}</Badge>
                <Badge>{formatDate(run.finishedAt)}</Badge>
                {run.errorSummary ? <Badge tone="danger">{run.errorSummary.slice(0, 100)}</Badge> : null}
                <button
                  type="button"
                  aria-label={t('deleteRun')}
                  title={t('deleteRun')}
                  onClick={() => onDeleteRun(run.id)}
                  className="ml-auto rounded p-1 text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {run.results.map((field) => (
                <FieldEditor key={`${run.id}-${field.key}`} runId={run.id} field={field} />
              ))}
            </div>
          ))}
        </div>
        <div>
          <Label>{t('audit')}</Label>
          <div className="scroll-thin mt-1 max-h-40 space-y-1 overflow-auto text-xs">
            {audit.map((event) => (
              <div key={event.id} className="flex justify-between border-b py-1">
                <span>{event.eventType}</span>
                <span className="text-muted-foreground">{formatDate(event.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FieldEditor({ runId, field }: { runId: string; field: ExtractionRun['results'][number] }) {
  const t = useT();
  const editField = useUiStore((state) => state.editField);
  const restoreField = useUiStore((state) => state.restoreField);
  const [draft, setDraft] = useState(field.value ?? '');
  useEffect(() => setDraft(field.value ?? ''), [field.value]);
  return (
    <div className="grid items-start gap-2 sm:grid-cols-[1fr_2fr_auto]">
      <div className="text-sm">
        <span className="font-medium">{field.label}</span>
        <div className="text-xs text-muted-foreground">{field.method} · {field.validationStatus}</div>
      </div>
      <Input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={field.label} />
      <div className="flex gap-1">
        <Button size="sm" onClick={() => void editField(runId, field.key, draft)}>{t('save')}</Button>
        <Button size="sm" variant="ghost" onClick={() => void restoreField(runId, field.key)}>{t('restore')}</Button>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <Label>{label}</Label>
      <div className="break-words text-sm">{value}</div>
    </div>
  );
}

export function RulesPage() {
  const t = useT();
  const rules = useUiStore((state) => state.rules);
  const profiles = useUiStore((state) => state.profiles);
  const saveRule = useUiStore((state) => state.saveRule);
  const deleteRule = useUiStore((state) => state.deleteRule);
  const [editing, setEditing] = useState<MonitoringRule | null>(null);

  const blank = (): MonitoringRule => ({
    id: createId(),
    name: '',
    matchType: 'domain',
    matchValue: '',
    enabled: true,
    processingMode: 'confirmation',
    historyMode: 'futureOnly',
    folderKeys: [],
    profileId: null,
    profileIds: [],
    priority: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const toggleProfile = (rule: MonitoringRule, id: string, checked: boolean): MonitoringRule => {
    const current = rule.profileIds ?? [];
    const next = checked ? [...current, id] : current.filter((item) => item !== id);
    return { ...rule, profileIds: next, profileId: next[0] ?? null };
  };

  /** Rascunho do campo "adicionar pasta" — limpa ao abrir/editar outra regra. */
  const [folderDraft, setFolderDraft] = useState('');
  useEffect(() => setFolderDraft(''), [editing?.id]);

  const addFolder = (): void => {
    if (!editing) return;
    const value = folderDraft.trim();
    if (!value || editing.folderKeys.includes(value)) {
      setFolderDraft('');
      return;
    }
    setEditing({ ...editing, folderKeys: [...editing.folderKeys, value] });
    setFolderDraft('');
  };

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" />{t('create')}</Button>
      {editing ? (
        <Card>
          <CardHeader><CardTitle>{t('edit')} / {t('create')}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Field label={t('name')}><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label={t('matchType')}>
              <Select value={editing.matchType} onChange={(e) => setEditing({ ...editing, matchType: e.target.value as MonitoringRule['matchType'] })}>
                <option value="email">{t('exactAddress')}</option>
                <option value="domain">{t('domain')}</option>
              </Select>
            </Field>
            <Field label={t('matchValue')}><Input value={editing.matchValue} onChange={(e) => setEditing({ ...editing, matchValue: e.target.value })} /></Field>
            <Field label={`${t('profile')} (${t('profiles')})`}>
              <div className="max-h-44 space-y-1 overflow-auto rounded-md border border-border bg-background p-2">
                {profiles.map((profile) => {
                  const checked = (editing.profileIds ?? []).includes(profile.id) || (!editing.profileIds?.length && editing.profileId === profile.id);
                  return (
                    <label key={profile.id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox checked={checked} onChange={(value) => setEditing(toggleProfile(editing, profile.id, value))} ariaLabel={profile.name} />
                      {profile.name}
                    </label>
                  );
                })}
                {profiles.length === 0 ? <span className="text-xs text-muted-foreground">{t('noRecords')}</span> : null}
              </div>
              <p className="text-xs text-muted-foreground">{t('profilesHint')}</p>
            </Field>
            <Field label={t('processingMode')}>
              <Select value={editing.processingMode} onChange={(e) => setEditing({ ...editing, processingMode: e.target.value as MonitoringRule['processingMode'] })}>
                <option value="automatic">{t('automatic')}</option>
                <option value="confirmation">{t('confirmation')}</option>
              </Select>
            </Field>
            <Field label={t('historyMode')}>
              <Select value={editing.historyMode} onChange={(e) => setEditing({ ...editing, historyMode: e.target.value as MonitoringRule['historyMode'] })}>
                <option value="futureOnly">{t('futureOnly')}</option>
                <option value="accessibleHistory">{t('accessibleHistory')}</option>
              </Select>
            </Field>
            <Field label={t('folders')}>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={folderDraft}
                    onChange={(e) => setFolderDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFolder();
                      }
                    }}
                    placeholder={t('folderPlaceholder')}
                  />
                  <Button type="button" onClick={addFolder}>{t('addFolder')}</Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {editing.folderKeys.map((folder) => (
                    <span
                      key={folder}
                      className="flex items-center gap-1 rounded-full border border-border bg-muted/40 py-0.5 pl-2.5 pr-1 text-xs"
                    >
                      {folder}
                      <button
                        type="button"
                        aria-label={`${t('remove')} ${folder}`}
                        onClick={() => setEditing({ ...editing, folderKeys: editing.folderKeys.filter((item) => item !== folder) })}
                        className="rounded-full px-1 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t('foldersHint')}</p>
              </div>
            </Field>
            <Field label={t('priority')}>
              <Input type="number" value={editing.priority ?? ''} onChange={(e) => setEditing({ ...editing, priority: e.target.value === '' ? null : Number(e.target.value) })} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={editing.enabled} onCheckedChange={(enabled) => setEditing({ ...editing, enabled })} /> {t('enabled')}
            </label>
            <div className="flex items-end gap-2 sm:col-span-2">
              <Button onClick={() => { if (editing.name && editing.matchValue) { void saveRule({ ...editing, updatedAt: new Date().toISOString() }); setEditing(null); } }}>
                {t('save')}
              </Button>
              <Button variant="outline" onClick={() => setEditing(null)}>{t('cancel')}</Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {rules.map((rule) => (
          <Card key={rule.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{rule.name}</CardTitle>
              <Badge tone={rule.enabled ? 'success' : 'default'}>{rule.enabled ? t('enabled') : t('ignore')}</Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">{rule.matchType}: {rule.matchValue}</p>
              <p>{t('processingMode')}: {rule.processingMode} · {t('historyMode')}: {rule.historyMode}</p>
              <p>{t('folders')}: {rule.folderKeys.length ? rule.folderKeys.join(', ') : t('all')}</p>
              <p>
                {t('profiles')}:{' '}
                {effectiveProfileIds(rule).length
                  ? effectiveProfileIds(rule)
                      .map((id) => profiles.find((profile) => profile.id === id)?.name ?? id)
                      .join(', ')
                  : <span className="text-muted-foreground">{t('none')}</span>}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing({ ...rule })}>{t('edit')}</Button>
                <Button size="sm" variant="outline" onClick={() => setEditing({ ...rule, id: createId(), name: `${rule.name} (cópia)`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })}>
                  {t('duplicate')}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void deleteRule(rule.id)}><Trash2 className="h-4 w-4" />{t('remove')}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {rules.length === 0 ? <p className="text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </div>
    </div>
  );
}

function PatternTester({ fieldsJson }: { fieldsJson: string }) {
  const t = useT();
  const [sample, setSample] = useState('');
  const [results, setResults] = useState<PatternTestResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runTest = async (): Promise<void> => {
    setError(null);
    const outcome = await testProfileFields(fieldsJson, sample);
    if (!outcome.ok) {
      setResults(null);
      setError(outcome.error);
      return;
    }
    setResults(outcome.results);
  };

  return (
    <div className="rounded-md border p-3">
      <Label>{t('sampleText')}</Label>
      <Textarea
        className="mt-1 h-24"
        value={sample}
        onChange={(event) => setSample(event.target.value)}
        placeholder="Chamado INC-12345 aberto…"
      />
      <div className="mt-2">
        <Button size="sm" onClick={() => void runTest()}>{t('testPatterns')}</Button>
      </div>
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
      {results ? (
        <div className="mt-3 space-y-1 text-sm">
          <p className="text-xs font-medium text-muted-foreground">{t('patternResults')}</p>
          {results.map((result, index) => (
            <div key={`${result.fieldKey}-${index}`} className="flex items-start justify-between gap-2 border-b py-1">
              <span className="truncate">{result.fieldLabel} <span className="text-xs text-muted-foreground">({result.method})</span></span>
              <Badge tone={result.value ? 'success' : result.error ? 'danger' : 'warning'}>
                {result.value ?? result.error ?? t('notFoundInSample')}
              </Badge>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function profileTemplate(): ExtractionProfile {
  return {
    id: createId(),
    name: '',
    description: '',
    version: 1,
    fields: [{
      key: 'ticketNumber',
      label: 'Número do chamado',
      required: true,
      type: 'string',
      methods: [{ type: 'regex', pattern: '\\bINC-\\d{5}\\b', flags: 'i' }],
    }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function ProfilesPage() {
  const t = useT();
  const profiles = useUiStore((state) => state.profiles);
  const saveProfile = useUiStore((state) => state.saveProfile);
  const deleteProfile = useUiStore((state) => state.deleteProfile);
  const [editing, setEditing] = useState<ExtractionProfile | null>(null);
  const [fieldsJson, setFieldsJson] = useState('[]');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const startEdit = (profile: ExtractionProfile): void => {
    setEditing({ ...profile, fields: [...profile.fields] });
    setFieldsJson(JSON.stringify(profile.fields, null, 2));
    setJsonError(null);
  };

  const commit = (): void => {
    if (!editing) return;
    if (editing.subjectPattern && editing.subjectPattern.trim() !== '') {
      const validation = validatePattern(editing.subjectPattern, 'i');
      if (!validation.valid) {
        setJsonError(validation.error ?? 'Padrão de título inválido');
        return;
      }
    }
    let value: unknown;
    try {
      value = JSON.parse(fieldsJson) as unknown;
    } catch {
      setJsonError('JSON inválido');
      return;
    }
    const parsed = ExtractionProfileSchema.safeParse({ ...editing, fields: value, updatedAt: new Date().toISOString() });
    if (!parsed.success) {
      setJsonError(parsed.error.issues[0]?.message ?? 'Perfil inválido');
      return;
    }
    void saveProfile(parsed.data);
    setEditing(null);
    setJsonError(null);
  };

  return (
    <div className="space-y-4">
      <Button onClick={() => { const profile = profileTemplate(); startEdit(profile); }}><Plus className="h-4 w-4" />{t('create')}</Button>
      {editing ? (
        <Card>
          <CardHeader><CardTitle>{t('edit')} / {t('create')}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label={t('name')}><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
              <Field label={t('description')}><Input value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
              <Field label={t('version')}>
                <Input type="number" min={1} value={editing.version} onChange={(e) => setEditing({ ...editing, version: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label={t('subjectPattern')}>
              <Input
                value={editing.subjectPattern ?? ''}
                onChange={(e) => setEditing({ ...editing, subjectPattern: e.target.value || undefined })}
                placeholder="^MANUTENÇÃO - SPREAD"
              />
              <p className="text-xs text-muted-foreground">{t('subjectPatternHint')}</p>
            </Field>
            <Field label={t('titleTemplate')}>
              <Input
                value={editing.titleTemplate ?? ''}
                onChange={(e) => setEditing({ ...editing, titleTemplate: e.target.value || undefined })}
                placeholder="CHAMADO - {ticketNumber}"
              />
              <p className="text-xs text-muted-foreground">{t('titleTemplateHint')}</p>
            </Field>
            <Field label={`${t('fields')} (JSON)`}>
              <Textarea className="scroll-thin h-64 font-mono text-xs" value={fieldsJson} onChange={(e) => { setFieldsJson(e.target.value); setJsonError(null); }} />
            </Field>
            <PatternTester fieldsJson={fieldsJson} />
            {jsonError ? <p className="text-sm text-destructive">{jsonError}</p> : null}
            <div className="flex gap-2">
              <Button onClick={commit}>{t('save')}</Button>
              <Button variant="outline" onClick={() => setEditing(null)}>{t('cancel')}</Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {profiles.map((profile) => (
          <Card key={profile.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{profile.name}</CardTitle>
              <Badge>v{profile.version}</Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">{profile.description || t('none')}</p>
              <p>{t('fields')}: {profile.fields.map((field) => field.key).join(', ') || t('none')}</p>
              {profile.subjectPattern ? <p>{t('subjectPattern')}: <span className="font-mono text-xs">{profile.subjectPattern}</span></p> : null}
              {profile.titleTemplate ? <p>{t('titleTemplate')}: <span className="font-mono text-xs">{profile.titleTemplate}</span></p> : null}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => startEdit(profile)}>{t('edit')}</Button>
                <Button size="sm" variant="outline" onClick={() => startEdit({ ...profile, id: createId(), name: `${profile.name} (cópia)`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })}>
                  {t('duplicate')}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void deleteProfile(profile.id)}><Trash2 className="h-4 w-4" />{t('remove')}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {profiles.length === 0 ? <p className="text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </div>
    </div>
  );
}

export function AuditPage() {
  const t = useT();
  const events = useUiStore((state) => state.auditEvents);
  const [filter, setFilter] = useState('');
  const filtered = events.filter((event) => event.eventType.includes(filter.trim().toLowerCase()));
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{t('audit')}</CardTitle>
        <Input className="w-auto" placeholder={t('search')} value={filter} onChange={(e) => setFilter(e.target.value)} />
      </CardHeader>
      <CardContent className="scroll-thin max-h-[70vh] overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-xs uppercase text-muted-foreground">
            <tr><th className="p-2">{t('event')}</th><th className="p-2">{t('timestamp')}</th><th className="p-2">{t('details')}</th></tr>
          </thead>
          <tbody>
            {filtered.map((event) => (
              <tr key={event.id} className="border-t align-top">
                <td className="p-2"><Badge>{event.eventType}</Badge></td>
                <td className="p-2">{formatDate(event.timestamp)}</td>
                <td className="p-2 font-mono text-xs text-muted-foreground">{JSON.stringify(event.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </CardContent>
    </Card>
  );
}

export function ExportPage() {
  const t = useT();
  const emails = useUiStore((state) => state.emails);
  const runs = useUiStore((state) => state.runs);
  const profiles = useUiStore((state) => state.profiles);
  const auditEvents = useUiStore((state) => state.auditEvents);
  const loadAll = useUiStore((state) => state.loadAll);
  const deleteAllData = useUiStore((state) => state.deleteAllData);
  const fileRef = useRef<HTMLInputElement>(null);
  const [policy, setPolicy] = useState<'skip' | 'overwrite'>('skip');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);

  const available = useMemo(() => availableColumns(emails, runs), [emails, runs]);
  const estruturaMysql = useMemo(
    () => estruturaExportacaoMysql(emails, { runs, profiles }),
    [emails, runs, profiles],
  );
  const toggleColumn = (id: string): void =>
    setSelectedColumns((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const exportCustom = (format: 'json' | 'csv' | 'xlsx'): void => {
    const columns = available.filter((column) => selectedColumns.includes(column.id));
    if (columns.length === 0) {
      setMessage(t('selectColumnsFirst'));
      return;
    }
    const rows = buildExtractedRows(emails, runs, columns, profiles);
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      downloadBlob(
        new Blob([JSON.stringify({ kind: 'extracted', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), columns: columns.map((c) => c.label), rows }, null, 2)], { type: 'application/json' }),
        `dados-extrados-${date}.json`,
      );
    } else if (format === 'csv') {
      downloadBlob(new Blob([rowsToCsv(columns, rows)], { type: 'text/csv;charset=utf-8' }), `dados-extraidos-${date}.csv`);
    } else {
      downloadBlob(
        new Blob([rowsToXlsx(columns, rows, 'Dados extraídos')], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `dados-extraidos-${date}.xlsx`,
      );
    }
    setMessage(`${t('extractedRows')}: ${rows.length}`);
  };

  /** Exporta os chamados salvos do Controle FUST como script SQL do banco
   * projeto_fust (tabelas inep + chamados do schema documentado). Dados não
   * saem da máquina: o arquivo é importado manualmente pelo responsável. */
  const exportMysql = async (): Promise<void> => {
    const repositorio = new ChamadosFustRepository();
    const chamados = await repositorio.listarTodos();
    if (chamados.length === 0) {
      setMessage(t('mysqlNada'));
      return;
    }
    const dump = chamadosToMysqlDump(chamados);
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(
      new Blob([dump.sql], { type: 'text/plain;charset=utf-8' }),
      `projeto_fust_chamados-${date}.sql`,
    );
    setMessage(
      `${t('mysqlExportado')}: ${dump.exportados}${dump.ignorados > 0 ? ` · ${t('mysqlIgnorados')}: ${dump.ignorados}` : ''}`,
    );
  };

  /** E-mails da aba E-mails → SQL do banco projeto_fust (mesmas regras de
   * extração do Controle FUST; o dump ignora e-mails sem dados completos). */
  const exportMysqlEmails = async (): Promise<void> => {
    const dump = emailsToMysqlDump(emails, { runs, profiles });
    if (dump.exportados === 0) {
      setMessage(t('mysqlEmailsNada'));
      return;
    }
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(
      new Blob([dump.sql], { type: 'text/plain;charset=utf-8' }),
      `emails_projeto_fust-${date}.sql`,
    );
    const partes = [`${t('mysqlExportado')}: ${dump.exportados}`];
    if (dump.encerrados > 0) partes.push(`${t('mysqlEncerrados')}: ${dump.encerrados}`);
    if (dump.ignorados > 0) partes.push(`${t('mysqlIgnorados')}: ${dump.ignorados}`);
    setMessage(partes.join(' · '));
  };

  const exportRecords = (format: 'json' | 'csv' | 'xlsx'): void => {
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      const data = {
        kind: 'records' as const,
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        emails,
        runs,
        auditEvents,
      };
      downloadBlob(new Blob([toJson(data)], { type: 'application/json' }), `emails-${date}.json`);
    } else if (format === 'csv') {
      downloadBlob(new Blob([toCsv(emails)], { type: 'text/csv;charset=utf-8' }), `emails-${date}.csv`);
    } else {
      downloadBlob(new Blob([toXlsx(emails)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `emails-${date}.xlsx`);
    }
  };

  const exportConfig = async (): Promise<void> => {
    const backup = await services.repos.config.export();
    downloadBlob(new Blob([serializeConfigBackup(backup)], { type: 'application/json' }), `config-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const importFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    try {
      const text = await file.text();
      await importConfigFile(services.repos.config, text, policy);
      await loadAll();
      setMessage('Backup importado com sucesso.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Falha ao importar');
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>{t('exportBackup')}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => exportRecords('json')}><Download className="h-4 w-4" />{t('exportJson')}</Button>
            <Button variant="outline" onClick={() => exportRecords('csv')}><Download className="h-4 w-4" />{t('exportCsv')}</Button>
            <Button variant="outline" onClick={() => exportRecords('xlsx')}><Download className="h-4 w-4" />{t('exportXlsx')}</Button>
            <Button variant="outline" onClick={() => void exportConfig()}>{t('exportConfig')}</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            JSON exporta a estrutura completa. CSV/XLSX serializam recipients e atributos como strings JSON.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('customExport')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('customExportHint')}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedColumns(available.map((column) => column.id))}>
              {t('selectAll')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedColumns([])}>
              {t('clearSelection')}
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((column: ExportColumn) => (
              <label key={column.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedColumns.includes(column.id)}
                  onChange={() => toggleColumn(column.id)}
                />
                <span className="truncate">{column.label}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => exportCustom('json')}>
              <Download className="h-4 w-4" /> {t('exportJson')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportCustom('csv')}>
              <Download className="h-4 w-4" /> {t('exportCsv')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportCustom('xlsx')}>
              <Download className="h-4 w-4" /> {t('exportXlsx')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => void exportMysql()} title={t('mysqlHint')}>
              <Download className="h-4 w-4" /> {t('exportMysql')}
            </Button>
          </div>
          {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('mysqlEmailsTitle')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('mysqlEmailsHint')}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void exportMysqlEmails()} title={t('mysqlHint')}>
              <Download className="h-4 w-4" /> {t('mysqlEmailsExport')}
            </Button>
            <span className="text-xs text-muted-foreground">
              {t('mysqlEmailsProntos')}: {estruturaMysql.prontos} · {t('mysqlIgnorados')}: {estruturaMysql.incompletos}
            </span>
          </div>
          <div className="max-h-72 overflow-auto rounded-md border">
            <table className="w-full text-xs">
              <thead className="text-left">
                <tr className="border-b">
                  <th className="p-2 font-medium">{t('colTitulo')}</th>
                  <th className="p-2 font-medium">INEP</th>
                  <th className="p-2 font-medium">{t('colEscola')}</th>
                  <th className="p-2 font-medium">{t('colRecebido')}</th>
                  <th className="p-2 font-medium">{t('colFalha')}</th>
                  <th className="p-2 font-medium">{t('colSituacao')}</th>
                </tr>
              </thead>
              <tbody>
                {estruturaMysql.linhas.map((linha) => (
                  <tr key={linha.emailId} className="border-t align-top">
                    <td className="whitespace-nowrap p-2">{linha.titulo}</td>
                    <td className="p-2">{linha.inep ?? '—'}</td>
                    <td className="p-2">{linha.escola ?? '—'}</td>
                    <td className="whitespace-nowrap p-2">{linha.recebidoEm?.slice(0, 10) ?? '—'}</td>
                    <td className="max-w-xs truncate p-2" title={linha.escopo ?? ''}>{linha.escopo ?? '—'}</td>
                    <td className="p-2">
                      {linha.pronto ? (
                        <span className="text-green-600">{t('linhaPronto')}</span>
                      ) : (
                        <span className="text-amber-600">
                          {t('linhaIncompleto')}: {linha.faltando.join(', ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{t('mysqlEmailsRodape')}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t('importConfig')}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept="application/json" className="text-xs" />
            <Select className="w-auto" value={policy} onChange={(e) => setPolicy(e.target.value as 'skip' | 'overwrite')}>
              <option value="skip">{t('skip')}</option>
              <option value="overwrite">{t('overwrite')}</option>
            </Select>
            <Button onClick={() => void importFile(fileRef.current?.files?.[0])}><FileUp className="h-4 w-4" />{t('importConfig')}</Button>
          </div>
          {message ? <p className="text-sm">{message}</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t('removeAll')}</CardTitle></CardHeader>
        <CardContent>
          <p className="mb-3 text-sm text-muted-foreground">Esta ação exclui e-mails, execuções, regras, perfis e configurações da extensão. Não altera sua caixa postal.</p>
          <Button variant="destructive" onClick={() => setConfirmDelete(true)}>{t('removeAll')}</Button>
        </CardContent>
      </Card>
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} title={t('removeAll')}>
        <p className="text-sm">Confirma a exclusão total? Esta operação não pode ser desfeita.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmDelete(false)}>{t('cancel')}</Button>
          <Button variant="destructive" onClick={() => { void deleteAllData(); setConfirmDelete(false); }}>{t('confirm')}</Button>
        </div>
      </Dialog>
    </div>
  );
}

export function SettingsPage() {
  const t = useT();
  const settings = useUiStore((state) => state.settings);
  const update = useUiStore((state) => state.updateSettings);
  const [apiMessage, setApiMessage] = useState<string | null>(null);
  const testarApi = async (): Promise<void> => {
    try {
      const total = await testarConexaoBanco(settings.bdApiBaseUrl, settings.bdApiToken);
      setApiMessage(`${t('bdApiOk')}: ${total}`);
    } catch (error) {
      setApiMessage(`${t('bdApiFalha')}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };
  const concederAcessoApi = async (): Promise<void> => {
    const origem = origemDaApi(settings.bdApiBaseUrl);
    if (!origem || typeof chrome === 'undefined' || !chrome.permissions) {
      setApiMessage(t('bdApiFalha'));
      return;
    }
    const concedido = await chrome.permissions.request({ origins: [`${origem}/*`] });
    setApiMessage(concedido ? t('bdApiPermitido') : t('bdApiNegado'));
  };
  return (
    <Card>
      <CardHeader><CardTitle>{t('settings')}</CardTitle></CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <SettingSwitch label={t('monitoring')} checked={settings.monitoringEnabled} onChange={(value) => void update({ monitoringEnabled: value })} />
        <SettingSwitch label={t('notifications')} checked={settings.notificationsEnabled} onChange={(value) => void update({ notificationsEnabled: value })} />
        <SettingSwitch label={t('badge')} checked={settings.badgeEnabled} onChange={(value) => void update({ badgeEnabled: value })} />
        <div className="sm:col-span-2">
          <SettingSwitch
            label={t('backgroundRescan')}
            checked={settings.backgroundRescanEnabled}
            onChange={(value) => void update({ backgroundRescanEnabled: value })}
          />
          <p className="mt-1 text-xs text-muted-foreground">{t('backgroundRescanHint')}</p>
        </div>
        <Field label={t('theme')}>
          <Select value={settings.theme} onChange={(e) => void update({ theme: e.target.value as typeof settings.theme })}>
            <option value="system">{t('system')}</option>
            <option value="light">{t('light')}</option>
            <option value="dark">{t('dark')}</option>
          </Select>
        </Field>
        <Field label={t('language')}>
          <Select value={settings.locale} onChange={(e) => void update({ locale: e.target.value as typeof settings.locale })}>
            <option value="pt-BR">Português (Brasil)</option>
            <option value="en">English</option>
          </Select>
        </Field>
        <Field label={t('debounce')}>
          <Input type="number" min={50} max={5000} value={settings.detectionDebounceMs} onChange={(e) => void update({ detectionDebounceMs: Number(e.target.value) })} />
        </Field>
        <Field label={t('maxBodyChars')}>
          <Input type="number" min={10000} value={settings.maxBodyChars} onChange={(e) => void update({ maxBodyChars: Number(e.target.value) })} />
        </Field>
        <Field label={t('historyMode')}>
          <Select value={settings.historyDefault} onChange={(e) => void update({ historyDefault: e.target.value as typeof settings.historyDefault })}>
            <option value="futureOnly">{t('futureOnly')}</option>
            <option value="accessibleHistory">{t('accessibleHistory')}</option>
          </Select>
        </Field>
        <div className="sm:col-span-2 rounded-md border p-3">
          <p className="text-sm font-medium">{t('bdApiTitle')}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <Field label={t('bdApiBaseUrl')}>
              <Input
                value={settings.bdApiBaseUrl}
                placeholder="http://localhost:3000"
                onChange={(e) => void update({ bdApiBaseUrl: e.target.value })}
              />
            </Field>
            <Field label={t('bdApiToken')}>
              <Input
                type="password"
                value={settings.bdApiToken}
                onChange={(e) => void update({ bdApiToken: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => void testarApi()}>
              {t('bdApiTestar')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void concederAcessoApi()}>
              {t('bdApiPermitir')}
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{t('bdApiHint')}</p>
          {apiMessage ? <p className="mt-1 text-xs text-muted-foreground">{apiMessage}</p> : null}
        </div>
        <div className="sm:col-span-2">
          <SettingSwitch
            label={t('autoOpen')}
            checked={settings.autoOpenEnabled}
            onChange={(value) => void update({ autoOpenEnabled: value })}
          />
          <p className="mt-1 text-xs text-muted-foreground">{t('autoOpenHint')}</p>
        </div>
        {settings.autoOpenEnabled ? (
          <>
            <Field label={t('autoOpenDelay')}>
              <Input
                type="number"
                min={300}
                max={10_000}
                value={settings.autoOpenDelayMs}
                onChange={(e) => void update({ autoOpenDelayMs: Number(e.target.value) })}
              />
            </Field>
            <Field label={t('autoOpenMax')}>
              <Input
                type="number"
                min={1}
                max={100}
                value={settings.autoOpenMaxMessages}
                onChange={(e) => void update({ autoOpenMaxMessages: Number(e.target.value) })}
              />
            </Field>
            <div className="sm:col-span-2">
              <SweepButton />
            </div>
          </>
        ) : null}
        <GraphSettings />
        <div className="sm:col-span-2">
          <SettingSwitch label={t('externalAi')} checked={settings.externalAiEnabled} disabled onChange={() => undefined} />
          <p className="mt-1 text-xs text-muted-foreground">Requer benchmark, aprovação e consentimento explícito. Nenhum modelo é enviado ou selecionado por padrão.</p>
        </div>
      </CardContent>
    </Card>
  );
}

/** Microsoft Graph: conexão OAuth (App ID + redirect URI) e estado da sessão. */
function GraphSettings() {
  const t = useT();
  const settings = useUiStore((state) => state.settings);
  const update = useUiStore((state) => state.updateSettings);
  const loadAll = useUiStore((state) => state.loadAll);
  const [status, setStatus] = useState<GraphConnectionStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    void graphStatus(services.repos).then(setStatus).catch(() => setStatus(null));
  }, []);

  const connect = async (): Promise<void> => {
    setBusy(true);
    setMessage(null);
    try {
      await connectGraph(services.repos, settings.graphClientId, settings.graphTenant);
      setStatus(await graphStatus(services.repos));
      setMessage(t('graphConnected'));
      await loadAll();
    } catch (error) {
      setMessage(error instanceof Error ? error.message.slice(0, 300) : t('errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async (): Promise<void> => {
    setBusy(true);
    try {
      await disconnectGraph(services.repos);
      setStatus(await graphStatus(services.repos));
      setMessage(t('graphDisconnected'));
    } catch (error) {
      setMessage(error instanceof Error ? error.message.slice(0, 300) : t('errorGeneric'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2 sm:col-span-2 rounded-md border p-3">
      <SettingSwitch
        label={t('graphIntegration')}
        checked={settings.graphEnabled}
        onChange={(value) => void update({ graphEnabled: value })}
      />
      <p className="text-xs text-muted-foreground">{t('graphHint')}</p>
      {settings.graphEnabled ? (
        <div className="space-y-2">
          <Field label={t('graphClientId')}>
            <Input
              value={settings.graphClientId}
              onChange={(e) => void update({ graphClientId: e.target.value })}
              placeholder="00000000-0000-0000-0000-000000000000"
            />
          </Field>
          <Field label={t('graphTenant')}>
            <Input
              value={settings.graphTenant}
              onChange={(e) => void update({ graphTenant: e.target.value })}
              placeholder="common"
            />
            <p className="text-xs text-muted-foreground">{t('graphTenantHint')}</p>
          </Field>
          <p className="text-xs text-muted-foreground">
            {t('graphRedirectUri')}: <span className="break-all font-mono text-[11px]">{status?.redirectUri ?? '—'}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" disabled={busy} onClick={() => void connect()}>{t('graphConnect')}</Button>
            {status?.connected ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void disconnect()}>{t('graphDisconnect')}</Button>
            ) : null}
            {status?.connected ? (
              <Badge tone="success">{status.accountEmail ?? t('graphConnected')}</Badge>
            ) : (
              <Badge>{t('graphNotConnected')}</Badge>
            )}
          </div>
          {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

function SettingSwitch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </label>
  );
}

function SweepButton() {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const trigger = async (): Promise<void> => {
    if (typeof chrome === 'undefined' || !chrome.runtime) {
      setMessage(t('errorGeneric'));
      return;
    }
    setRunning(true);
    try {
      const response = (await chrome.runtime.sendMessage({ type: 'SWEEP_FOLDER' })) as
        | { data?: { delivered?: number } }
        | undefined;
      setMessage(
        (response?.data?.delivered ?? 0) === 0
          ? t('sweepZeroHint')
          : `${t('sweepQueuedPrefix')} ${response?.data?.delivered ?? 0} aba(s).`,
      );
    } catch {
      setMessage(t('errorGeneric'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={running} onClick={() => void trigger()}>
        <RefreshCw className="h-4 w-4" /> {t('sweepNow')}
      </Button>
      {message ? <span className="text-xs text-muted-foreground">{message}</span> : null}
    </div>
  );
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}
