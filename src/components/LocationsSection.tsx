import React from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { getWhatsAppUrl, WHATSAPP_DISPLAY } from '../data/laptops';
import { WhatsAppIcon } from './WhatsAppIcon';
import { Lang, useLang } from '../i18n';

interface BranchTexts {
  city: string;
  title: string;
  address: string;
  details: string;
  hours: string;
}

interface StoreBranch {
  id: string;
  city: string;
  title: string;
  address: string;
  details: string;
  hours: string;
  /** The same texts in English and Kyrgyz. */
  en: BranchTexts;
  ky: BranchTexts;
  embedQuery: string;
  mapsUrl?: string;
  embedUrl?: string;
}

export const STORE_BRANCHES: StoreBranch[] = [
  {
    id: 'osh',
    city: 'г. Ош',
    title: 'Филиал Megaline — Ош',
    address: 'ул. Масалиева, 46а',
    details: 'Розничные продажи и выдача оптовых заказов',
    hours: 'Ежедневно 10:00–21:00',
    en: {
      city: 'Osh',
      title: 'Megaline Osh branch',
      address: '46a Masaliev St.',
      details: 'Retail sales and wholesale order pickup',
      hours: 'Daily 10:00–21:00',
    },
    ky: {
      city: 'Ош ш.',
      title: 'Megaline филиалы — Ош',
      address: 'Масалиев көчөсү, 46а',
      details: 'Чекене сатуу жана дүң заказдарды берүү',
      hours: 'Күн сайын 10:00–21:00',
    },
    embedQuery: '40.536194,72.804209',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=40.536194,72.804209',
    embedUrl: 'https://www.google.com/maps/embed?pb=!4v1797009676184!6m8!1m7!1sCAoSFkNJSE0wb2dLRUlDQWdJRFRtN09qR0E.!2m2!1d40.53619369824148!2d72.80420898082183!3f262.3674015519844!4f9.634940491854906!5f0.7820865974627469',
  },
  {
    id: 'bishkek',
    city: 'г. Бишкек',
    title: 'Филиал Megaline — Бишкек',
    address: 'ТЦ «Берекет Гранд», № 127 (пр. Чуй, 204)',
    details: 'Бутик № 127 · Склад, оптовый отдел и сервис',
    hours: 'Ежедневно 10:00–21:00',
    en: {
      city: 'Bishkek',
      title: 'Megaline Bishkek branch',
      address: 'Bereket Grand mall, No. 127 (204 Chui Ave.)',
      details: 'Shop No. 127 · Warehouse, wholesale department and service',
      hours: 'Daily 10:00–21:00',
    },
    ky: {
      city: 'Бишкек ш.',
      title: 'Megaline филиалы — Бишкек',
      address: '«Берекет Гранд» соода борбору, № 127 (Чүй пр., 204)',
      details: '№ 127 бутик · Кампа, дүң сатуу бөлүмү жана сервис',
      hours: 'Күн сайын 10:00–21:00',
    },
    embedQuery: 'Бишкек, Берекет Гранд, проспект Чуй 204, Кыргызстан',
    embedUrl: 'https://www.google.com/maps/embed?pb=!4v1797010707759!6m8!1m7!1s15323SxLv8vzw21rAj3B0A!2m2!1d42.87639568517157!2d74.56781978673834!3f348.6511653167821!4f1.8825868717445644!5f0.7820865974627469',
  },
];

/** The store with its texts in the given language. */
export function localizedStore(store: StoreBranch, lang: Lang): StoreBranch {
  return lang === 'ru' ? store : { ...store, ...store[lang] };
}

function buildEmbedUrl(apiKey: string, query: string, language: string): string {
  const params = new URLSearchParams({
    key: apiKey,
    q: query,
    zoom: '16',
    language,
    region: 'KG',
    solution_id: 'gmp_mcp_codeassist_v1_aistudio',
  });
  return `https://www.google.com/maps/embed/v1/place?${params.toString()}`;
}

function buildDirectionsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function LocationsSection() {
  const { lang, t } = useLang();
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  return (
    <section id="locations" className="py-14 sm:py-16 border-t border-white/15">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/60">
              {t('Магазины и самовывоз · Кыргызстан', 'Stores and pickup · Kyrgyzstan')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight text-balance">
              {t('Адреса филиалов в Оше и Бишкеке', 'Our stores in Osh and Bishkek')}
            </h2>
          </div>
          <p className="text-xs text-white/60">
            {t('Проверка техники на месте и самовывоз без очереди', 'Check the laptop on the spot and pick it up with no queue')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
          {STORE_BRANCHES.map((store) => {
            const directionsUrl = store.mapsUrl ?? buildDirectionsUrl(store.embedQuery);
            const branch = localizedStore(store, lang);

            return (
              <article
                key={branch.id}
                className="rounded-2xl border border-white/15 bg-black overflow-hidden flex flex-col justify-between"
              >
                <div className="w-full h-72 sm:h-80 bg-white/5 border-b border-white/15">
                  {branch.embedUrl || mapsApiKey ? (
                    <iframe
                      title={`${branch.title} — ${branch.address}`}
                      src={branch.embedUrl ?? buildEmbedUrl(mapsApiKey!, branch.embedQuery, lang)}
                      className="w-full h-full min-h-[240px]"
                      style={{ border: 0 }}
                      loading="lazy"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
                      <MapPin className="w-8 h-8 text-[#00FF19]" />
                      <div className="font-display font-semibold text-base text-white">
                        {branch.city}, {branch.address}
                      </div>
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-full bg-[#00FF19] hover:brightness-110 text-black text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>{t('Открыть в Google Картах', 'Open in Google Maps')}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wider text-white/60">
                      {branch.city} · {branch.hours}
                    </div>
                    <h3 className="font-display text-lg font-bold text-white mt-1">
                      {branch.address}
                    </h3>
                    <p className="text-xs text-white/60 mt-1">{branch.details}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={getWhatsAppUrl(
                        t(
                          `Здравствуйте! Хочу приехать в филиал ${branch.city} (${branch.address}). Подскажите по наличию ноутбуков.`,
                          `Hello! I'd like to visit your ${branch.city} store (${branch.address}). Which laptops do you have in stock?`,
                          `Саламатсызбы! ${store.ky.city} филиалыңызга (${store.ky.address}) баргым келет. Кандай ноутбуктар бар экенин айтып бериңизчи.`
                        )
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={t(`Написать в WhatsApp (${WHATSAPP_DISPLAY})`, `Message us on WhatsApp (${WHATSAPP_DISPLAY})`, `WhatsApp’ка жазуу (${WHATSAPP_DISPLAY})`)}
                      className="px-3.5 py-2.5 rounded-lg bg-[#25D366] hover:bg-[#1EB958] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2.5 rounded-lg border border-white/15 bg-black hover:bg-white/10 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>{t('Маршрут', 'Directions')}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-white/60" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
