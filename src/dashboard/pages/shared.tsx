/** Helpers compartilhados entre as páginas do painel (extraídos de pages.tsx). */
import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { buildEmailTitle } from '@/export';
import { useT } from '@/ui/store';
import { Badge, Button, Label, Switch, Textarea } from '@/ui/components';
import type { EmailStatus, ExtractionProfile, ExtractionRun } from '@/shared/types';
import { createId } from '@/shared/utils/id';
import { fnv1a } from '@/shared/utils/text';
import { testProfileFields, type PatternTestResult } from '@/extraction/tester';

export const statusOptions: EmailStatus[] = ['pending', 'processing', 'completed', 'error', 'ignored'];

/** Paleta de cores para distinguir os filtros (perfis) na lista de e-mails. */

export const PROFILE_COLORS = [
  '#14b8a6', // teal (acento)
  '#f59e0b', // âmbar
  '#6366f1', // índigo
  '#ec4899', // rosa
  '#0ea5e9', // céu
  '#84cc16', // lima
  '#a855f7', // roxo
  '#f97316', // laranja
] as const;

/** Cor determinística por nome de perfil: o mesmo filtro tem sempre a mesma cor. */

/** Cor determinística por nome de perfil: o mesmo filtro tem sempre a mesma cor. */
export function profileColor(name: string): string {
  const index = parseInt(fnv1a(name), 16) % PROFILE_COLORS.length;
  return PROFILE_COLORS[index] ?? PROFILE_COLORS[0]!;
}

/** Corpo tratado exibido no modal: apenas o texto extraído pelos perfis (rótulo: valor). */

/** Corpo tratado exibido no modal: apenas o texto extraído pelos perfis (rótulo: valor). */
export function treatedBodyFromRuns(runs: ExtractionRun[]): string | null {
  const blocks = [...runs]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map((run) =>
      run.results
        .filter((field) => field.value !== null && field.value.trim() !== '')
        .map((field) => `${field.label}: ${field.value!.trim()}`)
        .join('\n'),
    )
    .filter((block) => block !== '');
  return blocks.length > 0 ? blocks.join('\n\n') : null;
}

/** Título da lista: usa o molde do perfil executado (ex.: `CHAMADO - {INC}`); sem molde, os valores extraídos. */

/** Título da lista: usa o molde do perfil executado (ex.: `CHAMADO - {INC}`); sem molde, os valores extraídos. */
export function extractedTitle(emailId: string, runs: ExtractionRun[], profiles: ExtractionProfile[]): string | null {
  return buildEmailTitle(emailId, runs, profiles);
}


export function PatternTester({ fieldsJson }: { fieldsJson: string }) {
  const t = useT();
  const [sample, setSample] = useState('');
  const [results, setResults] = useState<PatternTestResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runTest = async (): Promise<void> => {
    setError(null);
    const outcome = await testProfileFields(fieldsJson, sample);
    if (!outcome.ok) {
      setResults(null);
      setError(outcome.error);
      return;
    }
    setResults(outcome.results);
  };

  return (
    <div className="rounded-md border p-3">
      <Label>{t('sampleText')}</Label>
      <Textarea
        className="mt-1 h-24"
        value={sample}
        onChange={(event) => setSample(event.target.value)}
        placeholder="Chamado INC-12345 aberto…"
      />
      <div className="mt-2">
        <Button size="sm" onClick={() => void runTest()}>{t('testPatterns')}</Button>
      </div>
      {error ? <p className="mt-2 text-sm text-destructive">{error}</p> : null}
      {results ? (
        <div className="mt-3 space-y-1 text-sm">
          <p className="text-xs font-medium text-muted-foreground">{t('patternResults')}</p>
          {results.map((result, index) => (
            <div key={`${result.fieldKey}-${index}`} className="flex items-start justify-between gap-2 border-b py-1">
              <span className="truncate">{result.fieldLabel} <span className="text-xs text-muted-foreground">({result.method})</span></span>
              <Badge tone={result.value ? 'success' : result.error ? 'danger' : 'warning'}>
                {result.value ?? result.error ?? t('notFoundInSample')}
              </Badge>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}


export function profileTemplate(): ExtractionProfile {
  return {
    id: createId(),
    name: '',
    description: '',
    version: 1,
    fields: [{
      key: 'ticketNumber',
      label: 'Número do chamado',
      required: true,
      type: 'string',
      methods: [{ type: 'regex', pattern: '\\bINC-\\d{5}\\b', flags: 'i' }],
    }],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}


export function SettingSwitch({ label, checked, onChange, disabled }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-md border p-3 text-sm">
      <span>{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} disabled={disabled} />
    </label>
  );
}


export function SweepButton() {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  const trigger = async (): Promise<void> => {
    if (typeof chrome === 'undefined' || !chrome.runtime) {
      setMessage(t('errorGeneric'));
      return;
    }
    setRunning(true);
    try {
      const response = (await chrome.runtime.sendMessage({ type: 'SWEEP_FOLDER' })) as
        | { data?: { delivered?: number } }
        | undefined;
      setMessage(
        (response?.data?.delivered ?? 0) === 0
          ? t('sweepZeroHint')
          : `${t('sweepQueuedPrefix')} ${response?.data?.delivered ?? 0} aba(s).`,
      );
    } catch {
      setMessage(t('errorGeneric'));
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" disabled={running} onClick={() => void trigger()}>
        <RefreshCw className="h-4 w-4" /> {t('sweepNow')}
      </Button>
      {message ? <span className="text-xs text-muted-foreground">{message}</span> : null}
    </div>
  );
}


export function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}
