// Turns a MoySklad product (free-form name like "HP Elitebook 840 G8-I5-11TH-8/256")
// into the shape the site's catalog uses. Names are typed by hand, so every field is a best guess.

const RAM_SIZES = new Set([2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64]);

const BRAND_PREFIXES = [
  ['acer', 'Acer'],
  ['asus', 'ASUS'],
  ['dell', 'Dell'],
  ['hp', 'HP'],
  ['lenovo', 'Lenovo'],
  ['macbook', 'Apple'],
  ['makbook', 'Apple'],
  ['mac book', 'Apple'],
  ['apple', 'Apple'],
  ['microsoft', 'Microsoft'],
  ['surface', 'Microsoft'],
  ['msi', 'MSI'],
  ['redmi', 'Xiaomi'],
  ['xiaomi', 'Xiaomi'],
  ['samsung', 'Samsung'],
  ['gigabyte', 'Gigabyte'],
  ['huawei', 'Huawei'],
  ['honor', 'Honor'],
  ['digma', 'Digma'],
  ['laptop', 'Microsoft'],
  ['thinkpad', 'Lenovo'],
  ['ideapad', 'Lenovo'],
  ['макбук', 'Apple'],
];

// Cyrillic letters that look Latin ("Lаptoр") break prefix matching.
function latinize(s) {
  return s.replace(/^нр(?=[\s\d])/, 'hp').replace(/[аеорсхук]/g, (c) => ({ а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', к: 'k' })[c]);
}

// Words typed in Cyrillic that should read in English on the site.
const RU_WORDS = {
  макбук: 'MacBook',
  макбуке: 'MacBook',
  эйр: 'Air',
  аир: 'Air',
  эир: 'Air',
  про: 'Pro',
  нр: 'HP',
  леново: 'Lenovo',
  делл: 'Dell',
  асус: 'ASUS',
  асер: 'Acer',
  сурфейс: 'Surface',
};
const LOOKALIKE = { а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', х: 'x', у: 'y', к: 'k', н: 'h', т: 't', м: 'm', в: 'b' };
const LOOKALIKE_UP = { А: 'A', Е: 'E', О: 'O', Р: 'P', С: 'C', Х: 'X', У: 'Y', К: 'K', Н: 'H', Т: 'T', М: 'M', В: 'B' };

function englishWord(word) {
  const known = RU_WORDS[word.toLowerCase()];
  if (known) return known;
  // "Lаptoр": Latin word with a few Cyrillic look-alike letters mixed in
  if (/[a-z]/i.test(word) && /[а-яё]/i.test(word)) {
    return word.replace(/[а-яА-Я]/g, (c) => LOOKALIKE[c] ?? LOOKALIKE_UP[c] ?? c);
  }
  return word;
}

/** Strips the "**", "!" and "*" marks people put in front of names and writes model words in English. */
export function cleanName(raw) {
  return String(raw ?? '')
    .replace(/^[\s*!]+/, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[a-zа-яё]+/gi, englishWord);
}

export function parseBrand(name) {
  const raw = name.toLowerCase();
  const s = latinize(raw);
  for (const [prefix, brand] of BRAND_PREFIXES) {
    if (s.startsWith(prefix) || raw.startsWith(prefix)) return brand;
  }
  return 'Другие';
}

/** Rewrites the usual typos ("CORE15", "corei5", "core 5") to "core i5" so one regex can read them. */
function normalizeCpu(s) {
  return latinize(s.toLowerCase())
    // "/15/8TH", "5420-15-11TH", " 17 11th": a bare 15 or 17 between separators means i5 / i7
    .replace(/[-/]1([3579])(?=[-/])/g, ' i$1 ')
    .replace(/\s1([3579])\s+(?=\d{1,2}\s*(?:th|gen))/g, ' i$1 ')
    .replace(/core\s*1([3579])(?!\d)/g, 'core i$1')
    .replace(/corei\s*([3579])/g, 'core i$1')
    .replace(/\bci\s*([3579])(?!\d)/g, 'core i$1')
    .replace(/core\s+([3579])(?!\d)/g, 'core i$1')
    .replace(/core([3579])(?!\d)/g, 'core i$1');
}

export function parseCpu(name) {
  const s = normalizeCpu(name);
  if (/ryzen|\bryz\b|rizen|\br[3579]-\d{4}/.test(s)) {
    const tier = s.match(/(?:ryzen|ryz|rizen)\s*([3579])|\br([3579])-\d{4}/);
    const t = tier ? tier[1] ?? tier[2] : '';
    const model = s.match(/\b(\d{4}[uhs]{1,2})\b/);
    return { family: 'AMD Ryzen', label: `AMD Ryzen${t ? ` ${t}` : ''}${model ? ` ${model[1].toUpperCase()}` : ''}` };
  }
  if (/\bm[1-4](?:\s?(pro|max))?\b/.test(s) && /mac|apple/.test(s)) {
    const m = s.match(/\bm([1-4])(\s?(pro|max))?\b/);
    return { family: 'Apple M', label: `Apple M${m[1]}${m[3] ? ` ${m[3][0].toUpperCase()}${m[3].slice(1)}` : ''}` };
  }
  if (/\bu[579]\s+\d{3}h/.test(s)) {
    const m = s.match(/\bu([579])\s+(\d{3}h)/);
    return { family: 'Intel Core Ultra', label: `Intel Core Ultra ${m[1]} ${m[2].toUpperCase()}` };
  }
  const exact = s.match(/\bi([3579])\s?-\s?(\d{4,5}[a-z]{0,2})\b/);
  if (exact) {
    return { family: `Intel Core i${exact[1]}`, label: `Intel Core i${exact[1]}-${exact[2].toUpperCase()}` };
  }
  const tier = s.match(/(?:core\s)?\bi\s?([3579])(?!\d)/);
  if (tier) {
    const gen = s.match(/(\d{1,2})\s*-?\s*(?:th|gen|-го|поколен|pok|пок)/);
    return {
      family: `Intel Core i${tier[1]}`,
      label: `Intel Core i${tier[1]}${gen ? `, ${gen[1]}-е поколение` : ''}`,
    };
  }
  if (/celeron|pentium|\bn\d{3,4}\b|core 2 duo/.test(s)) {
    const m = s.match(/\b(n\d{3,4})\b/);
    const kind = /pentium/.test(s) ? 'Intel Pentium' : /core 2 duo/.test(s) ? 'Intel Core 2 Duo' : 'Intel Celeron';
    return { family: 'Intel Celeron / Pentium / др.', label: m ? `Intel ${m[1].toUpperCase()}` : kind };
  }
  return { family: 'Другой', label: '' };
}

function storageLabel(value, unit) {
  const tb = /t/i.test(unit ?? '') || value <= 4;
  return tb ? `${value} ТБ SSD` : `${value} ГБ SSD`;
}

export function parseMemory(name) {
  const s = name.toLowerCase().replace(/\\/g, '/');
  // "8/256", "16/ 512", "32/1tb", "-8-512"
  for (const m of s.matchAll(/(?<![\d.])(\d{1,2})\s*[/-]\s*(\d{3,4}|[1-4])\s*(tb|тб|gb|гб)?(?![\d.])/g)) {
    const ram = Number(m[1]);
    const disk = Number(m[2]);
    if (RAM_SIZES.has(ram) && (disk >= 64 || /t/.test(m[3] ?? ''))) {
      return { ram, ssd: storageLabel(disk, m[3]) };
    }
  }
  let ram = null;
  for (const m of s.matchAll(/(\d{1,2})\s*(?:gb|гб)(?!\s*(?:ssd|nvme))(?:\s*(?:ddr\d|ram))?/g)) {
    if (RAM_SIZES.has(Number(m[1]))) {
      ram = Number(m[1]);
      break;
    }
  }
  const disk =
    s.match(/(?:ssd|nvme)\s*(\d{3,4}|[1-4])\s*(gb|гб|tb|тб)/) ??
    s.match(/(\d{3,4}|[1-4])\s*(gb|гб|tb|тб)?\s*(?:ssd|nvme)/) ??
    s.match(/\b(128|256|512|1024)\b/);
  return { ram, ssd: disk ? storageLabel(Number(disk[1]), disk[2]) : null };
}

export function parseScreen(name) {
  const s = name.toLowerCase();
  const m =
    s.match(/(?<![\d.,/])(1[1-7])[.,](\d)(?![\d.,]*\s*ghz)(?!\d)/) ??
    s.match(/(?<![\d.,/])(15)\/(6)(?![\d/])/) ??
    s.match(/(?<![\d.,])(1[1-7])(?:\s*(?:"|'|inch|дюйм))/);
  if (!m) return { size: null, group: 'Не указано' };
  const size = Number(m[2] !== undefined ? `${m[1]}.${m[2]}` : m[1]);
  let group = '15.6"–16"';
  if (size < 14) group = '13"';
  else if (size < 15) group = '14"';
  else if (size >= 17) group = '17"';
  return { size, group };
}

export function parseGpu(name) {
  const m = name.match(/\b(rtx|gtx)\s*-?\s*(\d{3,4})/i);
  return m ? `NVIDIA ${m[1].toUpperCase()} ${m[2]}` : '';
}

/** Condition: an attribute named "Состояние" wins; otherwise everything is imported. */
export function parseGrade(attributes) {
  const attr = (attributes ?? []).find((a) => /состояние/i.test(a?.name ?? ''));
  const value = String(attr?.value?.name ?? attr?.value ?? '').toLowerCase();
  return value.includes('нов') ? 'Новый' : 'Привозной';
}

export function toLaptop(row, index) {
  const name = cleanName(row.name);
  const brand = parseBrand(name);
  const cpu = parseCpu(name);
  const mem = parseMemory(name);
  const screen = parseScreen(name);
  const gpu = parseGpu(name);
  const price = Math.round((row.salePrices?.[0]?.value ?? 0) / 100);
  const memLabel = [mem.ram ? `${mem.ram} ГБ` : null, mem.ssd].filter(Boolean).join(' / ');
  const display = screen.size
    ? `${screen.size}"` +
      ['FHD', 'IPS', '2K', 'OLED', 'touch'].filter((t) => name.toLowerCase().includes(t.toLowerCase())).map((t) => ` ${t === 'touch' ? 'сенсорный' : t}`).join('')
    : '';
  const shortSpec = [cpu.label, gpu, display].filter(Boolean).join(' · ');
  const description = String(row.description ?? '').trim();
  const hasImage = (row.images?.meta?.size ?? 0) > 0;

  return {
    id: row.id,
    sku: row.article || row.code || '',
    brand,
    name,
    grade: parseGrade(row.attributes),
    cpuFamily: cpu.family,
    screenSize: screen.group,
    stockQty: Math.max(0, Math.floor(row.stock ?? row.quantity ?? 0)),
    basePrice: price,
    image: hasImage ? `/api/image?id=${row.id}` : '',
    imageAlt: name,
    cpu: cpu.label,
    gpu,
    display,
    battery: '',
    weight: '',
    ports: '',
    shortSpec,
    description,
    configs: [{ id: 'base', label: memLabel || 'Как в названии', ram: mem.ram ? `${mem.ram} ГБ` : '', ssd: mem.ssd ?? '', priceDelta: 0 }],
    popularRank: index + 1,
  };
}
