import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

interface Manifest {
  permissions: string[];
  host_permissions: string[];
  content_scripts: { matches: string[] }[];
}

const manifest = JSON.parse(
  readFileSync(resolve(process.cwd(), 'public', 'manifest.json'), 'utf-8'),
) as Manifest;

describe('manifesto MV3', () => {
  it('declara todos os hosts do Outlook Web suportados', () => {
    const expected = [
      'https://outlook.office.com/*',
      'https://outlook.office365.com/*',
      'https://outlook.cloud.microsoft/*',
      'https://outlook.live.com/*',
    ];
    for (const host of expected) {
      expect(manifest.host_permissions).toContain(host);
      expect(manifest.content_scripts[0]?.matches).toContain(host);
    }
  });

  it('mantém permissões mínimas', () => {
    expect(manifest.permissions).toContain('alarms');
    expect(manifest.permissions).toContain('notifications');
    expect(manifest.permissions).toContain('scripting');
    expect(manifest.host_permissions).not.toContain('<all_urls>');
    expect(manifest.permissions).not.toContain('tabs');
  });
});
