import { ArrivalQueue } from '@/content/arrival-queue';
import { waitForBody } from '@/content/body-wait';
import { OutlookDomObserver } from '@/content/dom-observer';
import { browserDomReader, OutlookAdapter } from '@/content/outlook-adapter';
import { diffArrivals, isLegacyBaseline, reopenAllowed, resolveArrivalIdentity } from '@/content/arrival-diff';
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
      // Também interrompe a fila de chegadas ENTRE mensagens (pendentes
      // permanecem na fila e a drenagem seguinte as retoma).
      arrivalQueue.requestCancel();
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
  // Mutações geradas pela PRÓPRIA abertura (openRow) não disparam varredura:
  // sem esta supressão, openRow → mutação → scan realimentava o loop (P1).
  if (Date.now() < suppressMutationsUntil) return;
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
    const rawFolderName = adapter.readFolderName(document);
    if (!rawFolderName) return;
    // Chave canônica do baseline: SEMPRE slug (mesma representação de scan e
    // sweepFolder — P6: nome cru nunca mais grava um segundo baseline).
    const baselineFolder = slug(rawFolderName);
    if (baselineLoadedForFolder !== baselineFolder) {
      await loadBaseline(baselineFolder, rawFolderName);
      baselineLoadedForFolder = baselineFolder;
    }
    // O escopo aprendido governa a chegada automática:
    // - 1ª visita (escopo ainda desconhecido): aguarda o próximo scan (o
    //   talvezAutoSweep aprende o escopo via SWEEP_CHECK);
    // - pasta NÃO coberta por regras: NENHUMA mensagem é aberta;
    // - `Somente futuras`: chegadas (baseline) — só e-mails novos são abertos;
    // - `Histórico acessível`: idem (a caminhada completa é da varredura).
    // A consulta usa o MESMO formato da gravação (slug) — nome cru nunca
    // batia e as chegadas ficavam travadas em "escopo ainda não conhecido".
    const scope = folderScopeCache.get(baselineFolder);
    if (!scope) {
      console.info(`[OEE] pasta "${rawFolderName}": escopo ainda não conhecido — chegadas aguardam o próximo scan.`);
    } else if (!scope.allowed) {
      console.info(`[OEE] pasta "${rawFolderName}" sem regra ativa: chegadas não abrem mensagens aqui.`);
    } else if (scope.historyMode === 'futureOnly') {
      await detectArrivals({ ...status, folderKey: baselineFolder });
    } else {
      if (baselineLoadedForFolder !== baselineFolder) {
        await loadBaseline(baselineFolder);
        baselineLoadedForFolder = baselineFolder;
      }
      await detectArrivals({ ...status, folderKey: baselineFolder });
    }
    // Motor de varredura automática: toda pasta coberta por regras é varrida
    // (uma vez por sessão) assim que o nome dela fica legível no DOM.
    // AGUARDADO (não fire-and-forget): a varredura não pode intercalar com
    // a passada de chegadas em curso (reentrada/aberturas intercaladas).
    await maybeAutoSweep();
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

/** Cobertura + escopo aprendidos por pasta (SWEEP_CHECK): a chegada
 * automática abre mensagens APENAS em pastas cobertas por regras ativas. */
interface FolderScope {
  allowed: boolean;
  historyMode: 'accessibleHistory' | 'futureOnly';
}
const folderScopeCache = new Map<string, FolderScope>();

async function loadBaseline(folderKey: string, legacyRawName?: string): Promise<void> {
  knownConversations.clear();
  arrivalBaselineReady = false;
  lastSavedBaselineJson = '';
  try {
    const data = await send({ type: 'GET_FOLDER_BASELINE', payload: { folderKey, legacyFolderKey: legacyRawName } });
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
  } catch (error) {
    // Falha de persistência não deve interromper a detecção — mas não é
    // silenciosa (observabilidade do baseline).
    console.warn(
      '[OEE] baseline não persistido:',
      error instanceof Error ? error.message.slice(0, 200) : error,
    );
  }
}

/**
 * Mutex de chegada: UMA passada por vez. Passada simultânea (RESCAN, observer,
 * sweepFolder) é recusada com log — as detecções pendentes permanecem no DOM e
 * são coletadas no próximo scan (nenhuma chegada é descartada).
 */
let arrivalProcessing = false;
/** Última abertura POR identidade (cooldown de reabertura; não por remetente). */
const lastOpenedAtByIdentity = new Map<string, number>();
/** Tentativas de processamento por identidade (persistidas no registro). */
const arrivalAttempts = new Map<string, number>();
/** Janela curta em que mutações geradas pela própria abertura não disparam scan. */
let suppressMutationsUntil = 0;
const MUTATION_SUPPRESS_MS = 2_000;
/** Espera pelo corpo da mensagem aberta (janela e passo configuráveis). */
const BODY_WAIT_TIMEOUT_MS = 8_000;
const BODY_WAIT_INTERVAL_MS = 600;

/** Tarefa de chegada: identidade + assinatura + elemento da linha. */
interface ArrivalTask {
  id: string;
  signature: string;
  element: HTMLElement;
  /** Ids alternativos da mesma linha (oscilação msg:/c:/k:). */
  aliasIds?: string[];
}

/** Status mais recente usado pelo worker da fila (definido a cada passada). */
let arrivalQueueStatus: StatusData | null = null;

/** Abre, aguarda o painel e extrai. Baseline marcado APÓS concluir. */
/** Estado do ciclo de vida reportado ao background (best-effort: uma falha
 * de persistência não interrompe o processamento — fica no log). */
function recordArrivalState(
  identityKey: string,
  folderKey: string,
  state: 'queued' | 'processing' | 'completed' | 'failed' | 'ignored',
  extra: { attempts?: number; errorMessage?: string } = {},
): void {
  void send({
    type: 'ARRIVAL_STATE',
    payload: {
      identityKey,
      folderKey,
      state,
      attempts: extra.attempts,
      errorMessage: extra.errorMessage ?? null,
    },
  }).catch(() => undefined);
}

async function processArrivalTask(task: ArrivalTask): Promise<void> {
  const status = arrivalQueueStatus;
  if (!status || !contextValid()) return;
  const folderKey = status.folderKey || 'desconhecida';
  const attempts = (arrivalAttempts.get(task.id) ?? 0) + 1;
  arrivalAttempts.set(task.id, attempts);
  recordArrivalState(task.id, folderKey, 'processing', { attempts });
  try {
    openRow(task.element);
    await new Promise((resolve) => setTimeout(resolve, status.autoOpenDelayMs));
    // Espera CONDICIONAL pelo painel (ETAPA 5): polling com backoff dentro de
    // janela; presença do elemento no DOM NÃO basta.
    const wait = await waitForBody(() => adapter.readOpenedBody(document), {
      timeoutMs: BODY_WAIT_TIMEOUT_MS,
      intervalMs: BODY_WAIT_INTERVAL_MS,
    });
    if (!wait.ok) {
      console.warn(
        `[OEE] extração falhou · corpo não disponível · id: ${task.id} · tentativas: ${wait.attempts}`,
      );
    }
    // Detalhe apenas: o corpo chega e é mesclado no registro existente.
    await scan(false);
    knownConversations.set(task.id, task.signature);
    // Aliases sincronizados: a oscilação msg:/c:/k: não re-detecta a mensagem.
    for (const aliasId of task.aliasIds ?? []) knownConversations.set(aliasId, task.signature);
    lastOpenedAtByIdentity.set(task.id, Date.now());
    // O registro de ciclo de vida é O MESMO registro do candidato aberto:
    // a identityKey é a mesma que o merge do corpo (DETECTED_CANDIDATES)
    // usa — o "concluído" recebe o corpo extraído, sem registro gêmeo vazio.
    const folderInfo = adapter.getFolderInfo(document, window.location.href);
    const recordKey = adapter.openedCandidateIdentityKey(document, folderInfo) ?? task.id;
    recordArrivalState(recordKey, folderKey, 'completed', { attempts });
    if (recordKey !== task.id) {
      // Fecha o registro provisório da chegada (c:/k:) sem erro falso.
      recordArrivalState(task.id, folderKey, 'ignored');
    }
  } catch (error) {
    recordArrivalState(task.id, folderKey, 'failed', {
      attempts,
      errorMessage: error instanceof Error ? error.message.slice(0, 300) : 'erro desconhecido',
    });
    throw error;
  }
}

/**
 * Fila serializada de chegadas: worker ÚNICO, dedupe por identidade;
 * chegadas detectadas durante o processamento são acumuladas (ETAPA 2).
 */
const arrivalQueue = new ArrivalQueue<ArrivalTask>({
  worker: processArrivalTask,
  onError: (id, error) =>
    console.warn(
      '[OEE] processamento falhou · id:',
      id,
      error instanceof Error ? error.message.slice(0, 200) : error,
    ),
});

async function detectArrivals(status: StatusData): Promise<void> {
  if (arrivalProcessing) {
    console.info('[OEE] chegada ignorada · passada de chegadas já em andamento (reentrada bloqueada).');
    return;
  }
  arrivalProcessing = true;
  try {
    await runDetectArrivals(status);
  } finally {
    arrivalProcessing = false;
  }
}

async function runDetectArrivals(status: StatusData): Promise<void> {
  const rows = adapter.listRows(document).filter((row): row is HTMLElement => row instanceof HTMLElement);
  const folder = adapter.getFolderInfo(document, window.location.href);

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
  if (diff.arrivals.length === 0) {
    await saveBaseline(status.folderKey ?? '');
    return;
  }
  // Chegada = identidade DESCONHECIDA no baseline (e-mail novo). O marcador
  // visual de "não lida" NÃO filtra aqui: quando a detecção falha no DOM
  // real, o filtro engolia o e-mail novo (gravado no baseline sem
  // extração — perdido para sempre).
  console.info(
    `[OEE] chegada detectada · ${diff.arrivals.length} nova(s) linha(s) na pasta. Extraindo…`,
  );
  arrivalQueueStatus = status;
  let enfileiradas = 0;
  let ignoradas = 0;
  // TODAS as chegadas entram na fila (sem slice): o limite de concorrência é
  // a serialização do worker — nunca a perda de identidades (ETAPA 2).
  for (const arrival of diff.arrivals) {
    if (arrival.strength === 'weak') {
      console.info(`[OEE] identidade fraca (sem id forte de mensagem) · id: ${arrival.id}`);
    }
    // Cooldown POR identidade: reabertura recente da MESMA identidade não
    // repete (loop de reabertura); outras identidades nunca são bloqueadas.
    if (!reopenAllowed(lastOpenedAtByIdentity.get(arrival.id), Date.now())) {
      console.info(`[OEE] chegada ignorada · cooldown de reabertura · id: ${arrival.id}`);
      ignoradas += 1;
      continue;
    }
    // Baseline marcado APÓS o processamento: a identidade sai do baseline
    // agora e o worker a devolve quando a extração conclui — se o fluxo
    // morrer no meio, o próximo scan re-detecta (cooldown evita loop).
    knownConversations.delete(arrival.id);
    arrivalQueue.enqueue(arrival.id, arrival);
    enfileiradas += 1;
    recordArrivalState(arrival.id, status.folderKey || 'desconhecida', 'queued');
  }
  console.info(
    `[OEE] fila de chegadas · ${enfileiradas} enfileirada(s) · ${ignoradas} ignorada(s) por cooldown.`,
  );
  // Persistência SEM as identidades em processamento (marcadas ao concluir).
  await saveBaseline(status.folderKey ?? '');
  // Worker ÚNICO: processa serialmente; chegadas novas entram na MESMA fila.
  await arrivalQueue.drainPending();
}

/** Abre uma linha do novo Outlook: sequência de mouse + teclado como fallback. */
function openRow(row: HTMLElement): void {
  row.focus();
  const options: MouseEventInit = { bubbles: true, cancelable: true, view: window };
  row.dispatchEvent(new MouseEvent('mousedown', options));
  row.dispatchEvent(new MouseEvent('mouseup', options));
  row.click();
  row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
  // Suprime o eco da PRÓPRIA abertura: as mutações que este clique gera no DOM
  // não devem disparar scanOnce (janela curta cobre o burst de render).
  suppressMutationsUntil = Date.now() + MUTATION_SUPPRESS_MS;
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
      await detectArrivals({ ...status, folderKey: coverage.folderKey });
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
 * combinação remetente|horário lida pelo próprio adapter (o HORÁRIO é
 * absoluto e estável; o ASSUNTO oscila entre renders no OWA real). Linhas
 * sem identidade confiável devolvem null e ficam FORA do baseline — derivar
 * id do texto puro gerava chegadas fantasma (lista virtualizada + jitter de
 * texto) e a varredura reabria mensagens em loop, sem pausa.
 */
function rowIdentity(row: HTMLElement, folder: { folderKey: string; displayName: string }) {
  return resolveArrivalIdentity({
    messageId: adapter.rowMessageId(row),
    domId: row.getAttribute('data-convid') ?? row.getAttribute('data-item-id'),
    stableKey: adapter.rowStableKey(row, folder),
  });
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
    summary.opened += 1;
    await new Promise((resolve) => setTimeout(resolve, status.autoOpenDelayMs));
    // Somente o painel de leitura: linhas carregariam o corpo da mensagem anterior.
    await scanOnce(false);
    // Marcado APÓS a extração (ETAPA 5): extração falha não marca a linha.
    row.dataset.oeeDone = CONTENT_BUILD;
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
