import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Field, Input, Textarea } from '@/ui/components';
import { ExtractionProfileSchema } from '@/shared/schemas';
import type { ExtractionProfile } from '@/shared/types';
import { createId } from '@/shared/utils/id';
import { validatePattern } from '@/extraction/regex/extractor';
import { PatternTester, profileTemplate } from './shared';

export function ProfilesPage() {
  const t = useT();
  const profiles = useUiStore((state) => state.profiles);
  const saveProfile = useUiStore((state) => state.saveProfile);
  const deleteProfile = useUiStore((state) => state.deleteProfile);
  const [editing, setEditing] = useState<ExtractionProfile | null>(null);
  const [fieldsJson, setFieldsJson] = useState('[]');
  const [jsonError, setJsonError] = useState<string | null>(null);

  const startEdit = (profile: ExtractionProfile): void => {
    setEditing({ ...profile, fields: [...profile.fields] });
    setFieldsJson(JSON.stringify(profile.fields, null, 2));
    setJsonError(null);
  };

  const commit = (): void => {
    if (!editing) return;
    if (editing.subjectPattern && editing.subjectPattern.trim() !== '') {
      const validation = validatePattern(editing.subjectPattern, 'i');
      if (!validation.valid) {
        setJsonError(validation.error ?? 'Padrão de título inválido');
        return;
      }
    }
    let value: unknown;
    try {
      value = JSON.parse(fieldsJson) as unknown;
    } catch {
      setJsonError('JSON inválido');
      return;
    }
    const parsed = ExtractionProfileSchema.safeParse({ ...editing, fields: value, updatedAt: new Date().toISOString() });
    if (!parsed.success) {
      setJsonError(parsed.error.issues[0]?.message ?? 'Perfil inválido');
      return;
    }
    void saveProfile(parsed.data);
    setEditing(null);
    setJsonError(null);
  };

  return (
    <div className="space-y-4">
      <Button onClick={() => { const profile = profileTemplate(); startEdit(profile); }}><Plus className="h-4 w-4" />{t('create')}</Button>
      {editing ? (
        <Card>
          <CardHeader><CardTitle>{t('edit')} / {t('create')}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label={t('name')}><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></Field>
              <Field label={t('description')}><Input value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
              <Field label={t('version')}>
                <Input type="number" min={1} value={editing.version} onChange={(e) => setEditing({ ...editing, version: Number(e.target.value) })} />
              </Field>
            </div>
            <Field label={t('subjectPattern')}>
              <Input
                value={editing.subjectPattern ?? ''}
                onChange={(e) => setEditing({ ...editing, subjectPattern: e.target.value || undefined })}
                placeholder="^MANUTENÇÃO - SPREAD"
              />
              <p className="text-xs text-muted-foreground">{t('subjectPatternHint')}</p>
            </Field>
            <Field label={t('titleTemplate')}>
              <Input
                value={editing.titleTemplate ?? ''}
                onChange={(e) => setEditing({ ...editing, titleTemplate: e.target.value || undefined })}
                placeholder="CHAMADO - {ticketNumber}"
              />
              <p className="text-xs text-muted-foreground">{t('titleTemplateHint')}</p>
            </Field>
            <Field label={`${t('fields')} (JSON)`}>
              <Textarea className="scroll-thin h-64 font-mono text-xs" value={fieldsJson} onChange={(e) => { setFieldsJson(e.target.value); setJsonError(null); }} />
            </Field>
            <PatternTester fieldsJson={fieldsJson} />
            {jsonError ? <p className="text-sm text-destructive">{jsonError}</p> : null}
            <div className="flex gap-2">
              <Button onClick={commit}>{t('save')}</Button>
              <Button variant="outline" onClick={() => setEditing(null)}>{t('cancel')}</Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2">
        {profiles.map((profile) => (
          <Card key={profile.id}>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{profile.name}</CardTitle>
              <Badge>v{profile.version}</Badge>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="text-muted-foreground">{profile.description || t('none')}</p>
              <p>{t('fields')}: {profile.fields.map((field) => field.key).join(', ') || t('none')}</p>
              {profile.subjectPattern ? <p>{t('subjectPattern')}: <span className="font-mono text-xs">{profile.subjectPattern}</span></p> : null}
              {profile.titleTemplate ? <p>{t('titleTemplate')}: <span className="font-mono text-xs">{profile.titleTemplate}</span></p> : null}
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => startEdit(profile)}>{t('edit')}</Button>
                <Button size="sm" variant="outline" onClick={() => startEdit({ ...profile, id: createId(), name: `${profile.name} (cópia)`, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })}>
                  {t('duplicate')}
                </Button>
                <Button size="sm" variant="destructive" onClick={() => void deleteProfile(profile.id)}><Trash2 className="h-4 w-4" />{t('remove')}</Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {profiles.length === 0 ? <p className="text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </div>
    </div>
  );
}

