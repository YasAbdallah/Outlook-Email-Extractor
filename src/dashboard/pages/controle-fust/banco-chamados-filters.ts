import type { ChamadoBanco } from '@/services/bd-api';

/**
 * Filtros da tabela do banco da aba Controle FUST:
 * - barra superior: pesquisa global (nº do chamado, INEP, escola, UF,
 *   município, descrição), status e período de data do chamado;
 * - filtros por coluna no cabeçalho da tabela (nº do chamado, INEP, escola,
 *   descrição; status e período compartilham o mesmo estado da barra).
 * Tudo é combinado (AND) sobre o array já carregado (GET /chamados). A
 * ordenação permanece a devolvida pela API.
 */
export interface BancoChamadosFilterState {
  /** Pesquisa global em todas as colunas de texto + UF/município. */
  search: string;
  /** Filtros por coluna (cabeçalho da tabela). */
  numero: string;
  inep: string;
  escola: string;
  descricao: string;
  /** Código de status do chamado (`status_chamado`) ou 'all'. */
  status: string;
  /** Período de `dataVivo` (yyyy-mm-dd, vindo de inputs type=date). */
  dateFrom: string;
  dateTo: string;
}

function contem(valor: string | null | undefined, termo: string): boolean {
  if (!termo) return true;
  return (valor ?? '').toLocaleLowerCase('pt-BR').includes(termo);
}

export function filterBancoChamados(
  chamados: readonly ChamadoBanco[],
  filters: BancoChamadosFilterState,
): ChamadoBanco[] {
  const term = filters.search.trim().toLocaleLowerCase('pt-BR');
  const porColuna = {
    numero: filters.numero.trim().toLocaleLowerCase('pt-BR'),
    inep: filters.inep.trim().toLocaleLowerCase('pt-BR'),
    escola: filters.escola.trim().toLocaleLowerCase('pt-BR'),
    descricao: filters.descricao.trim().toLocaleLowerCase('pt-BR'),
  };
  return chamados.filter((chamado) => {
    if (filters.status !== 'all' && chamado.statusCodigo !== filters.status) return false;
    if (filters.dateFrom || filters.dateTo) {
      const data = (chamado.dataVivo ?? '').slice(0, 10);
      if (filters.dateFrom && (!data || data < filters.dateFrom)) return false;
      if (filters.dateTo && (!data || data > filters.dateTo)) return false;
    }
    if (
      !contem(chamado.numeroChamadoVivo, porColuna.numero) ||
      !contem(chamado.inep, porColuna.inep) ||
      !contem(chamado.nomeEscola, porColuna.escola) ||
      !contem(chamado.descricaoProblema, porColuna.descricao)
    ) {
      return false;
    }
    if (!term) return true;
    // Pesquisa global sobre as colunas exibidas + UF/município do cadastro INEP.
    const textoBusca = [
      chamado.numeroChamadoVivo,
      chamado.inep ?? '',
      chamado.nomeEscola ?? '',
      chamado.uf ?? '',
      chamado.municipio ?? '',
      chamado.descricaoProblema ?? '',
    ]
      .join(' ')
      .toLocaleLowerCase('pt-BR');
    return textoBusca.includes(term);
  });
}
