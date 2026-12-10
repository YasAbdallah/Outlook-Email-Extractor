/** Abre a wiki estática incluída em dist/wiki. Funciona na extensão e no preview HTTP. */
export function openWiki(): void {
  const url = typeof chrome !== 'undefined' ? chrome.runtime.getURL('wiki/index.html') : '/wiki/index.html';
  if (typeof chrome !== 'undefined' && chrome.tabs) {
    void chrome.tabs.create({ url });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
