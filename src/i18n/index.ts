import { en, ptBR, type TranslationKey } from '@/i18n/messages';
import type { ExtensionSettings } from '@/shared/types';

export type { TranslationKey };

export function translate(locale: ExtensionSettings['locale'], key: TranslationKey): string {
  return locale === 'en' ? en[key] : ptBR[key];
}
