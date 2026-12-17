import { canEnqueue, ArrivalState } from '@/content/arrival-state';
import { ArrivalQueue } from '@/content/arrival-queue';
import { waitForBody } from '@/content/body-wait';
import { diffArrivals, isLegacyBaseline, reopenAllowed, resolveArrivalIdentity } from '@/content/arrival-diff';
import {
  adapter,
  contextValid,
  runScan,
  send,
  suppressMutations,
  warnContext,
  type StatusData,
} from '@/content/runtime';

/**
 * Motor de chegadas: baseline persistido por pasta, escopo aprendido
 * (SWEEP_CHECK), cooldown de reabertura e fila serializada de processamento
 * (abrir, esperar o corpo, extrair, mesclar e marcar o baseline).
 */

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
export interface FolderScope {
  allowed: boolean;
  historyMode: 'accessibleHistory' | 'futureOnly';
}
const folderScopeCache = new Map<string, FolderScope>();

export function getFolderScope(folderKey: string): FolderScope | undefined {
  return folderScopeCache.get(folderKey);
}

export function putFolderScope(folderKey: string, scope: FolderScope): void {
  folderScopeCache.set(folderKey, scope);
}

/** Garante o baseline carregado UMA vez por pasta (portão do scan). */
export async function ensureBaseline(folderKey: string, legacyRawName?: string): Promise<void> {
  if (baselineLoadedForFolder === folderKey) return;
  await loadBaseline(folderKey, legacyRawName);
  baselineLoadedForFolder = folderKey;
}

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
  state:
    | 'queued'
    | 'processing'
    | 'completed'
    | 'failed'
    | 'ignored'
    | 'retry_pending',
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
      // NÃO marca baseline/aliases NEM roda scan: o painel pode exibir o
      // corpo da mensagem ANTERIOR — extrair agora gravaria dado errado.
      // A identidade continua fora do baseline: o próximo scan re-detecta
      // (respeitando o teto de tentativas — canEnqueue).
      recordArrivalState(task.id, folderKey, 'retry_pending', { attempts });
      return;
    }
    // Detalhe apenas: o corpo chega e é mesclado no registro existente.
    await runScan(false);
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

/** Interrupção da fila de chegadas ENTRE mensagens (pedido SWEEP_CANCEL):
 * pendentes permanecem na fila e a drenagem seguinte as retoma. */
export function cancelArrivals(): void {
  arrivalQueue.requestCancel();
}

export async function detectArrivals(status: StatusData): Promise<void> {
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
    // Teto de tentativas (ETAPA 0): identidade "venenosa" (corpo nunca
    // carrega) é IGNORADA após ARRIVAL_MAX_ATTEMPTS — sem loop infinito.
    const attempts = arrivalAttempts.get(arrival.id) ?? 0;
    if (!canEnqueue(ArrivalState.RETRY_PENDING, attempts)) {
      console.info(`[OEE] chegada ignorada · teto de tentativas (${attempts}) · id: ${arrival.id}`);
      ignoradas += 1;
      recordArrivalState(arrival.id, status.folderKey || 'desconhecida', 'ignored', { attempts });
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
export function openRow(row: HTMLElement): void {
  row.focus();
  const options: MouseEventInit = { bubbles: true, cancelable: true, view: window };
  row.dispatchEvent(new MouseEvent('mousedown', options));
  row.dispatchEvent(new MouseEvent('mouseup', options));
  row.click();
  row.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
  // Suprime o eco da PRÓPRIA abertura: as mutações que este clique gera no DOM
  // não devem disparar scanOnce (janela curta cobre o burst de render).
  suppressMutations();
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
export function rowIdentity(row: HTMLElement, folder: { folderKey: string; displayName: string }) {
  return resolveArrivalIdentity({
    messageId: adapter.rowMessageId(row),
    domId: row.getAttribute('data-convid') ?? row.getAttribute('data-item-id'),
    stableKey: adapter.rowStableKey(row, folder),
  });
}
