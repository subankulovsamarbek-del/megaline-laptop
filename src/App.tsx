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
  getWhatsAppUrl,
  GRADES,
  HERO_IMAGE,
  INSTAGRAM_URL,
  LaptopBrand,
  LaptopGrade,
  LaptopProduct,
  GIFT_ITEMS,
  PackagingOption,
  ScreenSizeGroup,
  WHATSAPP_DISPLAY,
} from './data/laptops';
import { distinct, useCatalog } from './data/catalog';
import { ProductImage } from './components/ProductImage';
import { ProductModal } from './components/ProductModal';
import { CartDrawer, CartItem } from './components/CartDrawer';
import { ComparisonSection } from './components/ComparisonSection';
import { LocationsSection } from './components/LocationsSection';
import { WhatsAppIcon } from './components/WhatsAppIcon';

type SortOption = 'popular' | 'price-asc' | 'price-desc' | 'stock-desc';
type ViewMode = 'grid' | 'table';

const CART_STORAGE_KEY = 'megaline_wholesale_cart_v2';
const COMPARE_STORAGE_KEY = 'megaline_compare_v2';
const MEGALINE_LOGO = '/assets/megaline-logo.png';

export function App() {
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

  const modelsWord = (n: number) => {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'модель';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'модели';
    return 'моделей';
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
          aria-label="Основная навигация"
          className="pointer-events-auto max-w-[1360px] mx-auto glass-bar border border-white/15 rounded-full px-4 md:px-6 py-2.5 flex items-center justify-between gap-4"
        >
          <a
            href="#top"
            className="flex items-center gap-3 shrink-0 rounded-full pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <img
              src={MEGALINE_LOGO}
              alt="Логотип Megaline"
              className="w-9 h-9 rounded-full object-cover border border-white/15 bg-black"
            />
            <span className="font-display text-xl font-medium tracking-tight">MEGALINE</span>
          </a>

          <div className="hidden lg:flex items-center gap-5 font-display text-sm font-semibold tracking-[0.4px]">
            <a href="#catalog" className="text-white/80 hover:text-primary transition-colors">
              Ноутбуки
            </a>
            <a href="#brands" className="text-white/80 hover:text-primary transition-colors">
              Бренды
            </a>
            <a href="#gifts" className="text-white/80 hover:text-primary transition-colors">
              Подарки
            </a>
            <a href="#compare" className="text-white/80 hover:text-primary transition-colors">
              Сравнение
            </a>
            <a href="#locations" className="text-white/80 hover:text-primary transition-colors">
              Адреса
            </a>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button type="button" onClick={focusSearch} aria-label="Поиск ноутбуков" className={iconBtn}>
              <Search className="w-[18px] h-[18px]" />
            </button>

            <a href="#compare" aria-label="Сравнить ноутбуки" className={iconBtn}>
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
              className={`${iconBtn} hidden sm:inline-flex`}
            >
              <Instagram className="w-[18px] h-[18px]" />
            </a>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="Корзина"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 rounded-full bg-primary text-black font-display text-sm font-semibold transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <span className="font-mono-tabular text-xs">{totalCartUnits}</span>
            </button>

            <a
              href={getWhatsAppUrl('Здравствуйте, Megaline! Помогите подобрать ноутбук.')}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Написать в WhatsApp"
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
                Megaline • Опт и розница • Кыргызстан
              </span>
              <h1 className="font-display font-bold text-white text-balance text-[32px] leading-[36px] tracking-[-0.6px] md:text-[72px] md:leading-[76px] md:tracking-[-1.8px]">
                Каталог новых и привозных ноутбуков
              </h1>
              <p className="text-lg leading-7 text-white/75 max-w-prose text-pretty">
                HP, Dell, Lenovo, Apple и Microsoft в наличии. К каждому ноутбуку в подарок сумка,
                коврик и мышка. От 5 шт. — кэшбэк 3%, от 10 шт. — 5%.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
                <a
                  href="#catalog"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-primary text-black font-display text-sm font-semibold tracking-[0.4px] transition-transform duration-150 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span>Смотреть каталог</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => exportStockCsv(filteredLaptops)}
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-black text-white border border-white/30 font-display text-sm font-semibold tracking-[0.4px] transition-colors duration-150 hover:border-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Download className="w-4 h-4" />
                  <span>Скачать прайс</span>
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
                    alt="Коллекция ноутбуков Megaline"
                    title="Megaline"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 border-t border-white/10 bg-black text-left">
                  <div className="flex items-center gap-6">
                    <div>
                      <span className="block font-mono-tabular text-[12px] text-white/60">КЭШБЭК</span>
                      <span className="font-mono-tabular text-sm font-bold text-white">
                        3% от 5 шт. • 5% от 10 шт.
                      </span>
                    </div>
                    <div className="hidden sm:block">
                      <span className="block font-mono-tabular text-[12px] text-white/60">В ПОДАРОК</span>
                      <span className="font-mono-tabular text-sm font-bold text-white">
                        Сумка • коврик • мышка
                      </span>
                    </div>
                    <div className="hidden md:block">
                      <span className="block font-mono-tabular text-[12px] text-white/60">ДОСТАВКА ПО КР</span>
                      <span className="font-mono-tabular text-sm font-bold text-primary">
                        0 СОМ ОТ 50 000
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-primary text-black font-mono-tabular text-[12px]">
                      {laptops.length} {modelsWord(laptops.length)}
                    </span>
                    <span className="px-3 py-1 rounded-full border border-white/20 text-white font-mono-tabular text-[12px]">
                      {totalWarehouseStock} шт. на складе
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Brands showcase (built from what is in stock) */}
        <section id="brands" aria-label="Бренды ноутбуков" className="py-16 px-4 md:px-8 border-t border-white/10 bg-black">
          <div className="max-w-[1360px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="font-mono-tabular text-[12px] tracking-[0.2em] text-primary uppercase">
                  Под каждую задачу
                </span>
                <h2 className="font-display font-semibold text-[26px] leading-8 md:text-4xl md:leading-[42px] tracking-[-0.6px] text-white mt-2">
                  Бренды в наличии
                </h2>
              </div>
              <p className="text-[15px] leading-6 text-white/70 max-w-md">
                В нашем каталоге — только ноутбуки: проверенные, протестированные и готовые к работе.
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
                      {b.models} {modelsWord(b.models)} • {b.units} шт.
                    </span>
                    <h3 className="font-display text-xl font-medium text-white mt-1">{b.brand}</h3>
                    <p className="text-[15px] leading-6 text-white/75 mt-2 text-balance">
                      {b.cpus.join(' · ')}
                      {Number.isFinite(b.minPrice) ? ` · от ${formatSom(b.minPrice)}` : ''}
                    </p>
                  </div>
                  <span className="font-mono-tabular text-[12px] text-white/60 flex items-center gap-1">
                    Выбрать {b.brand} <ArrowRight className="w-4 h-4" />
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
                  В наличии сейчас
                </span>
                <h2 className="font-display font-bold text-[30px] leading-[34px] md:text-[56px] md:leading-[62px] tracking-[-1.2px] text-white mt-2">
                  Соберите свой заказ
                </h2>
              </div>

              <div className="w-full lg:w-96 relative">
                <Search className="w-5 h-5 text-white/50 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Поиск: модель, Core i5, MacBook, 16/512..."
                  aria-label="Поиск ноутбуков"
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
                    {brand ?? 'Все ноутбуки'}
                  </button>
                );
              })}
            </div>

            {/* Spec filter bar */}
            <div className="rounded-2xl border border-white/15 bg-black p-4 md:p-6 mb-8">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label htmlFor="filter-grade" className={labelClass}>Состояние</label>
                  <select
                    id="filter-grade"
                    value={selectedGrades[0] ?? ''}
                    onChange={(e) => setSelectedGrades(e.target.value ? [e.target.value as LaptopGrade] : [])}
                    className={selectClass}
                  >
                    <option value="">Любое</option>
                    {GRADES.map((g) => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-cpu" className={labelClass}>Процессор</label>
                  <select
                    id="filter-cpu"
                    value={selectedCpus[0] ?? ''}
                    onChange={(e) => setSelectedCpus(e.target.value ? [e.target.value as CpuFamily] : [])}
                    className={selectClass}
                  >
                    <option value="">Все CPU</option>
                    {cpuFamilies.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-screen" className={labelClass}>Диагональ</label>
                  <select
                    id="filter-screen"
                    value={selectedScreens[0] ?? ''}
                    onChange={(e) => setSelectedScreens(e.target.value ? [e.target.value as ScreenSizeGroup] : [])}
                    className={selectClass}
                  >
                    <option value="">Все экраны</option>
                    {screenSizes.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-sort" className={labelClass}>Сортировка</label>
                  <select
                    id="filter-sort"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className={selectClass}
                  >
                    <option value="popular">По популярности</option>
                    <option value="price-asc">Сначала дешевле</option>
                    <option value="price-desc">Сначала дороже</option>
                    <option value="stock-desc">Больше в наличии</option>
                  </select>
                </div>
                <div>
                  <span className={labelClass}>Вид</span>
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
                      Сетка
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
                      Прайс
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 mt-4 pt-4 border-t border-white/10">
                <p className="font-mono-tabular text-[12px] text-white/70">
                  Показано: {filteredLaptops.length} из {laptops.length} · цена за ноутбук, сумка, коврик и мышка в подарок
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="font-mono-tabular text-[12px] text-primary hover:underline"
                  >
                    Сбросить фильтры
                  </button>
                )}
              </div>
            </div>

            {filteredLaptops.length === 0 ? (
              <div className="rounded-2xl border border-white/15 p-12 text-center flex flex-col items-center gap-4">
                <h3 className="font-display text-2xl font-semibold text-white">Подходящих моделей не найдено</h3>
                <p className="text-[15px] text-white/70 max-w-md">
                  Попробуйте смягчить фильтры по процессору, диагонали или бренду.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="px-6 py-2.5 rounded-full bg-primary text-black font-display text-sm font-semibold"
                >
                  Сбросить фильтры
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
                              {laptop.brand} • {laptop.grade}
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
                                `Здравствуйте! Интересует ноутбук ${laptop.name} (${laptop.sku}, ${formatSom(laptop.basePrice)}) в Megaline.`
                              )}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Написать в WhatsApp по ${laptop.name}`}
                              title={`Написать в WhatsApp (${WHATSAPP_DISPLAY})`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-white/15 text-white/70 hover:border-[#25D366] hover:text-[#25D366] transition-colors"
                            >
                              <WhatsAppIcon className="w-4 h-4" />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleToggleCompare(laptop.id)}
                              aria-label={`Сравнить: ${laptop.name}`}
                              title={isCompared ? 'Убрать из сравнения' : 'Сравнить'}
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
                            alt={laptop.imageAlt}
                            title={laptop.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          {laptop.sampleImage && (
                            <span className="absolute bottom-2 left-2 rounded-full bg-black/70 border border-white/15 px-2 py-0.5 font-mono-tabular text-[10px] text-white/80">
                              Фото для примера
                            </span>
                          )}
                        </button>

                        <div className="space-y-1.5">
                          <p className="font-mono-tabular text-[12px] text-white/80">{laptop.shortSpec}</p>
                          <p className="font-mono-tabular text-[12px] text-primary">
                            В НАЛИЧИИ: {laptop.stockQty} ШТ.
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 pt-3 border-t border-white/10">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-mono-tabular text-2xl font-bold text-white">
                            {formatSom(laptop.basePrice)}
                          </span>
                          <span className="font-mono-tabular text-[12px] text-white/60 text-right">
                            {laptop.configs[0]?.label}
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
                                +1 в заказе
                              </>
                            ) : (
                              'В заказ'
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 5)}
                            title="Добавить 5 шт. (кэшбэк 3%)"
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
                            Обзор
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
                      <th className="py-3.5 px-4 font-normal">Модель и характеристики</th>
                      <th className="py-3.5 px-4 font-normal">Состояние</th>
                      <th className="py-3.5 px-4 font-normal">Наличие</th>
                      <th className="py-3.5 px-4 font-normal">Цена</th>
                      <th className="py-3.5 px-4 font-normal text-right">Быстрый заказ</th>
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
                              {[laptop.shortSpec, laptop.configs[0]?.label].filter(Boolean).join(' · ')}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-white">{laptop.grade}</td>
                          <td className="py-3.5 px-4 font-mono-tabular font-bold text-primary whitespace-nowrap">
                            {laptop.stockQty} шт.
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
                                  `Здравствуйте! Интересует ноутбук ${laptop.name} (${laptop.sku}, ${formatSom(laptop.basePrice)}) в Megaline.`
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`Написать в WhatsApp по ${laptop.name}`}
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
                  Комплектация и условия
                </span>
                <h2 className="font-display font-semibold text-[26px] leading-8 md:text-4xl md:leading-[42px] tracking-[-0.6px] text-white mt-2">
                  3 подарка к каждому ноутбуку
                </h2>
              </div>
              <p className="text-[15px] leading-6 text-white/70 max-w-md">
                Скидок нет — вместо них кэшбэк: от 5 шт. в заказе 3%, от 10 шт. 5%.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {GIFT_ITEMS.map((gift, idx) => (
                <div key={gift} className="rounded-2xl border border-white/15 p-6">
                  <span className="font-mono-tabular text-[12px] text-primary">0{idx + 1} • В ПОДАРОК</span>
                  <h3 className="font-display text-xl font-medium text-white mt-1">{gift}</h3>
                </div>
              ))}
              <div className="rounded-2xl border border-primary p-6">
                <span className="font-mono-tabular text-[12px] text-primary">ДОСТАВКА ПО КР</span>
                <h3 className="font-display text-xl font-medium text-white mt-1">Бесплатно от 50 000 сом</h3>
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

        <LocationsSection />
      </main>

      {/* Footer */}
      <footer className="border-t border-white/15 bg-black py-12 px-4 md:px-8">
        <div className="max-w-[1360px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="flex items-center gap-3">
            <img
              src={MEGALINE_LOGO}
              alt="Логотип Megaline"
              className="w-9 h-9 rounded-full object-cover border border-white/15 bg-black"
            />
            <div>
              <span className="block font-display text-xl font-medium text-white">MEGALINE</span>
              <span className="font-mono-tabular text-[12px] text-white/60">
                Бишкек: ТЦ «Берекет Гранд», № 127 • Ош: ул. Масалиева, 46а
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono-tabular text-[12px]">
            <span className="text-white/70">Кэшбэк 3% / 5%</span>
            <span className="text-white/70">Доставка 0 сом от 50 000</span>
            <a
              href={getWhatsAppUrl('Здравствуйте! Хочу уточнить наличие ноутбуков в Megaline.')}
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
