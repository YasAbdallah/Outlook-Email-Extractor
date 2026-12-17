import { Card } from '@/ui/components';
import { useT } from '@/ui/store';
import type { ChamadoBanco } from '@/services/bd-api';

/**
 * Tabela do banco de dados da aba Controle FUST (Spec §5, §10, §12):
 * com a API configurada, a aba exibe APENAS os dados do MySQL (GET /chamados) —
 * decisão do responsável. Recebe os dados/erro prontos via props: a busca fica
 * na página orquestradora, que também recarrega ao fechar o modal (criar/
 * associar gravam no banco).
 */
export function BancoChamadosView({
  chamados,
  erro,
}: {
  chamados: ChamadoBanco[] | null;
  erro: string | null;
}) {
  const t = useT();
  return (
    <div className="space-y-4">
      {erro ? (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-600 dark:text-rose-300">
          {t('bdApiFalha')}: {erro}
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
              {(chamados ?? []).map((chamado) => (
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
              {chamados && chamados.length === 0 ? (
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
