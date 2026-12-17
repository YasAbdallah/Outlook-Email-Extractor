import { useState } from 'react';
import { useT, useUiStore } from '@/ui/store';
import { Badge, Card, CardContent, CardHeader, CardTitle, Input } from '@/ui/components';
import { formatDate } from './shared';

export function AuditPage() {
  const t = useT();
  const events = useUiStore((state) => state.auditEvents);
  const [filter, setFilter] = useState('');
  const filtered = events.filter((event) => event.eventType.includes(filter.trim().toLowerCase()));
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle>{t('audit')}</CardTitle>
        <Input className="w-auto" placeholder={t('search')} value={filter} onChange={(e) => setFilter(e.target.value)} />
      </CardHeader>
      <CardContent className="scroll-thin max-h-[70vh] overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary text-xs uppercase text-muted-foreground">
            <tr><th className="p-2">{t('event')}</th><th className="p-2">{t('timestamp')}</th><th className="p-2">{t('details')}</th></tr>
          </thead>
          <tbody>
            {filtered.map((event) => (
              <tr key={event.id} className="border-t align-top">
                <td className="p-2"><Badge>{event.eventType}</Badge></td>
                <td className="p-2">{formatDate(event.timestamp)}</td>
                <td className="p-2 font-mono text-xs text-muted-foreground">{JSON.stringify(event.details)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 ? <p className="p-4 text-sm text-muted-foreground">{t('noRecords')}</p> : null}
      </CardContent>
    </Card>
  );
}

