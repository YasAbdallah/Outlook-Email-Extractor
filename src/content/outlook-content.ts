import { CONTENT_BUILD, registerInstance, takeoverOldInstance } from '@/content/instancia';
import {
  adapter,
  bindScan,
  getStatus,
  observer,
  scanOnce,
  send,
} from '@/content/runtime';
import {
  cancelArrivals,
  detectArrivals,
  ensureBaseline,
  getFolderScope,
} from '@/content/chegadas';
import { isSweeping, maybeAutoSweep, requestSweepCancel, sweepFolder } from '@/content/varredura';
import { RuntimeRequestSchema } from '@/shared/schemas';
import type { DetectedCandidatesPayload, FolderState } from '@/shared/types';
import { createCorrelationId } from '@/shared/utils/id';
import { slug } from '@/shared/utils/slug';

/**
 * ORQUESTRADOR do content script: coordena runtime (plumbing), instância
 * (takeover/guards), chegadas (motor de chegada) e varredura (motor de
 * varredura). Mantém o ponto de entrada: registro de instância, listener de
 * mensagens do service worker, observer e bootstrap.
 */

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
  if (includeRows && status.autoOpenEnabled && !isSweeping()) {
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
    await ensureBaseline(baselineFolder, rawFolderName);
    // O escopo aprendido governa a chegada automática:
    // - 1ª visita (escopo ainda desconhecido): aguarda o próximo scan (o
    //   talvezAutoSweep aprende o escopo via SWEEP_CHECK);
    // - pasta NÃO coberta por regras: NENHUMA mensagem é aberta;
    // - `Somente futuras`: chegadas (baseline) — só e-mails novos são abertos;
    // - `Histórico acessível`: idem (a caminhada completa é da varredura).
    // A consulta usa o MESMO formato da gravação (slug) — nome cru nunca
    // batia e as chegadas ficavam travadas em "escopo ainda não conhecido".
    const scope = getFolderScope(baselineFolder);
    if (!scope) {
      console.info(`[OEE] pasta "${rawFolderName}": escopo ainda não conhecido — chegadas aguardam o próximo scan.`);
    } else if (!scope.allowed) {
      console.info(`[OEE] pasta "${rawFolderName}" sem regra ativa: chegadas não abrem mensagens aqui.`);
    } else if (scope.historyMode === 'futureOnly') {
      await detectArrivals({ ...status, folderKey: baselineFolder });
    } else {
      // ensureBaseline já foi feito acima para esta pasta (idempotente).
      await detectArrivals({ ...status, folderKey: baselineFolder });
    }
    // Motor de varredura automática: toda pasta coberta por regras é varrida
    // (uma vez por sessão) assim que o nome dela fica legível no DOM.
    // AGUARDADO (não fire-and-forget): a varredura não pode intercalar com
    // a passada de chegadas em curso (reentrada/aberturas intercaladas).
    await maybeAutoSweep();
  }
}

// Liga o scan real ao plumbing (scanOnce/runScan em runtime.ts): só o
// orquestrador conhece chegadas/varredura — sem isso, runtime precisaria
// importar o orquestrador (ciclo de import).
bindScan(scan);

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
      requestSweepCancel();
      // Também interrompe a fila de chegadas ENTRE mensagens (pendentes
      // permanecem na fila e a drenagem seguinte as retoma).
      cancelArrivals();
      sendResponse({ ok: true, data: { cancelRequested: true } });
      return false;
    }
    return false;
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void scanOnce();
  });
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
