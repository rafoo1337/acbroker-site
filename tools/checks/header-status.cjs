const { chromium } = require('playwright');
const times = { on: '2026-12-04T07:00:00Z', today: '2026-12-07T02:00:00Z', tomorrow: '2026-12-03T15:00:00Z', monday: '2026-12-04T15:00:00Z' };
(async () => {
  const b = await chromium.launch();
  const bad = [];
  for (const [name, port] of [['drafts', 8811], ['prod', 8092]]) {
    for (const [tn, iso] of Object.entries(name === 'prod' ? { static: times.on } : times)) {
      for (const w of [320, 340, 350, 360, 375, 390, 414, 430, 480, 600, 760, 1024]) {
        const p = await b.newPage({ viewport: { width: w, height: 700 } });
        await p.addInitScript((ts) => { const T = new Date(ts).getTime(); const D = Date; class F extends D { constructor(...a) { a.length ? super(...a) : super(T); } static now() { return T; } } window.Date = F; }, iso);
        await p.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' });
        const r = await p.evaluate(() => { const s = document.querySelector('.status-hdr'); const cs = s && getComputedStyle(s); const after = s ? getComputedStyle(s, '::after').content : ''; return { sw: document.documentElement.scrollWidth, txt: s ? (cs.display === 'none' ? '(hidden)' : (getComputedStyle(s.querySelector('.status-t')).display === 'none' ? after : s.querySelector('.status-t').textContent)) : '', w: s ? Math.round(s.getBoundingClientRect().width) : 0 }; });
        const ok = r.sw <= w;
        if (!ok || w === 320 || w === 390 || w === 1024) console.log(name, tn, w, ok ? 'ok' : 'OVERFLOW ' + r.sw, r.txt, r.w);
        if (!ok) bad.push([name, tn, w]);
        await p.close();
      }
    }
  }
  console.log('overflows:', bad.length);
  await b.close();
})();
