// Скриншоты для проверки: node tools/shot.cjs <url> <out.png> [width] [full]
const { chromium } = require('playwright');
(async () => {
  const [url, out, w = '1440', full = '1', h = '900'] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  await p.screenshot({ path: out, fullPage: full === '1' });
  console.log(out, await p.evaluate(() => document.documentElement.scrollHeight), errs.join(' | '));
  await b.close();
})();
