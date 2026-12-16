import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import { ControleFustRepository } from '@/controle-fust/repository-controle';
import type { ControleFustRecord } from '@/controle-fust/types';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Select,
} from '@/ui/components';
import { useUiStore, useT } from '@/ui/store';
import type { EmailRecord } from '@/shared/types';
import { filterAndSortControles, type ControleFustFilterState } from './controle-fust/controle-filters';
import { tituloControle } from './controle-fust/campos';
import { statusControleLabelKeys, statusControleTone } from './controle-fust/controle-status';
import { ControleFustModal } from './controle-fust/controle-modal';
import { useControleFustStore } from './controle-fust/use-controle';
import { listarChamadosDoBanco, type ChamadoBanco } from '@/services/bd-api';

/**
 * Aba Controle FUST (Spec §5, §10, §12):
 * - lista: Título, Recebido em e Status DO CONTROLE (lote único via `listarPorEmails`, sem N+1);
 * - pesquisa por título + filtro por status do controle + período de recebimento, combináveis;
 * - selecionar a linha abre o controle de forma idempotente e exibe o modal;
 * - nada grava no e-mail original — a aba é somente leitura sobre `emails`.
 *
 * Paginação client-side do array (10/25/50/100), padrão da EmailsPage: os e-mails já
 * estão em memória no store global, nenhuma query extra por página.
 */

const repositorioControles = new ControleFustRepository();

const statusOptions = Object.keys(statusControleLabelKeys);

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}

function mensagemErro(error: unknown): string {
  return error instanceof Error ? error.message.slice(0, 500) : 'Erro desconhecido';
}

function ColunaOrdenavel({
  label,
  coluna,
  sortKey,
  sortDir,
  onSort,
}: {
  label: string;
  coluna: ControleFustFilterState['sortKey'];
  sortKey: ControleFustFilterState['sortKey'];
  sortDir: 'asc' | 'desc';
  onSort: (key: ControleFustFilterState['sortKey']) => void;
}) {
  return (
    <button
      className="inline-flex items-center gap-1 uppercase hover:text-foreground"
      onClick={() => onSort(coluna)}
      aria-label={`${label} (${sortKey === coluna ? sortDir : 'sem ordenação'})`}
    >
      {label}
      {sortKey === coluna ? (
        sortDir === 'asc' ? <ArrowUp className="h-3 w-3" aria-hidden /> : <ArrowDown className="h-3 w-3" aria-hidden />
      ) : (
        <ChevronsUpDown className="h-3 w-3 opacity-50" aria-hidden />
      )}
    </button>
  );
}

export function ControleFustPage() {
  const t = useT();
  const emails = useUiStore((state) => state.emails);
  const abrir = useControleFustStore((state) => state.abrir);

  // Status do controle por e-mail, carregado em lote (sem N+1); recarrega ao mudar a lista
  // e ao fechar o modal (abertura/status/criar/associar podem ter alterado registros).
  const [controlesPorEmail, setControlesPorEmail] = useState(new Map<string, ControleFustRecord>());
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [emailSelecionado, setEmailSelecionado] = useState<EmailRecord | null>(null);
  const recarregar = useCallback(async () => {
    try {
      const lista = useUiStore.getState().emails;
      const mapa = await repositorioControles.listarPorEmails(lista.map((email) => email.id));
      setControlesPorEmail(mapa);
      setErroLista(null);
    } catch (error) {
      setErroLista(mensagemErro(error));
    } finally {
      setCarregando(false);
    }
  }, []);
  useEffect(() => {
    void recarregar();
  }, [emails, recarregar]);

  // Modo BANCO DE DADOS: com a API configurada (Configurações → Acesso ao
  // banco), a aba exibe APENAS os dados do MySQL (GET /chamados) — decisão
  // do responsável. Sem API configurada, o fluxo local continua.
  const settings = useUiStore((state) => state.settings);
  const apiConfigurada = settings.bdApiBaseUrl.trim().length > 0;
  const [chamadosBanco, setChamadosBanco] = useState<ChamadoBanco[] | null>(null);
  const [erroBanco, setErroBanco] = useState<string | null>(null);
  useEffect(() => {
    if (!apiConfigurada) return;
    let vivo = true;
    setChamadosBanco(null);
    listarChamadosDoBanco(settings.bdApiBaseUrl, settings.bdApiToken)
      .then((chamados) => {
        if (vivo) {
          setChamadosBanco(chamados);
          setErroBanco(null);
        }
      })
      .catch((error: unknown) => {
        if (vivo) setErroBanco(error instanceof Error ? error.message : String(error));
      });
    return () => {
      vivo = false;
    };
  }, [apiConfigurada, settings.bdApiBaseUrl, settings.bdApiToken, recarregar]);

  // Filtros locais da aba (não tocam os filtros da aba E-mail).
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ControleFustFilterState['status']>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<ControleFustFilterState['sortKey']>('receivedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const alternarOrdenacao = (coluna: ControleFustFilterState['sortKey']): void => {
    setSortKey(coluna);
    setSortDir((atual) => (sortKey === coluna && atual === 'desc' ? 'asc' : 'desc'));
  };

  const filtrados = useMemo(
    () => filterAndSortControles(emails, controlesPorEmail, { search, status, dateFrom, dateTo, sortKey, sortDir }),
    [emails, controlesPorEmail, search, status, dateFrom, dateTo, sortKey, sortDir],
  );

  // Paginação client-side do array em memória (padrão da EmailsPage).
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  useEffect(() => setPageIndex(0), [search, status, dateFrom, dateTo, sortKey, sortDir]);
  const pageCount = Math.max(1, Math.ceil(filtrados.length / pageSize));
  const currentPage = Math.min(pageIndex, pageCount - 1);
  const pageItems = filtrados.slice(currentPage * pageSize, currentPage * pageSize + pageSize);

  const selecionar = (email: EmailRecord): void => {
    void abrir(email);
    setEmailSelecionado(email);
  };

  const fecharModal = (): void => {
    setEmailSelecionado(null);
    void recarregar();
  };

  const comFiltros = search || status !== 'all' || dateFrom || dateTo;

  if (apiConfigurada) {
    return (
      <div className="space-y-4">
        {erroBanco ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
            {t('bdApiFalha')}: {erroBanco}
          </div>
        ) : null}
        <Card className="overflow-hidden">
          <div className="border-b p-3 text-sm">
            <span className="font-medium">{t('bdTitulo')}</span>
            <span className="ml-2 text-xs text-muted-foreground">
              {chamadosBanco ? `${t('bdRegistros')}: ${chamadosBanco.length}` : t('loading')}
            </span>
          </div>
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3">{t('colTitulo')}</th>
                  <th className="p-3">INEP</th>
                  <th className="p-3">{t('colEscola')}</th>
                  <th className="p-3">{t('colRecebido')}</th>
                  <th className="p-3">{t('statusControle')}</th>
                  <th className="p-3">{t('colFalha')}</th>
                </tr>
              </thead>
              <tbody>
                {(chamadosBanco ?? []).map((chamado) => (
                  <tr key={chamado.numeroChamadoVivo} className="border-t align-top">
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
                {chamadosBanco && chamadosBanco.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-4 text-sm text-muted-foreground">{t('bdVazio')}</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Card>
        <p className="text-xs text-muted-foreground">{t('bdRodape')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-2">
        <Input
          className="max-w-xs"
          placeholder={t('search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          className="w-auto"
          value={status}
          onChange={(event) => setStatus(event.target.value as ControleFustFilterState['status'])}
        >
          <option value="all">{t('all')} ({t('statusControle')})</option>
          {statusOptions.map((valor) => (
            <option key={valor} value={valor}>{t(statusControleLabelKeys[valor as keyof typeof statusControleLabelKeys])}</option>
          ))}
        </Select>
        <Field label={t('receivedFrom')}>
          <Input type="date" className="w-auto" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </Field>
        <Field label={t('receivedUntil')}>
          <Input type="date" className="w-auto" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </Field>
        {comFiltros ? (
          <Button size="sm" variant="ghost" onClick={() => { setSearch(''); setStatus('all'); setDateFrom(''); setDateTo(''); }}>
            {t('clearFilters')}
          </Button>
        ) : null}
      </div>

      {erroLista ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
          {erroLista}
        </div>
      ) : null}

      <Card className="overflow-hidden">
        {carregando ? <p className="p-4 text-sm text-muted-foreground">{t('loading')}</p> : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="p-3">
                    <ColunaOrdenavel label={t('titulo')} coluna="subject" sortKey={sortKey} sortDir={sortDir} onSort={alternarOrdenacao} />
                  </th>
                  <th className="p-3">
                    <ColunaOrdenavel label={t('receivedAt')} coluna="receivedAt" sortKey={sortKey} sortDir={sortDir} onSort={alternarOrdenacao} />
                  </th>
                  <th className="p-3">
                    <ColunaOrdenavel label={t('statusControle')} coluna="status" sortKey={sortKey} sortDir={sortDir} onSort={alternarOrdenacao} />
                  </th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((email) => {
                  const controle = controlesPorEmail.get(email.id);
                  return (
                    <tr
                      key={email.id}
                      className="cursor-pointer border-t hover:bg-secondary/50"
                      onClick={() => selecionar(email)}
                      title={t('view')}
                    >
                      <td className="max-w-64 truncate p-3">{tituloControle(email) || '—'}</td>
                      <td className="p-3">{formatDate(email.receivedAt ?? email.sentAt)}</td>
                      <td className="p-3">
                        {controle ? (
                          <Badge tone={statusControleTone[controle.statusCodigo]}>
                            {t(statusControleLabelKeys[controle.statusCodigo])}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {filtrados.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t('noRecords')}</p> : null}
          </div>
        )}
      </Card>

      {filtrados.length > 0 ? (
        <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            {t('itemsPerPage')}
            <Select
              className="w-auto"
              value={String(pageSize)}
              onChange={(event) => { setPageSize(Number(event.target.value)); setPageIndex(0); }}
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

      {emailSelecionado ? (
        <ControleFustModal email={emailSelecionado} onClose={fecharModal} />
      ) : null}
    </div>
  );
}
