import { OutlookDomObserver } from '@/content/dom-observer';
import { browserDomReader, OutlookAdapter } from '@/content/outlook-adapter';
import { arrivalIdentity, diffArrivals, isLegacyBaseline } from '@/content/arrival-diff';
import { RuntimeRequestSchema, RuntimeResponseSchema } from '@/shared/schemas';
import type { DetectedCandidatesPayload, FolderState, RuntimeRequest } from '@/shared/types';
import { createCorrelationId } from '@/shared/utils/id';
import { slug } from '@/shared/utils/slug';
import { fnv1a, sanitizeDisplayName } from '@/shared/utils/text';

interface StatusData {
  monitoringEnabled: boolean;
  debounceMs: number;
  autoOpenEnabled: boolean;
  autoOpenDelayMs: number;
  autoOpenMaxMessages: number;
  folderKey?: string;
}

/** Marcador do empacotamento: identifica a versão do script injetado no console. */
const CONTENT_BUILD = 'iife-4';

const INSTANCE_KEY = '__oee_instance__';

interface ActiveInstance {
  build: string;
  stop: () => void;
}

function hostGlobals(): Record<string, unknown> {
  return globalThis as unknown as Record<string, unknown>;
}

/** True quando a MESMA build já está ativa nesta aba (ex.: re-injeção via scripting). */
function sameBuildActive(): boolean {
  const instance = hostGlobals()[INSTANCE_KEY] as ActiveInstance | undefined;
  return instance?.build === CONTENT_BUILD;
}
/** Assume o lugar de instâncias antigas (carga anterior da extensão). */
function takeoverOldInstance(): void {
  const instance = hostGlobals()[INSTANCE_KEY] as ActiveInstance | undefined;
  if (instance) {
    if (sameBuildActive()) {
      console.info('[OEE] build atual já presente: assumindo o comando da instância existente.');
    }
    try {
      instance.stop();
    } catch {
      // Instância antiga já pode estar morta; segue o jogo.
    }
  }
}

function registerInstance(observer: OutlookDomObserver): void {
  hostGlobals()[INSTANCE_KEY] = { build: CONTENT_BUILD, stop: () => observer.stop() } satisfies ActiveInstance;
}

/** Lock COMPARTILHADO entre contextos de script (sobrevive a re-injeções na mesma aba). */
const SWEEPING_KEY = '__oee_sweeping__';

function sharedSweeping(): boolean {
  return hostGlobals()[SWEEPING_KEY] === true;
}

function setSharedSweeping(value: boolean): void {
  hostGlobals()[SWEEPING_KEY] = value;
}

const statusSchema = RuntimeResponseSchema;
const adapter = new OutlookAdapter(browserDomReader);
const observer = new OutlookDomObserver();
let scanning = false;
let sweeping = false;
let contextWarned = false;
/** Pedido de interrupção da varredura em andamento (botão "Parar varredura"). */
let sweepCancelRequested = false;

if (!adapter.isSupportedPage(window.location.href)) {
  console.info('[OEE] host não suportado:', window.location.host);
} else {
  // SEMPRE assume o comando e registra o listener: o marcador __oee_instance__
  // sobrevive à recarga da extensão, e pular o registro deixaria as mensagens
  // (SWEEP_REQUEST/SWEEP_CANCEL) órfãs num contexto zumbi — os botões do
  // popup parariam de funcionar até um F5. Loops antigos se autodestroem via
  // contextValid(); o lock compartilhado evita duas varreduras simultâneas.
  takeoverOldInstance();
  void bootstrap();

  // Pedidos do service worker: revarredura simples e varredura completa (auto-open).
  chrome.runtime.onMessage.addListener((message: unknown, _sender, sendResponse) => {
    const parsed = RuntimeRequestSchema.safeParse(message);
    if (!parsed.success) return false;
    if (parsed.data.type === 'RESCAN_REQUEST') {
      void scanOnce()
        .then(() => sendResponse({ ok: true }))
        .catch((error: unknown) =>
          sendResponse({ ok: false, error: error instanceof Error ? error.message.slice(0, 300) : 'Erro ao varrer' }),
        );
      return true;
    }
    if (parsed.data.type === 'SWEEP_REQUEST') {
      // Reconhece imediatamente: a varredura roda em background (pode levar minutos).
      sendResponse({ ok: true, data: { queued: true } });
      void sweepFolder(true).catch((error: unknown) =>
        console.warn('[OEE] varredura completa falhou:', error instanceof Error ? error.message.slice(0, 200) : error),
      );
      return false;
    }
    if (parsed.data.type === 'SWEEP_CANCEL') {
      // Interrompe a varredura em andamento entre uma mensagem e a próxima.
      sweepCancelRequested = true;
      sendResponse({ ok: true, data: { cancelRequested: true } });
      return false;
    }
    return false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void scanOnce();
  });
}

function contextValid(): boolean {
  try {
    return Boolean(chrome?.runtime?.id);
  } catch {
    return false;
  }
}

function warnContext(): void {
  if (contextWarned) return;
  contextWarned = true;
  // Sem conteúdo de e-mail nos logs: apenas metadados de operação.
  console.warn(
    '[OEE] contexto da extensão invalidado (a extensão foi recarregada). ' +
      'A nova versão será reinjetada automaticamente; se não for, recarregue a aba do Outlook (F5).',
  );
  observer.stop();
}

async function send(request: RuntimeRequest): Promise<unknown> {
  if (!contextValid()) {
    warnContext();
    throw new Error('contexto da extensão invalidado');
  }
  const raw = await chrome.runtime.sendMessage(request);
  const parsed = statusSchema.safeParse(raw);
  return parsed.success ? parsed.data.data : null;
}

async function getStatus(): Promise<StatusData> {
  const data = await send({ type: 'GET_STATUS' });
  if (typeof data === 'object' && data !== null) {
    const candidate = data as Partial<StatusData>;
    return {
      monitoringEnabled: candidate.monitoringEnabled !== false,
      debounceMs: typeof candidate.debounceMs === 'number' ? candidate.debounceMs : 350,
      autoOpenEnabled: candidate.autoOpenEnabled === true,
      autoOpenDelayMs:
        typeof candidate.autoOpenDelayMs === 'number' && candidate.autoOpenDelayMs >= 300
          ? candidate.autoOpenDelayMs
          : 1_500,
      autoOpenMaxMessages:
        typeof candidate.autoOpenMaxMessages === 'number' && candidate.autoOpenMaxMessages >= 1
          ? candidate.autoOpenMaxMessages
          : 25,
    };
  }
  return { monitoringEnabled: false, debounceMs: 350, autoOpenEnabled: false, autoOpenDelayMs: 1_500, autoOpenMaxMessages: 25 };
}

/** Evita varreduras concorrentes entre observer, alarme e mudança de visibilidade. */
async function scanOnce(includeRows = true): Promise<void> {
  if (scanning) return;
  scanning = true;
  try {
    await scan(includeRows);
  } catch (error) {
    if (error instanceof Error && error.message.includes('invalidado')) {
      warnContext();
      return;
    }
    console.warn('[OEE] falha na varredura:', error instanceof Error ? error.message.slice(0, 200) : error);
  } finally {
    scanning = false;
  }
}

async function scan(includeRows: boolean): Promise<void> {
  const status = await getStatus();
  if (!status.monitoringEnabled) {
    console.info('[OEE] varredura ignorada: monitoramento pausado.');
    return;
  }

  const url = window.location.href;
  const folder = adapter.getFolderInfo(document, url);
  const correlationId = createCorrelationId();

  await send({
    type: 'FOLDER_OBSERVED',
    payload: { folderKey: folder.folderKey, displayName: folder.displayName, pageUrl: url, correlationId },
  });

  // Mesmo sem candidatos, avisa o background: permite auditar seletores desatualizados.
  const candidates = adapter.detectCandidates(document, url, new Date().toISOString(), { includeRows });
  const diagnostics = adapter.diagnose(document, url);
  console.info(
    `[OEE] varredura${includeRows ? '' : ' (leitura assistida)'} · pasta: ${folder.displayName} · linhas: ${diagnostics.rows} · candidatos: ${candidates.length} · corpo: ${diagnostics.body ? 'sim' : 'não'} · assunto: ${diagnostics.subject ? 'sim' : 'não'} · remetente: ${diagnostics.sender ? 'sim' : 'não'} · data: ${diagnostics.sentAt ? 'sim' : 'não'}`,
  );

  const payload: DetectedCandidatesPayload = {
    candidates,
    diagnostics,
    folderKey: folder.folderKey,
    folderName: folder.displayName,
    pageUrl: url,
    correlationId,
  };
  await send({ type: 'DETECTED_CANDIDATES', payload });

  // Observador de chegada: novas linhas/conversas na pasta aberta disparam a
  // leitura daquela mensagem (auto-open), que extrai e mescla o corpo.
  if (includeRows && status.autoOpenEnabled && !sweeping) {
    // Baseline persistido: carrega na 1ª varredura de cada pasta (sobrevive ao
    // desligamento) e salva após cada delta. Chave pelo nome REAL da pasta
    // (DOM) quando legível — nunca pela síntese de URL.
    // A chave do baseline é SEMPRE o nome real da pasta (DOM). Fallback de
    // URL/padrão aqui fazia a chave oscilar entre re-renders (indicador
    // transitoriamente ausente) → troca de baseline → todas as conversas
    // "desconhecidas" → chegadas fantasma → varredura em loop. Sem nome
    // legível, a passada de chegadas é adiada para o próximo scan.
    const baselineFolder = adapter.readFolderName(document);
    if (!baselineFolder) return;
    if (baselineLoadedForFolder !== baselineFolder) {
      await loadBaseline(baselineFolder);
      baselineLoadedForFolder = baselineFolder;
    }
    // O escopo aprendido governa a chegada automática:
    // - 1ª visita (escopo ainda desconhecido): aguarda o próximo scan (o
    //   talvezAutoSweep aprende o escopo via SWEEP_CHECK);
    // - pasta NÃO coberta por regras: NENHUMA mensagem é aberta;
    // - `Somente futuras`: gatilho = linhas marcadas como não lidas (sem
    //   baseline de texto);
    // - `Histórico acessível`: baseline de chegadas, como antes.
    const scope = folderScopeCache.get(baselineFolder);
    if (!scope) {
      console.info(`[OEE] pasta "${baselineFolder}": escopo ainda não conhecido — chegadas aguardam o próximo scan.`);
    } else if (!scope.allowed) {
      console.info(`[OEE] pasta "${baselineFolder}" sem regra ativa: chegadas não abrem mensagens aqui.`);
    } else if (scope.historyMode === 'futureOnly') {
      await detectArrivals({ ...status, folderKey: baselineFolder }, { unreadOnly: true });
    } else {
      if (baselineLoadedForFolder !== baselineFolder) {
        await loadBaseline(baselineFolder);
        baselineLoadedForFolder = baselineFolder;
      }
      await detectArrivals({ ...status, folderKey: baselineFolder });
    }
    // Motor de varredura automática: toda pasta coberta por regras é varrida
    // (uma vez por sessão) assim que o nome dela fica legível no DOM.
    void maybeAutoSweep();
  }
}

/** Varredura automática por pasta coberta — uma vez por sessão da página. */
const autoSweptFolders = new Set<string>();

async function maybeAutoSweep(): Promise<void> {
  const name = adapter.readFolderName(document);
  if (!name) return; // indicador ainda não renderizado: scans seguintes retomam
  const folderKey = slug(name);
  if (autoSweptFolders.has(folderKey)) return;
  autoSweptFolders.add(folderKey);
  const coverage = await sweepAllowedForCurrentFolder();
  if (!coverage.allowed) {
    console.info(`[OEE] pasta "${name}" não coberta por regras ativas: varredura automática ignorada.`);
    return;
  }
  if (coverage.historyMode === 'futureOnly') {
    // Somente futuras: novos e-mails são processados por CHEGADA (a cada
    // varredura periódica). Caminhar pela pasta abrindo não lidas era o
    // loop sem pausa relatado pelo usuário.
    console.info('[OEE] escopo Somente futuras: chegadas processadas automaticamente; varredura completa desnecessária.');
    return;
  }
  console.info('[OEE] pasta coberta (Histórico acessível): varredura automática do acervo.');
  await sweepFolder(false);
}

/**
 * Baseline das conversas visíveis (convid → hash do texto da linha, sem
 * conteúdo), PERSISTIDO por pasta no background (cursorHint). Assim a
 * diferença sobrevive ao desligamento: o que não estava no baseline de ontem
 * = chegada, mesmo após religar o computador.
 */
const knownConversations = new Map<string, string>();
let arrivalBaselineReady = false;
let baselineLoadedForFolder: string | null = null;
let lastSavedBaselineJson = '';

/** Linhas já abertas nesta sessão no modo `Somente futuras` (deduplicação:
 * o gatilho é "marcada como não lida"; ao abrir, o Outlook marca como lida
 * e a linha sai do gatilho — o conjunto cobre o intervalo até o Outlook
 * atualizar o estado visual). */
const openedUnreadSession = new Set<string>();

/** Cobertura + escopo aprendidos por pasta (SWEEP_CHECK): a chegada
 * automática abre mensagens APENAS em pastas cobertas por regras ativas. */
interface FolderScope {
  allowed: boolean;
  historyMode: 'accessibleHistory' | 'futureOnly';
}
const folderScopeCache = new Map<string, FolderScope>();

async function loadBaseline(folderKey: string): Promise<void> {
  knownConversations.clear();
  arrivalBaselineReady = false;
  lastSavedBaselineJson = '';
  try {
    const data = await send({ type: 'GET_FOLDER_BASELINE', payload: { folderKey } });
    const persisted = (data as { baseline?: Record<string, string> } | null)?.baseline ?? {};
    if (isLegacyBaseline(persisted)) {
      // Baseline LEGADO (formatos anteriores ao c:/k:): não casa com as
      // identidades atuais — tratá-lo como válido fazia TODA a caixa parecer
      // "nova" na primeira execução, com abertura em massa ciclo após ciclo
      // (o loop sem pausa). Descartado: a população regrava no formato
      // atual SEM abrir mensagens.
      console.info('[OEE] baseline em formato legado descartado: repopulando sem abrir mensagens.');
      return;
    }
    for (const [key, signature] of Object.entries(persisted)) knownConversations.set(key, signature);
    // Com baseline persistido, chegadas do período desligado são detectadas já no 1º scan.
    arrivalBaselineReady = Object.keys(persisted).length > 0;
  } catch (error) {
    if (error instanceof Error && error.message.includes('invalidado')) warnContext();
  }
}

async function saveBaseline(folderKey: string): Promise<void> {
  const baseline: Record<string, string> = {};
  for (const [key, signature] of knownConversations) baseline[key] = signature;
  const json = JSON.stringify(baseline);
  if (json === lastSavedBaselineJson) return;
  lastSavedBaselineJson = json;
  try {
    await send({ type: 'SAVE_FOLDER_BASELINE', payload: { folderKey, baseline } });
  } catch {
    // Falha de persistência não deve interromper a detecção.
  }
}

async function detectArrivals(
  status: StatusData,
  options: { unreadOnly?: boolean } = {},
): Promise<void> {
  const rows = adapter.listRows(document).filter((row): row is HTMLElement => row instanceof HTMLElement);
  const folder = adapter.getFolderInfo(document, window.location.href);

  // Escopo `Somente futuras`: o gatilho é a LINHA MARCADA COMO NÃO LIDA —
  // SEM baseline de texto (a assinatura de texto oscilava entre renders —
  // "assunto: não" ↔ "sim" no log — e re-chegava a mesma linha em loop).
  // Cada linha não lida é aberta UMA vez por sessão; ao abrir, o Outlook
  // marca como lida e ela sai do gatilho naturalmente.
  if (options.unreadOnly) {
    const pendentes = rows
      .map((row) => ({ row, id: rowIdentity(row, folder)?.id ?? rowId(row) }))
      .filter((entry) => adapter.isRowUnread(entry.row) && !openedUnreadSession.has(entry.id));
    if (pendentes.length === 0) return;
    console.info(`[OEE] chegada (Somente futuras) · ${pendentes.length} e-mail(s) novo(s) não lido(s). Extraindo…`);
    for (const entry of pendentes.slice(0, status.autoOpenMaxMessages)) {
      if (!contextValid()) {
        warnContext();
        return;
      }
      openedUnreadSession.add(entry.id);
      openRow(entry.row);
      await new Promise((resolve) => setTimeout(resolve, status.autoOpenDelayMs));
      // Detalhe apenas: o corpo chega e é mesclado no registro existente.
      await scan(false);
    }
    return;
  }

  // Identidade ESTÁVEL por linha (ver rowIdentity/arrivalIdentity): id de
  // conversa do DOM quando existe; remetente|assunto quando não; linhas não
  // identificáveis ficam FORA do baseline — forçar um id derivado do texto
  // gerava chegadas fantasma (lista virtualizada + jitter de texto) e a
  // varredura reabria mensagens em loop, sem pausa.
  const diff = diffArrivals(
    rows.flatMap((row) => {
      const identity = rowIdentity(row, folder);
      if (!identity) return [];
      return [{ ...identity, element: row }];
    }),
    knownConversations,
    arrivalBaselineReady,
  );
  knownConversations.clear();
  for (const [key, signature] of diff.known) knownConversations.set(key, signature);
  arrivalBaselineReady = diff.ready;
  await saveBaseline(status.folderKey ?? '');

  if (diff.arrivals.length === 0) return;
  // Escopo `Somente futuras`: só e-mails NOVOS marcados como não lidos são
  // abertos (as demais linhas apenas entram no baseline, sem extração).
  const pendentes = options.unreadOnly
    ? diff.arrivals.filter((arrival) => adapter.isRowUnread(arrival.element))
    : diff.arrivals;
  if (pendentes.length === 0) return;
  console.info(`[OEE] chegada detectada · ${pendentes.length} nova(s) linha(s) na pasta. Extraindo…`);
  for (const arrival of pendentes.slice(0, status.autoOpenMaxMessages)) {
    if (!contextValid()) {
      warnContext();
      return;
    }
    openRow(arrival.element);
    await new Promise((resolve) => setTimeout(resolve, status.autoOpenDelayMs));
    // Detalhe apenas: o corpo chega e é mesclado no registro existente.
    await scan(false);
  }
}

/** Abre uma linha do novo Outlook: sequência de mouse + teclado como fallback. */
function openRow(row: HTMLElement): void {
  row.focus();
  const options: MouseEventInit = { bubbles: true, cancelable: true, view: window };
  row.dispatchEvent(new MouseEvent('mousedown', options));
  row.dispatchEvent(new MouseEvent('mouseup', options));
  row.click();
  row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
}

/**
 * Espera (limitada) o nome da pasta ficar legível no DOM. O fallback de URL
 * do adapter gera chaves sintéticas (`pasta <id>`) que nunca casam com as
 * regras — varreduras automáticas só correm com o nome REAL da pasta.
 */
async function currentFolderReady(maxRounds = 6, delayMs = 400): Promise<{ folderKey: string; displayName: string } | null> {
  for (let round = 0; round < maxRounds; round += 1) {
    const name = adapter.readFolderName(document);
    if (name) return { folderKey: slug(name), displayName: name };
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }
  return null;
}

/** A varredura completa só roda em pastas cobertas por regras ativas;
 * o escopo temporal (acervo completo vs não lidas) vem das regras. */
interface SweepCoverage {
  allowed: boolean;
  folderKey: string;
  historyMode: 'accessibleHistory' | 'futureOnly';
}

async function sweepAllowedForCurrentFolder(): Promise<SweepCoverage> {
  const folder = await currentFolderReady();
  if (!folder) {
    console.info('[OEE] varredura ignorada: nome da pasta ainda não legível no DOM (sem fallback de URL para regras).');
    return { allowed: false, folderKey: '', historyMode: 'futureOnly' };
  }
  try {
    const data = await send({ type: 'SWEEP_CHECK', payload: { folderKey: folder.folderKey } });
    const allowed = (data as { allowed?: boolean } | null)?.allowed === true;
    const historyMode = (data as { historyMode?: 'accessibleHistory' | 'futureOnly' } | null)?.historyMode ?? 'futureOnly';
    folderScopeCache.set(folder.folderKey, { allowed, historyMode });
    return { allowed, folderKey: folder.folderKey, historyMode };
  } catch (error) {
    if (error instanceof Error && error.message.includes('invalidado')) warnContext();
    return { allowed: false, folderKey: folder.folderKey, historyMode: 'futureOnly' };
  }
}

/**
 * Leitura assistida: percorre as linhas da pasta aberta, abre cada mensagem
 * (clique) e extrai o conteúdo renderizado. O Outlook marca as mensagens como
 * LIDAS — comportamento do Outlook, não da extensão. Não há alteração de
 * envio/resposta/movimentação/exclusão.
 *
 * Escopo (das regras que cobrem a pasta):
 * - `accessibleHistory` → acervo COMPLETO: a lista é rolada progressivamente
 *   até carregar todo o histórico da pasta;
 * - `futureOnly` → apenas as mensagens NÃO LIDAS da lista.
 *
 * "Silenciosa": ao final, a mensagem que o usuário estava lendo é REABERTA,
 * devolvendo o painel de leitura ao estado anterior à varredura.
 */
async function sweepFolder(manual: boolean): Promise<{ opened: number; skipped: number }> {
  if (sweeping || sharedSweeping()) return { opened: 0, skipped: 0 };
  sweeping = true;
  setSharedSweeping(true);
  sweepCancelRequested = false;
  const summary = { opened: 0, skipped: 0 };
  try {
    let status: StatusData;
    try {
      status = await getStatus();
    } catch (error) {
      if (error instanceof Error && error.message.includes('invalidado')) warnContext();
      return summary;
    }
    if (!status.monitoringEnabled) {
      console.info('[OEE] varredura completa ignorada: monitoramento pausado.');
      return summary;
    }
    if (!manual && !status.autoOpenEnabled) {
      console.info('[OEE] varredura completa ignorada: leitura assistida desabilitada.');
      return summary;
    }

    // Varredura completa apenas em pastas cobertas por regras ativas.
    const coverage = await sweepAllowedForCurrentFolder();
    if (!coverage.allowed) {
      console.info(
        `[OEE] varredura completa ignorada: nenhuma regra ativa cobre a pasta "${coverage.folderKey}".`,
      );
      return summary;
    }

    // Mensagem que o usuário está lendo agora: reaberta ao final da varredura.
    const restoreId = selectedRowId();

    const folder = adapter.getFolderInfo(document, window.location.href);
    console.info(
      `[OEE] varredura completa iniciada · pasta: ${folder.displayName} · escopo: ${coverage.historyMode === 'accessibleHistory' ? 'histórico acessível (acervo completo)' : 'somente futuras (não lidas)'}.`,
    );

    if (coverage.historyMode === 'accessibleHistory') {
      await sweepAllHistory(status, summary);
    } else {
      // Somente futuras: gatilho = linhas MARCADAS COMO NÃO LIDAS (sem
      // baseline de texto — a assinatura oscilava entre renders e
      // re-chegava linhas em loop). Passada única e limitada por chamada.
      console.info(
        `[OEE] escopo Somente futuras · pasta: ${folder.displayName} · processando apenas e-mails novos não lidos.`,
      );
      await detectArrivals({ ...status, folderKey: coverage.folderKey }, { unreadOnly: true });
    }

    // Devolve o painel de leitura à mensagem que o usuário estava lendo.
    if (restoreId) await restoreSelectedRow(restoreId, status);
    console.info(
      `[OEE] varredura completa concluída · pasta: ${folder.displayName} · abertas: ${summary.opened} · já processadas nesta sessão: ${summary.skipped}.`,
    );
    await scanOnce(true);
    return summary;
  } finally {
    sweeping = false;
    setSharedSweeping(false);
    if (contextValid()) {
      try {
        await send({
          type: 'SWEEP_REPORT',
          payload: {
            folderKey: adapter.readFolderName(document)
              ? slug(adapter.readFolderName(document)!)
              : adapter.getFolderInfo(document, window.location.href).folderKey,
            opened: summary.opened,
            skipped: summary.skipped,
          },
        });
      } catch {
        // Contexto invalidado durante a varredura: nada a reportar.
      }
    }
  }
}

/** Identidade estável da linha (conversa) para retomada/deduplicação. */
function rowId(row: HTMLElement): string {
  return (
    row.getAttribute('data-convid') ??
    row.getAttribute('data-item-id') ??
    fnv1a(sanitizeDisplayName(row.textContent ?? ''))
  );
}

/**
 * Identidade ESTÁVEL da linha para chegadas e varredura (ver arrivalIdentity
 * em arrival-diff.ts): id de conversa do DOM quando existe; senão a
 * combinação remetente|assunto lida pelo próprio adapter. Linhas sem
 * identidade confiável devolvem null e ficam FORA do baseline — derivar id
 * do texto puro gerava chegadas fantasma (lista virtualizada + jitter de
 * texto) e a varredura reabria mensagens em loop, sem pausa.
 */
function rowIdentity(row: HTMLElement, folder: { folderKey: string; displayName: string }): { id: string; signature: string } | null {
  return arrivalIdentity(
    row.getAttribute('data-convid') ?? row.getAttribute('data-item-id'),
    adapter.rowStableKey(row, folder),
    fnv1a(sanitizeDisplayName(row.textContent ?? '')),
  );
}

function selectedRowId(): string | null {
  const selected = document.querySelector('[role="option"][aria-selected="true"], [data-convid][aria-selected="true"]');
  if (!(selected instanceof HTMLElement)) return null;
  return selected.getAttribute('data-convid') ?? selected.getAttribute('data-item-id');
}

async function restoreSelectedRow(id: string, status: StatusData): Promise<void> {
  const escaped = id.replace(/"/g, '\\"');
  const row = document.querySelector(
    `[data-convid="${escaped}"], [data-item-id="${escaped}"]`,
  ) as HTMLElement | null;
  if (!row) return;
  openRow(row);
  await new Promise((resolve) => setTimeout(resolve, status.autoOpenDelayMs));
  await scanOnce(false);
  console.info('[OEE] varredura silenciosa: leitura restaurada para a mensagem que estava aberta.');
}

/** Abre cada linha (uma a uma) e extrai o corpo pelo painel de leitura.
 * O botão "Parar varredura" interrompe o loop entre uma mensagem e a próxima. */
async function openRows(rows: HTMLElement[], status: StatusData, summary: { opened: number; skipped: number }): Promise<void> {
  let index = 0;
  for (const row of rows) {
    if (sweepCancelRequested) {
      console.info('[OEE] varredura interrompida pelo usuário.');
      return;
    }
    index += 1;
    if (!contextValid()) {
      warnContext();
      return;
    }
    if (row.dataset.oeeDone === CONTENT_BUILD) {
      summary.skipped += 1;
      continue;
    }
    openRow(row);
    row.dataset.oeeDone = CONTENT_BUILD;
    summary.opened += 1;
    await new Promise((resolve) => setTimeout(resolve, status.autoOpenDelayMs));
    // Somente o painel de leitura: linhas carregariam o corpo da mensagem anterior.
    await scanOnce(false);
    const after = adapter.diagnose(document, window.location.href);
    console.info(
      `[OEE] leitura assistida · ${index}/${rows.length} · corpo: ${after.body ? 'sim' : 'não'} · assunto: ${after.subject ? 'sim' : 'não'} · remetente: ${after.sender ? 'sim' : 'não'} · data: ${after.sentAt ? 'sim' : 'não'}`,
    );
  }
}

/** Contêiner rolável da lista de mensagens (para carregar histórico antigo). */
function listScrollContainer(): HTMLElement | null {
  const first = adapter.listRows(document)[0];
  let node: Element | null = first?.parentElement ?? null;
  while (node && node !== document.body) {
    if (node instanceof HTMLElement) {
      const style = window.getComputedStyle(node);
      if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 4) {
        return node;
      }
    }
    node = node.parentElement;
  }
  return null;
}

/** Teto absoluto de rodadas do acervo completo: rede de segurança contra
 * loops (mesmo com re-renderizações imprevisíveis do Outlook). */
const SWEEP_HISTORY_MAX_ROUNDS = 60;

/**
 * Acervo completo: abre as linhas visíveis e, ao terminar cada lote,
 * rola a lista para o fim para o Outlook carregar mensagens mais antigas;
 * repete até que NENHUMA linha nova apareça em rodadas seguidas. O
 * acompanhamento usa identidade ESTÁVEL (ver rowIdentity): ids derivados
 * do texto re-processavam linhas a cada re-render e impediam a
 * convergência.
 */
async function sweepAllHistory(status: StatusData, summary: { opened: number; skipped: number }): Promise<void> {
  const seen = new Set<string>();
  const folder = adapter.getFolderInfo(document, window.location.href);
  let idleRounds = 0;
  let rounds = 0;
  while (contextValid() && idleRounds < 4 && rounds < SWEEP_HISTORY_MAX_ROUNDS) {
    rounds += 1;
    if (sweepCancelRequested) {
      console.info('[OEE] varredura interrompida pelo usuário.');
      return;
    }
    // Acervo completo: TODAS as linhas carregadas (sem filtro de não lidas),
    // com identidade ESTÁVEL — ids derivados do texto re-processavam linhas
    // a cada re-render da lista virtualizada e impediam a convergência.
    const entries = adapter
      .listRows(document)
      .filter((row): row is HTMLElement => row instanceof HTMLElement)
      .map((row) => {
        const identity = rowIdentity(row, folder);
        return { row, id: identity?.id ?? rowId(row) };
      })
      .filter((entry) => !seen.has(entry.id));
    for (const entry of entries) seen.add(entry.id);
    if (entries.length > 0) {
      idleRounds = 0;
      await openRows(entries.map((entry) => entry.row), status, summary);
    }
    if (!contextValid()) return;
    // Carrega mais histórico: rola a lista até o fim.
    const container = listScrollContainer();
    const before = adapter.listRows(document).length;
    if (container) container.scrollTop = container.scrollHeight;
    else window.scrollTo(window.scrollX, document.body.scrollHeight);
    await new Promise((resolve) => setTimeout(resolve, 700));
    const after = adapter.listRows(document).length;
    if (after <= before) idleRounds += 1;
  }
}

async function bootstrap(): Promise<void> {
  console.info(`[OEE] content script (${CONTENT_BUILD}) ativo em`, window.location.host);
  try {
    const status = await getStatus();
    registerInstance(observer);
    observer.start(
      {
        getFolderKey: () => adapter.getFolderInfo(document, window.location.href).folderKey,
        onMutation: () => scanOnce(true),
        onRouteChange: async () => {
          // A varredura automática é disparada pelo scan (talvezAutoSweep),
          // que espera o nome real da pasta ficar legível no DOM.
          await scanOnce(true);
        },
      },
      status.debounceMs,
    );
    await scanOnce(true);
  } catch (error) {
    console.warn('[OEE] inicialização falhou:', error instanceof Error ? error.message.slice(0, 200) : error);
  }
}

// A aba pode estar minimizada/sem foco: a varredura continua na pasta aberta.
// Não há navegação automática entre pastas nem monitoramento de pastas não carregadas.
export type { FolderState };
