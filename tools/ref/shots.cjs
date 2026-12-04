// Скриншоты чужого сайта с прокруткой: node tools/ref/shots.cjs <url> <префикс> [ширина] [высота] [dsf] [папка]
// Браузер ходит в сеть через curl (tools/ref/curlroute.cjs): напрямую Chromium через прокси облачной среды получает 502.
const { chromium } = require('playwright');
const install = require('./curlroute.cjs');
const [url, prefix, w = '1440', h = '900', dsf = '1'] = process.argv.slice(2);
const OUT = (process.argv[7] || __dirname + '/out') + '/'; require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dsf });
  await install(ctx, ['naftagaz.com', 'videinfra.ru', 'videinfra.com', 'workspace.ru']);
  const p = await ctx.newPage();
  await p.goto(url, { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(2500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button, a, div')].find(e => /^Согласен$/.test((e.textContent || '').trim())); if (b) b.click(); });
  await p.waitForTimeout(500);
  const H = await p.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
  let i = 0;
  for (let y = 0; y < H; y += Math.round(+h * 0.85)) {
    for (let k = 0; k < 6; k++) { await p.mouse.wheel(0, Math.round(+h * 0.85) / 6); await p.waitForTimeout(90); }
    if (i === 0) { await p.evaluate(() => window.scrollTo(0, 0)); }
    await p.waitForTimeout(1400);
    const sy = await p.evaluate(() => window.scrollY);
    await p.screenshot({ path: `${OUT}${prefix}-${String(i).padStart(2, '0')}.jpg`, quality: 72 });
    console.log(i, 'scrollY', sy);
    i++; if (sy + +h >= H - 5 && i > 1) break; if (i > 30) break;
  }
  console.log('H', H, 'shots', i);
  await b.close();
})();
