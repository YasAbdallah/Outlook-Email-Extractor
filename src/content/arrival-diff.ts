/**
 * Lógica pura de diff de chegadas (linhas novas ou alteradas na pasta
 * aberta). Isolada aqui para ser testável sem DOM: o content script
 * alimenta as linhas (id + assinatura) e o baseline em memória.
 *
 * Semântica:
 * - Conversa ausente no baseline = chegada SOMENTE quando o baseline já
 *   estava pronto (a população inicial não é chegada);
 * - Conversa conhecida com assinatura alterada (resposta na thread) =
 *   chegada;
 * - Conversas que saíram da lista visível são podadas;
 * - O baseline torna-se pronto assim que a população inicial termina
 *   (o diff devolve `ready: true` quando há base formada) — chegadas
 *   passam a valer na MESMA sessão, mesmo com baseline vazio ao carregar.
 */
export interface ArrivalRow {
  /** Identidade estável da linha: id de conversa (DOM) ou hash do texto. */
  id: string;
  /** Assinatura do conteúdo visível da linha (hash, sem corpo). */
  signature: string;
}

export interface ArrivalDiffResult<T extends ArrivalRow = ArrivalRow> {
  /** Linhas a reabrir/extrair agora. */
  arrivals: T[];
  /** Baseline atualizado (população + poda aplicados). */
  known: Map<string, string>;
  /** Baseline pronto para delta a partir de agora. */
  ready: boolean;
}

/**
 * Identidade ESTÁVEL de uma linha para a detecção de chegadas.
 *
 * A identidade nunca pode derivar do texto integral da linha: a lista do
 * Outlook é virtualizada (linhas saem e voltam do DOM) e re-renderiza
 * textos voláteis (o span do ASSUNTO renderiza de forma defasada —
 * "assunto: não" ↔ "sim" no log real). Identidade instável gera chegadas
 * fantasma → reabertura em loop, sem pausa.
 *
 * - `domId` (data-convid/data-item-id): identidade real do Outlook — o id
 *   é imutável e a assinatura detecta a MENSAGEM mais recente da conversa
 *   (respostas na thread mudam o horário → chegada).
 * - `stableKey` (remetente|horário do próprio adapter): id e assinatura
 *   idênticos — imunes a jitter de texto (chegada só quando essa
 *   combinação é nova).
 * - Sem `stableKey`: a linha não entra no baseline (não identificável de
 *   forma confiável; forçar um id de texto gerava o loop).
 */
export function arrivalIdentity(
  domId: string | null,
  stableKey: string | null,
): ArrivalRow | null {
  if (domId) return { id: `c:${domId}`, signature: `s:${stableKey ?? domId}` };
  if (stableKey) return { id: `k:${stableKey}`, signature: `s:${stableKey}` };
  return null;
}

/**
 * Detecta baselines LEGADOS (formatos anteriores ao `c:`/`k:`). Um baseline
 * legado não casa com as identidades atuais: tratá-lo como válido fazia
 * TODA a caixa parecer "nova" na primeira execução → abertura em massa
 * ciclo após ciclo (o loop percebido pelo usuário). Baseline legado é
 * descartado: a população inicial regravará tudo no formato atual.
 */
export function isLegacyBaseline(persisted: Record<string, string>): boolean {
  const keys = Object.keys(persisted);
  if (keys.length === 0) return false;
  return !keys.some((key) => key.startsWith('c:') || key.startsWith('k:'));
}

export function diffArrivals<T extends ArrivalRow>(
  rows: readonly T[],
  known: Map<string, string>,
  baselineReady: boolean,
): ArrivalDiffResult<T> {
  const arrivals: T[] = [];
  const currentIds = new Set<string>();
  // Baseline FORMADO no início do diff: já pronto, ou com entradas em memória
  // (população anterior). Com ele formado, qualquer desconhecida é chegada —
  // inclusive e-mails que chegaram entre dois scans.
  const formed = baselineReady || known.size > 0;

  for (const row of rows) {
    currentIds.add(row.id);
    const signature = known.get(row.id);
    if (signature === undefined) {
      if (formed) arrivals.push(row);
    } else if (signature !== row.signature) {
      arrivals.push(row);
    }
    known.set(row.id, row.signature);
  }

  for (const key of [...known.keys()]) {
    if (!currentIds.has(key)) known.delete(key);
  }

  // A população inicial termina neste diff: daqui em diante, conversa nova
  // é chegada real — mesmo na primeira sessão (baseline vazio ao carregar)
  // ou após troca de chave de pasta.
  const ready = formed || known.size > 0;
  return { arrivals, known, ready };
}
