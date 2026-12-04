// Скриншоты своего сайта для заказчика: node tools/shots-site.cjs <url> <файл-префикс> [ширина] [высота] [dsf] [палитра a|b|c] [full|first]
// Полная страница режется на куски не выше 8000 px (с учётом dsf). Анимации выключены (reduced motion) — видно конечное состояние.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const [url, out, w = '1440', h = '900', dsf = '2', pal = 'a', mode = 'full'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  await p.route('**/api/rates', r => r.fulfill({ json: { date: '04.12.2026', rates: { USD: 512.34, CNY: 70.9, EUR: 590.1, RUB: 6.12 } } }));
  await p.addInitScript(() => { const T = new Date('2026-12-04T07:00:00Z').getTime(); const D = Date; class F extends D { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } } window.Date = F; });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.evaluate((pal) => document.documentElement.setAttribute('data-palette', pal), pal);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  if (mode === 'first') { await p.screenshot({ path: `${out}.png` }); console.log(`${out}.png`); await b.close(); return; }
  // нижняя панель телефона — в конец страницы, чтобы не висела поверх длинного скриншота
  await p.addStyleTag({ content: '.mbar{position:static!important}.fab{display:none!important}' });
  const H = await p.evaluate(() => document.documentElement.scrollHeight);
  const maxCss = Math.floor(8000 / +dsf);
  let i = 0;
  for (let y = 0; y < H; y += maxCss) {
    const hh = Math.min(maxCss, H - y);
    const f = `${out}-${String(++i).padStart(2, '0')}.png`;
    await p.screenshot({ path: f, fullPage: true, clip: { x: 0, y, width: +w, height: hh } });
    console.log(f, hh * +dsf);
  }
  await b.close();
})();
