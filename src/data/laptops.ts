import heroStudioImg from '../assets/images/hero_megaline_studio_1796984858714.webp';
import airSilverImg from '../assets/images/laptop_ultrabook_silver_1796984859246.webp';
import proGraphiteImg from '../assets/images/laptop_pro_graphite_1796984860243.webp';
import gamingTitanImg from '../assets/images/laptop_gaming_titan_1796984857719.webp';
import carbonWorkImg from '../assets/images/laptop_workstation_carbon_1796984859250.webp';
import studentLiteImg from '../assets/images/laptop_student_sage_1796984860348.webp';
import { getLang, tr, trData } from '../i18n';

export type LaptopBrand = string;
// Condition of the laptop: brand new, or imported (used, brought in from abroad, no box).
export type LaptopGrade = 'Новый' | 'Привозной';
export type CpuFamily = string;
export type ScreenSizeGroup = string;

export interface PackagingOption {
  id: 'gift-kit';
  label: string;
  hint: string;
  priceDelta: number;
}

export interface LaptopConfigOption {
  id: string;
  label: string;
  ram: string;
  ssd: string;
  priceDelta: number;
}

export interface LaptopProduct {
  id: string;
  sku: string;
  brand: LaptopBrand;
  name: string;
  grade: LaptopGrade;
  cpuFamily: CpuFamily;
  screenSize: ScreenSizeGroup;
  stockQty: number;
  basePrice: number;
  image: string;
  imageAlt: string;
  cpu: string;
  gpu: string;
  display: string;
  battery: string;
  weight: string;
  ports: string;
  shortSpec: string;
  description: string;
  /** English and Kyrgyz descriptions (the built-in demo list has them; MoySklad items do not). */
  descriptionEn?: string;
  descriptionKy?: string;
  configs: LaptopConfigOption[];
  popularRank: number;
  /** True when the photo is a stand-in picture, not the actual item. */
  sampleImage?: boolean;
}

export const INSTAGRAM_URL =
  'https://www.instagram.com/megaline_mobi?jplx=ODk3YTlicmw2N3pn&utm_source=qr';

export const WHATSAPP_PHONE = '996501623462';
export const WHATSAPP_DISPLAY = '+996 501 623 462';

export function getWhatsAppUrl(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_PHONE}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const HERO_IMAGE = heroStudioImg;

export const BRANDS: LaptopBrand[] = ['HP', 'Dell', 'Lenovo', 'Apple', 'Microsoft'];
export const GRADES: LaptopGrade[] = ['Новый', 'Привозной'];
export const CPU_FAMILIES: CpuFamily[] = [
  'Intel Core i5',
  'Intel Core i7',
  'AMD Ryzen',
  'Apple M',
];
export const SCREEN_SIZES: ScreenSizeGroup[] = ['13.3"–13.5"', '14.0"', '15.6"–16.0"'];

// Every laptop comes with the same free gifts; imported ones have no original box.
export const PACKAGING_OPTIONS: PackagingOption[] = [
  {
    id: 'gift-kit',
    get label() {
      return tr('Подарки к ноутбуку', 'Free gifts with the laptop', 'Ноутбукка белектер');
    },
    get hint() {
      return tr('В подарок: сумка, коврик и мышка', 'Free: bag, mouse pad and mouse', 'Белекке: сумка, коврик жана мышка');
    },
    priceDelta: 0,
  },
];

/** The free gifts that come with every laptop, in the current language. */
export function giftItems(): string[] {
  return getLang() === 'en' ? ['Bag', 'Mouse pad', 'Mouse'] : ['Сумка', 'Коврик', 'Мышка'];
}

/** Photo alt text: the Russian description of the photo, or the model name in English. */
export function productAlt(p: LaptopProduct): string {
  return getLang() === 'en' ? p.name : p.imageAlt;
}

/** The product description in the current language (falls back to the Russian one). */
export function productDescription(p: LaptopProduct): string {
  const lang = getLang();
  if (lang === 'en' && p.descriptionEn) return p.descriptionEn;
  if (lang === 'ky' && p.descriptionKy) return p.descriptionKy;
  return p.description;
}

export const ENGRAVING_PRICE = 500;

export const LAPTOPS: LaptopProduct[] = [
  {
    id: 'hp-elitebook-840-g8',
    sku: 'ML-HP-840G8',
    brand: 'HP',
    name: 'HP EliteBook 840 G8',
    grade: 'Привозной',
    cpuFamily: 'Intel Core i5',
    screenSize: '14.0"',
    stockQty: 34,
    basePrice: 28900,
    image: airSilverImg,
    imageAlt: 'Бизнес-ноутбук HP EliteBook 840 G8 в серебристом корпусе',
    cpu: 'Intel Core i5-1145G7 (4 ядра, до 4.4 ГГц)',
    gpu: 'Intel Iris Xe Graphics',
    display: '14.0" IPS Full HD (1920×1080) матовый',
    battery: 'Износ до 15% (оригинал, до 8 ч)',
    weight: '1.32 кг',
    ports: '2× Thunderbolt 4, 2× USB-A, HDMI 2.0, 3.5 мм',
    shortSpec: 'Core i5-1145G7 · 14.0" FHD · Алюминий',
    description:
      'Корпоративный хит продаж в тонком алюминиевом корпусе. Полностью протестирован по 28 пунктам диагностики, идеален для офиса, учёбы и оптовых поставок.',
    descriptionEn:
      'A best-selling business laptop in a slim aluminium body. Fully tested on 28 diagnostic points — ideal for the office, studies and wholesale orders.',
    descriptionKy:
      'Жука алюминий корпустагы эң көп сатылган бизнес-ноутбук. 28 пункт боюнча толук текшерилген — кеңсе, окуу жана дүң заказдар үчүн эң сонун.',
    configs: [
      { id: '8-256', label: '8 ГБ / 256 ГБ SSD', ram: '8 ГБ DDR4', ssd: '256 ГБ NVMe', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ DDR4', ssd: '512 ГБ NVMe', priceDelta: 3800 },
      { id: '32-1tb', label: '32 ГБ / 1 ТБ SSD', ram: '32 ГБ DDR4', ssd: '1 ТБ NVMe', priceDelta: 7900 },
    ],
    popularRank: 1,
  },
  {
    id: 'dell-latitude-5420',
    sku: 'ML-DL-5420',
    brand: 'Dell',
    name: 'Dell Latitude 5420',
    grade: 'Привозной',
    cpuFamily: 'Intel Core i5',
    screenSize: '14.0"',
    stockQty: 42,
    basePrice: 26500,
    image: gamingTitanImg,
    imageAlt: 'Ноутбук Dell Latitude 5420 на каменной поверхности',
    cpu: 'Intel Core i5-1135G7 (4 ядра, до 4.2 ГГц)',
    gpu: 'Intel Iris Xe Graphics',
    display: '14.0" IPS Full HD (1920×1080) антиблик',
    battery: '63 Вт·ч (оригинал, до 9 ч)',
    weight: '1.37 кг',
    ports: '2× Thunderbolt 4, 2× USB-A, HDMI 2.0, RJ-45, microSD',
    shortSpec: 'Core i5-1135G7 · 14.0" FHD · RJ-45 LAN',
    description:
      'Надёжная рабочая лошадка Dell серии Latitude с полным набором портов и проводной сетью RJ-45. Высокий спрос в корпоративном сегменте и рознице.',
    descriptionEn:
      'A reliable Dell Latitude workhorse with a full set of ports and wired RJ-45 networking. In high demand with businesses and retail buyers.',
    descriptionKy:
      'Порттору толук жана RJ-45 зымдуу тармагы бар ишенимдүү Dell Latitude. Компаниялар жана чекене сатып алуучулар арасында суроо-талап жогору.',
    configs: [
      { id: '8-256', label: '8 ГБ / 256 ГБ SSD', ram: '8 ГБ DDR4', ssd: '256 ГБ NVMe', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ DDR4', ssd: '512 ГБ NVMe', priceDelta: 3500 },
    ],
    popularRank: 2,
  },
  {
    id: 'lenovo-thinkpad-t14-g2',
    sku: 'ML-LN-T14G2',
    brand: 'Lenovo',
    name: 'Lenovo ThinkPad T14 Gen 2',
    grade: 'Привозной',
    cpuFamily: 'Intel Core i7',
    screenSize: '14.0"',
    stockQty: 26,
    basePrice: 36900,
    image: carbonWorkImg,
    imageAlt: 'Ноутбук Lenovo ThinkPad T14 Gen 2 из углеволокна',
    cpu: 'Intel Core i7-1165G7 (4 ядра, до 4.7 ГГц)',
    gpu: 'Intel Iris Xe Graphics',
    display: '14.0" IPS Full HD 300 нит матовый',
    battery: '50 Вт·ч (износ < 10%)',
    weight: '1.46 кг',
    ports: '2× Thunderbolt 4, 2× USB-A, HDMI 2.0, RJ-45, microSD',
    shortSpec: 'Core i7-1165G7 · 14.0" FHD · MIL-STD-810H',
    description:
      'Легендарная эргономичная клавиатура ThinkPad, корпус из магниевого сплава и углепластика. Минимальные следы эксплуатации.',
    descriptionEn:
      'The legendary ergonomic ThinkPad keyboard in a magnesium-alloy and carbon-fibre body. Minimal signs of use.',
    descriptionKy:
      'Атактуу ыңгайлуу ThinkPad клавиатурасы, магний эритмеси жана көмүртек буласынан жасалган корпус. Колдонулган издери аз.',
    configs: [
      { id: '16-256', label: '16 ГБ / 256 ГБ SSD', ram: '16 ГБ DDR4', ssd: '256 ГБ NVMe', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ DDR4', ssd: '512 ГБ NVMe', priceDelta: 2900 },
      { id: '32-1tb', label: '32 ГБ / 1 ТБ SSD', ram: '32 ГБ DDR4', ssd: '1 ТБ NVMe', priceDelta: 7400 },
    ],
    popularRank: 3,
  },
  {
    id: 'apple-macbook-pro-14-m1',
    sku: 'ML-AP-MBP14M1',
    brand: 'Apple',
    name: 'Apple MacBook Pro 14 M1 Pro',
    grade: 'Привозной',
    cpuFamily: 'Apple M',
    screenSize: '14.0"',
    stockQty: 14,
    basePrice: 94500,
    image: proGraphiteImg,
    imageAlt: 'Apple MacBook Pro 14 в графитовом корпусе Space Gray',
    cpu: 'Apple M1 Pro (8 ядер CPU / 14 ядер GPU)',
    gpu: '14-core Apple GPU',
    display: '14.2" Liquid Retina XDR Mini-LED 120 Гц',
    battery: '92–98% ёмкости (до 15 ч)',
    weight: '1.60 кг',
    ports: '3× Thunderbolt 4, HDMI, SDXC, MagSafe 3',
    shortSpec: 'M1 Pro · 14.2" XDR 120 Гц · Space Gray',
    description:
      'Мощный ноутбук для дизайна, монтажа и разработки. Дисплей Mini-LED 120 Гц и бесшумная работа на чипе Apple Silicon.',
    descriptionEn:
      'A powerful laptop for design, video editing and development. 120 Hz Mini-LED display and silent operation on Apple Silicon.',
    descriptionKy:
      'Дизайн, видео монтаж жана программалоо үчүн күчтүү ноутбук. 120 Гц Mini-LED дисплей жана Apple Silicon чибинде үнсүз иштейт.',
    configs: [
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ Unified', ssd: '512 ГБ SSD', priceDelta: 0 },
      { id: '16-1tb', label: '16 ГБ / 1 ТБ SSD', ram: '16 ГБ Unified', ssd: '1 ТБ SSD', priceDelta: 9500 },
      { id: '32-1tb', label: '32 ГБ / 1 ТБ SSD', ram: '32 ГБ Unified', ssd: '1 ТБ SSD', priceDelta: 18500 },
    ],
    popularRank: 4,
  },
  {
    id: 'dell-latitude-7420-i7',
    sku: 'ML-DL-7420',
    brand: 'Dell',
    name: 'Dell Latitude 7420 Carbon',
    grade: 'Привозной',
    cpuFamily: 'Intel Core i7',
    screenSize: '14.0"',
    stockQty: 19,
    basePrice: 35400,
    image: carbonWorkImg,
    imageAlt: 'Ультрабук Dell Latitude 7420 в карбоновом корпусе',
    cpu: 'Intel Core i7-1185G7 (4 ядра, до 4.8 ГГц)',
    gpu: 'Intel Iris Xe Graphics',
    display: '14.0" IPS Full HD 400 нит Low Power',
    battery: '63 Вт·ч (до 11 ч работы)',
    weight: '1.22 кг',
    ports: '2× Thunderbolt 4, USB-A 3.2, HDMI 2.0, microSD',
    shortSpec: 'Core i7-1185G7 · 14.0" 400 нит · Карбон',
    description:
      'Флагманская 7000-я серия Dell в лёгком корпусе из плетеного углеволокна. Яркий экран 400 нит и высокая скорость работы.',
    descriptionEn:
      'Dell’s flagship 7000 series in a light woven carbon-fibre body. A bright 400-nit screen and fast performance.',
    descriptionKy:
      'Өрүлгөн көмүртек буласынан жасалган жеңил корпустагы Dell’дин флагмандык 7000-сериясы. 400 нит жарык экран жана ылдам иштейт.',
    configs: [
      { id: '16-256', label: '16 ГБ / 256 ГБ SSD', ram: '16 ГБ LPDDR4X', ssd: '256 ГБ NVMe', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ LPDDR4X', ssd: '512 ГБ NVMe', priceDelta: 3000 },
    ],
    popularRank: 5,
  },
  {
    id: 'hp-probook-450-g9',
    sku: 'ML-HP-450G9',
    brand: 'HP',
    name: 'HP ProBook 450 G9',
    grade: 'Привозной',
    cpuFamily: 'Intel Core i5',
    screenSize: '15.6"–16.0"',
    stockQty: 23,
    basePrice: 38900,
    image: studentLiteImg,
    imageAlt: 'Ноутбук HP ProBook 450 G9 с большим 15.6 экраном',
    cpu: 'Intel Core i5-1235U (10 ядер, 12-е поколение)',
    gpu: 'Intel Iris Xe Graphics',
    display: '15.6" IPS Full HD матовый + цифровой блок',
    battery: '51 Вт·ч (до 9 ч)',
    weight: '1.74 кг',
    ports: 'USB-C, 3× USB-A, HDMI 2.1, RJ-45, 3.5 мм',
    shortSpec: 'Core i5-1235U (10 ядер) · 15.6" · Numpad',
    description:
      'Свежее 12-е поколение Intel с 10 ядрами и полноразмерной клавиатурой с цифровым блоком. Отличный вариант для бухгалтерии, учёбы и офиса.',
    descriptionEn:
      'A recent 12th-gen Intel chip with 10 cores and a full-size keyboard with a numpad. A great choice for accounting, studies and the office.',
    descriptionKy:
      '10 ядролуу 12-муундагы Intel процессору жана сандык блогу бар толук клавиатура. Бухгалтерия, окуу жана кеңсе үчүн жакшы тандоо.',
    configs: [
      { id: '8-256', label: '8 ГБ / 256 ГБ SSD', ram: '8 ГБ DDR4', ssd: '256 ГБ NVMe', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ DDR4', ssd: '512 ГБ NVMe', priceDelta: 3600 },
    ],
    popularRank: 6,
  },
  {
    id: 'microsoft-surface-laptop-4',
    sku: 'ML-MS-SL4',
    brand: 'Microsoft',
    name: 'Microsoft Surface Laptop 4',
    grade: 'Привозной',
    cpuFamily: 'AMD Ryzen',
    screenSize: '13.3"–13.5"',
    stockQty: 16,
    basePrice: 39500,
    image: studentLiteImg,
    imageAlt: 'Ультрабук Microsoft Surface Laptop 4 в корпусе цвета платины',
    cpu: 'AMD Ryzen 5 4680U Surface Edition (6 ядер)',
    gpu: 'AMD Radeon Graphics',
    display: '13.5" PixelSense 2256×1504 сенсорный (3:2)',
    battery: '47.4 Вт·ч (до 12 ч)',
    weight: '1.26 кг',
    ports: 'USB-C, USB-A, Surface Connect, 3.5 мм',
    shortSpec: 'Ryzen 5 · 13.5" 2K Touch 3:2 · Металл',
    description:
      'Премиальный сенсорный экран PixelSense 3:2, цельный алюминиевый корпус и тихая работа на базе процессора AMD Ryzen.',
    descriptionEn:
      'A premium 3:2 PixelSense touchscreen, a solid aluminium body and quiet operation on an AMD Ryzen processor.',
    descriptionKy:
      'Премиум 3:2 PixelSense сенсордук экраны, бүтүн алюминий корпус жана AMD Ryzen процессорунда тынч иштейт.',
    configs: [
      { id: '8-256', label: '8 ГБ / 256 ГБ SSD', ram: '8 ГБ LPDDR4X', ssd: '256 ГБ NVMe', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ LPDDR4X', ssd: '512 ГБ NVMe', priceDelta: 4900 },
    ],
    popularRank: 7,
  },
  {
    id: 'lenovo-x1-carbon-g9',
    sku: 'ML-LN-X1G9',
    brand: 'Lenovo',
    name: 'Lenovo ThinkPad X1 Carbon Gen 9',
    grade: 'Привозной',
    cpuFamily: 'Intel Core i7',
    screenSize: '14.0"',
    stockQty: 12,
    basePrice: 48900,
    image: heroStudioImg,
    imageAlt: 'Флагманский ультрабук Lenovo ThinkPad X1 Carbon Gen 9',
    cpu: 'Intel Core i7-1165G7 (4 ядра, vPro)',
    gpu: 'Intel Iris Xe Graphics',
    display: '14.0" IPS 1920×1200 (16:10) 400 нит',
    battery: '57 Вт·ч (до 12 ч)',
    weight: '1.13 кг',
    ports: '2× Thunderbolt 4, 2× USB-A, HDMI 2.0, 3.5 мм',
    shortSpec: 'Core i7 · 14.0" 16:10 · Ультралёгкий 1.13 кг',
    description:
      'Топовый ультрабук бизнес-класса с экраном 16:10 и четырьмя динамиками Dolby Atmos. Весит чуть больше 1 кг.',
    descriptionEn:
      'A top business ultrabook with a 16:10 screen and four Dolby Atmos speakers. Weighs just over 1 kg.',
    descriptionKy:
      '16:10 экраны жана төрт Dolby Atmos динамиги бар бизнес-класстагы эң мыкты ультрабук. Салмагы 1 кгдан бир аз ашат.',
    configs: [
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ LPDDR4X', ssd: '512 ГБ NVMe', priceDelta: 0 },
      { id: '16-1tb', label: '16 ГБ / 1 ТБ SSD', ram: '16 ГБ LPDDR4X', ssd: '1 ТБ NVMe', priceDelta: 4800 },
    ],
    popularRank: 8,
  },
  {
    id: 'apple-macbook-air-m2',
    sku: 'ML-AP-MBAM2',
    brand: 'Apple',
    name: 'Apple MacBook Air 13.6 M2',
    grade: 'Привозной',
    cpuFamily: 'Apple M',
    screenSize: '13.3"–13.5"',
    stockQty: 18,
    basePrice: 69900,
    image: airSilverImg,
    imageAlt: 'Ультрабук Apple MacBook Air M2 в серебристом корпусе',
    cpu: 'Apple M2 (8 ядер CPU / 8 ядер GPU)',
    gpu: '8-core Apple GPU',
    display: '13.6" Liquid Retina 2560×1664 500 нит',
    battery: '94–100% ёмкости (до 16 ч)',
    weight: '1.24 кг',
    ports: '2× Thunderbolt / USB 4, MagSafe 3, 3.5 мм',
    shortSpec: 'Apple M2 · 13.6" Retina · Без кулеров',
    description:
      'Сверхтонкий алюминиевый корпус без вентиляторов, зарядка MagSafe 3 и до 16 часов автономности.',
    descriptionEn:
      'An ultra-thin fanless aluminium body, MagSafe 3 charging and up to 16 hours of battery life.',
    descriptionKy:
      'Желдеткичсиз өтө жука алюминий корпус, MagSafe 3 кубаттоо жана 16 саатка чейин батарея.',
    configs: [
      { id: '8-256', label: '8 ГБ / 256 ГБ SSD', ram: '8 ГБ Unified', ssd: '256 ГБ SSD', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ Unified', ssd: '512 ГБ SSD', priceDelta: 13000 },
    ],
    popularRank: 9,
  },
];

export function formatSom(value: number): string {
  return getLang() === 'en'
    ? `${value.toLocaleString('en-US')} som`
    : `${value.toLocaleString('ru-RU')} сом`;
}

/** "от 28 900 сом", "28 900 сомдон баштап" or "from 28,900 som". */
export function fromPrice(value: number): string {
  const lang = getLang();
  if (lang === 'en') return `from ${formatSom(value)}`;
  if (lang === 'ky') return `${value.toLocaleString('ru-RU')} сомдон баштап`;
  return `от ${formatSom(value)}`;
}

// No discounts: bulk orders earn cashback instead (3% from 5 units, 5% from 10 units).
export function getCashbackRate(totalUnits: number): number {
  if (totalUnits >= 10) return 0.05;
  if (totalUnits >= 5) return 0.03;
  return 0;
}

export function exportStockCsv(items: LaptopProduct[]): void {
  const lang = getLang();
  const headers =
    lang === 'en'
      ? ['SKU', 'Brand', 'Model', 'Condition', 'Processor', 'Base configuration', 'Price (som)']
      : lang === 'ky'
        ? ['SKU', 'Бренд', 'Модель', 'Абалы', 'Процессор', 'Негизги конфигурация', 'Баасы (сом)']
        : ['SKU', 'Бренд', 'Модель', 'Состояние', 'Процессор', 'Базовая конфигурация', 'Цена (сом)'];
  const rows = items.map((p) => [
    p.sku,
    trData(p.brand),
    `"${p.name}"`,
    trData(p.grade),
    `"${trData(p.cpu)}"`,
    `"${trData(p.configs[0]?.label ?? '')}"`,
    String(p.basePrice),
  ]);
  const csvContent =
    '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'megaline_laptops_stock.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
