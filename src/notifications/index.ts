import type { Repositories } from '@/persistence/repositories';
import type { EmailRecord } from '@/shared/types';

function browserApi(): typeof chrome | undefined {
  return typeof chrome !== 'undefined' ? chrome : undefined;
}

export async function refreshBadge(repos: Repositories): Promise<number> {
  const api = browserApi();
  const settings = await repos.settings.get();
  const pending = (await repos.emails.listByStatus('pending')).length;
  if (!api?.action?.setBadgeText) return pending;
  await api.action.setBadgeText({ text: settings.badgeEnabled && pending > 0 ? String(pending) : '' });
  await api.action.setBadgeBackgroundColor({ color: '#2563eb' });
  return pending;
}

export async function notifyPending(repos: Repositories): Promise<void> {
  const api = browserApi();
  const settings = await repos.settings.get();
  if (!settings.notificationsEnabled || !api?.notifications) return;
  const pending = (await repos.emails.listByStatus('pending')).length;
  if (pending === 0) return;
  await api.notifications.create(`pending-${Date.now()}`, {
    type: 'basic',
    iconUrl: api.runtime.getURL('icons/icon-48.png'),
    title: 'E-mails pendentes de confirmação',
    message: `${pending} mensagem(ns) aguardando revisão.`,
  });
}

export async function notifyProcessed(repos: Repositories, email: EmailRecord): Promise<void> {
  await refreshBadge(repos);
  const api = browserApi();
  const settings = await repos.settings.get();
  if (!settings.notificationsEnabled || !api?.notifications) return;
  await api.notifications.create(`processed-${email.id}`, {
    type: 'basic',
    iconUrl: api.runtime.getURL('icons/icon-48.png'),
    title: 'E-mail processado',
    message: (email.subject ?? 'Sem assunto').slice(0, 120),
  });
}
