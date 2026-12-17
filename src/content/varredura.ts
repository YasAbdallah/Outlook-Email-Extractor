import { CONTENT_BUILD, setSharedSweeping, sharedSweeping } from '@/content/instancia';
import { detectArrivals, openRow, putFolderScope, rowIdentity } from '@/content/chegadas';
import {
  adapter,
  contextValid,
  getStatus,
  runScan,
  scanOnce,
  send,
  warnContext,
  type StatusData,
} from '@/content/runtime';
import { slug } from '@/shared/utils/slug';
import { fnv1a, sanitizeDisplayName } from '@/shared/utils/text';

/**
 * Motor de varredura: varredura automática por pasta coberta (talvezAutoSweep),
 * varredura completa do acervo (sweepFolder/sweepAllHistory), cancelamento,
 * abertura em lote e restauração da leitura do usuário.
 */

let sweeping = false;
/** Pedido de interrupção da varredura em andamento (botão "Parar varredura"). */
let sweepCancelRequested = false;

export function isSweeping(): boolean {
  return sweeping;
}

export function requestSweepCancel(): void {
  sweepCancelRequested = true;
}

/** Varredura automática por pasta coberta — uma vez por sessão da página. */
const autoSweptFolders = new Set<string>();

export async function maybeAutoSweep(): Promise<void> {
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
    putFolderScope(folder.folderKey, { allowed, historyMode });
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
export async function sweepFolder(manual: boolean): Promise<{ opened: number; skipped: number }> {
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
  await runScan(false);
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
    // runScan (e não scanOnce): a supressão de mutações cobre a janela do
    // openRow — este scan é DELIBERADO (extração da mensagem recém-aberta).
    await runScan(false);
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
