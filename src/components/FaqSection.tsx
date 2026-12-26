import React from 'react';
import { Plus } from 'lucide-react';
import { getWhatsAppUrl } from '../data/laptops';
import { useLang } from '../i18n';
import { WhatsAppIcon } from './WhatsAppIcon';

/** Answers come from the shop owner: change them only together with the real terms. */
export function FaqSection() {
  const { t } = useLang();
  const items = [
    {
      q: t('Откуда ноутбуки и кто их проверяет?', 'Where do the laptops come from and who checks them?', 'Ноутбуктар кайдан келет жана аларды ким текшерет?'),
      a: t(
        'Привозим ноутбуки из Дубая (ОАЭ). Перед продажей сами проверяем каждый.',
        'We bring laptops from Dubai (UAE) and check each one ourselves before selling it.',
        'Ноутбуктарды Дубайдан (БАЭ) алып келебиз. Сатуудан мурун ар бирин өзүбүз текшеребиз.'
      ),
    },
    {
      q: t('Какая гарантия?', 'What is the warranty?', 'Кепилдик канча?'),
      a: t(
        'На новые ноутбуки 12 месяцев, на привозные 6 месяцев.',
        '12 months for new laptops and 6 months for imported ones.',
        'Жаңы ноутбуктарга 12 ай, чет өлкөдөн келгендерге 6 ай.'
      ),
    },
    {
      q: t('Можно ли обменять ноутбук?', 'Can I exchange a laptop?', 'Ноутбукту алмаштырса болобу?'),
      a: t(
        'Да, обменять можно в течение 3 дней после покупки.',
        'Yes, you can exchange it within 3 days of purchase.',
        'Ооба, сатып алгандан кийин 3 күндүн ичинде алмаштырса болот.'
      ),
    },
    {
      q: t('Есть ли рассрочка?', 'Can I pay in instalments?', 'Бөлүп төлөөгө болобу?'),
      a: t(
        'Да, рассрочка есть. Напишите нам в WhatsApp, и мы расскажем условия.',
        'Yes, you can. Message us on WhatsApp and we will tell you the terms.',
        'Ооба, болот. WhatsApp’ка жазыңыз, шарттарын айтып беребиз.'
      ),
    },
    {
      q: t('Сколько стоит доставка?', 'How much is delivery?', 'Жеткирүү канча турат?'),
      a: t(
        'При заказе от 50 000 сом доставка по Кыргызстану бесплатная, до этой суммы 500 сом. Можно забрать самому в Бишкеке или Оше.',
        'Delivery across Kyrgyzstan is free for orders from 50,000 som and costs 500 som below that. You can also pick up your order in Bishkek or Osh.',
        '50 000 сомдон баштап Кыргызстан боюнча жеткирүү акысыз, андан аз болсо 500 сом. Бишкектен же Оштон өзүңүз алып кетсеңиз да болот.'
      ),
    },
  ];

  return (
    <section id="faq" className="py-16 px-4 md:px-8 border-t border-white/10 bg-black scroll-mt-20">
      <div className="max-w-[860px] mx-auto">
        <span className="font-mono-tabular text-[12px] tracking-[0.2em] text-primary uppercase">
          {t('Перед покупкой', 'Before you buy', 'Сатып алуудан мурун')}
        </span>
        <h2 className="font-display font-semibold text-[26px] leading-8 md:text-4xl md:leading-[42px] tracking-[-0.6px] text-white mt-2 mb-8">
          {t('Вопросы и ответы', 'Questions and answers', 'Суроолор жана жооптор')}
        </h2>

        <div className="border-t border-white/15">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-white/15">
              <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden font-display text-lg font-medium text-white hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded">
                <span>{item.q}</span>
                <Plus aria-hidden="true" className="w-5 h-5 shrink-0 text-primary transition-transform duration-150 group-open:rotate-45" />
              </summary>
              <p className="pb-5 pr-9 text-[15px] leading-6 text-white/75">{item.a}</p>
            </details>
          ))}
        </div>

        <a
          href={getWhatsAppUrl(
            t('Здравствуйте, Megaline! У меня вопрос.', 'Hello, Megaline! I have a question.', 'Саламатсызбы, Megaline! Суроом бар эле.')
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/25 text-white font-display text-sm font-semibold hover:border-primary hover:text-primary transition-colors"
        >
          <WhatsAppIcon className="w-4 h-4" />
          {t('Задать свой вопрос', 'Ask your own question', 'Өз сурооңузду бериңиз')}
        </a>
      </div>
    </section>
  );
}
