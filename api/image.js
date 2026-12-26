// GET /api/image?id=<product id>: the product's first photo from MoySklad, made small for the web.
// MoySklad photos need the API token, so the server fetches them and passes the picture on.
// Phone photos can weigh several megabytes: slow on mobile internet, and Vercel refuses
// responses over 4.5 MB. So every photo is resized and sent as WebP.
const API = 'https://api.moysklad.ru/api/remap/1.2';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_SIDE = 900;
const MAX_ORIGINAL_BYTES = 4_000_000;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** MoySklad limits how many requests run at once; when it is busy, wait a little and try again. */
async function fetchWithRetry(url, options) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, options);
    const busy = res.status === 429 || res.status >= 500;
    if (!busy || attempt === 3) return res;
    await res.body?.cancel();
    await wait(400 * 2 ** attempt + Math.random() * 300);
  }
}

/** Smaller WebP copy, or null when the picture cannot be converted. */
async function shrink(bytes) {
  try {
    const { default: sharp } = await import('sharp');
    return await sharp(bytes)
      .rotate() // phones store the turn separately
      .resize(MAX_SIDE, MAX_SIDE, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 74 })
      .toBuffer();
  } catch (err) {
    console.error('Photo was not resized:', err);
    return null;
  }
}

export default async function handler(req, res) {
  const token = process.env.MOYSKLAD_TOKEN;
  const id = String(req.query.id ?? '');
  if (!token || !UUID.test(id)) {
    res.status(404).end();
    return;
  }
  const headers = { Authorization: `Bearer ${token}`, 'Accept-Encoding': 'gzip' };

  try {
    const list = await fetchWithRetry(`${API}/entity/product/${id}/images?limit=1`, { headers });
    if (!list.ok) throw new Error(`list ${list.status}`);
    const first = (await list.json()).rows?.[0];
    const href = first?.meta?.downloadHref;
    if (!href || !href.startsWith(`${API}/download/`)) {
      res.status(404).end();
      return;
    }
    // MoySklad redirects to a signed file URL; fetch drops the token on that cross-site hop.
    const file = await fetchWithRetry(href, { headers });
    if (!file.ok) throw new Error(`download ${file.status}`);
    const original = Buffer.from(await file.arrayBuffer());
    const small = await shrink(original);
    if (!small && original.length > MAX_ORIGINAL_BYTES) throw new Error('photo is too large to send as is');
    res.setHeader('Content-Type', small ? 'image/webp' : (file.headers.get('content-type') ?? 'image/jpeg'));
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    res.status(200).send(small ?? original);
  } catch (err) {
    console.error(`Photo ${id}:`, err.message);
    res.status(502).end();
  }
}
