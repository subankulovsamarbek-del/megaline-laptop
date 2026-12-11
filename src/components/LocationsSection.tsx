import React from 'react';
import { ExternalLink, MapPin } from 'lucide-react';
import { getWhatsAppUrl, WHATSAPP_DISPLAY } from '../data/laptops';
import { WhatsAppIcon } from './WhatsAppIcon';

interface StoreBranch {
  id: string;
  city: string;
  title: string;
  address: string;
  details: string;
  hours: string;
  embedQuery: string;
  mapsUrl?: string;
  embedUrl?: string;
}

const STORE_BRANCHES: StoreBranch[] = [
  {
    id: 'osh',
    city: 'г. Ош',
    title: 'Филиал Megaline — Ош',
    address: 'ул. Масалиева, 46а',
    details: 'Розничные продажи и выдача оптовых заказов',
    hours: 'Ежедневно 10:00–21:00',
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
    embedQuery: 'Бишкек, Берекет Гранд, проспект Чуй 204, Кыргызстан',
    embedUrl: 'https://www.google.com/maps/embed?pb=!4v1797010707759!6m8!1m7!1s15323SxLv8vzw21rAj3B0A!2m2!1d42.87639568517157!2d74.56781978673834!3f348.6511653167821!4f1.8825868717445644!5f0.7820865974627469',
  },
];

function buildEmbedUrl(apiKey: string, query: string): string {
  const params = new URLSearchParams({
    key: apiKey,
    q: query,
    zoom: '16',
    language: 'ru',
    region: 'KG',
    solution_id: 'gmp_mcp_codeassist_v1_aistudio',
  });
  return `https://www.google.com/maps/embed/v1/place?${params.toString()}`;
}

function buildDirectionsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function LocationsSection() {
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  return (
    <section id="locations" className="py-14 sm:py-16 border-t border-[#E4E4DF]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#575D68]">
              Магазины и самовывоз · Кыргызстан
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111317] mt-1 tracking-tight text-balance">
              Адреса филиалов в Оше и Бишкеке
            </h2>
          </div>
          <p className="text-xs text-[#575D68]">
            Проверка техники на месте и самовывоз без очереди
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-7 items-stretch">
          {STORE_BRANCHES.map((branch) => {
            const directionsUrl = branch.mapsUrl ?? buildDirectionsUrl(branch.embedQuery);

            return (
              <article
                key={branch.id}
                className="rounded-2xl border border-[#E4E4DF] bg-white overflow-hidden flex flex-col justify-between"
              >
                <div className="w-full h-72 sm:h-80 bg-[#EFEFE9] border-b border-[#E4E4DF]">
                  {branch.embedUrl || mapsApiKey ? (
                    <iframe
                      title={`${branch.title} — ${branch.address}`}
                      src={branch.embedUrl ?? buildEmbedUrl(mapsApiKey!, branch.embedQuery)}
                      className="w-full h-full min-h-[240px]"
                      style={{ border: 0 }}
                      loading="lazy"
                      allowFullScreen
                      referrerPolicy="strict-origin-when-cross-origin"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3">
                      <MapPin className="w-8 h-8 text-blue-700" />
                      <div className="font-display font-semibold text-base text-[#111317]">
                        {branch.city}, {branch.address}
                      </div>
                      <a
                        href={directionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                      >
                        <span>Открыть в Google Картах</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium uppercase tracking-wider text-[#575D68]">
                      {branch.city} · {branch.hours}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#111317] mt-1">
                      {branch.address}
                    </h3>
                    <p className="text-xs text-[#575D68] mt-1">{branch.details}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={getWhatsAppUrl(
                        `Здравствуйте! Хочу приехать в филиал ${branch.city} (${branch.address}). Подскажите по наличию ноутбуков.`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Написать в WhatsApp (${WHATSAPP_DISPLAY})`}
                      className="px-3.5 py-2.5 rounded-lg bg-[#25D366] hover:bg-[#1EB958] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>WhatsApp</span>
                    </a>

                    <a
                      href={directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2.5 rounded-lg border border-[#DFDFD8] bg-white hover:bg-[#F7F7F5] text-xs font-semibold text-[#111317] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Маршрут</span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#575D68]" />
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
