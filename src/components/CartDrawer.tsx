import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Instagram,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  ENGRAVING_PRICE,
  formatSom,
  getWhatsAppUrl,
  getWholesaleDiscountRate,
  INSTAGRAM_URL,
  LAPTOPS,
  PACKAGING_OPTIONS,
  PackagingOption,
  WHATSAPP_DISPLAY,
} from '../data/laptops';
import { ProductImage } from './ProductImage';
import { WhatsAppIcon } from './WhatsAppIcon';

export interface CartItem {
  key: string;
  productId: string;
  configId: string;
  packagingId: PackagingOption['id'];
  engraving: boolean;
  quantity: number;
}

export interface ConfirmedOrder {
  orderNumber: string;
  customerName: string;
  phone: string;
  address: string;
  paymentMethod: 'cod' | 'transfer';
  totalUnits: number;
  total: number;
  itemsSummary: { name: string; configLabel: string; quantity: number; lineTotal: number }[];
}

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const FREE_DELIVERY_THRESHOLD = 75000;
const DELIVERY_FEE = 500;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'transfer'>('cod');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<ConfirmedOrder | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const resolvedItems = items
    .map((item) => {
      const product = LAPTOPS.find((p) => p.id === item.productId);
      if (!product) return null;
      const config = product.configs.find((c) => c.id === item.configId) ?? product.configs[0];
      const pkg =
        PACKAGING_OPTIONS.find((p) => p.id === item.packagingId) ?? PACKAGING_OPTIONS[1];
      const unitPrice =
        product.basePrice +
        (config?.priceDelta ?? 0) +
        pkg.priceDelta +
        (item.engraving ? ENGRAVING_PRICE : 0);
      return {
        ...item,
        product,
        config,
        pkg,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const totalUnits = resolvedItems.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotal = resolvedItems.reduce((sum, entry) => sum + entry.lineTotal, 0);

  const wholesaleRate = getWholesaleDiscountRate(totalUnits);
  const wholesaleDiscount = Math.round(subtotal * wholesaleRate);
  const afterWholesale = subtotal - wholesaleDiscount;
  const promoDiscount = promoApplied ? Math.round(afterWholesale * 0.03) : 0;
  const afterAllDiscounts = afterWholesale - promoDiscount;
  const deliveryCost =
    resolvedItems.length === 0 || afterAllDiscounts >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const grandTotal = afterAllDiscounts + deliveryCost;

  const unitsToTier5 = Math.max(0, 5 - totalUnits);
  const unitsToTier10 = Math.max(0, 10 - totalUnits);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (code === 'MEGA5') {
      setPromoApplied(true);
      setPromoMessage('Дополнительная скидка 3% по промокоду MEGA5 применена');
    } else if (!code) {
      setPromoApplied(false);
      setPromoMessage(null);
    } else {
      setPromoApplied(false);
      setPromoMessage('Промокод не найден (попробуйте MEGA5)');
    }
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setFormError('Пожалуйста, заполните имя/компанию, телефон и адрес доставки.');
      return;
    }
    setFormError(null);
    const orderNum = `ML-${new Date().getFullYear()}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;
    setConfirmedOrder({
      orderNumber: orderNum,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      paymentMethod,
      totalUnits,
      total: grandTotal,
      itemsSummary: resolvedItems.map((entry) => ({
        name: entry.product.name,
        configLabel: `${entry.config.label} · ${entry.pkg.label}${
          entry.engraving ? ' · RU/EN гравировка' : ''
        }`,
        quantity: entry.quantity,
        lineTotal: entry.lineTotal,
      })),
    });
    onClearCart();
    setCheckoutOpen(false);
    setPromoApplied(false);
    setPromoInput('');
    setPromoMessage(null);
  };

  const handleResetAndClose = () => {
    setConfirmedOrder(null);
    setCheckoutOpen(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Заказ Megaline"
      onClick={handleResetAndClose}
    >
      <aside
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-[#E4E4DF] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#EAEAE4]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#111317]" />
            <h2 className="font-display text-xl font-bold text-[#111317]">
              Ваш заказ{totalUnits > 0 ? ` (${totalUnits} шт.)` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Закрыть заказ"
            className="w-9 h-9 rounded-lg hover:bg-[#F3F3EE] text-[#111317] flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mix & Match Wholesale Progress Strip */}
        {!confirmedOrder && resolvedItems.length > 0 && (
          <div className="px-6 py-3 bg-[#F7F7F5] border-b border-[#EAEAE4] text-xs">
            {totalUnits < 5 ? (
              <div className="text-[#4B515C]">
                Mix & Match опт: добавьте ещё{' '}
                <span className="font-mono-tabular font-semibold text-[#111317]">
                  {unitsToTier5} шт.
                </span>{' '}
                любых моделей для скидки <span className="font-semibold text-blue-700">5%</span> (от 10 шт. —{' '}
                <span className="font-semibold text-blue-700">10%</span>).
              </div>
            ) : totalUnits < 10 ? (
              <div className="text-emerald-800 font-medium">
                Мелкий опт (5+ шт.): скидка 5% активна · Ещё{' '}
                <span className="font-mono-tabular font-semibold">{unitsToTier10} шт.</span> до скидки 10%.
              </div>
            ) : (
              <div className="text-emerald-800 font-semibold">
                Опт Mix & Match (10+ шт.): максимальная скидка 10% применена.
              </div>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="space-y-5 py-4">
              <div className="flex items-start gap-3 text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-700" />
                <div>
                  <div className="font-display font-bold text-base">
                    Заявка {confirmedOrder.orderNumber} принята
                  </div>
                  <p className="text-xs text-emerald-900/80 mt-1 leading-relaxed">
                    Менеджер Megaline свяжется по номеру {confirmedOrder.phone} для подтверждения
                    наличия ({confirmedOrder.totalUnits} шт.) и времени отгрузки.
                  </p>
                </div>
              </div>

              <div className="border-t border-[#EAEAE4] pt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#575D68]">Покупатель / Компания</span>
                  <span className="font-medium text-[#111317]">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#575D68]">Адрес доставки</span>
                  <span className="font-medium text-[#111317] text-right">{confirmedOrder.address}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#575D68]">Оплата</span>
                  <span className="font-medium text-[#111317]">
                    {confirmedOrder.paymentMethod === 'cod'
                      ? 'При получении (наличными / QR)'
                      : 'Перевод / Безналичный расчёт'}
                  </span>
                </div>
              </div>

              <div className="border-t border-[#EAEAE4] pt-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68]">
                  Позиции заказа
                </div>
                {confirmedOrder.itemsSummary.map((line, i) => (
                  <div key={i} className="flex justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-[#111317]">
                        {line.name} × {line.quantity} шт.
                      </div>
                      <div className="text-[#575D68]">{line.configLabel}</div>
                    </div>
                    <div className="font-mono-tabular font-semibold text-[#111317] shrink-0">
                      {formatSom(line.lineTotal)}
                    </div>
                  </div>
                ))}
                <div className="flex justify-between pt-3 border-t border-[#EAEAE4] text-sm font-semibold">
                  <span>Итого к оплате</span>
                  <span className="font-mono-tabular">{formatSom(confirmedOrder.total)}</span>
                </div>
              </div>

              <div className="space-y-2.5">
                <a
                  href={getWhatsAppUrl(
                    `Здравствуйте! Заявка ${confirmedOrder.orderNumber} (${confirmedOrder.customerName}): ${confirmedOrder.itemsSummary
                      .map((i) => `${i.name} × ${i.quantity} шт.`)
                      .join(', ')}. Итого: ${formatSom(confirmedOrder.total)}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-lg bg-[#25D366] hover:bg-[#1EB958] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>Отправить заявку в WhatsApp ({WHATSAPP_DISPLAY})</span>
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-lg border border-[#DCDCD5] bg-white hover:bg-[#F7F7F5] text-[#111317] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Instagram className="w-4 h-4 text-blue-700" />
                  <span>Написать в Instagram @megaline_mobi</span>
                </a>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="w-full py-3 rounded-lg bg-[#111317] hover:bg-[#272B33] text-white text-sm font-semibold transition-colors"
                >
                  Вернуться в каталог
                </button>
              </div>
            </div>
          ) : resolvedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[#F3F3EE] mx-auto flex items-center justify-center text-[#575D68]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="font-display text-lg font-semibold text-[#111317]">
                Заказ пока пуст
              </div>
              <p className="text-sm text-[#575D68] max-w-xs mx-auto">
                Выбирайте от 1 ноутбука в розницу или комбинируйте разные модели Mix & Match (от 5 и
                10 шт.) для оптовой скидки до 10%.
              </p>
            </div>
          ) : checkoutOpen ? (
            <form id="megaline-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#EAEAE4]">
                <span className="font-display text-base font-semibold text-[#111317]">
                  Оформление заявки
                </span>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Назад к списку
                </button>
              </div>

              {formError && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#575D68] mb-1">
                  Имя или название магазина / компании
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Азамат Токтосунов / TechShop KG"
                  className="w-full rounded-lg border border-[#DCDCD5] px-3.5 py-2.5 text-sm text-[#111317] focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#575D68] mb-1">
                  Телефон / WhatsApp
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+996 (700) 123-456"
                  className="w-full rounded-lg border border-[#DCDCD5] px-3.5 py-2.5 text-sm font-mono-tabular text-[#111317] focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#575D68] mb-1">
                  Город и адрес доставки
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Бишкек, ул. Киевская, д. 45 / самовывоз"
                  className="w-full rounded-lg border border-[#DCDCD5] px-3.5 py-2.5 text-sm text-[#111317] focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <div className="text-xs font-medium text-[#575D68] mb-2">Способ оплаты</div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                      paymentMethod === 'cod'
                        ? 'border-blue-700 bg-blue-50/70 text-blue-950 font-semibold'
                        : 'border-[#DCDCD5] text-[#111317] hover:bg-[#F7F7F5]'
                    }`}
                  >
                    При получении (наличными / MBank / Элсом после проверки)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transfer')}
                    className={`text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
                      paymentMethod === 'transfer'
                        ? 'border-blue-700 bg-blue-50/70 text-blue-950 font-semibold'
                        : 'border-[#DCDCD5] text-[#111317] hover:bg-[#F7F7F5]'
                    }`}
                  >
                    Оптовый расчёт / счёт на оплату для бизнеса
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {resolvedItems.map((entry) => (
                <div
                  key={entry.key}
                  className="flex gap-3.5 pb-4 border-b border-[#EAEAE4] last:border-b-0"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#EFEFE9] shrink-0">
                    <ProductImage
                      src={entry.product.image}
                      alt={entry.product.imageAlt}
                      title={entry.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#111317] truncate">
                        {entry.product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(entry.key)}
                        aria-label={`Удалить ${entry.product.name}`}
                        className="text-[#575D68] hover:text-rose-700 p-1 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-[#575D68] mt-0.5">
                      {entry.config.label} · {entry.pkg.label}
                      {entry.engraving ? ' · RU/EN' : ''}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-[#DFDFD8] rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.key, -1)}
                          aria-label="Уменьшить количество"
                          className="w-8 h-8 flex items-center justify-center text-[#111317] hover:bg-[#F3F3EE]"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-xs font-mono-tabular font-semibold">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.key, 1)}
                          aria-label="Увеличить количество"
                          className="w-8 h-8 flex items-center justify-center text-[#111317] hover:bg-[#F3F3EE]"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono-tabular text-sm font-semibold text-[#111317]">
                        {formatSom(entry.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Promo Code Input */}
              <form onSubmit={handleApplyPromo} className="pt-2">
                <label className="block text-xs text-[#575D68] mb-1.5">
                  Промокод (например, <span className="font-mono-tabular">MEGA5</span>)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Введите код"
                    className="flex-1 rounded-lg border border-[#DCDCD5] px-3 py-2 text-xs font-mono-tabular uppercase text-[#111317] focus:border-blue-700 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg border border-[#DCDCD5] bg-[#F7F7F5] hover:bg-[#EAEAE4] text-xs font-semibold text-[#111317] transition-colors whitespace-nowrap shrink-0"
                  >
                    Применить
                  </button>
                </div>
                {promoMessage && (
                  <p
                    className={`mt-1.5 text-xs ${
                      promoApplied ? 'text-emerald-700' : 'text-[#575D68]'
                    }`}
                  >
                    {promoMessage}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {!confirmedOrder && resolvedItems.length > 0 && (
          <div className="border-t border-[#EAEAE4] bg-[#FBFBF9] px-6 py-5 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#575D68]">
                <span>Товары ({totalUnits} шт.)</span>
                <span className="font-mono-tabular text-[#111317]">{formatSom(subtotal)}</span>
              </div>
              {wholesaleDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Оптовая скидка Mix & Match ({Math.round(wholesaleRate * 100)}%)</span>
                  <span className="font-mono-tabular">−{formatSom(wholesaleDiscount)}</span>
                </div>
              )}
              {promoDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Промокод MEGA5 (3%)</span>
                  <span className="font-mono-tabular">−{formatSom(promoDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#575D68]">
                <span>Доставка по Бишкеку / КР</span>
                <span className="font-mono-tabular text-[#111317]">
                  {deliveryCost === 0 ? 'Бесплатно' : formatSom(deliveryCost)}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-baseline pt-2 border-t border-[#EAEAE4]">
              <span className="text-sm font-semibold text-[#111317]">Итого</span>
              <span className="font-mono-tabular text-xl font-bold text-[#111317]">
                {formatSom(grandTotal)}
              </span>
            </div>

            {checkoutOpen ? (
              <button
                type="submit"
                form="megaline-checkout-form"
                className="w-full py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
              >
                Подтвердить заказ · {formatSom(grandTotal)}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="w-full py-3 px-4 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition-colors"
              >
                Перейти к оформлению
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
