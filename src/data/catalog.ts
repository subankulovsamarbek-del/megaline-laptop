import { useEffect, useSyncExternalStore } from 'react';
import { LAPTOPS, LaptopProduct } from './laptops';
import silverImg from '../assets/images/laptop_ultrabook_silver_1796984859246.webp';
import businessImg from '../assets/images/laptop_workstation_carbon_1796984859250.webp';
import graphiteImg from '../assets/images/laptop_pro_graphite_1796984860243.webp';
import lightImg from '../assets/images/laptop_student_sage_1796984860348.webp';

/** A stand-in photo for items without one in MoySklad, picked by the kind of laptop. */
function samplePhoto(l: LaptopProduct): string {
  if (l.gpu || /gaming|tuf|nitro|zbook/i.test(l.name)) return graphiteImg;
  if (l.brand === 'Apple') return silverImg;
  if (l.brand === 'Microsoft') return lightImg;
  if (['HP', 'Dell', 'Lenovo'].includes(l.brand)) {
    return /elite|latitude|think|t14|t13|t480|zbook|830|840/i.test(l.name) ? businessImg : graphiteImg;
  }
  return /silver|серебр|white|бел/i.test(l.name) ? silverImg : lightImg;
}

function withPhoto(l: LaptopProduct): LaptopProduct {
  if (l.image) return l;
  return { ...l, image: samplePhoto(l), sampleImage: true };
}

// The live catalog comes from MoySklad through /api/products. Until it answers (or if the
// token is not set up yet) the site shows the built-in demo list.
let current: LaptopProduct[] = LAPTOPS;
let isLive = false;
let started = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function load() {
  try {
    const res = await fetch('/api/products');
    if (!res.ok) return;
    const data = (await res.json()) as { laptops?: LaptopProduct[] };
    if (!Array.isArray(data.laptops) || data.laptops.length === 0) return;
    current = data.laptops.map(withPhoto);
    isLive = true;
    listeners.forEach((l) => l());
  } catch {
    // Keep the demo list.
  }
}

export function useCatalog(): LaptopProduct[] {
  useEffect(() => {
    if (started) return;
    started = true;
    void load();
    // Keep an open page in step with MoySklad: reload every minute while the tab is
    // visible, and right away when the visitor comes back to the tab.
    window.setInterval(() => {
      if (document.visibilityState === 'visible') void load();
    }, 60_000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void load();
    });
  }, []);
  return useSyncExternalStore(subscribe, () => current);
}

export function isCatalogLive(): boolean {
  return isLive;
}

/** Distinct values of a field, in first-seen order, for building filters from the data. */
export function distinct<T>(items: LaptopProduct[], pick: (l: LaptopProduct) => T): T[] {
  return [...new Set(items.map(pick))];
}
