import { useEffect, useState, type ReactNode } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label, StatusBadge } from '@/ui/components';
import type { AuditEvent, EmailRecord, ExtractionProfile, ExtractionRun } from '@/shared/types';
import { extractedTitle, formatDate, treatedBodyFromRuns } from '../shared';

/** Painel de detalhe do e-mail selecionado: metadados, corpos, campos extraídos
 * (editáveis) e auditoria. Extraído da EmailsPage (componentização). */
export function EmailDetail({ email, runs, profiles, audit, onProcess, onIgnore, onDelete, onDeleteRun }: {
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
