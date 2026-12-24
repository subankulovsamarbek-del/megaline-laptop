import React from 'react';
import { X } from 'lucide-react';
import { fromPrice, LaptopProduct } from '../data/laptops';
import { trData, useLang } from '../i18n';

interface ComparisonSectionProps {
  selectedProducts: LaptopProduct[];
  allProducts: LaptopProduct[];
  onToggleCompare: (productId: string) => void;
  onSelectProduct: (product: LaptopProduct) => void;
}

export function ComparisonSection({
  selectedProducts,
  allProducts,
  onToggleCompare,
  onSelectProduct,
}: ComparisonSectionProps) {
  const { t } = useLang();
  const displayProducts =
    selectedProducts.length > 0 ? selectedProducts : allProducts.slice(0, 3);

  const isCustomSelection = selectedProducts.length > 0;

  return (
    <section id="compare" className="py-14 sm:py-16 border-t border-white/15">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/60">
              {t('Сравнение партий и моделей', 'Compare models')}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight text-balance">
              {t('Сопоставьте характеристики перед заказом', 'Compare specs before you order')}
            </h2>
          </div>
          <p className="text-xs text-white/60">
            {isCustomSelection
              ? t(
                  `Выбрано моделей: ${selectedProducts.length} из 3`,
                  `Models selected: ${selectedProducts.length} of 3`,
                  `Тандалган моделдер: 3 ичинен ${selectedProducts.length}`
                )
              : t(
                  'Показаны 3 популярные позиции. Нажмите значок весов на карточке для сравнения.',
                  'Showing 3 popular models. Tap the compare icon on a product card to add it here.'
                )}
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/15 bg-black">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-white/15">
                <th className="py-4 px-5 text-xs font-semibold uppercase tracking-wider text-white/60 w-44">
                  {t('Параметр', 'Spec')}
                </th>
                {displayProducts.map((item) => (
                  <th key={item.id} className="py-4 px-5 align-top">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(item)}
                        className="font-display text-base font-bold text-white hover:text-[#00FF19] text-left transition-colors"
                      >
                        {item.name}
                      </button>
                      {isCustomSelection && (
                        <button
                          type="button"
                          onClick={() => onToggleCompare(item.id)}
                          aria-label={t(`Убрать ${item.name} из сравнения`, `Remove ${item.name} from comparison`, `${item.name} салыштыруудан алып салуу`)}
                          className="p-1 text-white/60 hover:text-white rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#00FF19] mt-1">
                      {fromPrice(item.basePrice)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
              <tr>
                <td className="py-3.5 px-5 text-white/60 font-medium">{t('Бренд · Состояние', 'Brand · Condition')}</td>
                {displayProducts.map((item) => (
                  <td key={item.id} className="py-3.5 px-5 text-white">
                    {trData(item.brand)} · {trData(item.grade)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 text-white/60 font-medium">{t('Процессор', 'Processor')}</td>
                {displayProducts.map((item) => (
                  <td key={item.id} className="py-3.5 px-5 text-white">
                    {trData(item.cpu)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
