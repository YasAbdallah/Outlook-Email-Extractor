/**
 * Aba "Chamados" do modal Detalhes do Registro (Spec do modal §3):
 * painel "Informações do Chamado" com os 13 campos em grade de 4 colunas;
 * a Descrição do Problema ocupa a linha completa na parte inferior.
 */
import { Calendar, Headset } from 'lucide-react';
import { useT } from '@/ui/store';
import { DetailField, SectionHeader, StatusBadge } from './campos';
import { formatarDataBr, type ChamadoDetalhes } from './modelo';

export function ChamadosTab({ chamado }: { chamado: ChamadoDetalhes | null }) {
  const t = useT();
  const calendario = <Calendar className="h-4 w-4" aria-hidden />;
  return (
    <section className="space-y-4 rounded-xl border border-border bg-background/40 p-4">
      <SectionHeader icon={<Headset className="h-5 w-5" aria-hidden />} title={t('detInfoChamado')} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DetailField label={t('detNumeroChamado')} value={chamado?.numeroChamado ?? null} />
        <DetailField label={t('inep')} value={chamado?.inep ?? null} />
        <DetailField label={t('detNomeEscola')} value={chamado?.nomeEscola ?? null} />
        <DetailField label={t('detDataVivo')} icon={calendario} value={formatarDataBr(chamado?.dataVivo)} />
        <DetailField label={t('detRat')} value={<StatusBadge kind="rat" value={chamado?.rat} />} />
        <DetailField
          label={t('status')}
          value={<StatusBadge kind="statusChamado" value={chamado?.status} />}
        />
        <DetailField
          label={t('detObservacao')}
          value={chamado?.observacao ?? null}
          wideValue
        />
        <DetailField
          label={t('detPendencia')}
          value={<StatusBadge kind="pendencia" value={chamado?.pendencia} />}
        />
        <DetailField
          label={t('detStatusVivo')}
          value={<StatusBadge kind="statusVivo" value={chamado?.statusVivo} />}
        />
        <DetailField
          label={t('detDataAcionamento')}
          icon={calendario}
          value={formatarDataBr(chamado?.dataAcionamento)}
        />
        <DetailField label={t('detParceiroResponsavel')} value={chamado?.parceiroResponsavel ?? null} />
        <DetailField label={t('detParceiroImplantacao')} value={chamado?.parceiroImplantacao ?? null} />
      </div>
      <DetailField
        label={t('detDescricaoProblema')}
        value={chamado?.descricaoProblema ?? null}
        wideValue
      />
    </section>
  );
}
