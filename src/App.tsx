import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Download,
  Filter,
  Instagram,
  LayoutGrid,
  List,
  Scale,
  Search,
  ShoppingBag,
  SlidersHorizontal,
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
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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

  const toggleSelection = <T,>(
    value: T,
    setter: React.Dispatch<React.SetStateAction<T[]>>
  ) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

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

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#E9DCC6] text-[#111317]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#E9DCC6]/95 border-b border-[#D8C6A8]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight text-[#111317] whitespace-nowrap shrink-0"
          >
            <span className="w-10 h-10 rounded-full overflow-hidden bg-[#050608] shrink-0 inline-flex items-center justify-center border border-[#111317]/15">
              <img
                src={MEGALINE_LOGO}
                alt="Логотип Megaline"
                className="w-full h-full object-contain"
              />
            </span>
            <span>Megaline</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4B515C]">
            <a
              href="#catalog"
              className="hover:text-[#111317] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Ноутбуки
            </a>
            <a
              href="#compare"
              className="hover:text-[#111317] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Сравнение
            </a>
            <a
              href="#locations"
              className="hover:text-[#111317] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Адреса
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111317] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Instagram
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="px-4 py-2.5 rounded-lg bg-[#111317] hover:bg-[#272C35] text-white text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                Заказ
                {totalCartUnits > 0 && (
                  <span className="font-mono-tabular"> · {totalCartUnits} шт.</span>
                )}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Section 1: Wholesale & Retail Collection Hero */}
        <section className="pt-8 sm:pt-10 pb-10 border-b border-[#E4E4DF]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-xs font-medium uppercase tracking-wider text-[#575D68]">
                  Megaline · Опт и розница в Кыргызстане
                </p>

                <h1
                  className="font-display font-bold text-[#111317] tracking-tight leading-[1.06] mt-2.5 text-balance"
                  style={{ fontSize: 'clamp(2rem, 3.6vw, 3.1rem)' }}
                >
                  Каталог новых и привозных ноутбуков
                </h1>

                <p className="mt-3.5 text-sm sm:text-base text-[#4B515C] leading-relaxed max-w-xl">
                  HP EliteBook, Dell Latitude, Lenovo ThinkPad, Apple MacBook и Microsoft Surface в
                  наличии на складе в Бишкеке. Новые и привозные ноутбуки, и к каждому в подарок сумка, коврик
                  и мышка. От 5 шт. — кэшбэк 3%, от 10 шт. — 5%.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="#catalog"
                    className="px-5 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
                  >
                    <span>Выбрать модели</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>

                  <button
                    type="button"
                    onClick={() => exportStockCsv(filteredLaptops)}
                    className="px-4 py-3 rounded-lg border border-[#DCDCD5] bg-white hover:bg-[#F1F1EC] text-sm font-semibold text-[#111317] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4 text-[#575D68]" />
                    <span>Скачать прайс (CSV)</span>
                  </button>

                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-3 rounded-lg border border-[#DCDCD5] bg-white hover:bg-[#F1F1EC] text-sm font-semibold text-[#111317] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Instagram className="w-4 h-4 text-blue-700" />
                    <span>@megaline_mobi</span>
                  </a>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="aspect-[16/9] lg:aspect-auto lg:h-full min-h-[240px] max-h-[380px] w-full overflow-hidden rounded-2xl bg-[#EFEFE9] border border-[#E4E4DF]">
                  <ProductImage
                    src={HERO_IMAGE}
                    alt="Оптовая и розничная коллекция ноутбуков Megaline"
                    title="Megaline Laptops Collection"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Facts strip: cashback, gifts, delivery */}
            <div className="mt-8 pt-6 border-t border-[#D8C6A8] grid grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <div className="font-mono-tabular text-xl font-bold text-[#111317]">
                  3% / 5%
                </div>
                <div className="text-xs text-[#575D68] mt-1">
                  Кэшбэк при заказе от 5 и от 10 шт.
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-xl font-bold text-[#111317]">
                  3 подарка
                </div>
                <div className="text-xs text-[#575D68] mt-1">
                  Сумка · коврик · мышка
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-xl font-bold text-[#111317]">
                  0 сом
                </div>
                <div className="text-xs text-[#575D68] mt-1">
                  Бесплатная доставка по КР от 50 000 сом
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Collection Workspace (Sidebar Filters + Grid/Table Catalog) */}
        <section id="catalog" className="py-10 sm:py-12">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            {/* Quick Brand Bar + Controls */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E4E4DF]">
              <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EAEAE4] w-fit max-w-full overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setSelectedBrands([])}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selectedBrands.length === 0
                      ? 'bg-white text-[#111317] font-semibold shadow-xs'
                      : 'text-[#4B515C] hover:text-[#111317]'
                  }`}
                >
                  Все бренды
                </button>
                {brands.map((brand) => {
                  const active = selectedBrands.length === 1 && selectedBrands[0] === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => setSelectedBrands(active ? [] : [brand])}
                      className={`px-3.5 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-white text-[#111317] font-semibold shadow-xs'
                          : 'text-[#4B515C] hover:text-[#111317]'
                      }`}
                    >
                      {brand}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen((v) => !v)}
                  className="lg:hidden px-3 py-2 rounded-lg border border-[#DFDFD8] bg-white text-xs font-semibold text-[#111317] inline-flex items-center gap-1.5"
                >
                  <Filter className="w-3.5 h-3.5" />
                  <span>Фильтры{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                </button>

                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-[#575D68] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Модель, SKU или CPU..."
                    aria-label="Поиск в коллекции"
                    className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-lg bg-white border border-[#DFDFD8] text-xs text-[#111317] placeholder:text-[#787E88] focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div className="relative flex items-center">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#575D68] absolute left-3 pointer-events-none" />
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    aria-label="Сортировка"
                    className="pl-8 pr-7 py-2 rounded-lg bg-white border border-[#DFDFD8] text-xs font-medium text-[#111317] focus:border-blue-700 focus:outline-none cursor-pointer"
                  >
                    <option value="popular">По популярности</option>
                    <option value="price-asc">Сначала дешевле</option>
                    <option value="price-desc">Сначала дороже</option>
                  </select>
                </div>

                <div className="inline-flex rounded-lg border border-[#DFDFD8] bg-white p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-label="Вид сеткой"
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[#111317] text-white'
                        : 'text-[#575D68] hover:text-[#111317]'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Сетка</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('table')}
                    aria-label="Вид прайс-листом"
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      viewMode === 'table'
                        ? 'bg-[#111317] text-white'
                        : 'text-[#575D68] hover:text-[#111317]'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Прайс-лист</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Sidebar Filter Panel */}
              <aside
                className={`lg:col-span-3 space-y-6 rounded-xl border border-[#E4E4DF] bg-white p-5 ${
                  mobileFiltersOpen ? 'block' : 'hidden lg:block'
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#EAEAE4]">
                  <span className="font-display text-sm font-bold uppercase tracking-wider text-[#111317]">
                    Подбор по параметрам
                  </span>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="text-xs font-semibold text-blue-700 hover:underline"
                    >
                      Сбросить
                    </button>
                  )}
                </div>

                {/* Brand Checkboxes */}
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-2.5">
                    Бренд
                  </div>
                  <div className="space-y-2">
                    {brands.map((brand) => {
                      const count = laptops.filter((l) => l.brand === brand).length;
                      return (
                        <label
                          key={brand}
                          className="flex items-center justify-between text-xs text-[#111317] cursor-pointer select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={selectedBrands.includes(brand)}
                              onChange={() => toggleSelection(brand, setSelectedBrands)}
                              className="w-4 h-4 rounded border-[#CCCCCC] text-blue-700 focus:ring-blue-700"
                            />
                            <span>{brand}</span>
                          </span>
                          <span className="font-mono-tabular text-[#575D68]">{count}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Grade Checkboxes */}
                <div className="pt-4 border-t border-[#F0F0EA]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-2.5">
                    Состояние
                  </div>
                  <div className="space-y-2">
                    {GRADES.map((grade) => {
                      const count = laptops.filter((l) => l.grade === grade).length;
                      return (
                        <label
                          key={grade}
                          className="flex items-center justify-between text-xs text-[#111317] cursor-pointer select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={selectedGrades.includes(grade)}
                              onChange={() => toggleSelection(grade, setSelectedGrades)}
                              className="w-4 h-4 rounded border-[#CCCCCC] text-blue-700 focus:ring-blue-700"
                            />
                            <span>{grade}</span>
                          </span>
                          <span className="font-mono-tabular text-[#575D68]">{count}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* CPU Family Checkboxes */}
                <div className="pt-4 border-t border-[#F0F0EA]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-2.5">
                    Процессор
                  </div>
                  <div className="space-y-2">
                    {cpuFamilies.map((cpu) => {
                      const count = laptops.filter((l) => l.cpuFamily === cpu).length;
                      return (
                        <label
                          key={cpu}
                          className="flex items-center justify-between text-xs text-[#111317] cursor-pointer select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={selectedCpus.includes(cpu)}
                              onChange={() => toggleSelection(cpu, setSelectedCpus)}
                              className="w-4 h-4 rounded border-[#CCCCCC] text-blue-700 focus:ring-blue-700"
                            />
                            <span>{cpu}</span>
                          </span>
                          <span className="font-mono-tabular text-[#575D68]">{count}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Screen Size Checkboxes */}
                <div className="pt-4 border-t border-[#F0F0EA]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#575D68] mb-2.5">
                    Диагональ экрана
                  </div>
                  <div className="space-y-2">
                    {screenSizes.map((sz) => {
                      const count = laptops.filter((l) => l.screenSize === sz).length;
                      return (
                        <label
                          key={sz}
                          className="flex items-center justify-between text-xs text-[#111317] cursor-pointer select-none"
                        >
                          <span className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={selectedScreens.includes(sz)}
                              onChange={() => toggleSelection(sz, setSelectedScreens)}
                              className="w-4 h-4 rounded border-[#CCCCCC] text-blue-700 focus:ring-blue-700"
                            />
                            <span className="font-mono-tabular">{sz}</span>
                          </span>
                          <span className="font-mono-tabular text-[#575D68]">{count}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </aside>

              {/* Right Collection Area */}
              <div className="lg:col-span-9">
                <div className="flex items-center justify-between mb-4 text-xs text-[#575D68]">
                  <span className="font-mono-tabular">
                    Найдено позиций: {filteredLaptops.length} из {laptops.length}
                  </span>
                  <span>Цена за ноутбук, в подарок сумка, коврик и мышка (сом)</span>
                </div>

                {filteredLaptops.length === 0 ? (
                  <div className="rounded-xl border border-[#E4E4DF] bg-white py-16 px-6 text-center space-y-3">
                    <div className="font-display text-lg font-semibold text-[#111317]">
                      Нет моделей по выбранным параметрам
                    </div>
                    <p className="text-sm text-[#575D68]">
                      Снимите часть фильтров или очистите поисковый запрос.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="mt-2 px-5 py-2.5 rounded-lg bg-[#111317] text-white text-xs font-semibold hover:bg-[#272B33] transition-colors"
                    >
                      Сбросить фильтры
                    </button>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredLaptops.map((laptop) => {
                      const isAdded1 = justAddedKey === `${laptop.id}:1`;
                      const isAdded5 = justAddedKey === `${laptop.id}:5`;
                      const isCompared = compareIds.includes(laptop.id);

                      return (
                        <article
                          key={laptop.id}
                          className="group rounded-xl border border-[#E4E4DF] bg-white overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveProduct(laptop)}
                            className="relative block w-full aspect-[4/3] bg-[#EFEFE9] overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-blue-700"
                          >
                            <ProductImage
                              src={laptop.image}
                              alt={laptop.imageAlt}
                              title={laptop.name}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                            {laptop.sampleImage && (
                              <span className="absolute bottom-2 left-2 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-medium text-white">
                                Фото для примера
                              </span>
                            )}
                          </button>

                          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[#575D68]">
                                  <span>{laptop.brand}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{laptop.grade}</span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleToggleCompare(laptop.id)}
                                  aria-label={`Сравнить ${laptop.name}`}
                                  title={isCompared ? 'Убрать из сравнения' : 'Сравнить'}
                                  className={`p-1 rounded transition-colors shrink-0 ${
                                    isCompared
                                      ? 'text-blue-700 bg-blue-50'
                                      : 'text-[#6A707B] hover:text-[#111317] hover:bg-[#F3F3EE]'
                                  }`}
                                >
                                  <Scale className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <h3 className="mt-1.5">
                                <button
                                  type="button"
                                  onClick={() => setActiveProduct(laptop)}
                                  className="font-display text-base sm:text-lg font-semibold text-[#111317] hover:text-blue-700 text-left transition-colors"
                                >
                                  {laptop.name}
                                </button>
                              </h3>

                              <p className="text-xs text-[#575D68] mt-1 leading-relaxed">
                                {laptop.shortSpec}
                              </p>
                              <p className="text-xs font-semibold text-emerald-700 mt-1.5">
                                В наличии: {laptop.stockQty} шт.
                              </p>
                            </div>

                            <div className="pt-3 border-t border-[#F0F0EA] space-y-3">
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="font-mono-tabular text-lg font-bold text-[#111317]">
                                  {formatSom(laptop.basePrice)}
                                </span>
                                <span className="text-[11px] font-mono-tabular text-[#575D68]">
                                  {laptop.configs[0]?.label}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 1)
                                  }
                                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                                    isAdded1
                                      ? 'bg-emerald-700 text-white'
                                      : 'bg-blue-700 hover:bg-blue-800 text-white'
                                  }`}
                                >
                                  {isAdded1 ? (
                                    <>
                                      <Check className="w-3.5 h-3.5" />
                                      <span>+1 в заказе</span>
                                    </>
                                  ) : (
                                    <>
                                      <ShoppingBag className="w-3.5 h-3.5" />
                                      <span>В заказ</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 5)
                                  }
                                  title="Добавить партию 5 шт. (кэшбэк 3%)"
                                  className={`py-2 px-2.5 rounded-lg border text-xs font-mono-tabular font-semibold transition-colors whitespace-nowrap shrink-0 ${
                                    isAdded5
                                      ? 'border-emerald-700 bg-emerald-700 text-white'
                                      : 'border-[#DFDFD8] bg-white hover:bg-[#F7F7F5] text-[#111317]'
                                  }`}
                                >
                                  {isAdded5 ? '+5✓' : '+5'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setActiveProduct(laptop)}
                                  className="py-2 px-2.5 rounded-lg border border-[#DFDFD8] bg-white hover:bg-[#F7F7F5] text-xs font-semibold text-[#111317] transition-colors whitespace-nowrap shrink-0"
                                >
                                  Опции
                                </button>

                                <a
                                  href={getWhatsAppUrl(
                                    `Здравствуйте! Интересует ноутбук ${laptop.name} (${laptop.sku}, от ${formatSom(laptop.basePrice)}) в Megaline.`
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  aria-label={`Написать в WhatsApp по ${laptop.name}`}
                                  title={`Написать в WhatsApp (${WHATSAPP_DISPLAY})`}
                                  className="w-9 h-8 rounded-lg border border-emerald-600/35 bg-emerald-50 hover:bg-[#25D366] text-emerald-700 hover:text-white flex items-center justify-center transition-colors shrink-0"
                                >
                                  <WhatsAppIcon className="w-4 h-4" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  /* B2B Wholesale Stock Price-List Table View */
                  <div className="overflow-x-auto rounded-xl border border-[#E4E4DF] bg-white">
                    <table className="w-full min-w-[680px] text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#EAEAE4] bg-[#FBFBF9] text-[11px] font-semibold uppercase tracking-wider text-[#575D68]">
                          <th className="py-3.5 px-4">SKU</th>
                          <th className="py-3.5 px-4">Модель и характеристики</th>
                          <th className="py-3.5 px-4">Состояние</th>
                          <th className="py-3.5 px-4">Наличие</th>
                          <th className="py-3.5 px-4">Цена</th>
                          <th className="py-3.5 px-4 text-right">Быстрый заказ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFEFE9] text-xs">
                        {filteredLaptops.map((laptop) => {
                          const isAdded1 = justAddedKey === `${laptop.id}:1`;
                          const isAdded5 = justAddedKey === `${laptop.id}:5`;

                          return (
                            <tr key={laptop.id} className="hover:bg-[#FAF9F6] transition-colors">
                              <td className="py-3.5 px-4 font-mono-tabular text-[#575D68]">
                                {laptop.sku}
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => setActiveProduct(laptop)}
                                  className="font-display font-semibold text-sm text-[#111317] hover:text-blue-700 text-left"
                                >
                                  {laptop.name}
                                </button>
                                <div className="text-[11px] text-[#575D68] mt-0.5">
                                  {[laptop.shortSpec, laptop.configs[0]?.label].filter(Boolean).join(' · ')}
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-medium text-[#111317]">
                                {laptop.grade}
                              </td>
                              <td className="py-3.5 px-4 font-mono-tabular font-semibold text-emerald-700 whitespace-nowrap">
                                {laptop.stockQty} шт.
                              </td>
                              <td className="py-3.5 px-4 font-mono-tabular font-bold text-sm text-[#111317] whitespace-nowrap">
                                {formatSom(laptop.basePrice)}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 1)
                                    }
                                    className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                      isAdded1
                                        ? 'bg-emerald-700 text-white'
                                        : 'bg-blue-700 hover:bg-blue-800 text-white'
                                    }`}
                                  >
                                    {isAdded1 ? '+1✓' : '+1'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleAddToCart(laptop, laptop.configs[0]?.id, 'gift-kit', false, 5)
                                    }
                                    className={`px-2.5 py-1.5 rounded-md border text-xs font-mono-tabular font-semibold transition-colors ${
                                      isAdded5
                                        ? 'border-emerald-700 bg-emerald-700 text-white'
                                        : 'border-[#DFDFD8] hover:bg-[#F3F3EE] text-[#111317]'
                                    }`}
                                  >
                                    {isAdded5 ? '+5✓' : '+5'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setActiveProduct(laptop)}
                                    className="px-2.5 py-1.5 rounded-md border border-[#DFDFD8] hover:bg-[#F3F3EE] text-xs font-medium text-[#111317]"
                                  >
                                    Опции
                                  </button>
                                  <a
                                    href={getWhatsAppUrl(
                                      `Здравствуйте! Интересует ноутбук ${laptop.name} (${laptop.sku}, от ${formatSom(laptop.basePrice)}) в Megaline.`
                                    )}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Написать в WhatsApp по ${laptop.name}`}
                                    title={`Написать в WhatsApp (${WHATSAPP_DISPLAY})`}
                                    className="w-8 h-7 rounded-md border border-emerald-600/35 bg-emerald-50 hover:bg-[#25D366] text-emerald-700 hover:text-white inline-flex items-center justify-center transition-colors"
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
            </div>
          </div>
        </section>

        {/* Section 3: What comes with every laptop */}
        <section id="packaging" className="py-14 border-t border-[#E4E4DF]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-9">
              <p className="text-xs font-medium uppercase tracking-wider text-[#575D68]">
                Комплектация и условия
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#111317] mt-1 tracking-tight text-balance">
                3 подарка к каждому ноутбуку
              </h2>
              <p className="text-sm text-[#4B515C] mt-3 leading-relaxed">
                Скидок нет: вместо них кэшбэк. От 5 шт. в заказе — кэшбэк 3%, от 10 шт. — 5%.
              </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {GIFT_ITEMS.map((gift, idx) => (
                <div key={gift} className="pt-4 border-t border-[#D8D8D1]">
                  <div className="font-mono-tabular text-xs font-semibold text-blue-700">
                    0{idx + 1}. В подарок
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#111317] mt-2">{gift}</h3>
                </div>
              ))}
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

      {/* Section 4: Footer */}
      <footer className="border-t border-[#D8C6A8] bg-[#E2D1B5]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-full overflow-hidden bg-[#050608] shrink-0 inline-flex items-center justify-center border border-[#111317]/15">
              <img
                src={MEGALINE_LOGO}
                alt="Логотип Megaline"
                className="w-full h-full object-contain"
              />
            </span>
            <div>
              <div className="font-display text-xl font-bold text-[#111317]">Megaline</div>
              <p className="text-xs text-[#575D68] mt-0.5">
                Бишкек: ТЦ «Берекет Гранд», № 127 · Ош: ул. Масалиева, 46а
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#575D68]">
            <a href="#catalog" className="hover:text-[#111317] transition-colors">
              Ноутбуки
            </a>
            <a href="#locations" className="hover:text-[#111317] transition-colors">
              Адреса
            </a>
            <a href="#compare" className="hover:text-[#111317] transition-colors">
              Сравнение
            </a>
            <a
              href={getWhatsAppUrl('Здравствуйте! Хочу уточнить наличие ноутбуков в Megaline.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span className="font-mono-tabular">{WHATSAPP_DISPLAY}</span>
            </a>
            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-800 transition-colors"
            >
              <Instagram className="w-3.5 h-3.5" />
              <span>@megaline_mobi</span>
            </a>
            <span>© 2026 Megaline</span>
          </div>
        </div>
      </footer>

      {/* Product Configurator Modal */}
      <ProductModal
        product={activeProduct}
        isCompared={activeProduct ? compareIds.includes(activeProduct.id) : false}
        onClose={() => setActiveProduct(null)}
        onToggleCompare={handleToggleCompare}
        onAddToCart={handleAddToCart}
      />

      {/* Slide-Over Mix & Match Cart / Order Drawer */}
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
