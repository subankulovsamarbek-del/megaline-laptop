import { useEffect, useSyncExternalStore } from 'react';
import { LAPTOPS, LaptopProduct } from './laptops';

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
    current = data.laptops;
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
