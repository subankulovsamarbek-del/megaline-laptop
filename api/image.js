// GET /api/image?id=<product id>: the product's first photo from MoySklad.
// MoySklad photos need the API token, so the server fetches them and passes the bytes on.
const API = 'https://api.moysklad.ru/api/remap/1.2';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function handler(req, res) {
  const token = process.env.MOYSKLAD_TOKEN;
  const id = String(req.query.id ?? '');
  if (!token || !UUID.test(id)) {
    res.status(404).end();
    return;
  }
  const headers = { Authorization: `Bearer ${token}`, 'Accept-Encoding': 'gzip' };

  try {
    const list = await fetch(`${API}/entity/product/${id}/images?limit=1`, { headers });
    if (!list.ok) throw new Error(`list ${list.status}`);
    const first = (await list.json()).rows?.[0];
    const href = first?.meta?.downloadHref;
    if (!href || !href.startsWith(`${API}/download/`)) {
      res.status(404).end();
      return;
    }
    // MoySklad redirects to a signed file URL; fetch drops the token on that cross-site hop.
    const file = await fetch(href, { headers });
    if (!file.ok) throw new Error(`download ${file.status}`);
    res.setHeader('Content-Type', file.headers.get('content-type') ?? 'image/jpeg');
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    res.status(200).send(Buffer.from(await file.arrayBuffer()));
  } catch {
    res.status(502).end();
  }
}
