/**
 * Migração da chave de baseline de pasta (AUDIT.md P6 — ETAPA 3).
 *
 * A chave canônica é SEMPRE o slug (mesma representação em scan, sweepFolder,
 * regras e cache de escopo). Baselines antigos gravados pelo NOME CRU da pasta
 * são lidos como fallback — herdados sem duplicação e sem perda: a gravação
 * nova vai exclusivamente para a chave canônica.
 */
export function baselineReadOrder(folderKey: string, legacyRawName?: string | null): string[] {
  const keys = [folderKey];
  const legacy = legacyRawName?.trim();
  if (legacy && legacy !== folderKey) keys.push(legacy);
  return keys;
}
