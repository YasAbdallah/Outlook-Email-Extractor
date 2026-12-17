import { useMemo, useRef, useState } from 'react';
import { Download, FileUp } from 'lucide-react';
import { availableColumns, buildExtractedRows, downloadBlob, rowsToCsv, rowsToXlsx, toCsv, toJson, toXlsx, type ExportColumn } from '@/export';
import { chamadosToMysqlDump, emailsToMysqlDump, estruturaExportacaoMysql } from '@/export/mysql';
import { ChamadosFustRepository } from '@/controle-fust/repository-chamado';
import { services } from '@/services';
import { importConfigFile, serializeConfigBackup } from '@/import';
import { useT, useUiStore } from '@/ui/store';
import { Button, Card, CardContent, CardHeader, CardTitle, Dialog, Select } from '@/ui/components';
import { SCHEMA_VERSION } from '@/shared/constants';

export function ExportPage() {
  const t = useT();
  const emails = useUiStore((state) => state.emails);
  const runs = useUiStore((state) => state.runs);
  const profiles = useUiStore((state) => state.profiles);
  const auditEvents = useUiStore((state) => state.auditEvents);
  const loadAll = useUiStore((state) => state.loadAll);
  const deleteAllData = useUiStore((state) => state.deleteAllData);
  const fileRef = useRef<HTMLInputElement>(null);
  const [policy, setPolicy] = useState<'skip' | 'overwrite'>('skip');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [selectedColumns, setSelectedColumns] = useState<string[]>([]);

  const available = useMemo(() => availableColumns(emails, runs), [emails, runs]);
  const estruturaMysql = useMemo(
    () => estruturaExportacaoMysql(emails, { runs, profiles }),
    [emails, runs, profiles],
  );
  const toggleColumn = (id: string): void =>
    setSelectedColumns((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  const exportCustom = (format: 'json' | 'csv' | 'xlsx'): void => {
    const columns = available.filter((column) => selectedColumns.includes(column.id));
    if (columns.length === 0) {
      setMessage(t('selectColumnsFirst'));
      return;
    }
    const rows = buildExtractedRows(emails, runs, columns, profiles);
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      downloadBlob(
        new Blob([JSON.stringify({ kind: 'extracted', schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), columns: columns.map((c) => c.label), rows }, null, 2)], { type: 'application/json' }),
        `dados-extrados-${date}.json`,
      );
    } else if (format === 'csv') {
      downloadBlob(new Blob([rowsToCsv(columns, rows)], { type: 'text/csv;charset=utf-8' }), `dados-extraidos-${date}.csv`);
    } else {
      downloadBlob(
        new Blob([rowsToXlsx(columns, rows, 'Dados extraídos')], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
        `dados-extraidos-${date}.xlsx`,
      );
    }
    setMessage(`${t('extractedRows')}: ${rows.length}`);
  };

  /** Exporta os chamados salvos do Controle FUST como script SQL do banco
   * projeto_fust (tabelas inep + chamados do schema documentado). Dados não
   * saem da máquina: o arquivo é importado manualmente pelo responsável. */
  const exportMysql = async (): Promise<void> => {
    const repositorio = new ChamadosFustRepository();
    const chamados = await repositorio.listarTodos();
    if (chamados.length === 0) {
      setMessage(t('mysqlNada'));
      return;
    }
    const dump = chamadosToMysqlDump(chamados);
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(
      new Blob([dump.sql], { type: 'text/plain;charset=utf-8' }),
      `projeto_fust_chamados-${date}.sql`,
    );
    setMessage(
      `${t('mysqlExportado')}: ${dump.exportados}${dump.ignorados > 0 ? ` · ${t('mysqlIgnorados')}: ${dump.ignorados}` : ''}`,
    );
  };

  /** E-mails da aba E-mails → SQL do banco projeto_fust (mesmas regras de
   * extração do Controle FUST; o dump ignora e-mails sem dados completos). */
  const exportMysqlEmails = async (): Promise<void> => {
    const dump = emailsToMysqlDump(emails, { runs, profiles });
    if (dump.exportados === 0) {
      setMessage(t('mysqlEmailsNada'));
      return;
    }
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(
      new Blob([dump.sql], { type: 'text/plain;charset=utf-8' }),
      `emails_projeto_fust-${date}.sql`,
    );
    const partes = [`${t('mysqlExportado')}: ${dump.exportados}`];
    if (dump.encerrados > 0) partes.push(`${t('mysqlEncerrados')}: ${dump.encerrados}`);
    if (dump.ignorados > 0) partes.push(`${t('mysqlIgnorados')}: ${dump.ignorados}`);
    setMessage(partes.join(' · '));
  };

  const exportRecords = (format: 'json' | 'csv' | 'xlsx'): void => {
    const date = new Date().toISOString().slice(0, 10);
    if (format === 'json') {
      const data = {
        kind: 'records' as const,
        schemaVersion: SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        emails,
        runs,
        auditEvents,
      };
      downloadBlob(new Blob([toJson(data)], { type: 'application/json' }), `emails-${date}.json`);
    } else if (format === 'csv') {
      downloadBlob(new Blob([toCsv(emails)], { type: 'text/csv;charset=utf-8' }), `emails-${date}.csv`);
    } else {
      downloadBlob(new Blob([toXlsx(emails)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `emails-${date}.xlsx`);
    }
  };

  const exportConfig = async (): Promise<void> => {
    const backup = await services.repos.config.export();
    downloadBlob(new Blob([serializeConfigBackup(backup)], { type: 'application/json' }), `config-${new Date().toISOString().slice(0, 10)}.json`);
  };

  const importFile = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    try {
      const text = await file.text();
      await importConfigFile(services.repos.config, text, policy);
      await loadAll();
      setMessage('Backup importado com sucesso.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Falha ao importar');
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader><CardTitle>{t('exportBackup')}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => exportRecords('json')}><Download className="h-4 w-4" />{t('exportJson')}</Button>
            <Button variant="outline" onClick={() => exportRecords('csv')}><Download className="h-4 w-4" />{t('exportCsv')}</Button>
            <Button variant="outline" onClick={() => exportRecords('xlsx')}><Download className="h-4 w-4" />{t('exportXlsx')}</Button>
            <Button variant="outline" onClick={() => void exportConfig()}>{t('exportConfig')}</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            JSON exporta a estrutura completa. CSV/XLSX serializam recipients e atributos como strings JSON.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('customExport')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('customExportHint')}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setSelectedColumns(available.map((column) => column.id))}>
              {t('selectAll')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelectedColumns([])}>
              {t('clearSelection')}
            </Button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {available.map((column: ExportColumn) => (
              <label key={column.id} className="flex items-center gap-2 rounded-md border p-2 text-sm">
                <input
                  type="checkbox"
                  checked={selectedColumns.includes(column.id)}
                  onChange={() => toggleColumn(column.id)}
                />
                <span className="truncate">{column.label}</span>
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => exportCustom('json')}>
              <Download className="h-4 w-4" /> {t('exportJson')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportCustom('csv')}>
              <Download className="h-4 w-4" /> {t('exportCsv')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => exportCustom('xlsx')}>
              <Download className="h-4 w-4" /> {t('exportXlsx')}
            </Button>
            <Button size="sm" variant="outline" onClick={() => void exportMysql()} title={t('mysqlHint')}>
              <Download className="h-4 w-4" /> {t('exportMysql')}
            </Button>
          </div>
          {message ? <p className="text-xs text-muted-foreground">{message}</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('mysqlEmailsTitle')}</CardTitle>
          <p className="text-xs text-muted-foreground">{t('mysqlEmailsHint')}</p>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => void exportMysqlEmails()} title={t('mysqlHint')}>
              <Download className="h-4 w-4" /> {t('mysqlEmailsExport')}
            </Button>
            <span className="text-xs text-muted-foreground">
              {t('mysqlEmailsProntos')}: {estruturaMysql.prontos} · {t('mysqlIgnorados')}: {estruturaMysql.incompletos}
            </span>
          </div>
          <div className="max-h-72 overflow-auto rounded-md border">
            <table className="w-full text-xs">
              <thead className="text-left">
                <tr className="border-b">
                  <th className="p-2 font-medium">{t('colTitulo')}</th>
                  <th className="p-2 font-medium">INEP</th>
                  <th className="p-2 font-medium">{t('colEscola')}</th>
                  <th className="p-2 font-medium">{t('colRecebido')}</th>
                  <th className="p-2 font-medium">{t('colFalha')}</th>
                  <th className="p-2 font-medium">{t('colSituacao')}</th>
                </tr>
              </thead>
              <tbody>
                {estruturaMysql.linhas.map((linha) => (
                  <tr key={linha.emailId} className="border-t align-top">
                    <td className="whitespace-nowrap p-2">{linha.titulo}</td>
                    <td className="p-2">{linha.inep ?? '—'}</td>
                    <td className="p-2">{linha.escola ?? '—'}</td>
                    <td className="whitespace-nowrap p-2">{linha.recebidoEm?.slice(0, 10) ?? '—'}</td>
                    <td className="max-w-xs truncate p-2" title={linha.escopo ?? ''}>{linha.escopo ?? '—'}</td>
                    <td className="p-2">
                      {linha.pronto ? (
                        <span className="text-green-600">{t('linhaPronto')}</span>
                      ) : (
                        <span className="text-amber-600">
                          {t('linhaIncompleto')}: {linha.faltando.join(', ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{t('mysqlEmailsRodape')}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t('importConfig')}</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept="application/json" className="text-xs" />
            <Select className="w-auto" value={policy} onChange={(e) => setPolicy(e.target.value as 'skip' | 'overwrite')}>
              <option value="skip">{t('skip')}</option>
              <option value="overwrite">{t('overwrite')}</option>
            </Select>
            <Button onClick={() => void importFile(fileRef.current?.files?.[0])}><FileUp className="h-4 w-4" />{t('importConfig')}</Button>
          </div>
          {message ? <p className="text-sm">{message}</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>{t('removeAll')}</CardTitle></CardHeader>
        <CardContent>
          <p className="mb-3 text-sm text-muted-foreground">Esta ação exclui e-mails, execuções, regras, perfis e configurações da extensão. Não altera sua caixa postal.</p>
          <Button variant="destructive" onClick={() => setConfirmDelete(true)}>{t('removeAll')}</Button>
        </CardContent>
      </Card>
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete} title={t('removeAll')}>
        <p className="text-sm">Confirma a exclusão total? Esta operação não pode ser desfeita.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmDelete(false)}>{t('cancel')}</Button>
          <Button variant="destructive" onClick={() => { void deleteAllData(); setConfirmDelete(false); }}>{t('confirm')}</Button>
        </div>
      </Dialog>
    </div>
  );
}

