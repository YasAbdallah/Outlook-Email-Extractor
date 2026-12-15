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
  /** Ids alternativos da MESMA linha (oscilação msg:/c:/k: entre renders). */
  aliasIds?: string[];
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
export type ArrivalIdentityStrength = 'strong' | 'weak';

export interface ResolvedArrivalIdentity {
  id: string;
  signature: string;
  strength: ArrivalIdentityStrength;
  /** Ids alternativos da MESMA linha (oscilação msg:/c:/k: entre renders). */
  aliasIds: string[];
}

/**
 * Resolução CENTRALIZADA de identidade de chegada (ETAPA 4):
 * 1. id da MENSAGEM exposto pela interface (`msg:`) — forte;
 * 2. id de CONVERSA do DOM (`c:`) — fraco (compartilhado pela thread);
 * 3. remetente|horário (`k:`) — último recurso.
 * Sem nenhum dos três: null (fora do baseline — não inventar unicidade).
 * Normalização (trim) e id de conversa é REJEITADO como id de mensagem
 * (mesmo guard de computeIdentity em identity.ts). Os aliases preservam a
 * compatibilidade com baselines existentes: qualquer id conhecido conta.
 */
export function resolveArrivalIdentity(input: {
  messageId: string | null;
  domId: string | null;
  stableKey: string | null;
}): ResolvedArrivalIdentity | null {
  const messageId = (input.messageId ?? '').trim();
  const domId = (input.domId ?? '').trim();
  const stableKey = (input.stableKey ?? '').trim();
  const isMessageId = messageId.length >= 6 && !/conversation/i.test(messageId);
  const ids: string[] = [];
  if (isMessageId) ids.push(`msg:${messageId}`);
  if (domId) ids.push(`c:${domId}`);
  if (stableKey && stableKey !== '|') ids.push(`k:${stableKey}`);
  if (ids.length === 0) return null;
  const [id, ...aliasIds] = ids;
  const signatureSource = stableKey || domId || messageId;
  return {
    id,
    signature: `s:${signatureSource}`,
    strength: isMessageId ? 'strong' : 'weak',
    aliasIds,
  };
}

export function arrivalIdentity(
  domId: string | null,
  stableKey: string | null,
): ArrivalRow | null {
  const resolved = resolveArrivalIdentity({ messageId: null, domId, stableKey });
  return resolved ? { id: resolved.id, signature: resolved.signature } : null;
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
  // Baseline FORMADO no início do diff: já pronto, ou com entradas em memória
  // (população anterior). Com ele formado, qualquer desconhecida é chegada —
  // inclusive e-mails que chegaram entre dois scans.
  const formed = baselineReady || known.size > 0;

  for (const row of rows) {
    // A MESMA linha pode re-renderizar sob outro id (msg:/c:/k:): qualquer
    // id conhecido resolve — a oscilação de identidade NÃO gera chegada.
    const ids = [row.id, ...(row.aliasIds ?? [])];
    let knownSignature: string | undefined;
    for (const id of ids) {
      const signature = known.get(id);
      if (signature !== undefined) {
        knownSignature = signature;
        break;
      }
    }
    if (knownSignature === undefined) {
      if (formed) arrivals.push(row);
    } else if (knownSignature !== row.signature) {
      arrivals.push(row);
    }
    for (const id of ids) known.set(id, row.signature);
  }

  // SEM poda: o baseline ACUMULA todas as identidades já vistas — linhas que
  // saem da lista virtualizada e voltam NÃO re-chegam (nada é reaberto).
  // A população inicial termina neste diff: daqui em diante, conversa nova
  // é chegada real — mesmo na primeira sessão (baseline vazio ao carregar)
  // ou após troca de chave de pasta.
  const ready = formed || known.size > 0;
  return { arrivals, known, ready };
}

/**
 * Cooldown de REABERTURA POR identidade (não por remetente/conversa):
 * uma identidade já processada não é reaberta dentro da janela, mesmo que a
 * assinatura oscile entre renders (AUDIT.md P1 — mata o loop de reabertura).
 * Identidades nunca abertas e respostas legítimas (outro id, ou a mesma
 * identidade após a janela) continuam sendo processadas normalmente.
 */
export const REOPEN_COOLDOWN_MS = 90_000;

export function reopenAllowed(lastOpenedAt: number | undefined, now: number): boolean {
  if (lastOpenedAt === undefined) return true;
  return now - lastOpenedAt >= REOPEN_COOLDOWN_MS;
}
