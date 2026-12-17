import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown, RefreshCw, Trash2 } from 'lucide-react';
import { profileNamesForEmail } from '@/export';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Dialog, Field, Input, Label, Select, statusLabelKeys, StatusBadge } from '@/ui/components';
import type { AuditEvent, EmailRecord, EmailStatus, ExtractionProfile, ExtractionRun } from '@/shared/types';
import { filterAndSortEmails } from '@/dashboard/email-filters';
import { profileColor, treatedBodyFromRuns, extractedTitle, formatDate, statusOptions } from './shared';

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

