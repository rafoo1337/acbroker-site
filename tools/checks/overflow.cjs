const { chromium } = require('playwright');
const pages = ['/', '/uslugi/tamozhennoe-oformlenie/', '/uslugi/rastamozhka-iz-kitaya/', '/uslugi/kod-tn-ved/', '/uslugi/raschet-tamozhennyh-platezhej/', '/uslugi/soprovozhdenie-ved/', '/privacy/', '/spasibo/', '/404.html'];
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const port of [8811, 8092, 8094, 8095]) for (const path of pages) for (const w of [320, 350, 360, 375, 390, 430, 768, 1024, 1180, 1280, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 700 } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    const res = await p.goto(`http://localhost:${port}${path}`, { waitUntil: 'networkidle' });
    if (!res || (res.status() >= 400 && !path.includes('404'))) { console.log('HTTP', port, path, res && res.status()); p.close(); continue; }
    const r = await p.evaluate(() => { const W = innerWidth; const txt = [...document.querySelectorAll('.btn, .mbar a, .status')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.className + ':' + e.textContent.trim().slice(0, 30)); return { sw: document.documentElement.scrollWidth, W, txt }; });
    if (r.sw > r.W || r.txt.length || errs.length) { bad++; console.log(port, path, w, 'sw', r.sw, r.txt.join(' | '), errs.join(' | ')); }
    await p.close();
  }
  console.log('problems:', bad); await b.close();
})();
