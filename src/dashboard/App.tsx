import { useEffect } from 'react';
import {
  BookOpen,
  ClipboardList,
  Download,
  FileClock,
  LayoutDashboard,
  Mail,
  Settings,
  SlidersHorizontal,
  UserCog,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { TranslationKey } from '@/i18n';
import { openWiki } from '@/shared/utils/open-wiki';
import {
  AuditPage,
  DashboardPage,
  EmailsPage,
  ExportPage,
  ProfilesPage,
  RulesPage,
  SettingsPage,
} from '@/dashboard/pages';
import { ControleFustPage } from '@/dashboard/pages-controle-fust';
import { Button, WayBand, WayCount, cn } from '@/ui/components';
import { useT, useUiStore, type PageId } from '@/ui/store';

const navigation: { id: PageId; label: TranslationKey; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'dashboard', icon: LayoutDashboard },
  { id: 'emails', label: 'emails', icon: Mail },
  { id: 'controle-fust', label: 'controleFust', icon: ClipboardList },
  { id: 'rules', label: 'rules', icon: SlidersHorizontal },
  { id: 'profiles', label: 'profiles', icon: UserCog },
  { id: 'audit', label: 'audit', icon: FileClock },
  { id: 'export', label: 'exportBackup', icon: Download },
  { id: 'settings', label: 'settings', icon: Settings },
];

export default function App() {
  const t = useT();
  const ready = useUiStore((state) => state.ready);
  const error = useUiStore((state) => state.error);
  const notice = useUiStore((state) => state.notice);
  const page = useUiStore((state) => state.page);
  const theme = useUiStore((state) => state.settings.theme);
  const emails = useUiStore((state) => state.emails);
  const rules = useUiStore((state) => state.rules);
  const profiles = useUiStore((state) => state.profiles);
  const setPage = useUiStore((state) => state.setPage);
  const clearNotice = useUiStore((state) => state.clearNotice);

  // Atualização ao vivo: carrega na montagem e recarrega a cada 10 s (sem F5).
  useEffect(() => useUiStore.getState().startAutoRefresh(), []);

  useEffect(() => {
    const apply = (): void => {
      const dark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  // Atalhos 1-7: navegação direta para as seções (ignora campos de entrada).
  useEffect(() => {
    const handler = (event: KeyboardEvent): void => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (target?.isContentEditable) return;
      const index = Number(event.key) - 1;
      if (Number.isInteger(index) && index >= 0 && index < navigation.length) {
        setPage(navigation[index]!.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [setPage]);

  // Contagens vivas das bandas de navegação: só onde carregam significado.
  const pendingCount = emails.filter((email) => email.status === 'pending').length;
  const errorCount = emails.filter((email) => email.status === 'error').length;
  const countByPage: Partial<Record<PageId, number>> = {
    emails: emails.length,
    rules: rules.length,
    profiles: profiles.length,
    audit: errorCount,
  };

  return (
    <div className="flex min-h-screen">
      <aside className="glass sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r p-4 md:flex">
        <div className="mb-8 flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-400 to-emerald-600 shadow-lg shadow-emerald-500/20">
            <Mail className="h-5 w-5 text-white" aria-hidden />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">Outlook Email Extractor</p>
            <p className="text-xs text-muted-foreground">v0.1.0 · local-first</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5">
          {navigation.map(({ id, label, icon: Icon }) => (
            <WayBand
              key={id}
              active={page === id}
              onClick={() => setPage(id)}
              ariaLabel={t(label)}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">{t(label)}</span>
              </span>
              {countByPage[id] !== undefined ? (
                <WayCount
                  value={countByPage[id] ?? 0}
                  className={cn(page === id ? 'text-primary' : 'text-muted-foreground')}
                />
              ) : null}
            </WayBand>
          ))}
        </nav>

        <div className="mt-4 space-y-1.5">
          {pendingCount > 0 ? (
            <WayBand
              active={page === 'emails'}
              onClick={() => setPage('emails')}
              ariaLabel={`${t('pending')} · ${pendingCount}`}
            >
              <span className="text-xs font-medium uppercase tracking-wider">{t('pending')}</span>
              <WayCount value={pendingCount} className="text-amber-500" />
            </WayBand>
          ) : null}
          <button
            onClick={openWiki}
            className="flex w-full items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-secondary hover:text-foreground"
          >
            <BookOpen className="h-4 w-4" aria-hidden />
            <span className="truncate">{t('openWiki')}</span>
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="glass sticky top-0 z-20 border-b px-8 py-4">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl font-semibold tracking-tight">
              {t(navigation.find((item) => item.id === page)?.label ?? 'dashboard')}
            </h1>
            <nav className="flex gap-1 md:hidden">
              {navigation.map(({ id, label, icon: Icon }) => (
                <Button key={id} size="icon" variant={page === id ? 'default' : 'ghost'} onClick={() => setPage(id)} aria-label={t(label)}>
                  <Icon className="h-4 w-4" />
                </Button>
              ))}
              <Button size="icon" variant="ghost" onClick={openWiki} aria-label={t('openWiki')}>
                <BookOpen className="h-4 w-4" />
              </Button>
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] p-8">
          {error ? (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
              {error}
            </div>
          ) : null}
          {notice ? (
            <div className="mb-4 flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
              <span>{notice}</span>
              <Button size="sm" variant="ghost" onClick={clearNotice}>OK</Button>
            </div>
          ) : null}
          {!ready ? <p className="text-sm text-muted-foreground">{t('loading')}</p> : renderPage(page)}
        </main>
      </div>
    </div>
  );
}

function renderPage(page: PageId) {
  switch (page) {
    case 'dashboard': return <DashboardPage />;
    case 'emails': return <EmailsPage />;
    case 'controle-fust': return <ControleFustPage />;
    case 'rules': return <RulesPage />;
    case 'profiles': return <ProfilesPage />;
    case 'audit': return <AuditPage />;
    case 'export': return <ExportPage />;
    case 'settings': return <SettingsPage />;
  }
}
