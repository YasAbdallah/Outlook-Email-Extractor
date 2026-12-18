import { useState } from 'react';
import { FileText } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/ui/components';
import { useT } from '@/ui/store';
import { useControleFustStore } from './use-controle';
import { ReadOnly } from './controle-ui';
import { DetalhesRegistroModal } from './detalhes-registro/DetalhesRegistroModal';
import { detalhesDoChamadoLocal } from './detalhes-registro/modelo';
import { formatDate } from '../pages/shared';

/**
 * Resumo somente leitura do chamado VIVO vinculado ao controle (Spec §5, §6.1):
 * número, status, dados da escola, ESCOPO e histórico de status. O card "Chamado"
 * só existe neste modo quando há vínculo — sem vínculo, o ChamadoForm exibe as
 * ações de criação/associação.
 */
export function ChamadoResumo() {
  const t = useT();
  const chamado = useControleFustStore((state) => state.chamado);
  const historico = useControleFustStore((state) => state.historico);
  const [detalhesAbertos, setDetalhesAbertos] = useState(false);

  // Só renderiza com chamado vinculado (a página só exibe o resumo nesse caso).
  if (!chamado) return null;
  const detalhes = detalhesDoChamadoLocal(chamado);

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{t('chamado')}</CardTitle>
        <Button size="sm" variant="outline" onClick={() => setDetalhesAbertos(true)}>
          <FileText className="h-4 w-4" aria-hidden />
          {t('detalhesRegistro')}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="default">{t('chamadoVinculado')}</Badge>
            <span className="font-medium">{chamado.numeroChamadoVivo}</span>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ReadOnly label={t('numeroChamadoVivo')} value={chamado.numeroChamadoVivo} />
            <ReadOnly label={t('status')} value={chamado.statusCodigo} />
            <ReadOnly label={t('inep')} value={chamado.inep ?? '—'} />
            <ReadOnly label={t('escola')} value={chamado.escola ?? '—'} />
            <ReadOnly label={t('uf')} value={chamado.uf ?? '—'} />
            <ReadOnly label={t('municipio')} value={chamado.municipio ?? '—'} />
            <ReadOnly label={t('dataVivo')} value={chamado.dataVivo ? formatDate(chamado.dataVivo) : '—'} />
          </div>
          <ReadOnly label={t('escopo')} value={chamado.escopo ?? '—'} />
          <div>
            <p className="mb-2 text-[13px] font-medium text-muted-foreground">{t('historicoStatus')}</p>
            {historico.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t('noRecords')}</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {historico.map((evento) => (
                  <li key={evento.id} className="flex flex-wrap items-center gap-2">
                    <Badge tone="default">{evento.statusNovo}</Badge>
                    <span className="text-muted-foreground">{formatDate(evento.createdAt)}</span>
                    {evento.observacao ? <span className="text-muted-foreground">· {evento.observacao}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </CardContent>
      {detalhesAbertos ? (
        <DetalhesRegistroModal
          open
          onOpenChange={(open) => {
            if (!open) setDetalhesAbertos(false);
          }}
          chamado={detalhes.chamado}
          pac={detalhes.pac}
        />
      ) : null}
    </Card>
  );
}
