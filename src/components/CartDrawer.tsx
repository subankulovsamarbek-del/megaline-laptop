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
  getCashbackRate,
  INSTAGRAM_URL,
  PACKAGING_OPTIONS,
  PackagingOption,
  productAlt,
  WHATSAPP_DISPLAY,
} from '../data/laptops';
import { useCatalog } from '../data/catalog';
import { pcs, trData, useLang } from '../i18n';
import { ProductImage } from './ProductImage';
import { localizedStore, STORE_BRANCHES } from './LocationsSection';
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
  /** Delivery address; empty when the customer picks the order up. */
  address: string;
  /** Store where the customer picks the order up; null for delivery. */
  pickupStoreId: string | null;
  paymentMethod: 'cod' | 'transfer';
  totalUnits: number;
  total: number;
  delivery: number;
  cashback: number;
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

const FREE_DELIVERY_THRESHOLD = 50000;
const DELIVERY_FEE = 300;

/** Look of a button that is one of several choices in the form. */
const choiceClass = (active: boolean): string =>
  `text-left px-3.5 py-2.5 rounded-lg border text-xs transition-colors ${
    active
      ? 'border-[#00FF19] bg-[#00FF19]/10 text-white font-semibold'
      : 'border-white/15 text-white hover:bg-white/10'
  }`;

export function CartDrawer({
  open,
  items,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
}: CartDrawerProps) {
  const { lang, t } = useLang();
  const laptops = useCatalog();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [handover, setHandover] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState('');
  const [pickupStoreId, setPickupStoreId] = useState<string | null>(null);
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

  /** City and address of a store in the current language. */
  const storeLine = (id: string | null): string => {
    const store = STORE_BRANCHES.find((s) => s.id === id);
    if (!store) return '';
    const { city, address: street } = localizedStore(store, lang);
    return `${city}, ${street}`;
  };

  /** The whole request as WhatsApp text: everything the shop needs to call back and deliver. */
  const orderMessage = (order: ConfirmedOrder): string =>
    [
      t(
        `Здравствуйте! Хочу оформить заказ ${order.orderNumber} в Megaline.`,
        `Hello! I'd like to place order ${order.orderNumber} at Megaline.`,
        `Саламатсызбы! Megaline’дан ${order.orderNumber} заказын бергим келет.`
      ),
      '',
      ...order.itemsSummary.map(
        (i, n) => `${n + 1}. ${i.name} (${i.configLabel}) × ${i.quantity} ${pcs()} = ${formatSom(i.lineTotal)}`
      ),
      '',
      order.pickupStoreId
        ? `${t('Самовывоз', 'Store pickup', 'Өзүм алып кетем')}: ${storeLine(order.pickupStoreId)}`
        : `${t('Доставка', 'Delivery', 'Жеткирүү')}: ${
            order.delivery === 0 ? t('Бесплатно', 'Free') : formatSom(order.delivery)
          }`,
      `${t('Итого', 'Total')}: ${formatSom(order.total)}`,
      ...(order.cashback > 0 ? [`${t('Кэшбэк', 'Cashback')}: ${formatSom(order.cashback)}`] : []),
      '',
      `${t('Имя', 'Name', 'Аты')}: ${order.customerName}`,
      `${t('Телефон', 'Phone', 'Телефон')}: ${order.phone}`,
      ...(order.pickupStoreId ? [] : [`${t('Адрес', 'Address', 'Дареги')}: ${order.address}`]),
      `${t('Оплата', 'Payment')}: ${
        order.paymentMethod === 'cod'
          ? t('При получении (наличными / QR)', 'On receipt (cash / QR)')
          : t('Перевод / Безналичный расчёт', 'Bank transfer / invoice')
      }`,
    ].join('\n');

  const resolvedItems = items
    .map((item) => {
      const product = laptops.find((p) => p.id === item.productId);
      if (!product) return null;
      const config = product.configs.find((c) => c.id === item.configId) ?? product.configs[0];
      const pkg =
        PACKAGING_OPTIONS.find((p) => p.id === item.packagingId) ?? PACKAGING_OPTIONS[0];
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

  // No discounts: the full price is paid and bulk orders earn cashback.
  const cashbackRate = getCashbackRate(totalUnits);
  const cashbackAmount = Math.round(subtotal * cashbackRate);
  const deliveryFee =
    resolvedItems.length === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
  const deliveryCost = handover === 'pickup' ? 0 : deliveryFee;
  const grandTotal = subtotal + deliveryCost;

  const unitsToTier5 = Math.max(0, 5 - totalUnits);
  const unitsToTier10 = Math.max(0, 10 - totalUnits);

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const pickup = handover === 'pickup';
    if (!customerName.trim() || !phone.trim() || !(pickup ? pickupStoreId : address.trim())) {
      setFormError(
        pickup
          ? t(
              'Пожалуйста, заполните имя/компанию и телефон и выберите филиал.',
              'Please fill in your name/company and phone and choose a store.',
              'Сураныч, атыңызды же компанияны, телефонду толтуруп, филиалды тандаңыз.'
            )
          : t(
              'Пожалуйста, заполните имя/компанию, телефон и адрес доставки.',
              'Please fill in your name/company, phone and delivery address.'
            )
      );
      return;
    }
    setFormError(null);
    const orderNum = `ML-${new Date().getFullYear()}-${String(
      Math.floor(1000 + Math.random() * 9000)
    )}`;
    const order: ConfirmedOrder = {
      orderNumber: orderNum,
      customerName: customerName.trim(),
      phone: phone.trim(),
      address: pickup ? '' : address.trim(),
      pickupStoreId: pickup ? pickupStoreId : null,
      paymentMethod,
      totalUnits,
      total: grandTotal,
      delivery: deliveryCost,
      cashback: cashbackAmount,
      itemsSummary: resolvedItems.map((entry) => ({
        name: entry.product.name,
        configLabel: `${trData(entry.config.label)} · ${entry.pkg.label}${
          entry.engraving ? t(' · RU/EN гравировка', ' · RU/EN engraving') : ''
        }`,
        quantity: entry.quantity,
        lineTotal: entry.lineTotal,
      })),
    };
    setConfirmedOrder(order);
    setCheckoutOpen(false);
    // The order reaches the shop only through WhatsApp, so open it right away. If the browser
    // blocks the new tab, the button on the next screen does the same.
    window.open(getWhatsAppUrl(orderMessage(order)), '_blank', 'noopener,noreferrer');
  };

  // The cart is emptied only once the customer says the message was sent.
  const handleSent = () => {
    onClearCart();
    handleResetAndClose();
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
      aria-label={t('Заказ Megaline', 'Megaline order')}
      onClick={handleResetAndClose}
    >
      <aside
        className="w-full max-w-md bg-black h-full flex flex-col border-l border-white/15 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/15">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-white" />
            <h2 className="font-display text-xl font-bold text-white">
              {t('Ваш заказ', 'Your order')}
              {totalUnits > 0 ? ` (${totalUnits} ${pcs()})` : ''}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label={t('Закрыть заказ', 'Close order')}
            className="w-9 h-9 rounded-lg hover:bg-white/10 text-white flex items-center justify-center transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cashback progress strip */}
        {!confirmedOrder && resolvedItems.length > 0 && (
          <div className="px-6 py-3 bg-white/5 border-b border-white/15 text-xs">
            {totalUnits < 5 ? (
              <div className="text-white/75">
                {lang === 'ky' ? (
                  <>
                    <span className="font-semibold text-[#00FF19]">3%</span> кэшбэк үчүн каалаган моделден дагы{' '}
                    <span className="font-mono-tabular font-semibold text-white">{unitsToTier5} даана</span> кошуңуз
                    (10 даанадан — <span className="font-semibold text-[#00FF19]">5%</span>).
                  </>
                ) : (
                  <>
                    {t('Добавьте ещё', 'Add')}{' '}
                    <span className="font-mono-tabular font-semibold text-white">
                      {unitsToTier5} {pcs()}
                    </span>{' '}
                    {t('любых моделей для кэшбэка', 'more of any model for')}{' '}
                    <span className="font-semibold text-[#00FF19]">3%</span>{' '}
                    {t('(от 10 шт. —', 'cashback (from 10 pcs —')}{' '}
                    <span className="font-semibold text-[#00FF19]">5%</span>).
                  </>
                )}
              </div>
            ) : totalUnits < 10 ? (
              <div className="text-[#00FF19] font-medium">
                {lang === 'ky' ? (
                  <>
                    5 даанадан: 3% кэшбэк · 5% кэшбэкке дагы{' '}
                    <span className="font-mono-tabular font-semibold">{unitsToTier10} даана</span> калды.
                  </>
                ) : (
                  <>
                    {t('От 5 шт.: кэшбэк 3% · Ещё', 'From 5 pcs: 3% cashback · Add')}{' '}
                    <span className="font-mono-tabular font-semibold">
                      {unitsToTier10} {pcs()}
                    </span>{' '}
                    {t('до кэшбэка 5%.', 'more for 5% cashback.')}
                  </>
                )}
              </div>
            ) : (
              <div className="text-[#00FF19] font-semibold">
                {t('От 10 шт.: максимальный кэшбэк 5%.', 'From 10 pcs: maximum 5% cashback.', '10 даанадан: эң жогорку кэшбэк 5%.')}
              </div>
            )}
          </div>
        )}

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {confirmedOrder ? (
            <div className="space-y-5 py-4">
              <div className="flex items-start gap-3 text-[#00FF19] bg-[#00FF19]/10 border border-[#00FF19]/40 rounded-xl p-4">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#00FF19]" />
                <div>
                  <div className="font-display font-bold text-base">
                    {t('Остался один шаг', 'One step left', 'Бир кадам калды')}
                  </div>
                  <p className="text-xs text-white/70 mt-1 leading-relaxed">
                    {t(
                      'Нажмите «Отправить» в WhatsApp. Если он не открылся, нажмите зелёную кнопку ниже. Без этого сообщения магазин не увидит ваш заказ.',
                      'Press Send in WhatsApp. If it did not open, tap the green button below. Without this message the shop will not see your order.',
                      'WhatsApp’та «Жөнөтүү» баскычын басыңыз. Ал ачылбаса, төмөнкү жашыл баскычты басыңыз. Бул билдирүүсүз дүкөн заказыңызды көрбөйт.'
                    )}
                  </p>
                </div>
              </div>

              <div className="border-t border-white/15 pt-4 space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-white/60">{t('Покупатель / Компания', 'Customer / Company')}</span>
                  <span className="font-medium text-white">{confirmedOrder.customerName}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/60">{t('Телефон', 'Phone', 'Телефон')}</span>
                  <span className="font-medium text-white text-right">{confirmedOrder.phone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-white/60">
                    {confirmedOrder.pickupStoreId
                      ? t('Самовывоз', 'Store pickup', 'Өзүм алып кетем')
                      : t('Адрес доставки', 'Delivery address')}
                  </span>
                  <span className="font-medium text-white text-right">
                    {confirmedOrder.pickupStoreId ? storeLine(confirmedOrder.pickupStoreId) : confirmedOrder.address}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">{t('Оплата', 'Payment')}</span>
                  <span className="font-medium text-white">
                    {confirmedOrder.paymentMethod === 'cod'
                      ? t('При получении (наличными / QR)', 'On receipt (cash / QR)')
                      : t('Перевод / Безналичный расчёт', 'Bank transfer / invoice')}
                  </span>
                </div>
              </div>

              <div className="border-t border-white/15 pt-4 space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-white/60">
                  {t('Позиции заказа', 'Order items')}
                </div>
                {confirmedOrder.itemsSummary.map((line, i) => (
                  <div key={i} className="flex justify-between gap-3 text-xs">
                    <div>
                      <div className="font-medium text-white">
                        {line.name} × {line.quantity} {pcs()}
                      </div>
                      <div className="text-white/60">{line.configLabel}</div>
                    </div>
                    <div className="font-mono-tabular font-semibold text-white shrink-0">
                      {formatSom(line.lineTotal)}
                    </div>
                  </div>
                ))}
                <div className="flex justify-between pt-3 border-t border-white/15 text-sm font-semibold">
                  <span>{t('Итого к оплате', 'Total to pay')}</span>
                  <span className="font-mono-tabular">{formatSom(confirmedOrder.total)}</span>
                </div>
                {confirmedOrder.cashback > 0 && (
                  <div className="flex justify-between text-xs font-semibold text-[#00FF19]">
                    <span>{t('Ваш кэшбэк', 'Your cashback')}</span>
                    <span className="font-mono-tabular">{formatSom(confirmedOrder.cashback)}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2.5">
                <a
                  href={getWhatsAppUrl(orderMessage(confirmedOrder))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-lg bg-[#25D366] hover:bg-[#1EB958] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>
                    {t('Отправить заявку в WhatsApp', 'Send the order on WhatsApp')} ({WHATSAPP_DISPLAY})
                  </span>
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 px-4 rounded-lg border border-white/15 bg-black hover:bg-white/10 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Instagram className="w-4 h-4 text-[#00FF19]" />
                  <span>{t('Написать в Instagram', 'Message us on Instagram')} @megaline_mobi</span>
                </a>
                <button
                  type="button"
                  onClick={handleSent}
                  className="w-full py-3 rounded-full bg-white hover:bg-white/85 text-black text-sm font-semibold transition-colors"
                >
                  {t('Сообщение отправлено', 'I have sent it', 'Билдирүү жөнөтүлдү')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmedOrder(null);
                    setCheckoutOpen(true);
                  }}
                  className="w-full py-2 text-xs font-medium text-[#00FF19] hover:underline"
                >
                  {t('Изменить заказ', 'Change the order', 'Заказды өзгөртүү')}
                </button>
              </div>
            </div>
          ) : resolvedItems.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-xl bg-white/5 mx-auto flex items-center justify-center text-white/60">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <div className="font-display text-lg font-semibold text-white">
                {t('Заказ пока пуст', 'Your order is empty')}
              </div>
              <p className="text-sm text-white/60 max-w-xs mx-auto">
                {t(
                  'Выбирайте от 1 ноутбука. К каждому в подарок сумка, коврик и мышка. От 5 шт. — кэшбэк 3%, от 10 шт. — 5%.',
                  'Order from 1 laptop. Each comes with a free bag, mouse pad and mouse. 3% cashback from 5 pcs, 5% from 10 pcs.'
                )}
              </p>
            </div>
          ) : checkoutOpen ? (
            <form id="megaline-checkout-form" onSubmit={handleSubmitOrder} className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-white/15">
                <span className="font-display text-base font-semibold text-white">
                  {t('Оформление заявки', 'Checkout')}
                </span>
                <button
                  type="button"
                  onClick={() => setCheckoutOpen(false)}
                  className="text-xs font-medium text-[#00FF19] hover:underline"
                >
                  {t('Назад к списку', 'Back to the list')}
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-white/60 mb-1">
                  {t('Имя или название магазина / компании', 'Your name or shop / company name')}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t('Азамат Токтосунов / TechShop KG', 'Azamat Toktosunov / TechShop KG')}
                  className="w-full rounded-lg border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#00FF19] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-white/60 mb-1">
                  {t('Телефон / WhatsApp', 'Phone / WhatsApp')}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+996 (700) 123-456"
                  className="w-full rounded-lg border border-white/15 px-3.5 py-2.5 text-sm font-mono-tabular text-white focus:border-[#00FF19] focus:outline-none"
                />
              </div>

              <div>
                <div className="text-xs font-medium text-white/60 mb-2">
                  {t('Как получить заказ', 'How to get your order', 'Заказды кантип аласыз')}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(['delivery', 'pickup'] as const).map((option) => {
                    const fee = option === 'pickup' ? 0 : deliveryFee;
                    return (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={handover === option}
                        onClick={() => {
                          setHandover(option);
                          setFormError(null);
                        }}
                        className={choiceClass(handover === option)}
                      >
                        <span className="block text-sm">
                          {option === 'pickup'
                            ? t('Заберу сам', 'I’ll pick it up', 'Өзүм алып кетем')
                            : t('Доставка', 'Delivery', 'Жеткирүү')}
                        </span>
                        <span className="block mt-0.5 font-normal text-white/60">
                          {fee === 0 ? t('Бесплатно', 'Free') : formatSom(fee)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {handover === 'pickup' ? (
                <div>
                  <div className="text-xs font-medium text-white/60 mb-2">
                    {t('Выберите филиал', 'Choose a store', 'Филиалды тандаңыз')}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {STORE_BRANCHES.map((branch) => {
                      const store = localizedStore(branch, lang);
                      return (
                        <button
                          key={store.id}
                          type="button"
                          aria-pressed={pickupStoreId === store.id}
                          onClick={() => {
                            setPickupStoreId(store.id);
                            setFormError(null);
                          }}
                          className={choiceClass(pickupStoreId === store.id)}
                        >
                          <span className="block text-sm">{store.city}</span>
                          <span className="block mt-0.5 font-normal text-white/60">
                            {store.address} · {store.hours}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-2 text-xs text-white/60">
                    {t(
                      'Перед приездом дождитесь ответа в WhatsApp: мы подтвердим, что ноутбук готов.',
                      'Please wait for our WhatsApp reply before you come: we will confirm that your laptop is ready.',
                      'Келерден мурун WhatsApp’тагы жоопту күтүңүз: ноутбук даяр экенин ырастайбыз.'
                    )}
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-white/60 mb-1">
                    {t('Город и адрес доставки', 'City and delivery address')}
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={t('Бишкек, ул. Киевская, д. 45', 'Bishkek, 45 Kievskaya St.')}
                    className="w-full rounded-lg border border-white/15 px-3.5 py-2.5 text-sm text-white focus:border-[#00FF19] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <div className="text-xs font-medium text-white/60 mb-2">{t('Способ оплаты', 'Payment method')}</div>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cod')}
                    className={choiceClass(paymentMethod === 'cod')}
                  >
                    {t(
                      'При получении (наличными / MBank / Элсом после проверки)',
                      'On receipt (cash / MBank / Elsom after checking the laptop)'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transfer')}
                    className={choiceClass(paymentMethod === 'transfer')}
                  >
                    {t('Оптовый расчёт / счёт на оплату для бизнеса', 'Wholesale payment / invoice for businesses')}
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {resolvedItems.map((entry) => (
                <div
                  key={entry.key}
                  className="flex gap-3.5 pb-4 border-b border-white/15 last:border-b-0"
                >
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-white/5 shrink-0">
                    <ProductImage
                      src={entry.product.image}
                      alt={productAlt(entry.product)}
                      title={entry.product.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {entry.product.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(entry.key)}
                        aria-label={t(`Удалить ${entry.product.name}`, `Remove ${entry.product.name}`, `${entry.product.name} өчүрүү`)}
                        className="text-white/60 hover:text-rose-400 p-1 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="text-xs text-white/60 mt-0.5">
                      {trData(entry.config.label)} · {entry.pkg.label}
                      {entry.engraving ? ' · RU/EN' : ''}
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-white/15 rounded-md">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.key, -1)}
                          aria-label={t('Уменьшить количество', 'Decrease quantity')}
                          className="w-8 h-8 flex items-center justify-center text-white hover:bg-white/10"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-xs font-mono-tabular font-semibold">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.key, 1)}
                          aria-label={t('Увеличить количество', 'Increase quantity')}
                          className="w-8 h-8 flex items-center justify-center text-white hover:bg-white/10"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="font-mono-tabular text-sm font-semibold text-white">
                        {formatSom(entry.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {!confirmedOrder && resolvedItems.length > 0 && (
          <div className="border-t border-white/15 bg-white/5 px-6 py-5 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-white/60">
                <span>
                  {t('Товары', 'Items')} ({totalUnits} {pcs()})
                </span>
                <span className="font-mono-tabular text-white">{formatSom(subtotal)}</span>
              </div>
              <div className="flex justify-between text-white/60">
                <span>{t('В подарок', 'Free gifts')}</span>
                <span className="text-white">{t('сумка, коврик, мышка', 'bag, mouse pad, mouse')}</span>
              </div>
              <div className="flex justify-between text-white/60">
                <span>
                  {handover === 'pickup'
                    ? t('Самовывоз', 'Store pickup', 'Өзүм алып кетем')
                    : t('Доставка по Бишкеку / КР', 'Delivery in Bishkek / Kyrgyzstan')}
                </span>
                <span className="font-mono-tabular text-white">
                  {deliveryCost === 0 ? t('Бесплатно', 'Free') : formatSom(deliveryCost)}
                </span>
              </div>
            </div>

            <div className="flex justify-between items-baseline pt-2 border-t border-white/15">
              <span className="text-sm font-semibold text-white">{t('Итого', 'Total')}</span>
              <span className="font-mono-tabular text-xl font-bold text-white">
                {formatSom(grandTotal)}
              </span>
            </div>
            {cashbackAmount > 0 && (
              <div className="flex justify-between text-xs font-semibold text-[#00FF19]">
                <span>
                  {t('Кэшбэк', 'Cashback')} {Math.round(cashbackRate * 100)}%
                </span>
                <span className="font-mono-tabular">{formatSom(cashbackAmount)}</span>
              </div>
            )}

            {/* Next to the button, so it is visible however far the form is scrolled. */}
            {checkoutOpen && formError && (
              <div role="alert" className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/40 rounded-lg px-3 py-2">
                {formError}
              </div>
            )}

            {/* The keys keep these two buttons separate: without them React turns the clicked
                button into the submit button and the same click sends the form. */}
            {checkoutOpen ? (
              <button
                key="submit"
                type="submit"
                form="megaline-checkout-form"
                className="w-full py-3 px-4 rounded-full bg-[#00FF19] hover:brightness-110 text-black text-sm font-semibold transition-colors"
              >
                {t('Отправить в WhatsApp', 'Send on WhatsApp', 'WhatsApp’ка жөнөтүү')} · {formatSom(grandTotal)}
              </button>
            ) : (
              <button
                key="checkout"
                type="button"
                onClick={() => setCheckoutOpen(true)}
                className="w-full py-3 px-4 rounded-full bg-[#00FF19] hover:brightness-110 text-black text-sm font-semibold transition-colors"
              >
                {t('Перейти к оформлению', 'Proceed to checkout')}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
