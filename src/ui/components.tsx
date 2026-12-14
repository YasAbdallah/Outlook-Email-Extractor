import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx, type ClassValue } from 'clsx';
import { Check, Minus, X } from 'lucide-react';
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';
import type { EmailStatus } from '@/shared/types';
import type { TranslationKey } from '@/i18n';
import { useT } from '@/ui/store';

/** Chave de i18n do rótulo de cada status (usada por StatusBadge e filtros). */
export const statusLabelKeys: Record<EmailStatus, TranslationKey> = {
  pending: 'statusPending',
  processing: 'statusProcessing',
  completed: 'statusCompleted',
  error: 'statusError',
  ignored: 'statusIgnored',
};

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
        outline: 'border border-border bg-card/40 text-foreground hover:bg-secondary hover:border-primary/30',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
        ghost: 'text-foreground hover:bg-secondary',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 rounded-md px-3 text-xs',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-xl border border-border bg-card text-card-foreground shadow-sm', className)} {...props} />;
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col space-y-1 p-5', className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('text-lg font-semibold tracking-tight', className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5 pt-0', className)} {...props} />;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-10 w-full rounded-lg border border-border bg-muted/50 px-3 text-sm placeholder:text-muted-foreground/60 transition-colors hover:border-muted-foreground/30 focus:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        className,
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'flex w-full rounded-lg border border-border bg-muted/50 p-3 text-sm placeholder:text-muted-foreground/60 transition-colors focus:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        className,
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'flex h-10 w-full rounded-lg border border-border bg-muted/50 px-3 text-sm transition-colors focus:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
        className,
      )}
      {...props}
    />
  );
}

export function Label({ children, className }: { children: ReactNode; className?: string }) {
  return <label className={cn('text-[13px] font-medium text-muted-foreground', className)}>{children}</label>;
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label>{label}</Label>
      {children}
    </div>
  );
}

export function Badge({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'success' | 'warning' | 'danger' }) {  const tones = {
    default: 'border-border bg-secondary/60 text-secondary-foreground',
    success: 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    warning: 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    danger: 'border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300',
  } as const;
  return <span className={cn('inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}

/** Checkbox estilizado (funciona como botão): check no acento, suporte a indeterminado. */
export function Checkbox({ checked, indeterminate = false, onChange, ariaLabel }: {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (value: boolean) => void;
  ariaLabel: string;
}) {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={cn(
        'flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border transition-all',
        active
          ? 'border-primary bg-primary text-primary-foreground shadow-sm'
          : 'border-border bg-muted/40 hover:border-primary/60 hover:bg-secondary',
      )}
    >
      {indeterminate ? (
        <Minus className="h-3 w-3" aria-hidden />
      ) : checked ? (
        <Check className="h-3 w-3" aria-hidden />
      ) : null}
    </button>
  );
}

export function StatusBadge({ status }: { status: EmailStatus }) {
  const t = useT();
  const dots = {
    pending: 'bg-amber-500',
    processing: 'bg-sky-500',
    completed: 'bg-emerald-500',
    error: 'bg-rose-500',
    ignored: 'bg-zinc-500',
  } as const;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 text-xs font-medium">
      <span className={cn('h-1.5 w-1.5 rounded-full', dots[status])} aria-hidden />
      {t(statusLabelKeys[status])}
    </span>
  );
}

export function Switch({ checked, onCheckedChange, id, disabled }: { checked: boolean; onCheckedChange: (value: boolean) => void; id?: string; disabled?: boolean }) {
  return (
    <SwitchPrimitive.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className="relative h-6 w-10 shrink-0 rounded-full border border-border bg-muted transition-colors data-[state=checked]:border-primary/40 data-[state=checked]:bg-primary"
    >
      <SwitchPrimitive.Thumb className="block h-[18px] w-[18px] translate-x-1 rounded-full bg-background shadow transition-transform data-[state=checked]:translate-x-[18px]" />
    </SwitchPrimitive.Root>
  );
}

export function Dialog({ open, onOpenChange, title, children, trigger, wide }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  trigger?: ReactNode;
  /** Modal flutuante largo (detalhe de e-mail). */
  wide?: boolean;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      {trigger ? <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger> : null}
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-border bg-card p-6 shadow-2xl',
            wide ? 'w-[min(96vw,1080px)] max-h-[92vh] overflow-y-auto scroll-thin' : 'w-[min(92vw,480px)] max-h-[85vh] overflow-y-auto scroll-thin',
          )}
        >
          <div className="mb-4 flex items-center justify-between">
            <DialogPrimitive.Title className="truncate pr-4 text-lg font-semibold tracking-tight">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close aria-label="Fechar" className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground">
              <X className="h-4 w-4" />
            </DialogPrimitive.Close>
          </div>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/**
 * Banda de wayfinding: uma decisão por linha, com o estado/contagem à
 * direita e o marcador travado à borda (borda completa + tinte — nunca
 * barra unilateral). Controle padrão da web: button quando há onClick.
 */
export function WayBand({
  active = false,
  onClick,
  children,
  className,
  ariaLabel,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const classes = cn(
    'flex w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm transition-colors',
    active
      ? 'border-primary/50 bg-primary/10 text-primary'
      : 'border-border bg-card text-foreground',
    onClick && !active && 'hover:border-primary/40 hover:bg-secondary',
    onClick && 'cursor-pointer text-left',
    className,
  );
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-label={ariaLabel} className={classes}>
        {children}
      </button>
    );
  }
  return <div className={classes}>{children}</div>;
}

/** Contagem monumental (tabular-nums) usada nas bandas de wayfinding. */
export function WayCount({ value, className }: { value: number | string; className?: string }) {
  return (
    <span className={cn('text-xl font-semibold tabular-nums tracking-tight', className)}>
      {value}
    </span>
  );
}
