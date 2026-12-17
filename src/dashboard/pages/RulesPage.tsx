import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { effectiveProfileIds } from '@/core/rules/matcher';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Checkbox, Field, Input, Select, Switch } from '@/ui/components';
import type { MonitoringRule } from '@/shared/types';
import { createId } from '@/shared/utils/id';

export function RulesPage() {
  const t = useT();
  const rules = useUiStore((state) => state.rules);
  const profiles = useUiStore((state) => state.profiles);
  const saveRule = useUiStore((state) => state.saveRule);
  const deleteRule = useUiStore((state) => state.deleteRule);
  const [editing, setEditing] = useState<MonitoringRule | null>(null);

  const blank = (): MonitoringRule => ({
    id: createId(),
    name: '',
    matchType: 'domain',
    matchValue: '',
    enabled: true,
    processingMode: 'confirmation',
    historyMode: 'futureOnly',
    folderKeys: [],
    profileId: null,
    profileIds: [],
    priority: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  const toggleProfile = (rule: MonitoringRule, id: string, checked: boolean): MonitoringRule => {
    const current = rule.profileIds ?? [];
    const next = checked ? [...current, id] : current.filter((item) => item !== id);
    return { ...rule, profileIds: next, profileId: next[0] ?? null };
  };

  /** Rascunho do campo "adicionar pasta" — limpa ao abrir/editar outra regra. */
  const [folderDraft, setFolderDraft] = useState('');
  useEffect(() => setFolderDraft(''), [editing?.id]);

  const addFolder = (): void => {
    if (!editing) return;
    const value = folderDraft.trim();
    if (!value || editing.folderKeys.includes(value)) {
      setFolderDraft('');
      return;
    }
    setEditing({ ...editing, folderKeys: [...editing.folderKeys, value] });
    setFolderDraft('');
  };

  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing(blank())}><Plus className="h-4 w-4" />{t('create')}</Button>
      {editing ? (
        <Card>
          <CardHeader><CardTitle>{t('edit')} / {t('create')}</CardTitle></CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Field label={t('name')}><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
            <Field label={t('matchType')}>
              <Select value={editing.matchType} onChange={(e) => setEditing({ ...editing, matchType: e.target.value as MonitoringRule['matchType'] })}>
                <option value="email">{t('exactAddress')}</option>
                <option value="domain">{t('domain')}</option>
              </Select>
            </Field>
            <Field label={t('matchValue')}><Input value={editing.matchValue} onChange={(e) => setEditing({ ...editing, matchValue: e.target.value })} /></Field>
            <Field label={`${t('profile')} (${t('profiles')})`}>
              <div className="max-h-44 space-y-1 overflow-auto rounded-md border border-border bg-background p-2">
                {profiles.map((profile) => {
                  const checked = (editing.profileIds ?? []).includes(profile.id) || (!editing.profileIds?.length && editing.profileId === profile.id);
                  return (
                    <label key={profile.id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox checked={checked} onChange={(value) => setEditing(toggleProfile(editing, profile.id, value))} ariaLabel={profile.name} />
                      {profile.name}
                    </label>
                  );
                })}
                {profiles.length === 0 ? <span className="text-xs text-muted-foreground">{t('noRecords')}</span> : null}
              </div>
              <p className="text-xs text-muted-foreground">{t('profilesHint')}</p>
            </Field>
            <Field label={t('processingMode')}>
              <Select value={editing.processingMode} onChange={(e) => setEditing({ ...editing, processingMode: e.target.value as MonitoringRule['processingMode'] })}>
                <option value="automatic">{t('automatic')}</option>
                <option value="confirmation">{t('confirmation')}</option>
              </Select>
            </Field>
            <Field label={t('historyMode')}>
              <Select value={editing.historyMode} onChange={(e) => setEditing({ ...editing, historyMode: e.target.value as MonitoringRule['historyMode'] })}>
                <option value="futureOnly">{t('futureOnly')}</option>
                <option value="accessibleHistory">{t('accessibleHistory')}</option>
              </Select>
            </Field>
            <Field label={t('folders')}>
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Input
                    value={folderDraft}
                    onChange={(e) => setFolderDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addFolder();
                      }
                    }}
                    placeholder={t('folderPlaceholder')}
                  />
                  <Button type="button" onClick={addFolder}>{t('addFolder')}</Button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {editing.folderKeys.map((folder) => (
                    <span
                      key={folder}
                      className="flex items-center gap-1 rounded-full border border-border bg-muted/40 py-0.5 pl-2.5 pr-1 text-xs"
                    >
                      {folder}
                      <button
                        type="button"
                        aria-label={`${t('remove')} ${folder}`}
                        onClick={() => setEditing({ ...editing, folderKeys: editing.folderKeys.filter((item) => item !== folder) })}
                        className="rounded-full px-1 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t('foldersHint')}</p>
              </div>
            </Field>
            <Field label={t('priority')}>
              <Input type="number" value={editing.priority ?? ''} onChange={(e) => setEditing({ ...editing, priority: e.target.value === '' ? null : Number(e.target.value) })} />
            </Field>
            <label className="flex items-center gap-2 text-sm">
              <Switch checked={editing.enabled} onCheckedChange={(enabled) => setEditing({ ...editing, enabled })} /> {t('enabled')}
            </label>
            <div className="flex items-end gap-2 sm:col-span-2">
              <Button onClick={() => { if (editing.name && editing.matchValue) { void saveRule({ ...editing, updatedAt: new Date().toISOString() }); setEditing(null); } }}>
                {t('save')}
              </Button>
              <Button variant="outline" onClick={() => setEditing(null)}>{t('cancel')}</Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {rules.map((rule) => (
          <Card key={rule.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{rule.name}</CardTitle>
              <Badge tone={rule.enabled ? 'success' : 'default'}>{rule.enabled ? t('enabled') : t('ignore')}</Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">{rule.matchType}: {rule.matchValue}</p>
              <p>{t('processingMode')}: {rule.processingMode} · {t('historyMode')}: {rule.historyMode}</p>
              <p>{t('folders')}: {rule.folderKeys.length ? rule.folderKeys.join(', ') : t('all')}</p>
              <p>
                {t('profiles')}:{' '}
                {effectiveProfileIds(rule).length
                  ? effectiveProfileIds(rule)
                      .map((id) => profiles.find((profile) => profile.id === id)?.name ?? id)
                      .join(', ')
                  : <span className="text-muted-foreground">{t('none')}</span>}
              </p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => setEditing({ ...rule })}>{t('edit')}</Button>
                <Button size="sm" variant="outline" onClick={() => setEditing({ ...rule, id: createId(), name: `${rule.name} (cópia)`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })}>
                  {t('duplicate')}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void deleteRule(rule.id)}><Trash2 className="h-4 w-4" />{t('remove')}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {rules.length === 0 ? <p className="text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </div>
    </div>
  );
}

