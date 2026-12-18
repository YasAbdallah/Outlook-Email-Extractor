import { useMemo, useState } from 'react';
import { CHAMADO_FUST_STATUSES } from '@/controle-fust/types';
import { Button, Card, Field, Input, Select } from '@/ui/components';
import { useT } from '@/ui/store';
import { usePagination } from '@/dashboard/hooks/use-pagination';
import type { ChamadoBanco } from '@/services/bd-api';
import { DetalhesRegistroModal } from '@/dashboard/controle-fust/detalhes-registro/DetalhesRegistroModal';
import { detalhesDoChamadoBanco, type DetalhesDoRegistro } from '@/dashboard/controle-fust/detalhes-registro/modelo';
import { filterBancoChamados } from './banco-chamados-filters';

/**
 * Tabela do banco de dados da aba Controle FUST (Spec §5, §10, §12):
 * com a API configurada, a aba exibe APENAS os dados do MySQL (GET /chamados) —
 * decisão do responsável. Recebe os dados/erro prontos via props: a carga fica
 * na página orquestradora, que também recarrega ao fechar o modal (criar/
 * associar gravam no banco).
 *
 * Filtros e paginação client-side do array já carregado:
 * - barra superior: pesquisa global, status do chamado e período de data;
 * - linha de filtros no cabeçalho da tabela (thead): nº do chamado, INEP,
 *   escola, período de data, status e descrição da falha;
 * - os filtros combinam entre si (AND) e com os 10/25/50/100 por página
 *   (padrão 25), seguindo o padrão da aba E-mail e da lista local do
 *   Controle FUST.
 */
export function BancoChamadosView({
  chamados,
  erro,
}: {
  chamados: ChamadoBanco[] | null;
  erro: string | null;
}) {
  const t = useT();
  const lista = useMemo(() => chamados ?? [], [chamados]);

  const [search, setSearch] = useState('');
  const [numero, setNumero] = useState('');
  const [inep, setInep] = useState('');
  const [escola, setEscola] = useState('');
  const [descricao, setDescricao] = useState('');
  const [status, setStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  /** Registro aberto no modal "Detalhes do Registro" (clique na linha). */
  const [detalhe, setDetalhe] = useState<DetalhesDoRegistro | null>(null);

  const filtrados = useMemo(
    () => filterBancoChamados(lista, { search, numero, inep, escola, descricao, status, dateFrom, dateTo }),
    [lista, search, numero, inep, escola, descricao, status, dateFrom, dateTo],
  );

  // Domínio oficial do schema + eventuais códigos extras já gravados no banco.
  const statusOptions = useMemo(() => {
    const presentes = new Set(lista.map((chamado) => chamado.statusCodigo));
    const oficiais = CHAMADO_FUST_STATUSES.filter((codigo) => presentes.has(codigo));
    const extras = [...presentes]
      .filter((codigo) => !(CHAMADO_FUST_STATUSES as readonly string[]).includes(codigo))
      .sort();
    return [...oficiais, ...extras];
  }, [lista]);

  const temFiltros =
    Boolean(search || numero || inep || escola || descricao || dateFrom || dateTo) || status !== 'all';
  const limparFiltros = (): void => {
    setSearch('');
    setNumero('');
    setInep('');
    setEscola('');
    setDescricao('');
    setStatus('all');
    setDateFrom('');
    setDateTo('');
  };

  // Chave leve para voltar à página 1 quando o conjunto de registros muda,
  // sem serializar o array inteiro (milhares de chamados) a cada render.
  const resetKey = chamados
    ? `${chamados.length}:${chamados[0]?.numeroChamadoVivo ?? ''}:${chamados[chamados.length - 1]?.numeroChamadoVivo ?? ''}`
    : 'carregando';
  const { setPageIndex, pageSize, changePageSize, pageCount, currentPage, pageItems } =
    usePagination(filtrados.length, [
      resetKey,
      search,
      numero,
      inep,
      escola,
      descricao,
      status,
      dateFrom,
      dateTo,
    ]);

  return (
    <div className="space-y-4">
      {erro ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
          {t('bdApiFalha')}: {erro}
        </div>
      ) : null}
      {lista.length > 0 ? (
        <div className="flex flex-wrap items-end gap-2">
          <Input
            className="max-w-xs"
            placeholder={t('search')}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <Select
            className="w-auto"
            aria-label={t('status')}
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="all">{t('all')}</option>
            {statusOptions.map((codigo) => (
              <option key={codigo} value={codigo}>{codigo}</option>
            ))}
          </Select>
          <Field label={t('receivedFrom')}>
            <Input type="date" className="w-auto" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
          </Field>
          <Field label={t('receivedUntil')}>
            <Input type="date" className="w-auto" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
          </Field>
          {temFiltros ? (
            <Button size="sm" variant="ghost" onClick={limparFiltros}>
              {t('clearFilters')}
            </Button>
          ) : null}
        </div>
      ) : null}
      <Card className="overflow-hidden">
        <div className="border-b p-3 text-sm">
          <span className="font-medium">{t('bdTitulo')}</span>
          <span className="ml-2 text-xs text-muted-foreground">
            {chamados ? `${t('bdRegistros')}: ${chamados.length}` : t('loading')}
          </span>
        </div>
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[64rem] table-fixed text-left text-sm">
            <thead className="whitespace-nowrap bg-secondary text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="w-[14%] p-3">{t('colTitulo')}</th>
                <th className="w-[9%] p-3">INEP</th>
                <th className="w-[14%] p-3">{t('colEscola')}</th>
                <th className="w-[26%] p-3">{t('colRecebido')}</th>
                <th className="w-[18%] p-3">{t('statusControle')}</th>
                <th className="w-[19%] p-3">{t('colFalha')}</th>
              </tr>
              {lista.length > 0 ? (
                <tr className="border-t border-border/60 font-normal normal-case tracking-normal">
                  <th className="p-2 align-middle">
                    <Input
                      className="h-8 px-2 text-xs normal-case tracking-normal text-foreground"
                      placeholder={t('numeroChamadoVivo')}
                      aria-label={`${t('filterBy')} ${t('numeroChamadoVivo')}`}
                      value={numero}
                      onChange={(event) => setNumero(event.target.value)}
                    />
                  </th>
                  <th className="p-2 align-middle">
                    <Input
                      className="h-8 px-2 text-xs normal-case tracking-normal text-foreground"
                      placeholder="INEP"
                      aria-label={`${t('filterBy')} INEP`}
                      value={inep}
                      onChange={(event) => setInep(event.target.value)}
                    />
                  </th>
                  <th className="p-2 align-middle">
                    <Input
                      className="h-8 px-2 text-xs normal-case tracking-normal text-foreground"
                      placeholder={t('colEscola')}
                      aria-label={`${t('filterBy')} ${t('colEscola')}`}
                      value={escola}
                      onChange={(event) => setEscola(event.target.value)}
                    />
                  </th>
                  <th className="p-2 align-middle">
                    <div className="flex items-center gap-1">
                      <Input
                        type="date"
                        className="h-8 w-auto min-w-0 flex-1 px-2 text-xs normal-case tracking-normal text-foreground"
                        aria-label={`${t('filterBy')} ${t('receivedFrom')}`}
                        value={dateFrom}
                        onChange={(event) => setDateFrom(event.target.value)}
                      />
                      <Input
                        type="date"
                        className="h-8 w-auto min-w-0 flex-1 px-2 text-xs normal-case tracking-normal text-foreground"
                        aria-label={`${t('filterBy')} ${t('receivedUntil')}`}
                        value={dateTo}
                        onChange={(event) => setDateTo(event.target.value)}
                      />
                    </div>
                  </th>
                  <th className="p-2 align-middle">
                    <Select
                      className="h-8 w-full px-2 text-xs normal-case tracking-normal text-foreground"
                      aria-label={`${t('filterBy')} ${t('status')}`}
                      value={status}
                      onChange={(event) => setStatus(event.target.value)}
                    >
                      <option value="all">{t('all')}</option>
                      {statusOptions.map((codigo) => (
                        <option key={codigo} value={codigo}>{codigo}</option>
                      ))}
                    </Select>
                  </th>
                  <th className="p-2 align-middle">
                    <Input
                      className="h-8 px-2 text-xs normal-case tracking-normal text-foreground"
                      placeholder={t('colFalha')}
                      aria-label={`${t('filterBy')} ${t('colFalha')}`}
                      value={descricao}
                      onChange={(event) => setDescricao(event.target.value)}
                    />
                  </th>
                </tr>
              ) : null}
            </thead>
            <tbody>
              {pageItems(filtrados).map((chamado) => (
                <tr
                  key={chamado.numeroChamadoVivo}
                  className="cursor-pointer border-t align-top hover:bg-secondary/50 focus-visible:bg-secondary/60 focus-visible:outline-none"
                  tabIndex={0}
                  title={t('detalhesRegistro')}
                  onClick={() => setDetalhe(detalhesDoChamadoBanco(chamado))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setDetalhe(detalhesDoChamadoBanco(chamado));
                    }
                  }}
                >
                  <td className="whitespace-nowrap p-3">{chamado.numeroChamadoVivo}</td>
                  <td className="p-3">{chamado.inep ?? '—'}</td>
                  <td className="p-3">{chamado.nomeEscola ?? '—'}</td>
                  <td className="whitespace-nowrap p-3">
                    {chamado.dataVivo ? chamado.dataVivo.slice(0, 10) : '—'}
                  </td>
                  <td className="p-3">{chamado.statusCodigo}</td>
                  <td className="max-w-xs truncate p-3" title={chamado.descricaoProblema ?? ''}>
                    {chamado.descricaoProblema ?? '—'}
                  </td>
                </tr>
              ))}
              {chamados && filtrados.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-sm text-muted-foreground">
                    {chamados.length === 0 ? t('bdVazio') : t('noRecords')}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
      {filtrados.length > 0 ? (
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {t('itemsPerPage')}
            <Select
              className="w-auto"
              value={String(pageSize)}
              onChange={(event) => changePageSize(Number(event.target.value))}
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </Select>
          </label>
          <span className="text-xs text-muted-foreground">
            {t('pageOf').replace('{atual}', String(currentPage + 1)).replace('{total}', String(pageCount))} · {filtrados.length}
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={currentPage === 0} onClick={() => setPageIndex(currentPage - 1)}>
              {t('previous')}
            </Button>
            <Button size="sm" variant="outline" disabled={currentPage >= pageCount - 1} onClick={() => setPageIndex(currentPage + 1)}>
              {t('next')}
            </Button>
          </div>
        </div>
      ) : null}
      <p className="text-xs text-muted-foreground">{t('bdRodape')}</p>
      {detalhe ? (
        <DetalhesRegistroModal
          open
          onOpenChange={(open) => {
            if (!open) setDetalhe(null);
          }}
          chamado={detalhe.chamado}
          pac={detalhe.pac}
        />
      ) : null}
    </div>
  );
}
