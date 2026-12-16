import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  Field,
  Input,
  Select,
  Textarea,
} from '@/ui/components';
import { useT, useUiStore } from '@/ui/store';
import type { ControleFustStatus } from '@/controle-fust/types';
import type { EmailRecord } from '@/shared/types';
import { statusControleLabelKeys } from './controle-status';
import { tituloDoEmail } from './campos';
import { useControleFustStore } from './use-controle';

/**
 * Modal do núcleo do Controle FUST (Spec §5, §6.1, §10, §12):
 * - Identificação: e-mail original é SOMENTE LEITURA (Título, Recebido em);
 *   os campos do chamado são manuais (ESCOPO pré-preenchido da falha extraída);
 * - Status do controle: Select sempre editável, salvo direto no use-case;
 * - Chamado: sem vínculo → Criar/Associar; duplicado → "chamado já existe — associar?";
 *   com vínculo → resumo somente leitura + histórico de status;
 * - fechamento com alterações pendentes exige confirmação (nada se perde sem consentimento).
 */

function ReadOnly({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <div className="flex min-h-10 items-center rounded-lg border border-border/60 bg-muted/30 px-3 text-sm text-muted-foreground">
        {value}
      </div>
    </div>
  );
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}

export function ControleFustModal({ email, onClose }: { email: EmailRecord; onClose: () => void }) {
  const t = useT();
  const controle = useControleFustStore((state) => state.controle);
  const chamado = useControleFustStore((state) => state.chamado);
  const historico = useControleFustStore((state) => state.historico);
const runs = useUiStore((state) => state.runs);
const profiles = useUiStore((state) => state.profiles);
  const draft = useControleFustStore((state) => state.draft);
  const dirty = useControleFustStore((state) => state.dirty);
  const loading = useControleFustStore((state) => state.loading);
  const saving = useControleFustStore((state) => state.saving);
  const duplicateNumero = useControleFustStore((state) => state.duplicateNumero);
  const error = useControleFustStore((state) => state.error);
  const inepError = useControleFustStore((state) => state.inepError);
  const fechar = useControleFustStore((state) => state.fechar);
  const setDraft = useControleFustStore((state) => state.setDraft);
  const salvarStatus = useControleFustStore((state) => state.salvarStatus);
  const criarChamado = useControleFustStore((state) => state.criarChamado);
  const associarDuplicado = useControleFustStore((state) => state.associarDuplicado);
  const associarExistente = useControleFustStore((state) => state.associarExistente);
  const cancelarDuplicado = useControleFustStore((state) => state.cancelarDuplicado);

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
          {/* Identificação — extraído (somente leitura) vs manual (editável) */}
          <Card>
            <CardHeader>
              <CardTitle>{t('identificacao')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <ReadOnly label={t('titulo')} value={tituloDoEmail(email, runs, profiles) || '—'} />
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

          {/* Chamado */}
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

              {!comChamado ? (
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
              ) : (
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
              )}
            </CardContent>
          </Card>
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
