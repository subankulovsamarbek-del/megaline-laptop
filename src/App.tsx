import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  Download,
  Instagram,
  LayoutGrid,
  List,
  Search,
  ShoppingBag,
} from 'lucide-react';
import {
  CpuFamily,
  exportStockCsv,
  formatSom,
  fromPrice,
  getWhatsAppUrl,
  GRADES,
  HERO_IMAGE,
  INSTAGRAM_URL,
  LaptopBrand,
  LaptopGrade,
  LaptopProduct,
  giftItems,
  PackagingOption,
  productAlt,
  ScreenSizeGroup,
  WHATSAPP_DISPLAY,
} from './data/laptops';
import { distinct, useCatalog } from './data/catalog';
import { Lang, LANGS, modelsWord, pcs, trData, useLang } from './i18n';
import { ProductImage } from './components/ProductImage';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { ComparisonSection } from './components/ComparisonSection';
import { FaqSection } from './components/FaqSection';
import { LocationsSection } from './components/LocationsSection';
import { WhatsAppIcon } from './components/WhatsAppIcon';

type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'stock-desc';
type ViewMode = 'grid' | 'table';

const CART_STORAGE_KEY = 'megaline_wholesale_cart_v2';
const COMPARE_STORAGE_KEY = 'megaline_compare_v2';
const MEGALINE_LOGO = '/assets/megaline-logo.png';

/** RU / KG / EN switch in the navigation bar. */
function LangSwitch({ lang, onChange }: { lang: Lang; onChange: (lang: Lang) => void }) {
  return (
    <div
      role="group"
      aria-label={lang === 'en' ? 'Language' : lang === 'ky' ? 'Тил' : 'Язык'}
      className="inline-flex items-center h-9 rounded-full border border-white/15 p-0.5 font-mono-tabular text-[12px]"
    >
      {LANGS.map(({ code, label, name }) => (
        <button
          key={code}
          type="button"
          lang={code}
          title={name}
          aria-label={name}
          aria-pressed={lang === code}
          onClick={() => onChange(code)}
          className={`h-full px-2 sm:px-2.5 rounded-full font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            lang === code ? 'bg-white text-black' : 'text-white/70 hover:text-primary'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function App() {
  const { lang, setLang, t } = useLang();
  // Live catalog from MoySklad (falls back to the demo list); filters are built from what is in it.
  const laptops = useCatalog();
  const brands = useMemo(() => distinct(laptops, (l) => l.brand), [laptops]);
  const cpuFamilies = useMemo(() => distinct(laptops, (l) => l.cpuFamily).sort(), [laptops]);
  const screenSizes = useMemo(() => distinct(laptops, (l) => l.screenSize).sort(), [laptops]);
  const [selectedBrands, setSelectedBrands] = useState<LaptopBrand[]>([]);
  const [selectedGrades, setSelectedGrades] = useState<LaptopGrade[]>([]);
  const [selectedCpus, setSelectedCpus] = useState<CpuFamily[]>([]);
  const [selectedScreens, setSelectedScreens] = useState<ScreenSizeGroup[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  const [activeProduct, setActiveProduct] = useState<LaptopProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [justAddedKey, setJustAddedKey] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore storage errors
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // ignore storage errors
    }
  }, [compareIds]);

  const totalCartUnits = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const totalWarehouseStock = useMemo(
    () => laptops.reduce((sum, item) => sum + item.stockQty, 0),
    [laptops]
  );

  const filteredLaptops = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = laptops.filter((laptop) => {
      if (selectedBrands.length > 0 && !selectedBrands.includes(laptop.brand)) return false;
      if (selectedGrades.length > 0 && !selectedGrades.includes(laptop.grade)) return false;
      if (selectedCpus.length > 0 && !selectedCpus.includes(laptop.cpuFamily)) return false;
      if (selectedScreens.length > 0 && !selectedScreens.includes(laptop.screenSize)) return false;
      if (!query) return true;
      return (
        laptop.name.toLowerCase().includes(query) ||
        laptop.brand.toLowerCase().includes(query) ||
        laptop.sku.toLowerCase().includes(query) ||
        laptop.cpu.toLowerCase().includes(query) ||
        laptop.shortSpec.toLowerCase().includes(query)
      );
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.basePrice - b.basePrice);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.basePrice - a.basePrice);
    if (sortBy === 'stock-desc') return [...list].sort((a, b) => b.stockQty - a.stockQty);
    return [...list].sort((a, b) => a.popularRank - b.popularRank);
  }, [laptops, selectedBrands, selectedGrades, selectedCpus, selectedScreens, searchQuery, sortBy]);

  const comparedProducts = useMemo(
    () =>
      compareIds
        .map((id) => laptops.find((item) => item.id === id))
        .filter((item): item is LaptopProduct => Boolean(item)),
    [laptops, compareIds]
  );

  const activeFilterCount =
    selectedBrands.length +
    selectedGrades.length +
    selectedCpus.length +
    selectedScreens.length +
    (searchQuery.trim() ? 1 : 0);

  const handleResetFilters = () => {
    setSelectedBrands([]);
    setSelectedGrades([]);
    setSelectedCpus([]);
    setSelectedScreens([]);
    setSearchQuery('');
    setSortBy('popular');
  };

  const handleAddToCart = (
    product: LaptopProduct,
    configId?: string,
    packagingId: PackagingOption['id'] = 'gift-kit',
    engraving = false,
    quantity = 1
  ) => {
    const cfgId = configId ?? product.configs[0]?.id ?? '';
    const key = `${product.id}__${cfgId}__${packagingId}__${engraving ? 'ru' : 'en'}`;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(product.stockQty, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          configId: cfgId,
          packagingId,
          engraving,
          quantity: Math.min(product.stockQty, quantity),
        },
      ];
    });

    const feedbackKey = `${product.id}:${quantity}`;
    setJustAddedKey(feedbackKey);
    window.setTimeout(() => {
      setJustAddedKey((curr) => (curr === feedbackKey ? null : curr));
    }, 1200);
  };

  const handleUpdateQty = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          const product = laptops.find((p) => p.id === item.productId);
          const maxQty = product?.stockQty ?? 99;
          return { ...item, quantity: Math.min(maxQty, item.quantity + delta) };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleToggleCompare = (productId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  };

  const brandStats = useMemo(
    () =>
      brands
        .map((brand) => {
          const items = laptops.filter((l) => l.brand === brand);
          return {
            brand,
            models: items.length,
            units: items.reduce((sum, l) => sum + l.stockQty, 0),
            minPrice: Math.min(...items.map((l) => l.basePrice)),
            cpus: distinct(items, (l) => l.cpuFamily).slice(0, 3),
          };
        })
        .sort((a, b) => b.units - a.units),
    [brands, laptops]
  );

  // Scroll-driven tilt of the hero picture, as in the design.
  const heroStageRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onScroll = () => {
      const stage = heroStageRef.current;
      if (!stage) return;
      const progress = Math.min(Math.max(window.scrollY / 600, 0), 1);
      stage.style.transform = `rotateX(${(progress * 8).toFixed(2)}deg) scale(${(1 - progress * 0.04).toFixed(4)})`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const searchRef = useRef<HTMLInputElement>(null);
  const focusSearch = () => {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
    window.setTimeout(() => searchRef.current?.focus(), 350);
  };

  const selectBrandAndScroll = (brand: LaptopBrand | null) => {
    setSelectedBrands(brand ? [brand] : []);
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
  };

  const selectClass =
    'w-full rounded-lg bg-black border border-white/20 text-white text-[15px] py-2 px-3 focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none cursor-pointer';
  const labelClass = 'block font-mono-tabular text-[12px] tracking-[0.6px] text-white/60 mb-1.5';
  const iconBtn =
    'relative inline-flex items-center justify-center w-9 h-9 rounded-full bg-black text-white border border-white/15 transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  return (
    <div id="top" className="min-h-screen flex flex-col bg-black text-white">
      {gmpQuotaExceeded && (
        <div className="bg-amber-500/10 border-b border-amber-500/40 text-amber-200 px-4 py-2.5 text-xs md:text-sm text-center relative z-[60]">
          Google Maps Platform quota reached.
        </div>
      )}

      {/* Floating glass navigation bar */}
      <header className="fixed top-4 left-0 right-0 z-40 px-4 md:px-8 pointer-events-none">
        <nav
          aria-label={t('Основная навигация', 'Main navigation')}
          className="pointer-events-auto max-w-[1360px] mx-auto glass-bar border border-white/15 rounded-full px-4 md:px-6 py-2.5 flex items-center justify-between gap-4"
        >
          <a
            href="#top"
            className="flex items-center gap-3 shrink-0 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={MEGALINE_LOGO}
              alt={t('Логотип Megaline', 'Megaline logo')}
              className="w-9 h-9 rounded-full object-cover border border-white/15 bg-black"
            />
            <span className="hidden min-[400px]:inline font-display text-xl font-medium tracking-tight">MEGALINE</span>
          </a>

          <div className="hidden lg:flex items-center gap-5 font-display text-sm font-semibold tracking-[0.4px]">
            <a href="#catalog" className="text-white/80 hover:text-primary transition-colors">
              {t('Ноутбуки', 'Laptops')}
            </a>
            <a href="#brands" className="text-white/80 hover:text-primary transition-colors">
              {t('Бренды', 'Brands')}
            </a>
            <a href="#gifts" className="text-white/80 hover:text-primary transition-colors">
              {t('Подарки', 'Gifts')}
            </a>
            <a href="#compare" className="text-white/80 hover:text-primary transition-colors">
              {t('Сравнение', 'Compare')}
            </a>
            <a href="#locations" className="text-white/80 hover:text-primary transition-colors">
              {t('Адреса', 'Stores')}
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LangSwitch lang={lang} onChange={setLang} />

            <button type="button" onClick={focusSearch} aria-label={t('Поиск ноутбуков', 'Search laptops')} className={iconBtn}>
              <Search className="w-[18px] h-[18px]" />
            </button>

            <a href="#compare" aria-label={t('Сравнить ноутбуки', 'Compare laptops')} className={`${iconBtn} max-[399px]:hidden`}>
              <ArrowLeftRight className="w-[18px] h-[18px]" />
              {compareIds.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-primary text-black font-mono-tabular text-[11px] flex items-center justify-center">
                  {compareIds.length}
                </span>
              )}
            </a>

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram Megaline"
              className={`${iconBtn} max-sm:hidden`}
            >
              <Instagram className="w-[18px] h-[18px]" />
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={t('Корзина', 'Cart')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-full bg-primary text-black font-display text-sm font-semibold transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <span className="font-mono-tabular text-xs">{totalCartUnits}</span>
            </button>

            <a
              href={getWhatsAppUrl(
                t('Здравствуйте, Megaline! Помогите подобрать ноутбук.', 'Hello, Megaline! Please help me choose a laptop.')
              )}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('Написать в WhatsApp', 'Message us on WhatsApp')}
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-full border border-white/25 text-white font-display text-sm font-semibold hover:border-primary hover:text-primary transition-colors"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section
          id="hero"
          className="relative min-h-screen pt-28 pb-16 px-4 md:px-8 flex flex-col justify-between overflow-hidden bg-black"
        >
          <div className="max-w-[1360px] w-full mx-auto flex-1 flex flex-col items-center justify-center text-center gap-8">
            <div className="flex flex-col items-center gap-4 max-w-4xl">
              <span className="font-mono-tabular text-[12px] tracking-[0.2em] text-primary uppercase">
                {t('Megaline • Опт и розница • Кыргызстан', 'Megaline • Wholesale and retail • Kyrgyzstan')}
              </span>
              <h1 className="font-display font-bold text-white text-balance text-[32px] leading-[36px] tracking-[-0.6px] md:text-[72px] md:leading-[76px] md:tracking-[-1.8px]">
                {t('Каталог новых и привозных ноутбуков', 'New and imported laptops in stock')}
              </h1>
              <p className="text-lg leading-7 text-white/75 max-w-prose text-pretty">
                {t(
                  'HP, Dell, Lenovo, Apple и Microsoft в наличии. К каждому ноутбуку в подарок сумка, коврик и мышка. От 5 шт. — кэшбэк 3%, от 10 шт. — 5%.',
                  'HP, Dell, Lenovo, Apple and Microsoft in stock. Every laptop comes with a free bag, mouse pad and mouse. 3% cashback from 5 pcs, 5% from 10 pcs.'
                )}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <a
                  href="#catalog"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-primary text-black font-display text-sm font-semibold tracking-[0.4px] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span>{t('Смотреть каталог', 'View catalog')}</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => exportStockCsv(filteredLaptops)}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-black text-white border border-white/30 font-display text-sm font-semibold tracking-[0.4px] transition-colors duration-150 hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Download className="w-4 h-4" />
                  <span>{t('Скачать прайс', 'Download price list')}</span>
                </button>
              </div>
            </div>

            {/* Hero stage with tilt-on-scroll */}
            <div className="w-full max-w-5xl hero-perspective mt-2">
              <div
                ref={heroStageRef}
                className="hero-stage relative rounded-3xl border border-white/15 bg-black overflow-hidden green-edge-glow"
              >
                <div className="relative aspect-[16/9] w-full bg-black">
                  <ProductImage
                    src={HERO_IMAGE}
                    alt={t('Коллекция ноутбуков Megaline', 'Megaline laptop collection')}
                    title="Megaline"
                    eager
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 border-t border-white/10 bg-black text-left">
                  <div className="flex items-center gap-6">
                    <div>
                      <span className="block font-mono-tabular text-[12px] text-white/60">{t('КЭШБЭК', 'CASHBACK')}</span>
                      <span className="font-mono-tabular text-sm font-bold text-white">
                        {t('3% от 5 шт. • 5% от 10 шт.', '3% from 5 pcs • 5% from 10 pcs')}
                      </span>
                    </div>
                    <div className="hidden sm:block">
                      <span className="block font-mono-tabular text-[12px] text-white/60">{t('В ПОДАРОК', 'FREE GIFTS')}</span>
                      <span className="font-mono-tabular text-sm font-bold text-white">
                        {t('Сумка • коврик • мышка', 'Bag • mouse pad • mouse')}
                      </span>
                    </div>
                    <div className="hidden md:block">
                      <span className="block font-mono-tabular text-[12px] text-white/60">{t('ДОСТАВКА ПО КР', 'DELIVERY IN KYRGYZSTAN')}</span>
                      <span className="font-mono-tabular text-sm font-bold text-primary">
                        {t('0 СОМ ОТ 50 000', 'FREE FROM 50,000 SOM')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-primary text-black font-mono-tabular text-[12px]">
                      {laptops.length} {modelsWord(laptops.length)}
                    </span>
                    <span className="px-3 py-1 rounded-full border border-white/20 text-white font-mono-tabular text-[12px]">
                      {totalWarehouseStock} {t('шт. на складе', 'pcs in stock')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brands showcase (built from what is in stock) */}
        <section id="brands" aria-label={t('Бренды ноутбуков', 'Laptop brands')} className="py-16 px-4 md:px-8 border-t border-white/10 bg-black">
          <div className="max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="font-mono-tabular text-[12px] tracking-[0.2em] text-primary uppercase">
                  {t('Под каждую задачу', 'For every task')}
                </span>
                <h2 className="font-display font-semibold text-[26px] leading-8 md:text-4xl md:leading-[42px] tracking-[-0.6px] text-white mt-2">
                  {t('Бренды в наличии', 'Brands in stock')}
                </h2>
              </div>
              <p className="text-[15px] leading-6 text-white/70 max-w-md">
                {t(
                  'В нашем каталоге — только ноутбуки: проверенные, протестированные и готовые к работе.',
                  'We sell laptops only: checked, tested and ready to work.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {brandStats.map((b) => (
                <button
                  key={b.brand}
                  type="button"
                  onClick={() => selectBrandAndScroll(b.brand)}
                  className="text-left h-full rounded-2xl bg-black border border-white/15 p-6 flex flex-col justify-between gap-3 transition-colors duration-150 hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div>
                    <span className="font-mono-tabular text-[12px] text-primary uppercase">
                      {b.models} {modelsWord(b.models)} • {b.units} {pcs()}
                    </span>
                    <h3 className="font-display text-xl font-medium text-white mt-1">{trData(b.brand)}</h3>
                    <p className="text-[15px] leading-6 text-white/75 mt-2 text-balance">
                      {b.cpus.map(trData).join(' · ')}
                      {Number.isFinite(b.minPrice) ? ` · ${fromPrice(b.minPrice)}` : ''}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-[12px] text-white/60 flex items-center gap-1">
                    {t(`Выбрать ${trData(b.brand)}`, `Choose ${trData(b.brand)}`, `${trData(b.brand)} тандоо`)}{' '}
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Catalog */}
        <section id="catalog" className="py-16 px-4 md:px-8 border-t border-white/10 bg-black scroll-mt-20">
          <div className="max-w-[1360px] mx-auto">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <span className="font-mono-tabular text-[12px] tracking-[0.2em] text-primary uppercase">
                  {t('В наличии сейчас', 'In stock now')}
                </span>
                <h2 className="font-display font-bold text-[30px] leading-[34px] md:text-[56px] md:leading-[62px] tracking-[-1.2px] text-white mt-2">
                  {t('Соберите свой заказ', 'Build your order')}
                </h2>
              </div>

              <div className="w-full lg:w-96 relative">
                <Search className="w-5 h-5 text-white/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('Поиск: модель, Core i5, MacBook, 16/512...', 'Search: model, Core i5, MacBook, 16/512...')}
                  aria-label={t('Поиск ноутбуков', 'Search laptops')}
                  className="w-full pl-11 pr-4 py-3 rounded-full bg-black border border-white/20 text-white placeholder:text-white/40 text-[15px] focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                />
              </div>
            </div>

            {/* Brand chips */}
            <div className="flex flex-wrap items-center gap-2.5 mb-6">
              {[null, ...brands].map((brand) => {
                const active = brand === null ? selectedBrands.length === 0 : selectedBrands.length === 1 && selectedBrands[0] === brand;
                return (
                  <button
                    key={brand ?? 'all'}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedBrands(brand === null || active ? [] : [brand])}
                    className={`inline-flex items-center px-4 py-2 rounded-full font-display text-sm font-semibold tracking-[0.4px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      active
                        ? 'bg-primary text-black border border-primary'
                        : 'bg-black text-white border border-white/20 hover:border-primary'
                    }`}
                  >
                    {brand === null ? t('Все ноутбуки', 'All laptops') : trData(brand)}
                  </button>
                );
              })}
            </div>

            {/* Spec filter bar */}
            <div className="rounded-2xl border border-white/15 bg-black p-4 md:p-6 mb-8">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label htmlFor="filter-grade" className={labelClass}>{t('Состояние', 'Condition')}</label>
                  <select
                    id="filter-grade"
                    value={selectedGrades[0] ?? ''}
                    onChange={(e) => setSelectedGrades(e.target.value ? [e.target.value as LaptopGrade] : [])}
                    className={selectClass}
                  >
                    <option value="">{t('Любое', 'Any')}</option>
                    {GRADES.map((g) => (
                      <option key={g} value={g}>{trData(g)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-cpu" className={labelClass}>{t('Процессор', 'Processor')}</label>
                  <select
                    id="filter-cpu"
                    value={selectedCpus[0] ?? ''}
                    onChange={(e) => setSelectedCpus(e.target.value ? [e.target.value as CpuFamily] : [])}
                    className={selectClass}
                  >
                    <option value="">{t('Все CPU', 'All CPUs')}</option>
                    {cpuFamilies.map((c) => (
                      <option key={c} value={c}>{trData(c)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-screen" className={labelClass}>{t('Диагональ', 'Screen size')}</label>
                  <select
                    id="filter-screen"
                    value={selectedScreens[0] ?? ''}
                    onChange={(e) => setSelectedScreens(e.target.value ? [e.target.value as ScreenSizeGroup] : [])}
                    className={selectClass}
                  >
                    <option value="">{t('Все экраны', 'All screens')}</option>
                    {screenSizes.map((s) => (
                      <option key={s} value={s}>{trData(s)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-sort" className={labelClass}>{t('Сортировка', 'Sort by')}</label>
                  <select
                    id="filter-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className={selectClass}
                  >
                    <option value="popular">{t('По популярности', 'Most popular')}</option>
                    <option value="price-asc">{t('Сначала дешевле', 'Price: low to high')}</option>
                    <option value="price-desc">{t('Сначала дороже', 'Price: high to low')}</option>
                    <option value="stock-desc">{t('Больше в наличии', 'Most in stock')}</option>
                  </select>
                </div>
                <div>
                  <span className={labelClass}>{t('Вид', 'View')}</span>
                  <div className="grid grid-cols-2 gap-1 rounded-full border border-white/20 p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-pressed={viewMode === 'grid'}
                      className={`py-1.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        viewMode === 'grid' ? 'bg-primary text-black' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      {t('Сетка', 'Grid')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      aria-pressed={viewMode === 'table'}
                      className={`py-1.5 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        viewMode === 'table' ? 'bg-primary text-black' : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                      {t('Прайс', 'List')}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-4 border-t border-white/10">
                <p className="font-mono-tabular text-[12px] text-white/70">
                  {t(
                    `Показано: ${filteredLaptops.length} из ${laptops.length} · цена за ноутбук, сумка, коврик и мышка в подарок`,
                    `Showing ${filteredLaptops.length} of ${laptops.length} · price per laptop, free bag, mouse pad and mouse`,
                    `${laptops.length} ичинен ${filteredLaptops.length} көрсөтүлдү · баасы бир ноутбук үчүн, сумка, коврик жана мышка белекке`
                  )}
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-mono-tabular text-[12px] text-primary hover:underline"
                  >
                    {t('Сбросить фильтры', 'Reset filters')}
                  </button>
                )}
              </div>
            </div>

            {filteredLaptops.length === 0 ? (
              <div className="rounded-2xl border border-white/15 p-12 text-center flex flex-col items-center gap-4">
                <h3 className="font-display text-2xl font-semibold text-white">{t('Подходящих моделей не найдено', 'No matching laptops found')}</h3>
                <p className="text-[15px] text-white/70 max-w-md">
                  {t(
                    'Попробуйте смягчить фильтры по процессору, диагонали или бренду.',
                    'Try loosening the processor, screen size or brand filters.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 rounded-full bg-primary text-black font-display text-sm font-semibold"
                >
                  {t('Сбросить фильтры', 'Reset filters')}
                </button>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
                {filteredLaptops.map((laptop) => {
                  const isAdded1 = justAddedKey === `${laptop.id}:1`;
                  const isAdded5 = justAddedKey === `${laptop.id}:5`;
                  const isCompared = compareIds.includes(laptop.id);

                  return (
                    <article
                      key={laptop.id}
                      className="h-full rounded-2xl bg-black border border-white/15 p-6 flex flex-col justify-between gap-4 transition-colors duration-150 hover:border-primary"
                    >
                      <div className="flex flex-col gap-4">
                        <header className="flex items-start justify-between gap-3">
                          <div>
                            <span className="font-mono-tabular text-[12px] text-primary uppercase tracking-wider">
                              {trData(laptop.brand)} • {trData(laptop.grade)}
                            </span>
                            <h3 className="mt-1">
                              <button
                                type="button"
                                onClick={() => setActiveProduct(laptop)}
                                className="font-display text-xl font-medium text-white text-left hover:text-primary transition-colors"
                              >
                                {laptop.name}
                              </button>
                            </h3>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={getWhatsAppUrl(
                                t(
                                  `Здравствуйте! Интересует ноутбук ${laptop.name} (${laptop.sku}, ${formatSom(laptop.basePrice)}) в Megaline.`,
                                  `Hello! I'm interested in the ${laptop.name} laptop (${laptop.sku}, ${formatSom(laptop.basePrice)}) at Megaline.`,
                                  `Саламатсызбы! Megaline’дагы ${laptop.name} ноутбугу кызыктырат (${laptop.sku}, ${formatSom(laptop.basePrice)}).`
                                )
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t(`Написать в WhatsApp по ${laptop.name}`, `Ask about ${laptop.name} on WhatsApp`, `${laptop.name} боюнча WhatsApp’ка жазуу`)}
                              title={t(`Написать в WhatsApp (${WHATSAPP_DISPLAY})`, `Message us on WhatsApp (${WHATSAPP_DISPLAY})`, `WhatsApp’ка жазуу (${WHATSAPP_DISPLAY})`)}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-white/15 text-white/70 hover:border-[#25D366] hover:text-[#25D366] transition-colors"
                            >
                              <WhatsAppIcon className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleCompare(laptop.id)}
                              aria-label={t(`Сравнить: ${laptop.name}`, `Compare: ${laptop.name}`, `Салыштыруу: ${laptop.name}`)}
                              title={isCompared ? t('Убрать из сравнения', 'Remove from comparison') : t('Сравнить', 'Compare')}
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-colors duration-150 ${
                                isCompared
                                  ? 'border-primary bg-primary text-black'
                                  : 'border-white/15 text-white/70 hover:border-primary hover:text-primary'
                              }`}
                            >
                              <ArrowLeftRight className="w-4 h-4" />
                            </button>
                          </div>
                        </header>

                        <button
                          type="button"
                          onClick={() => setActiveProduct(laptop)}
                          className="group relative w-full aspect-[4/3] rounded-xl bg-black border border-white/10 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <ProductImage
                            src={laptop.image}
                            alt={productAlt(laptop)}
                            title={laptop.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          {laptop.sampleImage && (
                            <span className="absolute bottom-2 left-2 rounded-full bg-black/70 border border-white/15 px-2 py-0.5 font-mono-tabular text-[10px] text-white/80">
                              {t('Фото для примера', 'Sample photo')}
                            </span>
                          )}
                        </button>

                        <div className="space-y-1.5">
                          <p className="font-mono-tabular text-[12px] text-white/80">{trData(laptop.shortSpec)}</p>
                          <p className="font-mono-tabular text-[12px] text-primary">
                            {t(`В НАЛИЧИИ: ${laptop.stockQty} ШТ.`, `IN STOCK: ${laptop.stockQty} PCS`, `КАМПАДА: ${laptop.stockQty} ДААНА`)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 pt-3 border-t border-white/10">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono-tabular text-2xl font-bold text-white">
                            {formatSom(laptop.basePrice)}
                          </span>
                          <span className="font-mono-tabular text-[12px] text-white/60 text-right">
                            {trData(laptop.configs[0]?.label ?? '')}
                          </span>
                        </div>

                        <footer className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 1)}
                            className={`flex-1 px-4 py-2.5 rounded-full font-display text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-transform duration-150 hover:scale-[1.02] ${
                              isAdded1 ? 'bg-white text-black' : 'bg-primary text-black'
                            }`}
                          >
                            {isAdded1 ? (
                              <>
                                <Check className="w-4 h-4" />
                                {t('+1 в заказе', '+1 added')}
                              </>
                            ) : (
                              t('В заказ', 'Add to order')
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 5)}
                            title={t('Добавить 5 шт. (кэшбэк 3%)', 'Add 5 pcs (3% cashback)')}
                            className={`px-3.5 py-2.5 rounded-full border font-mono-tabular text-sm font-bold transition-colors ${
                              isAdded5
                                ? 'border-primary bg-primary text-black'
                                : 'border-white/25 text-white hover:border-primary hover:text-primary'
                            }`}
                          >
                            {isAdded5 ? '+5✓' : '+5'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveProduct(laptop)}
                            className="px-4 py-2.5 rounded-full border border-white/25 text-white font-display text-sm font-semibold hover:border-white transition-colors"
                          >
                            {t('Обзор', 'Details')}
                          </button>
                        </footer>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-white/15 bg-black">
                <table className="w-full min-w-[680px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/15 font-mono-tabular text-[12px] uppercase text-white/50">
                      <th className="py-3.5 px-4 font-normal">SKU</th>
                      <th className="py-3.5 px-4 font-normal">{t('Модель и характеристики', 'Model and specs')}</th>
                      <th className="py-3.5 px-4 font-normal">{t('Состояние', 'Condition')}</th>
                      <th className="py-3.5 px-4 font-normal">{t('Наличие', 'Stock')}</th>
                      <th className="py-3.5 px-4 font-normal">{t('Цена', 'Price')}</th>
                      <th className="py-3.5 px-4 font-normal text-right">{t('Быстрый заказ', 'Quick order')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-xs">
                    {filteredLaptops.map((laptop) => {
                      const isAdded1 = justAddedKey === `${laptop.id}:1`;
                      const isAdded5 = justAddedKey === `${laptop.id}:5`;
                      return (
                        <tr key={laptop.id} className="hover:bg-white/5 transition-colors">
                          <td className="py-3.5 px-4 font-mono-tabular text-white/60">{laptop.sku}</td>
                          <td className="py-3.5 px-4">
                            <button
                              type="button"
                              onClick={() => setActiveProduct(laptop)}
                              className="font-display font-semibold text-sm text-white hover:text-primary text-left"
                            >
                              {laptop.name}
                            </button>
                            <div className="font-mono-tabular text-[11px] text-white/60 mt-0.5">
                              {[laptop.shortSpec, laptop.configs[0]?.label].filter(Boolean).map((s) => trData(s as string)).join(' · ')}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-white">{trData(laptop.grade)}</td>
                          <td className="py-3.5 px-4 font-mono-tabular font-bold text-primary whitespace-nowrap">
                            {laptop.stockQty} {pcs()}
                          </td>
                          <td className="py-3.5 px-4 font-mono-tabular font-bold text-sm text-white whitespace-nowrap">
                            {formatSom(laptop.basePrice)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 1)}
                                className={`px-3 py-1.5 rounded-full text-xs font-bold font-mono-tabular ${
                                  isAdded1 ? 'bg-white text-black' : 'bg-primary text-black'
                                }`}
                              >
                                {isAdded1 ? '+1✓' : '+1'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 5)}
                                className={`px-3 py-1.5 rounded-full border text-xs font-bold font-mono-tabular ${
                                  isAdded5 ? 'border-primary bg-primary text-black' : 'border-white/25 text-white hover:border-primary'
                                }`}
                              >
                                {isAdded5 ? '+5✓' : '+5'}
                              </button>
                              <a
                                href={getWhatsAppUrl(
                                  t(
                                    `Здравствуйте! Интересует ноутбук ${laptop.name} (${laptop.sku}, ${formatSom(laptop.basePrice)}) в Megaline.`,
                                    `Hello! I'm interested in the ${laptop.name} laptop (${laptop.sku}, ${formatSom(laptop.basePrice)}) at Megaline.`,
                                    `Саламатсызбы! Megaline’дагы ${laptop.name} ноутбугу кызыктырат (${laptop.sku}, ${formatSom(laptop.basePrice)}).`
                                  )
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={t(`Написать в WhatsApp по ${laptop.name}`, `Ask about ${laptop.name} on WhatsApp`, `${laptop.name} боюнча WhatsApp’ка жазуу`)}
                                className="w-8 h-7 rounded-full border border-white/20 text-white/70 hover:border-[#25D366] hover:text-[#25D366] inline-flex items-center justify-center transition-colors"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Gifts and terms */}
        <section id="gifts" className="py-16 px-4 md:px-8 border-t border-white/10 bg-black">
          <div className="max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="font-mono-tabular text-[12px] tracking-[0.2em] text-primary uppercase">
                  {t('Комплектация и условия', 'What’s included and terms')}
                </span>
                <h2 className="font-display font-semibold text-[26px] leading-8 md:text-4xl md:leading-[42px] tracking-[-0.6px] text-white mt-2">
                  {t('3 подарка к каждому ноутбуку', '3 free gifts with every laptop')}
                </h2>
              </div>
              <p className="text-[15px] leading-6 text-white/70 max-w-md">
                {t(
                  'Скидок нет — вместо них кэшбэк: от 5 шт. в заказе 3%, от 10 шт. 5%.',
                  'No discounts — you get cashback instead: 3% for 5+ pcs in an order, 5% for 10+ pcs.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {giftItems().map((gift, idx) => (
                <div key={gift} className="rounded-2xl border border-white/15 p-6">
                  <span className="font-mono-tabular text-[12px] text-primary">0{idx + 1} • {t('В ПОДАРОК', 'FREE GIFT')}</span>
                  <h3 className="font-display text-xl font-medium text-white mt-1">{gift}</h3>
                </div>
              ))}
              <div className="rounded-2xl border border-primary p-6">
                <span className="font-mono-tabular text-[12px] text-primary">{t('ДОСТАВКА ПО КР', 'DELIVERY IN KYRGYZSTAN')}</span>
                <h3 className="font-display text-xl font-medium text-white mt-1">{t('Бесплатно от 50 000 сом', 'Free from 50,000 som')}</h3>
              </div>
              <div className="rounded-2xl border border-primary p-6 sm:max-lg:col-span-2">
                <span className="font-mono-tabular text-[12px] text-primary">{t('ГАРАНТИЯ', 'WARRANTY', 'КЕПИЛДИК')}</span>
                <h3 className="font-display text-xl font-medium text-white mt-1">
                  {t('Новые: 12 мес.', 'New: 12 months', 'Жаңы: 12 ай')}
                  <br />
                  {t('Привозные: 6 мес.', 'Imported: 6 months', 'Чет өлкөдөн: 6 ай')}
                </h3>
              </div>
            </div>
          </div>
        </section>

        <ComparisonSection
          selectedProducts={comparedProducts}
          allProducts={laptops}
          onToggleCompare={handleToggleCompare}
          onSelectProduct={setActiveProduct}
        />

        <FaqSection />

        <LocationsSection />
      </main>

      {/* Footer */}
      <footer className="border-t border-white/15 bg-black py-12 px-4 md:px-8">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <img
              src={MEGALINE_LOGO}
              alt={t('Логотип Megaline', 'Megaline logo')}
              className="w-9 h-9 rounded-full object-cover border border-white/15 bg-black"
            />
            <div>
              <span className="block font-display text-xl font-medium text-white">MEGALINE</span>
              <span className="font-mono-tabular text-[12px] text-white/60">
                {t(
                  'Бишкек: ТЦ «Берекет Гранд», № 127 • Ош: ул. Масалиева, 46а',
                  'Bishkek: Bereket Grand mall, No. 127 • Osh: 46a Masaliev St.'
                )}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono-tabular text-[12px]">
            <span className="text-white/70">{t('Кэшбэк 3% / 5%', 'Cashback 3% / 5%')}</span>
            <span className="text-white/70">{t('Доставка 0 сом от 50 000', 'Free delivery from 50,000 som')}</span>
            <span className="text-white/70">{t('Гарантия до 12 месяцев', 'Up to 12-month warranty', 'Кепилдик 12 айга чейин')}</span>
            <a
              href={getWhatsAppUrl(
                t('Здравствуйте! Хочу уточнить наличие ноутбуков в Megaline.', 'Hello! I’d like to check which laptops Megaline has in stock.')
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-primary hover:underline"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              {WHATSAPP_DISPLAY}
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-white/70 hover:text-primary"
            >
              <Instagram className="w-3.5 h-3.5" />
              @megaline_mobi
            </a>
            <span className="text-white/50">© 2026 Megaline</span>
          </div>
        </div>
      </footer>

      <ProductModal
        product={activeProduct}
        isCompared={activeProduct ? compareIds.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleCompare={handleToggleCompare}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        items={cartItems}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
      />
    </div>
  );
}

export default App;
