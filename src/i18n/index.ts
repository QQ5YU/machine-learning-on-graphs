import type { Locale } from '../content/schema';
import { zhTW, type UiStrings } from './locales/zh-TW';
import { en } from './locales/en';

export type { UiStrings };
export type { Locale };

const dictionaries: Record<Locale, UiStrings> = {
  'zh-TW': zhTW,
  en,
};

export const ui = (locale: Locale): UiStrings => dictionaries[locale];

export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'zh-TW', label: '繁體中文' },
  { id: 'en', label: 'English' },
];
