/**
 * Peças reutilizáveis do modal "Detalhes do Registro":
 * SectionHeader (título da seção com ícone), DetailField (rótulo + valor
 * somente leitura, com "—" para ausente) e StatusBadge (badge de status
 * usando as variantes de cor já existentes no projeto).
 */
import type { ReactNode } from 'react';
import { Badge, cn } from '@/ui/components';

/** Valor exibido quando o campo não tem informação (preserva o original quando há). */
export const VALOR_AUSENTE = '—';

export function SectionHeader({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="shrink-0 text-primary" aria-hidden>
        {icon}
      </span>
      <h3 className="text-base font-semibold tracking-tight">{title}</h3>
    </div>
  );
}

/** Campo somente leitura: rótulo em negrito semibold + valor regular. */
export function DetailField({
  label,
  value,
  icon,
  className,
  wideValue = false,
}: {
  label: string;
  value: ReactNode;
  /** Ícone à esquerda do valor (ex.: calendário nos campos de data). */
  icon?: ReactNode;
  className?: string;
  /** Preserva quebras de linha e quebra palavras longas (textos extensos). */
  wideValue?: boolean;
}) {
  const ausente = value === null || value === undefined || value === '';
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <span className="text-[13px] font-semibold text-muted-foreground">{label}</span>
      <div
        className={cn(
          'flex min-h-10 min-w-0 items-center gap-2 rounded-lg border border-border bg-muted/50 px-3 py-2 text-sm font-normal text-foreground',
          ausente && 'text-muted-foreground',
        )}
      >
        {icon ? (
          <span className="shrink-0 text-muted-foreground" aria-hidden>
            {icon}
          </span>
        ) : null}
        <span className={cn('min-w-0 break-words', wideValue && 'whitespace-pre-wrap')}>
          {ausente ? VALOR_AUSENTE : value}
        </span>
      </div>
    </div>
  );
}

type BadgeTone = 'default' | 'success' | 'warning' | 'danger';

export type StatusBadgeKind = 'rat' | 'statusChamado' | 'pendencia' | 'statusVivo' | 'statusPac';

/** Tons reaproveitados do componente Badge (sem criar cores novas). */
function tomDoBadge(kind: StatusBadgeKind, valor: string): BadgeTone {
  const chave = valor.trim().toUpperCase();
  if (kind === 'rat') {
    if (chave === 'SIM') return 'success';
    if (chave === 'NÃO' || chave === 'NAO') return 'danger';
    if (chave === 'NOC') return 'warning';
    return 'default';
  }
  if (kind === 'statusChamado') {
    switch (chave) {
      case 'CONCLUIDO':
      case 'NORMALIZADO':
        return 'success';
      case 'PENDENTE AGENDAMENTO':
        return 'warning';
      case 'IMPRODUTIVA CLIENTE':
      case 'IMPRODUTIVA EQUIPAMENTO':
        return 'danger';
      default:
        return 'default';
    }
  }
  if (kind === 'statusPac') {
    switch (chave) {
      case 'POSTADO':
        return 'success';
      case 'PENDENTE CODIGO':
      case 'PENDENTE INFORMACAO':
      case 'PENDENTE POSTAGEM':
      case 'RMA':
      case 'RMA/ESTOQUE':
        return 'warning';
      case 'CANCELADO':
      case 'PERDIDO':
      case 'VENCIDO':
        return 'danger';
      default:
        return 'default';
    }
  }
  return 'default';
}

/** Badge de status do modal (RAT, status do chamado, pendência, status vivo, status PAC). */
export function StatusBadge({
  kind,
  value,
}: {
  kind: StatusBadgeKind;
  value: string | null | undefined;
}) {
  const texto = value?.trim();
  if (!texto) return <span className="text-muted-foreground">{VALOR_AUSENTE}</span>;
  return <Badge tone={tomDoBadge(kind, texto)}>{texto}</Badge>;
}
