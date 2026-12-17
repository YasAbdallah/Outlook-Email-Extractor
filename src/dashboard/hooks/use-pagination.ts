import { useEffect, useState } from 'react';

/**
 * Paginação client-side padronizada do painel (10/25/50/100 por página).
 *
 * - `resetDeps`: quando qualquer valor muda (filtros, ordenação), volta à página 1;
 * - `pageItems(items)` fatia a lista já ordenada/filtrada da página atual.
 */
export function usePagination(
  totalItens: number,
  resetDeps: readonly unknown[],
  tamanhoInicial = 25,
): {
  pageIndex: number;
  setPageIndex: (index: number) => void;
  pageSize: number;
  changePageSize: (size: number) => void;
  pageCount: number;
  currentPage: number;
  pageItems: <I>(items: readonly I[]) => I[];
} {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(tamanhoInicial);
  // Chave estável dos filtros: qualquer mudança volta à primeira página.
  const chaveReset = JSON.stringify(resetDeps);
  useEffect(() => {
    setPageIndex(0);
  }, [chaveReset]);
  const pageCount = Math.max(1, Math.ceil(totalItens / pageSize));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const changePageSize = (size: number): void => {
    setPageSize(size);
    setPageIndex(0);
  };
  const pageItems = <I,>(items: readonly I[]): I[] =>
    items.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
  return { pageIndex, setPageIndex, pageSize, changePageSize, pageCount, currentPage, pageItems };
}
