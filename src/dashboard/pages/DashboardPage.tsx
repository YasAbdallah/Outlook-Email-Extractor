import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { effectiveProfileIds } from '@/core/rules/matcher';
import { WayBand, WayCount } from '@/ui/components';
import { useT, useUiStore } from '@/ui/store';
import { Card, CardContent, CardHeader, CardTitle, StatusBadge, cn } from '@/ui/components';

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

