import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadBlob } from '@/export';
import { emailsToMysqlDump, estruturaExportacaoMysql } from '@/export/mysql';
import { useT, useUiStore } from '@/ui/store';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/ui/components';

/** Cartão "E-mails → MySQL (projeto_fust)": visão estruturada dos e-mails da
 * aba E-mails conforme o schema + exportação do script SQL. Extraído da
 * ExportPage (componentização) — lê os dados do store global sozinho. */
export function MysqlEmailsCard() {
  const t = useT();
  const emails = useUiStore((state) => state.emails);
  const runs = useUiStore((state) => state.runs);
  const profiles = useUiStore((state) => state.profiles);
  const [mensagem, setMensagem] = useState<string | null>(null);
  const estruturaMysql = useMemo(
    () => estruturaExportacaoMysql(emails, { runs, profiles }),
    [emails, runs, profiles],
  );

  const exportMysqlEmails = async (): Promise<void> => {
    const dump = emailsToMysqlDump(emails, { runs, profiles });
    if (dump.exportados === 0) {
      setMensagem(t('mysqlEmailsNada'));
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
    setMensagem(partes.join(' · '));
  };

  return (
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
                  <td className="whitespace-nowrap p-2">
                    {linha.recebidoEm ? linha.recebidoEm.slice(0, 10) : '—'}
                  </td>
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
        {mensagem ? <p className="text-xs text-muted-foreground">{mensagem}</p> : null}
      </CardContent>
    </Card>
  );
}
