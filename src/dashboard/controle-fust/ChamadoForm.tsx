import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
} from '@/ui/components';
import { useT } from '@/ui/store';
import type { ControleFustStatus } from '@/controle-fust/types';
import type { EmailRecord } from '@/shared/types';
import { statusControleLabelKeys } from './controle-status';
import { tituloControle } from './campos';
import { useControleFustStore } from './use-controle';
import { ReadOnly } from './controle-ui';
import { formatDate } from '../pages/shared';

/**
 * Seções de edição do modal do Controle FUST (Spec §5, §6.1, §10, §12):
 * - Identificação: e-mail original é SOMENTE LEITURA (Título, Recebido em);
 *   os campos do chamado são manuais (ESCOPO pré-preenchido da falha extraída);
 * - Status do controle: Select sempre editável, salvo direto no use-case (Spec §2.5);
 * - Chamado sem vínculo: aviso "chamado já existe — associar?" + ações Criar/Associar.
 * Estado e regras de negócio ficam no store (`use-controle`) e em `campos` — aqui só UI.
 */
export function ChamadoForm({ email }: { email: EmailRecord }) {
  const t = useT();
  const controle = useControleFustStore((state) => state.controle);
  const chamado = useControleFustStore((state) => state.chamado);
  const draft = useControleFustStore((state) => state.draft);
  const saving = useControleFustStore((state) => state.saving);
  const duplicateNumero = useControleFustStore((state) => state.duplicateNumero);
  const inepError = useControleFustStore((state) => state.inepError);
  const setDraft = useControleFustStore((state) => state.setDraft);
  const salvarStatus = useControleFustStore((state) => state.salvarStatus);
  const criarChamado = useControleFustStore((state) => state.criarChamado);
  const associarDuplicado = useControleFustStore((state) => state.associarDuplicado);
  const associarExistente = useControleFustStore((state) => state.associarExistente);
  const cancelarDuplicado = useControleFustStore((state) => state.cancelarDuplicado);

  // Só renderiza com controle carregado (a página só exibe o formulário nesse caso).
  if (!controle) return null;

  // Todo caminho do store que define `chamado` limpa `duplicateNumero` — banner só
  // existe no modo sem chamado, por isso o card "Chamado" inteiro fica aqui.
  const comChamado = chamado !== null;

  return (
    <>
      {/* Identificação — extraído (somente leitura) vs manual (editável) */}
      <Card>
        <CardHeader>
          <CardTitle>{t('identificacao')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <ReadOnly label={t('titulo')} value={tituloControle(email) || '—'} />
            <ReadOnly label={t('receivedAt')} value={formatDate(email.receivedAt ?? email.sentAt)} />
          </div>
          {!comChamado ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('numeroChamadoVivo')}>
                <Input
                  value={draft.numeroChamadoVivo}
                  maxLength={64}
                  onChange={(event) => setDraft({ numeroChamadoVivo: event.target.value })}
                />
              </Field>
              <Field label={t('inep')}>
                <Input
                  value={draft.inep}
                  maxLength={8}
                  inputMode="text"
                  placeholder="00012345"
                  aria-invalid={inepError || undefined}
                  onChange={(event) => setDraft({ inep: event.target.value })}
                />
                {/* Spec §6.1: INEP é TEXTO de 8 caracteres — zeros à esquerda são significativos. */}
                <p className="text-xs text-muted-foreground">{t('inepHint')}</p>
                {inepError ? (
                  <p className="text-xs text-rose-600 dark:text-rose-300" role="alert">
                    {t('inepError')}
                  </p>
                ) : null}
              </Field>
              {draft.inep.trim() ? (
                <>
                  <Field label={t('escola')}>
                    <Input value={draft.escola} onChange={(event) => setDraft({ escola: event.target.value })} />
                  </Field>
                  <Field label={t('uf')}>
                    <Input value={draft.uf} maxLength={2} onChange={(event) => setDraft({ uf: event.target.value })} />
                  </Field>
                  <Field label={t('municipio')}>
                    <Input value={draft.municipio} onChange={(event) => setDraft({ municipio: event.target.value })} />
                  </Field>
                  <Field label={t('dataVivo')}>
                    <Input type="date" value={draft.dataVivo} onChange={(event) => setDraft({ dataVivo: event.target.value })} />
                  </Field>
                </>
              ) : null}
              <Field label={t('escopo')} className="sm:col-span-2">
                <Textarea
                  rows={3}
                  value={draft.escopo}
                  placeholder={t('escopoHint')}
                  onChange={(event) => setDraft({ escopo: event.target.value })}
                />
              </Field>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Status do controle — manual, sempre editável (Spec §2.5) */}
      <Card>
        <CardHeader>
          <CardTitle>{t('statusControle')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-3">
          <Field label={t('statusControle')} className="min-w-56">
            <Select
              value={controle.statusCodigo}
              disabled={saving}
              onChange={(event) => void salvarStatus(event.target.value as ControleFustStatus)}
            >
              {Object.keys(statusControleLabelKeys).map((status) => (
                <option key={status} value={status}>{t(statusControleLabelKeys[status as ControleFustStatus])}</option>
              ))}
            </Select>
          </Field>
          <p className="text-xs text-muted-foreground">{t('statusIgualSemEvento')}</p>
        </CardContent>
      </Card>

      {!comChamado ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('chamado')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {duplicateNumero ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
                <span>{t('chamadoJaExiste')} ({duplicateNumero})</span>
                <span className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={cancelarDuplicado}>{t('cancel')}</Button>
                  <Button size="sm" disabled={saving} onClick={() => void associarDuplicado()}>{t('associarChamado')}</Button>
                </span>
              </div>
            ) : null}
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={saving || !draft.numeroChamadoVivo.trim()} onClick={() => void criarChamado()}>
                {t('criarChamado')}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={saving || !draft.numeroChamadoVivo.trim()}
                onClick={() => void associarExistente()}
              >
                {t('associarChamado')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </>
  );
}
