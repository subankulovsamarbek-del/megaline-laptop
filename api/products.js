// GET /api/products: laptops in stock from MoySklad, in the site's catalog shape.
// Needs the MOYSKLAD_TOKEN environment variable in Vercel. Only sale prices leave the server;
// purchase prices and suppliers are never sent to the browser.
import { toLaptop } from './_parse.js';

const API = 'https://api.moysklad.ru/api/remap/1.2';

async function ms(path, token) {
  const res = await fetch(`${API}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Accept-Encoding': 'gzip',
      Accept: 'application/json;charset=utf-8',
    },
  });
  if (!res.ok) throw new Error(`MoySklad ${res.status} on ${path.split('?')[0]}`);
  return res.json();
}

export default async function handler(req, res) {
  const token = process.env.MOYSKLAD_TOKEN;
  if (!token) {
    res.status(503).json({ error: 'MOYSKLAD_TOKEN is not set' });
    return;
  }
  const folderName = process.env.MOYSKLAD_FOLDER || 'Ноутбук';

  try {
    const folders = await ms(
      `/entity/productfolder?filter=${encodeURIComponent(`name=${folderName}`)}`,
      token
    );
    const folderHref = folders.rows?.[0]?.meta?.href;
    if (!folderHref) throw new Error(`Folder "${folderName}" not found`);

    const rows = [];
    for (let offset = 0; offset < 10000; offset += 1000) {
      const filter = `productFolder=${folderHref};stockMode=positiveOnly`;
      const page = await ms(
        `/entity/assortment?limit=1000&offset=${offset}&filter=${encodeURIComponent(filter)}`,
        token
      );
      rows.push(...(page.rows ?? []));
      if ((page.rows ?? []).length < 1000) break;
    }

    const laptops = rows
      .filter((r) => r.meta?.type === 'product' && !r.archived && !/брак/i.test(r.name ?? ''))
      .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', 'ru'))
      .map(toLaptop)
      .filter((l) => l.basePrice > 0);

    // Fresh for a minute at the edge, then refreshed in the background.
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    res.status(200).json({ updatedAt: new Date().toISOString(), laptops });
  } catch (err) {
    res.status(502).json({ error: String(err.message ?? err) });
  }
}
