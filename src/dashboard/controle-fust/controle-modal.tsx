import { useState } from 'react';
import { Button, Dialog } from '@/ui/components';
import { useT } from '@/ui/store';
import type { EmailRecord } from '@/shared/types';
import { useControleFustStore } from './use-controle';
import { ChamadoForm } from './ChamadoForm';
import { ChamadoResumo } from './ChamadoResumo';

/**
 * Modal do núcleo do Controle FUST (Spec §5, §6.1, §10, §12) — composição das
 * seções extraídas:
 * - <ChamadoForm/>: identificação (e-mail somente leitura) + campos manuais do
 *   chamado, status do controle e ações Criar/Associar (sem vínculo);
 * - <ChamadoResumo/>: resumo somente leitura do chamado salvo + histórico;
 * - fechamento com alterações pendentes exige confirmação (nada se perde sem consentimento).
 * Estado e regras de negócio ficam no store `use-controle` — aqui só orquestração.
 */
export function ControleFustModal({ email, onClose }: { email: EmailRecord; onClose: () => void }) {
  const t = useT();
  const controle = useControleFustStore((state) => state.controle);
  const chamado = useControleFustStore((state) => state.chamado);
  const dirty = useControleFustStore((state) => state.dirty);
  const loading = useControleFustStore((state) => state.loading);
  const error = useControleFustStore((state) => state.error);
  const fechar = useControleFustStore((state) => state.fechar);

  const [confirmandoFechamento, setConfirmandoFechamento] = useState(false);

  const pedirFechamento = (open: boolean): void => {
    if (open) return;
    if (dirty) {
      setConfirmandoFechamento(true); // Review Focus 6: nada perdido sem consentimento
      return;
    }
    fechar();
    onClose();
  };

  const fecharAgora = (): void => {
    setConfirmandoFechamento(false);
    fechar();
    onClose();
  };

  const comChamado = chamado !== null;

  return (
    <Dialog open onOpenChange={pedirFechamento} title={email.subject ?? t('controleFust')} wide>
      {loading ? <p className="text-sm text-muted-foreground">{t('loading')}</p> : null}
      {!loading && !controle ? <p className="text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      {error ? (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      ) : null}

      {controle ? (
        <div className="space-y-4">
          <ChamadoForm email={email} />
          {comChamado ? <ChamadoResumo /> : null}
        </div>
      ) : null}

      <Dialog
        open={confirmandoFechamento}
        onOpenChange={(open) => !open && setConfirmandoFechamento(false)}
        title={t('alteracoesPendentes')}
      >
        <p className="text-sm text-muted-foreground">{t('alteracoesPendentesMsg')}</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmandoFechamento(false)}>{t('continuarEditando')}</Button>
          <Button variant="destructive" onClick={fecharAgora}>{t('descartar')}</Button>
        </div>
      </Dialog>
    </Dialog>
  );
}
