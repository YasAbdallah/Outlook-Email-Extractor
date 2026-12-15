import type { TranslationKey } from '@/i18n';
import { CONTROLE_FUST_STATUSES, type ControleFustStatus } from '@/controle-fust/types';

/** Chave de i18n do rótulo de cada status do controle (Spec §8 — lista proposta não definitiva). */
export const statusControleLabelKeys: Record<ControleFustStatus, TranslationKey> = {
  'PENDENTE PREENCHIMENTO': 'statusControlePendente',
  'EM ANDAMENTO': 'statusControleEmAndamento',
  CONCLUIDO: 'statusControleConcluido',
  CANCELADO: 'statusControleCancelado',
};

/** Tom do Badge por status (sem novo primitivo — reutiliza Badge de @/ui/components). */
export const statusControleTone: Record<ControleFustStatus, 'default' | 'success' | 'warning' | 'danger'> = {
  'PENDENTE PREENCHIMENTO': 'warning',
  'EM ANDAMENTO': 'default',
  CONCLUIDO: 'success',
  CANCELADO: 'danger',
};

export function isControleFustStatus(value: string): value is ControleFustStatus {
  return (CONTROLE_FUST_STATUSES as readonly string[]).includes(value);
}
