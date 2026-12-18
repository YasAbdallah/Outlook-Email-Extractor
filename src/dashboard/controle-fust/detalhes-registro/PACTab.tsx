/**
 * Aba "PAC" do modal Detalhes do Registro (Spec do modal §4):
 * painel "Informações do PAC" com os 23 campos na ordem do documento,
 * em grade de 5 colunas; endereços com largura ampliada.
 */
import { Calendar, Package } from 'lucide-react';
import { useT } from '@/ui/store';
import { DetailField, SectionHeader, StatusBadge } from './campos';
import { formatarCep, formatarCnpj, formatarCpf, formatarDataBr, type PacDetalhes } from './modelo';

export function PACTab({ pac }: { pac: PacDetalhes | null }) {
  const t = useT();
  const calendario = <Calendar className="h-4 w-4" aria-hidden />;
  return (
    <section className="space-y-4 rounded-xl border border-border bg-background/40 p-4">
      <SectionHeader icon={<Package className="h-5 w-5" aria-hidden />} title={t('detInfoPac')} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {/* Grupo 1 — Equipamento e defeito */}
        <DetailField label={t('detEquipamentoDefeito')} value={pac?.equipamentoDefeito ?? null} />
        <DetailField label={t('detModeloEquipamento')} value={pac?.modeloEquipamento ?? null} />
        <DetailField label={t('detDescricaoDefeito')} value={pac?.defeito ?? null} wideValue />
        <DetailField label={t('detNumeroSerie')} value={pac?.numeroSerie ?? null} />
        <DetailField
          label={t('detStatusCodigo')}
          value={<StatusBadge kind="statusPac" value={pac?.statusCodigo} />}
        />

        {/* Grupo 2 — Informações e controle do PAC */}
        <DetailField label={t('detObservacao')} value={pac?.observacao ?? null} wideValue />
        <DetailField
          label={t('detDataAberturaPac')}
          icon={calendario}
          value={formatarDataBr(pac?.dataAberturaPac)}
        />
        <DetailField
          label={t('detDataEnvioCodigoPostagem')}
          icon={calendario}
          value={formatarDataBr(pac?.dataEnvioCodigoAutorizacao)}
        />
        <DetailField label={t('detNomeSolicitante')} value={pac?.solicitante ?? null} />
        <DetailField label={t('detCodigoAdm')} value={pac?.codigoAdm ?? null} />

        {/* Grupo 3 — Código e prazo de postagem */}
        <DetailField label={t('detCodigoPostagem')} value={pac?.codigoPostagem ?? null} />
        <DetailField
          label={t('detPrazoPostagem')}
          icon={calendario}
          value={formatarDataBr(pac?.prazoPostagem)}
        />
        <DetailField
          label={t('detDataValidadePostagem')}
          icon={calendario}
          value={formatarDataBr(pac?.dataValidadePostagem)}
        />
        <DetailField
          label={t('detDataPostagemParceiro')}
          icon={calendario}
          value={formatarDataBr(pac?.dataPostagemParceiro)}
        />

        {/* Grupo 4 — Remetente */}
        <DetailField label={t('detNomeRemetente')} value={pac?.remetenteNome ?? null} />
        <DetailField label={t('detCpfRemetente')} value={formatarCpf(pac?.remetenteCpf)} />
        {/* RG preserva a formatação original. */}
        <DetailField label={t('detRgRemetente')} value={pac?.remetenteRg ?? null} />
        <DetailField label={t('detCnpjRemetente')} value={formatarCnpj(pac?.remetenteCnpj)} />
        <DetailField
          label={t('detEnderecoRemetente')}
          value={pac?.remetenteEndereco ?? null}
          className="sm:col-span-2 xl:col-span-2"
          wideValue
        />
        <DetailField label={t('detCepRemetente')} value={formatarCep(pac?.remetenteCep)} />

        {/* Grupo 5 — Destinatário */}
        <DetailField label={t('detNomeDestinatario')} value={pac?.destinatarioNome ?? null} />
        <DetailField
          label={t('detEnderecoDestinatario')}
          value={pac?.destinatarioEndereco ?? null}
          className="sm:col-span-2 xl:col-span-2"
          wideValue
        />
        <DetailField label={t('detCepDestinatario')} value={formatarCep(pac?.destinatarioCep)} />
      </div>
    </section>
  );
}
