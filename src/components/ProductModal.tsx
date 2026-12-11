import React, { useEffect, useState } from 'react';
import { Check, Minus, Plus, Scale, ShoppingBag, X } from 'lucide-react';
import {
  ENGRAVING_PRICE,
  formatSom,
  getWhatsAppUrl,
  getCashbackRate,
  GIFT_ITEMS,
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
  const [engraving, setEngraving] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedConfigId(product.configs[0]?.id ?? '');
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
  const activePackaging = PACKAGING_OPTIONS[0];

  const unitPrice =
    product.basePrice +
    (activeConfig?.priceDelta ?? 0) +
    activePackaging.priceDelta +
    (engraving ? ENGRAVING_PRICE : 0);

  const cashbackRate = getCashbackRate(quantity);
  const totalBatchPrice = unitPrice * quantity;
  const cashbackAmount = Math.round(totalBatchPrice * cashbackRate);

  const handleAdd = () => {
    if (!activeConfig) return;
    onAddToCart(product, activeConfig.id, activePackaging.id, engraving, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl rounded-2xl bg-black border border-white/15 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно товара"
          className="absolute top-4 right-4 z-10 w-10 h-10 rounded-lg bg-white/5 hover:bg-white/10 text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-[#00FF19]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Sticky Gallery Column */}
          <div className="lg:col-span-5 bg-white/5 p-6 sm:p-8 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-white/15">
            <div>
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-white/5">
                <ProductImage
                  src={product.image}
                  alt={product.imageAlt}
                  title={product.name}
                  className="w-full h-full object-cover"
                />
                {product.sampleImage && (
                              <span className="absolute bottom-2 left-2 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                Фото для примера
                              </span>
                            )}
              </div>

              <p className="mt-4 text-xs sm:text-sm text-white/75 leading-relaxed">
                {product.description || product.shortSpec}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3.5 pt-4 border-t border-white/15 text-xs">
              <div>
                <dt className="text-white/60">SKU / Артикул</dt>
                <dd className="font-mono-tabular font-semibold text-white mt-0.5">
                  {product.sku}
                </dd>
              </div>
              {product.battery && (
              <div>
                <dt className="text-white/60">Батарея</dt>
                <dd className="font-medium text-white mt-0.5">{product.battery}</dd>
              </div>
              )}
              {product.weight && (
              <div>
                <dt className="text-white/60">Масса</dt>
                <dd className="font-mono-tabular font-medium text-white mt-0.5">
                  {product.weight}
                </dd>
              </div>
              )}
              {product.ports && (
              <div className="col-span-2">
                <dt className="text-white/60">Порты и разъёмы</dt>
                <dd className="font-medium text-white mt-0.5">{product.ports}</dd>
              </div>
              )}
            </dl>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-white/60">
                <span>{product.brand}</span>
                <span aria-hidden="true">·</span>
                <span>{product.grade}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#00FF19]">В наличии: {product.stockQty} шт.</span>
              </div>

              <h2
                id="pdp-modal-title"
                className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5 tracking-tight"
              >
                {product.name}
              </h2>

              <div className="mt-2.5 flex flex-wrap items-baseline gap-3">
                <span className="font-mono-tabular text-2xl font-bold text-white">
                  {formatSom(unitPrice)}
                </span>
                <span className="text-xs text-white/60">за 1 шт.</span>
                {cashbackRate > 0 && (
                  <span className="font-mono-tabular text-xs font-semibold text-[#00FF19]">
                    Кэшбэк {Math.round(cashbackRate * 100)}% · {formatSom(cashbackAmount)}
                  </span>
                )}
              </div>

              {/* Packaging: every laptop comes with the same free gifts */}
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-white/60 mb-2">
                  Комплектация
                </div>
                <div className="p-3 rounded-lg border border-[#00FF19] bg-[#00FF19]/10">
                  <div className="text-xs font-semibold text-white">{activePackaging.label}</div>
                  <div className="text-[11px] text-white/60 mt-1 leading-snug">
                    {product.grade === 'Привозной' ? 'Без оригинальной коробки. ' : ''}В подарок к ноутбуку:
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {GIFT_ITEMS.map((gift) => (
                      <span
                        key={gift}
                        className="px-2 py-1 rounded-md bg-black border border-[#00FF19]/40 text-[11px] font-medium text-white"
                      >
                        🎁 {gift}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* RAM / SSD Selector */}
              <div className="mt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-white/60 mb-2">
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
                        className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00FF19] ${
                          active
                            ? 'border-[#00FF19] bg-[#00FF19]/10 text-white font-semibold'
                            : 'border-white/15 bg-black text-white hover:border-[#00FF19]'
                        }`}
                      >
                        <span className="font-mono-tabular">{cfg.label}</span>
                        {cfg.priceDelta > 0 && (
                          <span className="ml-1.5 text-white/60 font-mono-tabular">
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
                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs text-white">
                  <input
                    type="checkbox"
                    checked={engraving}
                    onChange={(e) => setEngraving(e.target.checked)}
                    className="w-4 h-4 rounded border-white/15 text-[#00FF19] focus:ring-[#00FF19]"
                  />
                  <span>
                    Лазерная гравировка клавиатуры RU/EN{' '}
                    <span className="font-mono-tabular text-white/60">
                      (+{formatSom(ENGRAVING_PRICE)})
                    </span>
                  </span>
                </label>
              </div>

              {/* Quantity & Wholesale Tier Selector */}
              <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/60 mb-1.5">
                    Количество (кэшбэк 3% от 5 шт. · 5% от 10 шт.)
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center border border-white/15 rounded-lg">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Уменьшить количество"
                        className="w-9 h-9 flex items-center justify-center hover:bg-white/10"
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
                        className="w-9 h-9 flex items-center justify-center hover:bg-white/10"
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
                              ? 'border-[#00FF19] bg-[#00FF19]/10 text-white font-semibold'
                              : 'border-white/15 text-white/75 hover:bg-white/10'
                          }`}
                        >
                          {preset} шт.{preset === 5 ? ' (кэшбэк 3%)' : preset === 10 ? ' (кэшбэк 5%)' : ''}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] text-white/60">Итого по позиции</div>
                  <div className="font-mono-tabular text-lg font-bold text-white">
                    {formatSom(totalBatchPrice)}
                  </div>
                  {cashbackAmount > 0 && (
                    <div className="text-[11px] font-mono-tabular font-semibold text-[#00FF19]">
                      Кэшбэк {formatSom(cashbackAmount)}
                    </div>
                  )}
                </div>
              </div>

              {/* Specs mini table */}
              <dl className="mt-4 pt-3 border-t border-white/15 space-y-1.5 text-xs">
                {product.cpu && (
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Процессор</dt>
                  <dd className="font-medium text-white text-right">{product.cpu}</dd>
                </div>
                )}
                {product.gpu && (
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Графика</dt>
                  <dd className="font-medium text-white text-right">{product.gpu}</dd>
                </div>
                )}
                {product.display && (
                <div className="flex justify-between gap-4">
                  <dt className="text-white/60">Дисплей</dt>
                  <dd className="font-medium text-white text-right">{product.display}</dd>
                </div>
                )}
              </dl>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-white/15">
              <button
                type="button"
                onClick={handleAdd}
                className="flex-1 min-w-[210px] py-3 px-6 rounded-full bg-[#00FF19] hover:brightness-110 text-black text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00FF19]"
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
                  `Здравствуйте! Интересует ${product.name} (${product.sku}): ${activeConfig?.label ?? ''}, ${activePackaging.label} + подарки (${GIFT_ITEMS.join(', ').toLowerCase()})${engraving ? ', с гравировкой RU/EN' : ''}, количество: ${quantity} шт. (${formatSom(totalBatchPrice)}).`
                )}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Написать в WhatsApp по ${product.name}`}
                title="Написать в WhatsApp"
                className="py-3 px-4 rounded-lg border border-[#25D366]/50 bg-transparent hover:bg-[#25D366] text-[#25D366] hover:text-black text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={() => onToggleCompare(product.id)}
                className={`py-3 px-4 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00FF19] ${
                  isCompared
                    ? 'border-[#00FF19] bg-[#00FF19]/10 text-white'
                    : 'border-white/15 bg-black hover:bg-white/10 text-white'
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
