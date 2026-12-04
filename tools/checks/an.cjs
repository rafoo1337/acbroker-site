const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const ext = [];
  await p.route(/googletagmanager|mc\.yandex|mxpnl/, r => { ext.push(new URL(r.request().url()).host); r.fulfill({ body: '', contentType: 'text/javascript' }); });
  await p.route('**/api/lead', r => r.fulfill({ json: { ok: true } }));
  await p.goto('http://localhost:8815/?gclid=TESTCLICK', { waitUntil: 'networkidle' });
  await p.$eval('.cta-wa', a => { a.addEventListener('click', e => e.preventDefault(), { once: true }); a.click(); });
  await p.fill('.lead-form input[name=name]', 'Тест'); await p.type('.lead-form input[name=phone]', '+77011112233');
  await p.click('.lead-form button[type=submit]'); await p.waitForSelector('[data-lead-ok]:not([hidden])');
  const r = await p.evaluate(() => ({
    dl: (window.dataLayer || []).map(a => Array.from(a).map(x => typeof x === 'object' ? JSON.stringify(x) : String(x)).join(' ')).filter(s => !/^js/.test(s)),
    ym: ((window.ym && window.ym.a) || []).map(a => Array.from(a).slice(1, 3).join(' ') + ' ' + JSON.stringify(a[3] || {}))
  }));
  console.log('external scripts:', [...new Set(ext)].join(', '));
  console.log('gtag:\n ' + r.dl.join('\n '));
  console.log('ym:\n ' + r.ym.join('\n '));
  console.log('phone leaked to GA/YM:', /7011112233/.test(JSON.stringify(r)));
  await b.close();
})();
