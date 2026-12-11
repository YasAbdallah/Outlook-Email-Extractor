import { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Mail, ScanSearch, Square } from 'lucide-react';
import { openWiki } from '@/shared/utils/open-wiki';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Button, Card, CardContent, Switch } from '@/ui/components';

export default function App() {
  const t = useT();
  const ready = useUiStore((state) => state.ready);
  const settings = useUiStore((state) => state.settings);
  const emails = useUiStore((state) => state.emails);
  const setMonitoring = useUiStore((state) => state.setMonitoring);
  const [sweepInfo, setSweepInfo] = useState<string | null>(null);
  const [sweepExtracted, setSweepExtracted] = useState(0);

  useEffect(() => {
    // Painel e popup compartilham a atualização ao vivo dos dados.
    return useUiStore.getState().startAutoRefresh();
  }, []);

  // Contador ao vivo de e-mails extraídos durante a execução atual.
  useEffect(() => {
    const poll = async (): Promise<void> => {
      if (typeof chrome === 'undefined' || !chrome.runtime) return;
      try {
        const response = (await chrome.runtime.sendMessage({ type: 'GET_STATUS' })) as
          | { data?: { sweepExtracted?: number } }
          | undefined;
        if (typeof response?.data?.sweepExtracted === 'number') setSweepExtracted(response.data.sweepExtracted);
      } catch {
        // Service worker indisponível: mantém o último valor.
      }
    };
    void poll();
    const timer = window.setInterval(() => void poll(), 2_000);
    return () => window.clearInterval(timer);
  }, []);

  const pending = emails.filter((email) => email.status === 'pending').length;
  const analyzed = emails.filter((email) => email.status === 'completed').length;

  const triggerSweep = async (): Promise<void> => {
    if (typeof chrome === 'undefined' || !chrome.runtime) return;
    try {
      const response = (await chrome.runtime.sendMessage({ type: 'SWEEP_FOLDER' })) as
        | { data?: { started?: boolean; mode?: 'graph' | 'dom'; delivered?: number } }
        | undefined;
      if (response?.data?.started && response.data.mode === 'graph') {
        setSweepInfo(t('sweepGraphStarted'));
        return;
      }
      setSweepInfo(
        (response?.data?.delivered ?? 0) === 0
          ? t('sweepZeroHint')
          : `${t('sweepQueuedPrefix')} ${response?.data?.delivered ?? 0} aba(s).`,
      );
    } catch {
      setSweepInfo(t('errorGeneric'));
    }
  };

  const stopSweep = async (): Promise<void> => {
    if (typeof chrome === 'undefined' || !chrome.runtime) return;
    try {
      const response = (await chrome.runtime.sendMessage({ type: 'SWEEP_CANCEL' })) as
        | { data?: { delivered?: number } }
        | undefined;
      setSweepInfo(
        (response?.data?.delivered ?? 0) === 0
          ? t('sweepStopHint')
          : `${t('sweepStopHint')} (${response?.data?.delivered} aba(s))`,
      );
    } catch {
      setSweepInfo(t('errorGeneric'));
    }
  };

  const openDashboard = (): void => {
    const url = typeof chrome !== 'undefined' ? chrome.runtime.getURL('dashboard.html') : '/dashboard.html';
    if (typeof chrome !== 'undefined' && chrome.tabs) void chrome.tabs.create({ url });
    else window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="w-[360px] p-4">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-md shadow-emerald-500/20">
          <Mail className="h-4 w-4 text-white" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-tight">Outlook Email Extractor</p>
          <p className="text-[11px] text-muted-foreground">v0.1.0 · local-first</p>
        </div>
        <Badge tone={settings.monitoringEnabled ? 'success' : 'default'}>
          {settings.monitoringEnabled ? t('monitoringActive') : t('monitoringPaused')}
        </Badge>
      </div>

      <Card>
        <CardContent className="space-y-3 p-4">
          <label className="flex items-center justify-between gap-3 text-sm">
            <span>{t('monitoring')}</span>
            <Switch checked={settings.monitoringEnabled} onCheckedChange={(value) => void setMonitoring(value)} />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {([
              [t('pending'), pending],
              [t('analyzed'), analyzed],
              [t('sweepExtractedCount'), sweepExtracted],
            ] as const).map(([label, value]) => (
              <div key={label} className="rounded-lg border border-border/70 bg-muted/40 p-2 text-center">
                <p className="truncate text-[10px] font-medium text-muted-foreground" title={label}>{label}</p>
                <p className="text-lg font-semibold tabular-nums tracking-tight">{ready ? value : '—'}</p>
              </div>
            ))}
          </div>
          <Button className="w-full" onClick={openDashboard}>
            <ExternalLink className="h-4 w-4" /> {t('openDashboard')}
          </Button>
          {settings.autoOpenEnabled ? (
            <>
              <div className="grid grid-cols-[2fr_1fr] gap-2">
                <Button className="w-full" variant="outline" onClick={() => void triggerSweep()}>
                  <ScanSearch className="h-4 w-4" /> {t('sweepNow')}
                </Button>
                <Button className="w-full" variant="outline" onClick={() => void stopSweep()}>
                  <Square className="h-4 w-4" /> {t('sweepStop')}
                </Button>
              </div>
              {sweepInfo ? <p className="text-[11px] text-muted-foreground">{sweepInfo}</p> : null}
            </>
          ) : null}
          <Button className="w-full" variant="ghost" onClick={openWiki}>
            <BookOpen className="h-4 w-4" /> {t('openWiki')}
          </Button>
        </CardContent>
      </Card>

      <p className="mt-3 text-[11px] text-muted-foreground">{t('limitationNote')}</p>
    </div>
  );
}
