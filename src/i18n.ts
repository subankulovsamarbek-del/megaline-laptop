import { useSyncExternalStore } from 'react';
import { KY } from './i18n-ky';

// Site language: Russian (default for local visitors), Kyrgyz or English.
export type Lang = 'ru' | 'ky' | 'en';

export const LANGS: { code: Lang; label: string; name: string }[] = [
  { code: 'ru', label: 'RU', name: 'Русский' },
  { code: 'ky', label: 'KG', name: 'Кыргызча' },
  { code: 'en', label: 'EN', name: 'English' },
];

const LANG_STORAGE_KEY = 'megaline_lang';

const META: Record<Lang, { title: string; description: string }> = {
  ru: {
    title: 'Megaline — Фирменный магазин ноутбуков',
    description:
      'Megaline — ультрабуки, игровые ноутбуки и рабочие станции с доставкой по Кыргызстану. Гарантия: новые — 12 месяцев, привозные — 6 месяцев.',
  },
  ky: {
    title: 'Megaline — Ноутбук дүкөнү',
    description:
      'Megaline — HP, Dell, Lenovo, Apple жана Microsoft ноутбуктары. Ар бир ноутбукка белек, дүң заказга кэшбэк, Кыргызстан боюнча жеткирүү.',
  },
  en: {
    title: 'Megaline — Laptop Store in Kyrgyzstan',
    description:
      'Megaline — new and imported laptops from HP, Dell, Lenovo, Apple and Microsoft. Free gifts with every laptop, cashback on bulk orders, delivery across Kyrgyzstan.',
  },
};

function parseLang(value: string | null | undefined): Lang | null {
  const v = (value ?? '').toLowerCase();
  if (v === 'ru' || v === 'en' || v === 'ky') return v;
  if (v === 'kg' || v === 'kgz' || v === 'kyr') return 'ky';
  return null;
}

function initialLang(): Lang {
  try {
    const fromUrl = parseLang(new URLSearchParams(window.location.search).get('lang'));
    if (fromUrl) return fromUrl;
    const saved = parseLang(localStorage.getItem(LANG_STORAGE_KEY));
    if (saved) return saved;
  } catch {
    // ignore storage errors
  }
  // Browser set to Kyrgyz: Kyrgyz; to a language of the region: Russian; otherwise English.
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  if (langs.some((l) => /^ky\b/i.test(l ?? ''))) return 'ky';
  const local = langs.some((l) => /^(ru|kk|uz|tg|be|uk)\b/i.test(l ?? ''));
  return local ? 'ru' : 'en';
}

let current: Lang = typeof window === 'undefined' ? 'ru' : initialLang();
const listeners = new Set<() => void>();

function applyToDocument(lang: Lang) {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
  document.title = META[lang].title;
  document.querySelector('meta[name="description"]')?.setAttribute('content', META[lang].description);
}

applyToDocument(current);

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  applyToDocument(lang);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function pick(lang: Lang, ru: string, en: string, ky?: string): string {
  if (lang === 'en') return en;
  if (lang === 'ky') return ky ?? KY[ru] ?? ru;
  return ru;
}

/**
 * Picks the text for the current language. Kyrgyz comes from the third argument,
 * or from the KY dictionary by the Russian text.
 */
export function tr(ru: string, en: string, ky?: string): string {
  return pick(current, ru, en, ky);
}

/** Re-renders the component when the language changes; returns the language and the picker. */
export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang, () => 'ru' as Lang);
  const t = (ru: string, en: string, ky?: string) => pick(lang, ru, en, ky);
  return { lang, setLang, t };
}

// Words in catalog data (the demo list and what /api/products builds from MoySklad names).
const DATA_WORDS_EN: [RegExp, string][] = [
  [/^Новый$/, 'New'],
  [/^Привозной$/, 'Imported'],
  [/^Другие$/, 'Other'],
  [/^Другой$/, 'Other'],
  [/^Не указано$/, 'Not specified'],
  [/^Как в названии$/, 'As in the name'],
  [/Intel Celeron \/ Pentium \/ др\./, 'Intel Celeron / Pentium / other'],
  [/(\d+)-е поколение/g, '$1th gen'],
  [/(\d+) ядер CPU/g, '$1-core CPU'],
  [/(\d+) ядер GPU/g, '$1-core GPU'],
  [/(\d+) (?:ядра|ядер|ядро)/g, '$1 cores'],
  [/до ([\d.]+) ГГц/g, 'up to $1 GHz'],
  [/ГГц/g, 'GHz'],
  [/Вт·ч/g, 'Wh'],
  [/ТБ/g, 'TB'],
  [/ГБ/g, 'GB'],
  [/Гц/g, 'Hz'],
  [/(\d) нит/g, '$1 nits'],
  [/(\d) кг/g, '$1 kg'],
  [/(\d) мм/g, '$1 mm'],
  [/сенсорный/g, 'touch'],
  [/матовый/g, 'matte'],
  [/антиблик/g, 'anti-glare'],
  [/цифровой блок/g, 'numpad'],
  [/Алюминий/g, 'Aluminium'],
  [/Карбон/g, 'Carbon'],
  [/Металл/g, 'Metal'],
  [/Без кулеров/g, 'Fanless'],
  [/Ультралёгкий/g, 'Ultralight'],
  [/Износ до (\d+)%/g, 'Wear up to $1%'],
  [/износ < (\d+)%/g, 'wear < $1%'],
  [/оригинал/g, 'original'],
  [/ёмкости/g, 'capacity'],
  [/до (\d+) ч работы/g, 'up to $1 h'],
  [/до (\d+) ч/g, 'up to $1 h'],
];

// Kyrgyz keeps the usual units (ГБ, ТБ, Гц, кг) and changes the words around them.
const DATA_WORDS_KY: [RegExp, string][] = [
  [/^Новый$/, 'Жаңы'],
  [/^Привозной$/, 'Чет өлкөдөн'],
  [/^Другие$/, 'Башкалар'],
  [/^Другой$/, 'Башка'],
  [/^Не указано$/, 'Көрсөтүлгөн эмес'],
  [/^Как в названии$/, 'Аталышындагыдай'],
  [/Intel Celeron \/ Pentium \/ др\./, 'Intel Celeron / Pentium / башка'],
  [/(\d+)-е поколение/g, '$1-муун'],
  [/(\d+) ядер CPU/g, '$1 ядролуу CPU'],
  [/(\d+) ядер GPU/g, '$1 ядролуу GPU'],
  [/(\d+) (?:ядра|ядер|ядро)/g, '$1 ядро'],
  [/до ([\d.]+) ГГц/g, '$1 ГГц чейин'],
  [/сенсорный/g, 'сенсордук'],
  [/матовый/g, 'күңүрт'],
  [/антиблик/g, 'жарык чагылтпаган'],
  [/цифровой блок/g, 'сандык блок'],
  [/Карбон/g, 'Көмүртек була'],
  [/Металл/g, 'Металл'],
  [/Без кулеров/g, 'Желдеткичсиз'],
  [/Ультралёгкий/g, 'Өтө жеңил'],
  [/Износ до (\d+)%/g, 'Эскирүүсү $1% чейин'],
  [/износ < (\d+)%/g, 'эскирүүсү < $1%'],
  [/ёмкости/g, 'сыйымдуулук'],
  [/до (\d+) ч работы/g, '$1 саатка чейин'],
  [/до (\d+) ч/g, '$1 саатка чейин'],
];

/** Translates the Russian words in a catalog value (grade, specs, memory) for the current language. */
export function trData(value: string): string {
  if (current === 'ru' || !value) return value;
  const words = current === 'en' ? DATA_WORDS_EN : DATA_WORDS_KY;
  return words.reduce((s, [re, to]) => s.replace(re, to), value);
}

/** "1 модель / 2 модели / 5 моделей", "5 модель" or "1 model / 2 models". */
export function modelsWord(n: number): string {
  if (current === 'en') return n === 1 ? 'model' : 'models';
  if (current === 'ky') return 'модель';
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return 'модель';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'модели';
  return 'моделей';
}

/** "шт." in Russian, "даана" in Kyrgyz, "pcs" in English. */
export function pcs(): string {
  return current === 'en' ? 'pcs' : current === 'ky' ? 'даана' : 'шт.';
}
