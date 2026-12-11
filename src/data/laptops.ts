import heroStudioImg from '../assets/images/hero_megaline_studio_1796984858714.jpg';
import airSilverImg from '../assets/images/laptop_ultrabook_silver_1796984859246.jpg';
import proGraphiteImg from '../assets/images/laptop_pro_graphite_1796984860243.jpg';
import gamingTitanImg from '../assets/images/laptop_gaming_titan_1796984857719.jpg';
import carbonWorkImg from '../assets/images/laptop_workstation_carbon_1796984859250.jpg';
import studentLiteImg from '../assets/images/laptop_student_sage_1796984860348.jpg';

export type LaptopBrand = 'HP' | 'Dell' | 'Lenovo' | 'Apple' | 'Microsoft';
export type LaptopGrade = 'Grade A+' | 'Grade A' | 'Renewed';
export type CpuFamily = 'Intel Core i5' | 'Intel Core i7' | 'AMD Ryzen' | 'Apple M';
export type ScreenSizeGroup = '13.3"–13.5"' | '14.0"' | '15.6"–16.0"';

export interface PackagingOption {
  id: 'device-only' | 'with-charger' | 'renewed-box';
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
  configs: LaptopConfigOption[];
  popularRank: number;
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
export const GRADES: LaptopGrade[] = ['Grade A+', 'Grade A', 'Renewed'];
export const CPU_FAMILIES: CpuFamily[] = [
  'Intel Core i5',
  'Intel Core i7',
  'AMD Ryzen',
  'Apple M',
];
export const SCREEN_SIZES: ScreenSizeGroup[] = ['13.3"–13.5"', '14.0"', '15.6"–16.0"'];

export const PACKAGING_OPTIONS: PackagingOption[] = [
  {
    id: 'device-only',
    label: 'Только устройство',
    hint: 'Базовая оптовая цена без блока питания',
    priceDelta: 0,
  },
  {
    id: 'with-charger',
    label: 'С зарядкой',
    hint: 'Оригинальный адаптер питания + силовой кабель',
    priceDelta: 1200,
  },
  {
    id: 'renewed-box',
    label: 'Renewed (в коробке)',
    hint: 'Оригинальное ЗУ + новая фирменная упаковка',
    priceDelta: 2400,
  },
];

export const ENGRAVING_PRICE = 500;

export const LAPTOPS: LaptopProduct[] = [
  {
    id: 'hp-elitebook-840-g8',
    sku: 'ML-HP-840G8',
    brand: 'HP',
    name: 'HP EliteBook 840 G8',
    grade: 'Grade A',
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
    grade: 'Grade A',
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
    grade: 'Grade A+',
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
      'Легендарная эргономичная клавиатура ThinkPad, корпус из магниевого сплава и углепластика. Минимальные следы эксплуатации категории Grade A+.',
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
    grade: 'Renewed',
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
    grade: 'Grade A+',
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
    grade: 'Grade A+',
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
    grade: 'Renewed',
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
    grade: 'Grade A',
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
    grade: 'Renewed',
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
    configs: [
      { id: '8-256', label: '8 ГБ / 256 ГБ SSD', ram: '8 ГБ Unified', ssd: '256 ГБ SSD', priceDelta: 0 },
      { id: '16-512', label: '16 ГБ / 512 ГБ SSD', ram: '16 ГБ Unified', ssd: '512 ГБ SSD', priceDelta: 13000 },
    ],
    popularRank: 9,
  },
];

export function formatSom(value: number): string {
  return `${value.toLocaleString('ru-RU')} сом`;
}

export function getWholesaleDiscountRate(totalUnits: number): number {
  if (totalUnits >= 10) return 0.1;
  if (totalUnits >= 5) return 0.05;
  return 0;
}

export function exportStockCsv(items: LaptopProduct[]): void {
  const headers = [
    'SKU',
    'Бренд',
    'Модель',
    'Состояние',
    'Процессор',
    'Базовая конфигурация',
    'В наличии (шт)',
    'Цена (сом)',
  ];
  const rows = items.map((p) => [
    p.sku,
    p.brand,
    `"${p.name}"`,
    p.grade,
    `"${p.cpu}"`,
    `"${p.configs[0]?.label ?? ''}"`,
    String(p.stockQty),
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
