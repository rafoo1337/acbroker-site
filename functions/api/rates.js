// GET /api/rates — официальные курсы Национального банка РК для калькулятора.
// Берём RSS Нацбанка на сегодня (по времени Алматы); в выходные и праздники ищем последний день с курсами.
// Ответ кешируется на 3 часа, чтобы не дёргать Нацбанк на каждый заход.
const WANT = ['USD', 'CNY', 'EUR', 'RUB'];
const TTL = 3 * 3600;

export async function onRequestGet({ request }) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/rates?v=1', request.url).toString());
  const hit = await cache.match(cacheKey);
  if (hit) return hit;

  const now = new Date(Date.now() + 5 * 3600 * 1000); // Алматы, UTC+5
  for (let back = 0; back < 6; back++) {
    const d = new Date(now.getTime() - back * 86400000);
    const fdate = `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
    try {
      const res = await fetch(`https://nationalbank.kz/rss/get_rates.cfm?fdate=${fdate}`, { cf: { cacheTtl: TTL } });
      if (!res.ok) continue;
      const rates = parseRates(await res.text());
      if (Object.keys(rates).length) {
        const out = new Response(JSON.stringify({ date: fdate, source: 'nationalbank.kz', rates }), {
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': `public, max-age=${TTL}` },
        });
        await cache.put(cacheKey, out.clone());
        return out;
      }
    } catch (e) {
      console.error('nbrk', fdate, String(e).slice(0, 200));
    }
  }
  return new Response(JSON.stringify({ rates: {} }), { status: 502, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export function parseRates(xml) {
  const out = {};
  for (const item of xml.match(/<item>[\s\S]*?<\/item>/g) || []) {
    const tag = (t) => ((item.match(new RegExp(`<${t}>\\s*([^<]*?)\\s*</${t}>`)) || [])[1] || '').trim();
    const code = tag('title').toUpperCase();
    if (!WANT.includes(code)) continue;
    const value = parseFloat(tag('description').replace(',', '.'));
    const quant = parseFloat(tag('quant').replace(',', '.')) || 1;
    if (value > 0) out[code] = Math.round((value / quant) * 10000) / 10000;
  }
  return out;
}
