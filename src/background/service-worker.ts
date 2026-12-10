import { handleRequest, toErrorResponse } from '@/background/message-router';
import { reinjectIntoOpenTabs } from '@/background/reinject';
import { RESCAN_ALARM, rescanOpenTabs, scheduleRescanAlarm } from '@/background/rescan';
import { services } from '@/services';
import type { RuntimeRequest } from '@/shared/types';

async function initialize(): Promise<void> {
  await services.repos.settings.get();
  await scheduleRescanAlarm();
  await services.recoverInterrupted.execute();
  await services.refreshBadge();
  // Recarga/instalação: reinjeta o content script nas abas do Outlook já abertas.
  await reinjectIntoOpenTabs();
}

chrome.runtime.onInstalled.addListener(() => void initialize());
chrome.runtime.onStartup.addListener(() => void initialize());

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== RESCAN_ALARM) return;
  void rescanOpenTabs()
    .then(() => services.refreshBadge())
    .catch(() => undefined);
});

chrome.runtime.onMessage.addListener((message: RuntimeRequest, _sender, sendResponse) => {
  void handleRequest(message)
    .then(sendResponse)
    .catch((error: unknown) => sendResponse(toErrorResponse(error)));
  return true;
});
