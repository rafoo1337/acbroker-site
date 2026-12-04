const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__ev = []; const t = setInterval(() => { if (window.abTrack && !window.abTrack.__w) { const o = window.abTrack; window.abTrack = function (n, pr) { window.__ev.push([n, JSON.parse(JSON.stringify(pr || {}))]); return o(n, pr); }; window.abTrack.__w = 1; clearInterval(t); } }, 5); });
  let leadBody = null;
  await p.route('**/api/rates', r => r.fulfill({ json: { date: '04.12.2026', rates: { USD: 512.34, CNY: 70.9, EUR: 590.1, RUB: 6.12 } } }));
  await p.route('**/api/lead', async r => { leadBody = r.request().postData() || ''; r.fulfill({ json: { ok: true } }); });
  await p.goto('http://localhost:8814/?utm_source=yandex&utm_campaign=broker&utm_term=%D1%82%D0%B0%D0%BC%D0%BE%D0%B6%D0%B5%D0%BD%D0%BD%D1%8B%D0%B9%20%D0%B1%D1%80%D0%BE%D0%BA%D0%B5%D1%80&yclid=777', { waitUntil: 'networkidle' });
  console.log('h1:', await p.textContent('h1'), '| hl:', await p.getAttribute('html', 'data-hl'), '| cta:', await p.getAttribute('.hero', 'data-cta'));
  console.log('status:', await p.textContent('.status-hdr .status-t'), await p.getAttribute('.status-hdr', 'class'));
  console.log('currencies:', await p.$$eval('#calc select[name=cur] option', o => o.map(x => x.value).join(',')));
  // калькулятор
  await p.selectOption('#calc select[name=cur]', 'USD');
  console.log('after USD inv:', await p.inputValue('#calc-inv'), 'total:', await p.textContent('#calc [data-out=total]'), 'note:', await p.textContent('#calc [data-rate-note]'));
  await p.fill('#calc-inv', ''); await p.type('#calc-inv', '20000'); await p.fill('#calc-del', ''); await p.type('#calc-del', '1500');
  await p.selectOption('#calc select[name=cat]', '1');
  console.log('inv:', await p.inputValue('#calc-inv'), 'rate:', await p.inputValue('#calc-rate'), 'total:', await p.textContent('#calc [data-out=total]'));
  const wa = await p.getAttribute('#calc [data-calc-wa]', 'href');
  console.log('calc wa:', decodeURIComponent(wa));
  console.log('hero wa:', decodeURIComponent(await p.getAttribute('.hero .cta-wa', 'href')));
  console.log('situation wa:', decodeURIComponent(await p.getAttribute('.sit-urgent', 'href')));
  // шаги
  await p.click('.proc-step[data-step="4"]');
  console.log('chat visible msgs:', await p.$$eval('.msg', m => m.filter(x => !x.hidden).length), 'of', await p.$$eval('.msg', m => m.length));
  // клики
  await p.click('.qa:nth-child(2) summary');
  await p.$eval('.sit-urgent', a => { a.addEventListener('click', e => e.preventDefault(), { once: true }); a.click(); });
  // форма: ошибка, потом успех
  await p.click('.lead-form button[type=submit]');
  console.log('form err:', await p.textContent('[data-lead-err]'));
  await p.fill('.lead-form input[name=name]', 'Айгуль');
  await p.type('.lead-form input[name=phone]', '87012345678');
  console.log('phone mask:', await p.inputValue('.lead-form input[name=phone]'));
  await p.setInputFiles('.lead-form input[name=invoice]', { name: 'invoice.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 test') });
  console.log('file label:', await p.textContent('[data-file-name]'));
  await p.click('.lead-form button[type=submit]');
  await p.waitForSelector('[data-lead-ok]:not([hidden])', { timeout: 5000 });
  console.log('lead ok shown; body has attr/yclid:', /yclid/.test(leadBody), 'calc:', /calc/.test(leadBody), 'file:', /invoice\.pdf/.test(leadBody));
  await p.waitForTimeout(1700);
  console.log('events:', JSON.stringify(window_ev = await p.evaluate(() => window.__ev.map(e => e[0] + (e[1].location ? '@' + e[1].location : '') + (e[1].traffic_source ? '[' + e[1].traffic_source + ']' : '')))));
  console.log('generate_lead props:', JSON.stringify(await p.evaluate(() => (window.__ev.find(e => e[0] === 'generate_lead') || [])[1])));
  // мобильное меню
  const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 });
  await m.goto('http://localhost:8814/uslugi/kod-tn-ved/', { waitUntil: 'networkidle' });
  await m.click('[data-burger]'); console.log('mnav open:', await m.isVisible('#mnav'));
  await m.click('[data-burger]');
  await m.fill('[data-describe] textarea', 'LED-панели 60x60');
  console.log('describe wa:', decodeURIComponent(await m.getAttribute('[data-describe-wa]', 'href')));
  // ошибка отправки без сервера
  const e = await ctx.newPage(); await e.goto('http://localhost:8814/', { waitUntil: 'networkidle' });
  await e.unroute?.('**/api/lead');
  await e.fill('.lead-form input[name=name]', 'Иван'); await e.type('.lead-form input[name=phone]', '+77011112233');
  await e.click('.lead-form button[type=submit]'); await e.waitForTimeout(800);
  console.log('no-server err:', await e.textContent('[data-lead-err]'));
  console.log('attr:', JSON.stringify(await p.evaluate(() => window.abAttr())));console.log('page errors:', errs.join(' | ') || 'none');
  await b.close();
})();
