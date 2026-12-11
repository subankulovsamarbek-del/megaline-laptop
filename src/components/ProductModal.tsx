import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, Scale, ShoppingBag, X } from 'lucide-react';
import {
  ENGRAVING_PRICE,
  formatSom,
  getWhatsAppUrl,
  getWholesaleDiscountRate,
  LaptopProduct,
  PACKAGING_OPTIONS,
  PackagingOption,
} from '../data/laptops';
import { ProductImage } from './ProductImage';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ProductModalProps {
  product: LaptopProduct | null;
  isCompared: boolean;
  onClose: () => void;
  onToggleCompare: (productId: string) => void;
  onAddToCart: (
    product: LaptopProduct,
    configId: string,
    packagingId: PackagingOption['id'],
    engraving: boolean,
    quantity: number
  ) => void;
}

export function ProductModal({
  product,
  isCompared,
  onClose,
  onToggleCompare,
  onAddToCart,
}: ProductModalProps) {
  const [selectedConfigId, setSelectedConfigId] = useState<string>('');
  const [selectedPackagingId, setSelectedPackagingId] =
    useState<PackagingOption['id']>('with-charger');
  const [engraving, setEngraving] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedConfigId(product.configs[0]?.id ?? '');
      setSelectedPackagingId('with-charger');
      setEngraving(false);
      setQuantity(1);
      setJustAdded(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const activeConfig =
    product.configs.find((c) => c.id === selectedConfigId) ?? product.configs[0];
  const activePackaging =
    PACKAGING_OPTIONS.find((p) => p.id === selectedPackagingId) ?? PACKAGING_OPTIONS[1];

  const unitPrice =
    product.basePrice +
    (activeConfig?.priceDelta ?? 0) +
    activePackaging.priceDelta +
    (engraving ? ENGRAVING_PRICE : 0);

  const discountRate = getWholesaleDiscountRate(quantity);
  const effectiveUnitPrice = Math.round(unitPrice * (1 - discountRate));
  const totalBatchPrice = effectiveUnitPrice * quantity;

  const handleAdd = () => {
    if (!activeConfig) return;
    onAddToCart(product, activeConfig.id, activePackaging.id, engraving, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl rounded-2xl bg-white border border-[#E4E4DF] shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно товара"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-lg bg-[#F7F7F5] hover:bg-[#EAEAE4] text-[#111317] flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-blue-700"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Sticky Gallery Column */}
          <div className="lg:col-span-5 bg-[#EFEFE9] p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-[#E4E4DF]">
            <div>
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#E7E7E0]">
                <ProductImage
                  src={product.image}
                  alt={product.imageAlt}
                  title={product.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <p className="mt-4 text-xs sm:text-sm text-[#4B515C] leading-relaxed">
                {product.description}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3.5 pt-4 border-t border-[#DFDFD8] text-xs">
              <div>
                <dt className="text-[#575D68]">SKU / Артикул</dt>
                <dd className="font-mono-tabular font-semibold text-[#111317] mt-0.5">
                  {product.sku}
                </dd>
              </div>
              <div>
                <dt className="text-[#575D68]">На складе</dt>
                <dd className="font-mono-tabular font-semibold text-emerald-700 mt-0.5">
                  {product.stockQty} шт.
                </dd>
              </div>
              <div>
                <dt className="text-[#575D68]">Батарея</dt>
                <dd className="font-medium text-[#111317] mt-0.5">{product.battery}</dd>
              </div>
              <div>
                <dt className="text-[#575D68]">Масса</dt>
                <dd className="font-mono-tabular font-medium text-[#111317] mt-0.5">
                  {product.weight}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[#575D68]">Порты и разъёмы</dt>
                <dd className="font-medium text-[#111317] mt-0.5">{product.ports}</dd>
              </div>
            </dl>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#575D68]">
                <span>{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{product.grade}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700">В наличии ({product.stockQty} шт.)</span>
              </div>

              <h2
                id="pdp-modal-title"
                className="font-display text-2xl sm:text-3xl font-bold text-[#111317] mt-1.5 tracking-tight"
              >
                {product.name}
              </h2>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-3">
                <span className="font-mono-tabular text-2xl font-bold text-[#111317]">
                  {formatSom(effectiveUnitPrice)}
                </span>
                <span className="text-xs text-[#575D68]">за 1 шт.</span>
                {discountRate > 0 && (
                  <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
                    Опт −{Math.round(discountRate * 100)}% (вместо {formatSom(unitPrice)})
                  </span>
                )}
              </div>

              {/* Packaging Selector (Skyline style) */}
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-2">
                  Комплектация (Packaging)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {PACKAGING_OPTIONS.map((pkg) => {
                    const active = pkg.id === activePackaging.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackagingId(pkg.id)}
                        className={`p-3 rounded-lg border text-left transition-colors focus-visible:outline-2 focus-visible:outline-blue-700 ${
                          active
                            ? 'border-blue-700 bg-blue-50/70'
                            : 'border-[#E0E0DA] bg-white hover:border-[#B5B5AE]'
                        }`}
                      >
                        <div className="text-xs font-semibold text-[#111317]">{pkg.label}</div>
                        <div className="font-mono-tabular text-[11px] text-blue-700 mt-0.5">
                          {pkg.priceDelta === 0 ? 'База' : `+${formatSom(pkg.priceDelta)}`}
                        </div>
                        <div className="text-[11px] text-[#575D68] mt-1 leading-snug">
                          {pkg.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RAM / SSD Selector */}
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-2">
                  Память и накопитель SSD
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.configs.map((cfg) => {
                    const active = cfg.id === activeConfig?.id;
                    return (
                      <button
                        key={cfg.id}
                        type="button"
                        onClick={() => setSelectedConfigId(cfg.id)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 ${
                          active
                            ? 'border-blue-700 bg-blue-50/70 text-blue-900 font-semibold'
                            : 'border-[#E0E0DA] bg-white text-[#111317] hover:border-[#B5B5AE]'
                        }`}
                      >
                        <span className="font-mono-tabular">{cfg.label}</span>
                        {cfg.priceDelta > 0 && (
                          <span className="ml-1.5 text-[#575D68] font-mono-tabular">
                            +{formatSom(cfg.priceDelta)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Laser Engraving */}
              <div className="mt-4">
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs text-[#111317]">
                  <input
                    type="checkbox"
                    checked={engraving}
                    onChange={(e) => setEngraving(e.target.checked)}
                    className="w-4 h-4 rounded border-[#CCCCCC] text-blue-700 focus:ring-blue-700"
                  />
                  <span>
                    Лазерная гравировка клавиатуры RU/EN{' '}
                    <span className="font-mono-tabular text-[#575D68]">
                      (+{formatSom(ENGRAVING_PRICE)})
                    </span>
                  </span>
                </label>
              </div>

              {/* Quantity & Wholesale Tier Selector */}
              <div className="mt-5 pt-4 border-t border-[#EAEAE4] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-1.5">
                    Количество (Mix & Match опт от 5 / 10 шт.)
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center border border-[#DFDFD8] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Уменьшить количество"
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F3F3EE]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-10 text-center font-mono-tabular text-xs font-semibold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.min(product.stockQty, q + 1))}
                        aria-label="Увеличить количество"
                        className="w-9 h-9 flex items-center justify-center hover:bg-[#F3F3EE]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {[1, 5, 10]
                      .filter((preset) => preset <= product.stockQty)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setQuantity(preset)}
                          className={`px-3 py-2 rounded-lg border text-xs font-mono-tabular transition-colors ${
                            quantity === preset
                              ? 'border-blue-700 bg-blue-50 text-blue-800 font-semibold'
                              : 'border-[#E0E0DA] text-[#4B515C] hover:bg-[#F7F7F5]'
                          }`}
                        >
                          {preset} шт.{preset === 5 ? ' (−5%)' : preset === 10 ? ' (−10%)' : ''}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-[#575D68]">Итого по позиции</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#111317]">
                    {formatSom(totalBatchPrice)}
                  </div>
                </div>
              </div>

              {/* Specs mini table */}
              <dl className="mt-4 pt-3 border-t border-[#EAEAE4] space-y-1.5 text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#575D68]">Процессор</dt>
                  <dd className="font-medium text-[#111317] text-right">{product.cpu}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#575D68]">Графика</dt>
                  <dd className="font-medium text-[#111317] text-right">{product.gpu}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#575D68]">Дисплей</dt>
                  <dd className="font-medium text-[#111317] text-right">{product.display}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#EAEAE4]">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 min-w-[210px] py-3 px-6 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                {justAdded ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Добавлено ({quantity} шт.)</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>В заказ · {formatSom(totalBatchPrice)}</span>
                  </>
                )}
              </button>

              <a
                href={getWhatsAppUrl(
                  `Здравствуйте! Интересует ${product.name} (${product.sku}): ${activeConfig?.label ?? ''}, ${activePackaging.label}${engraving ? ', с гравировкой RU/EN' : ''}, количество: ${quantity} шт. (${formatSom(totalBatchPrice)}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Написать в WhatsApp по ${product.name}`}
                title="Написать в WhatsApp"
                className="py-3 px-4 rounded-lg border border-emerald-600/35 bg-emerald-50 hover:bg-[#25D366] text-emerald-800 hover:text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => onToggleCompare(product.id)}
                className={`py-3 px-4 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  isCompared
                    ? 'border-blue-700 bg-blue-50 text-blue-900'
                    : 'border-[#DEDED8] bg-white hover:bg-[#F7F7F5] text-[#111317]'
                }`}
              >
                <Scale className="w-4 h-4" />
                <span>{isCompared ? 'В сравнении' : 'Сравнить'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
