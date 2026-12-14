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
