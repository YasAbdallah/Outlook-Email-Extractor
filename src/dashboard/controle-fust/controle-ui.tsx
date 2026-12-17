import type { ReactNode } from 'react';

/**
 * Campo somente leitura padrão das seções do modal do Controle FUST:
 * rótulo + valor em caixa desabilitada (mesmo visual em formulário e resumo).
 */
export function ReadOnly({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[13px] font-medium text-muted-foreground">{label}</span>
      <div className="flex min-h-10 items-center rounded-lg border border-border/60 bg-muted/30 px-3 text-sm text-muted-foreground">
        {value}
      </div>
    </div>
  );
}
