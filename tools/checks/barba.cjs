// Переходы Barba: после перехода без перезагрузки работают калькулятор, форма, заголовок по ключу,
// метки (G)/(Я) в WhatsApp, обновляется <head>, а в GA4 и Метрику уходит просмотр страницы.
// Сервер: .checks/test2 на порту 8815 (тестовые ID аналитики и номер WhatsApp). Падает с кодом 1, если что-то сломано.
const { chromium } = require('playwright');
const fails = [];
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) fails.push(msg); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/googletagmanager|mc\.yandex|mxpnl/, (r) => r.fulfill({ body: '', contentType: 'text/javascript' }));
  await p.route('**/api/rates', (r) => r.fulfill({ json: { date: '04.12.2026', rates: { USD: 512.34, CNY: 70.9 } } }));
  let lead = '';
  await p.route('**/api/lead', (r) => { lead = r.request().postData() || ''; r.fulfill({ json: { ok: true } }); });
  const loads = []; p.on('load', () => loads.push(p.url()));

  await p.goto('http://localhost:8815/?utm_source=yandex&utm_term=%D1%80%D0%B0%D1%81%D1%82%D0%B0%D0%BC%D0%BE%D0%B6%D0%BA%D0%B0%20%D0%B8%D0%B7%20%D0%BA%D0%B8%D1%82%D0%B0%D1%8F&yclid=1', { waitUntil: 'networkidle' });
  ok(await p.evaluate(() => !!(window.barba && window.abMotion && document.documentElement.classList.contains('anim'))), 'Barba и анимации запущены');
  ok((await p.textContent('h1')).includes('Китая'), 'главная: заголовок по utm_term');

  // переход на услугу через меню «Услуги»
  await p.click('[data-dd]');
  await p.click('#dd-svc a[href="/uslugi/kod-tn-ved/"]');
  await p.waitForURL('**/uslugi/kod-tn-ved/');
  await p.waitForFunction(() => !document.querySelector('.pt.is-in, .pt.is-out'), null, { timeout: 5000 });
  ok(loads.length === 1, 'переход без перезагрузки страницы');
  ok((await p.title()).includes('ТН ВЭД'), '<title> обновился: ' + (await p.title()));
  ok(await p.evaluate(() => document.querySelector('link[rel=canonical]').href.endsWith('/uslugi/kod-tn-ved/')), 'canonical обновился');
  ok(await p.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].some((s) => /BreadcrumbList/.test(s.textContent))), 'JSON-LD обновился');
  ok(await p.evaluate(() => document.body.className === 'p-svc'), 'класс страницы обновился');
  await p.fill('[data-describe] textarea', 'LED-панели');
  const dwa = decodeURIComponent(await p.getAttribute('[data-describe-wa]', 'href'));
  ok(/LED-панели \(Я\)$/.test(dwa), '«Опишите товар» → WhatsApp с меткой (Я): ' + dwa.slice(-30));
  const hwa = decodeURIComponent(await p.getAttribute('.hero .cta-wa', 'href'));
  ok(/\(Я\)$/.test(hwa), 'кнопка первого экрана с меткой (Я)');

  // на услугу с калькулятором
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.click('.svc-list a[href="/uslugi/raschet-tamozhennyh-platezhej/"]');
  await p.waitForURL('**/raschet-tamozhennyh-platezhej/');
  await p.waitForFunction(() => !document.querySelector('.pt.is-in, .pt.is-out'), null, { timeout: 5000 });
  ok(await p.evaluate(() => document.querySelectorAll('#calc select[name=cur] option').length > 1), 'калькулятор: курсы подтянулись после перехода');
  const t0 = await p.textContent('#calc [data-out=total]');
  await p.fill('#calc-inv', ''); await p.type('#calc-inv', '20000000');
  const t1 = await p.textContent('#calc [data-out=total]');
  ok(t0 !== t1 && /≈/.test(t1), `калькулятор пересчитывает: ${t0} → ${t1}`);
  ok(/\(Я\)$/.test(decodeURIComponent(await p.getAttribute('#calc [data-calc-wa]', 'href'))), 'калькулятор → WhatsApp с меткой (Я)');

  // назад на главную по логотипу, потом форма
  // калькулятор теперь ниже первого экрана: шапка прячется при прокрутке вниз, как у человека — сначала наверх
  await p.evaluate(() => (window.abLenis ? window.abLenis.scrollTo(0, { immediate: true }) : window.scrollTo(0, 0)));
  await p.waitForTimeout(400);
  await p.click('.hdr .logo');
  await p.waitForURL('http://localhost:8815/');
  await p.waitForFunction(() => !document.querySelector('.pt.is-in, .pt.is-out'), null, { timeout: 5000 });
  ok(loads.length === 1, 'всё ещё без перезагрузки');
  ok(await p.evaluate(() => !!document.getElementById('ab-headlines')), 'данные заголовков вернулись в <head>');
  await p.fill('.lead-form input[name=name]', 'Тест');
  await p.type('.lead-form input[name=phone]', '87011112233');
  await p.click('.lead-form button[type=submit]');
  await p.waitForSelector('[data-lead-ok]:not([hidden])', { timeout: 5000 });
  ok(/yclid/.test(lead) && /"source":"yandex_direct"/.test(lead), 'форма после переходов: заявка ушла с атрибуцией');

  // браузерная кнопка «назад»
  await p.goBack();
  await p.waitForURL('**/raschet-tamozhennyh-platezhej/');
  await p.waitForTimeout(1900);
  ok(await p.evaluate(() => !!document.querySelector('#calc') && document.querySelectorAll('#calc select[name=cur] option').length > 1), 'кнопка «назад»: калькулятор работает');

  const r = await p.evaluate(() => ({
    pv: (window.dataLayer || []).filter((a) => a[0] === 'event' && a[1] === 'page_view').map((a) => a[2].page_path),
    ym: ((window.ym && window.ym.a) || []).filter((a) => a[1] === 'hit').map((a) => new URL(a[2]).pathname),
    lead: (window.dataLayer || []).some((a) => a[0] === 'event' && a[1] === 'generate_lead'),
  }));
  ok(r.pv.length >= 4, 'GA4 page_view после переходов: ' + r.pv.join(', '));
  ok(r.ym.length >= 4, 'Метрика hit после переходов: ' + r.ym.join(', '));
  ok(r.lead, 'GA4 generate_lead после переходов');
  // досмотр блоков при обычной прокрутке колесом (Lenis)
  const q = await ctx.newPage();
  await q.route(/googletagmanager|mc\.yandex|mxpnl/, (r) => r.fulfill({ body: '', contentType: 'text/javascript' }));
  await q.goto('http://localhost:8815/', { waitUntil: 'networkidle' });
  for (let i = 0; i < 60; i++) { await q.mouse.wheel(0, 500); await q.waitForTimeout(60); }
  await q.waitForTimeout(1500);
  const sv = await q.evaluate(() => (window.dataLayer || []).filter((a) => a[0] === 'event' && a[1] === 'section_view').map((a) => a[2].section));
  ok(sv.length >= 5, 'section_view при прокрутке: ' + sv.join(', '));
  ok(await q.evaluate(() => window.scrollY > 3000), 'плавный скролл прокручивает страницу');
  ok(!errs.length, 'ошибок на странице нет' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(fails.length ? `\nBarba: ${fails.length} проблем` : '\nBarba: всё работает');
  process.exit(fails.length ? 1 : 0);
})();
