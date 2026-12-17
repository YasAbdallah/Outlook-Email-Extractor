import { useEffect, useState } from 'react';
import { origemDaApi, testarConexaoBanco } from '@/services/bd-api';
import { services } from '@/services';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Select } from '@/ui/components';
import { connectGraph, disconnectGraph, graphStatus, type GraphConnectionStatus } from '@/graph/auth';
import { SettingSwitch, SweepButton } from './shared';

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

