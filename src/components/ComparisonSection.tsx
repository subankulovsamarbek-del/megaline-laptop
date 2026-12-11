import React from 'react';
import { X } from 'lucide-react';
import { formatSom, LaptopProduct } from '../data/laptops';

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
  const displayProducts =
    selectedProducts.length > 0 ? selectedProducts : allProducts.slice(0, 3);

  const isCustomSelection = selectedProducts.length > 0;

  return (
    <section id="compare" className="py-14 sm:py-16 border-t border-white/15">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-white/60">
              Сравнение партий и моделей
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 tracking-tight text-balance">
              Сопоставьте характеристики перед заказом
            </h2>
          </div>
          <p className="text-xs text-white/60">
            {isCustomSelection
              ? `Выбрано моделей: ${selectedProducts.length} из 3`
              : 'Показаны 3 популярные позиции. Нажмите значок весов на карточке для сравнения.'}
          </p>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/15 bg-black">
          <table className="w-full min-w-[640px] text-left border-collapse">
            <thead>
              <tr className="border-b border-white/15">
                <th className="py-4 px-5 text-xs font-semibold uppercase tracking-wider text-white/60 w-44">
                  Параметр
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
                          aria-label={`Убрать ${item.name} из сравнения`}
                          className="p-1 text-white/60 hover:text-white rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#00FF19] mt-1">
                      от {formatSom(item.basePrice)}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-xs sm:text-sm">
              <tr>
                <td className="py-3.5 px-5 text-white/60 font-medium">Бренд · Состояние</td>
                {displayProducts.map((item) => (
                  <td key={item.id} className="py-3.5 px-5 text-white">
                    {item.brand} · {item.grade}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3.5 px-5 text-white/60 font-medium">Процессор</td>
                {displayProducts.map((item) => (
                  <td key={item.id} className="py-3.5 px-5 text-white">
                    {item.cpu}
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
