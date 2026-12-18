/**
 * Modal "Detalhes do Registro" (Spec do modal — docs/formulario_controle/modal.md):
 * consulta somente leitura de um chamado do Controle FUST e do respectivo PAC.
 * - Cabeçalho fixo: ícone de documento + título + fechar (X);
 * - Abas "Chamados" (padrão) e "PAC" — alternam o conteúdo sem recriar o modal;
 * - Conteúdo com rolagem vertical; rodapé fixo com Cancelar e Fechar;
 * - Dados dinâmicos via props (`chamado` / `pac`); nada é salvo ou alterado;
 * - Cores/tokens e componentes (Button, Badge) já existentes no projeto.
 */
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Check, FileText, Headset, Package, X } from 'lucide-react';
import { Button, cn } from '@/ui/components';
import { useT } from '@/ui/store';
import { ChamadosTab } from './ChamadosTab';
import { PACTab } from './PACTab';
import type { ChamadoDetalhes, PacDetalhes } from './modelo';

type Aba = 'chamados' | 'pac';

const TAB_CHAMADOS = 'detalhes-registro-tab-chamados';
const TAB_PAC = 'detalhes-registro-tab-pac';
const PANEL_CHAMADOS = 'detalhes-registro-panel-chamados';
const PANEL_PAC = 'detalhes-registro-panel-pac';

export interface DetalhesRegistroModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chamado: ChamadoDetalhes | null;
  pac?: PacDetalhes | null;
}

export function DetalhesRegistroModal({ open, onOpenChange, chamado, pac = null }: DetalhesRegistroModalProps) {
  const t = useT();
  const [aba, setAba] = useState<Aba>('chamados');
  const tabChamados = useRef<HTMLButtonElement>(null);
  const tabPac = useRef<HTMLButtonElement>(null);

  // Reabrir sempre na aba Chamados (padrão do Spec §2).
  useEffect(() => {
    if (!open) setAba('chamados');
  }, [open]);

  const mudarAbertura = (proximo: boolean): void => {
    if (!proximo) setAba('chamados');
    onOpenChange(proximo);
  };

  const irPara = (proxima: Aba): void => {
    setAba(proxima);
    (proxima === 'chamados' ? tabChamados : tabPac).current?.focus();
  };

  const onTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      irPara(aba === 'chamados' ? 'pac' : 'chamados');
    } else if (event.key === 'Home') {
      event.preventDefault();
      irPara('chamados');
    } else if (event.key === 'End') {
      event.preventDefault();
      irPara('pac');
    }
  };

  const classeAba = (ativa: boolean): string =>
    cn(
      'inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
      ativa
        ? 'border-primary/40 bg-primary/10 text-primary'
        : 'border-border bg-secondary/60 text-muted-foreground hover:text-foreground',
    );

  return (
    <DialogPrimitive.Root open={open} onOpenChange={mudarAbertura}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          // Spec §7: largura ampla (90–96% da viewport), altura limitada, cabeçalho/rodapé fixos e conteúdo com rolagem.
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[min(95vw,1360px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-6 py-4">
            <div className="flex min-w-0 items-center gap-2">
              <FileText className="h-5 w-5 shrink-0 text-primary" aria-hidden />
              <DialogPrimitive.Title className="truncate text-lg font-bold tracking-tight">
                {t('detalhesRegistro')}
              </DialogPrimitive.Title>
            </div>
            <DialogPrimitive.Close
              aria-label={t('detFechar')}
              className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden />
            </DialogPrimitive.Close>
          </div>

          <div
            role="tablist"
            aria-label={t('detalhesRegistro')}
            className="flex shrink-0 gap-2 border-b border-border bg-background/40 px-6 py-3"
            onKeyDown={onTabListKeyDown}
          >
            <button
              ref={tabChamados}
              type="button"
              role="tab"
              id={TAB_CHAMADOS}
              aria-selected={aba === 'chamados'}
              aria-controls={PANEL_CHAMADOS}
              tabIndex={aba === 'chamados' ? 0 : -1}
              className={classeAba(aba === 'chamados')}
              onClick={() => setAba('chamados')}
            >
              <Headset className="h-4 w-4" aria-hidden />
              {t('detAbaChamados')}
            </button>
            <button
              ref={tabPac}
              type="button"
              role="tab"
              id={TAB_PAC}
              aria-selected={aba === 'pac'}
              aria-controls={PANEL_PAC}
              tabIndex={aba === 'pac' ? 0 : -1}
              className={classeAba(aba === 'pac')}
              onClick={() => setAba('pac')}
            >
              <Package className="h-4 w-4" aria-hidden />
              {t('detAbaPac')}
            </button>
          </div>

          <div className="scroll-thin flex-1 overflow-y-auto px-6 py-5">
            {aba === 'chamados' ? (
              <div
                key="chamados"
                id={PANEL_CHAMADOS}
                role="tabpanel"
                aria-labelledby={TAB_CHAMADOS}
                tabIndex={0}
                className="det-tab-enter"
              >
                <ChamadosTab chamado={chamado} />
              </div>
            ) : (
              <div
                key="pac"
                id={PANEL_PAC}
                role="tabpanel"
                aria-labelledby={TAB_PAC}
                tabIndex={0}
                className="det-tab-enter"
              >
                <PACTab pac={pac} />
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border px-6 py-4">
            <Button type="button" variant="outline" onClick={() => mudarAbertura(false)}>
              <X className="h-4 w-4" aria-hidden />
              {t('cancel')}
            </Button>
            <Button type="button" onClick={() => mudarAbertura(false)}>
              <Check className="h-4 w-4" aria-hidden />
              {t('detFechar')}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
