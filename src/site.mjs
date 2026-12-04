// Все страницы сайта собираются здесь из content.json.
// buildSite() возвращает список { path, html } и списки незаполненного и того, что надо согласовать.
// Визуальная система — docs/DESIGN.md. Классы и data-атрибуты, на которые опираются site.js, analytics.js
// и проверки (tools/checks), сохранены: .hero[data-cta], [data-hl], .status-hdr, #calc…, .sit-urgent, .proc-step, .qa, .lead-form.
import { esc, filled, join, num, digits, waLink, telLink, plural, facts } from './util.mjs';
import { icon, waIcon, tgIcon, logoMark, arr } from './icons.mjs';
import { brandLogo } from './logo.mjs';
import { typoText } from './typo.mjs';
import { KZ, kzXY, PLACES } from './kz-map.mjs';

export function buildSite(C, { drafts = false, version = '', year = new Date().getFullYear(), suisse = false } = {}) {
  const missing = new Set();
  const confirm = new Set();
  const { ph, has } = facts(drafts, missing);
  const site = C.site;
  const co = C.company;
  const ct = C.contacts;
  const photos = C.photos || {};
  const base = site.url.replace(/\/$/, '');
  const services = C.services.filter((s) => s.enabled || drafts);
  const svcUrl = (s) => `/uslugi/${s.slug}/`;
  const v = version ? `?v=${version}` : '';
  const pad2 = (i) => String(i + 1).padStart(2, '0');

  // ---------- связь ----------
  const waNumber = digits(ct.whatsapp);
  if (!waNumber) missing.add('contacts.whatsapp');
  if (!filled(ct.phone)) missing.add('contacts.phone');
  // Ссылка на WhatsApp. Метку источника (G)/(Я) добавляет скрипт на странице.
  const wa = (text = '', loc = '', extra = '') =>
    `href="${waNumber ? esc(waLink(waNumber, text || 'Здравствуйте!')) : '#kontakty'}" data-wa="${esc(text)}"${loc ? ` data-loc="${loc}"` : ''}${waNumber ? ' target="_blank" rel="noopener"' : ''}${extra}`;
  const reply = filled(ct.replyMinutes) ? `${ct.replyMinutes} ${plural(ct.replyMinutes, ['минуту', 'минуты', 'минут'])}` : '';
  if (!reply) missing.add('contacts.replyMinutes');
  else confirm.add(`Срок ответа «${reply}»: обещание на сайте, брокеры должны его выполнять`);
  const replyPh = reply ? esc(reply) : drafts ? '<span class="ph">15 минут</span>' : '';
  const hoursOk = Array.isArray(ct.hours?.days) && ct.hours.days.length && ct.hours.from && ct.hours.to;
  if (!hoursOk) missing.add('contacts.hours');
  // В черновике показываем статус по примерному графику, чтобы было видно, как он работает
  const hours = hoursOk ? ct.hours : drafts ? { days: [1, 2, 3, 4, 5], from: '09:00', to: '18:00', label: 'Пн–пт 9:00–18:00', sample: true } : null;

  const statusPill = (cls = '') =>
    `<span class="status ${cls}" data-status${hours ? '' : ' data-static'} data-short="${hours ? 'Брокеры на связи' : 'Ответим в WhatsApp'}"><span class="status-dot" aria-hidden="true"></span><span class="status-t">${hours ? 'Брокеры на связи' : 'Ответим в WhatsApp'}</span></span>`;

  const phoneLink = (cls = '', loc = '') =>
    filled(ct.phone)
      ? `<a class="${cls}" href="${telLink(ct.phone)}" data-loc="${loc}">${icon('phone')}<span>${esc(ct.phone)}</span></a>`
      : drafts
        ? `<a class="${cls}" href="#kontakty">${icon('phone')}<span class="ph">+7 телефон</span></a>`
        : '';

  // ---------- фото ----------
  // Слот: есть фото — картинка; пусто — в черновике сланцевая заглушка с подписью, в рабочей версии плоскость без подписи.
  const slot = (src, { r = '16/9', what = '', size = '', cls = '', alt = '', eager = false, path = '', parallax = '' } = {}) => {
    if (path && !filled(src)) missing.add(path);
    const style = `style="--r:${r}"`;
    const px = parallax ? ` data-parallax="${parallax}"` : '';
    if (filled(src))
      return `<figure class="slot has-img ${cls}" ${style}><img src="${esc(src)}" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async"${px}></figure>`;
    return `<figure class="slot ${cls}" ${style} aria-hidden="true">${drafts ? `<figcaption class="slot-l"><b>Фото</b><span>${esc(what)}</span><small>${esc(r.replace('/', ':'))}${size ? ` · от ${esc(size)} px` : ''}</small></figcaption>` : ''}</figure>`;
  };
  const hasPhoto = (src) => filled(src) || drafts;

  // ---------- компания ----------
  const yearsOnMarket = filled(co.founded) ? year - Number(co.founded) : '';
  const hasRegistry = has(co.registryNumber, 'company.registryNumber');

  // ---------- общие куски ----------
  // Шрифтовой логотип: AcBroker шрифтом сайта, квадрат акцента и «since 2005» (год основания подтверждён клиентом)
  const wordmark = (cls = '') =>
    `<span class="wm ${cls}" aria-hidden="true"><span class="wm-w">AcBroker</span><i class="wm-sq"></i>${filled(co.founded) ? `<span class="wm-s">since<br>${esc(co.founded)}</span>` : ''}</span>`;
  // Подпись раздела с линией (16 px, как «География присутствия» у референса). С id — это заголовок раздела.
  const kicker = (t, extra = '', id = '') =>
    `<div class="kicker" data-reveal="fade">${id ? `<h2 class="kicker-t" id="${id}">${t}</h2>` : `<span class="kicker-t">${t}</span>`}${extra}</div>`;
  // Одна крупная фраза на экран (92 px на 1440)
  const big = (t, id = '', tag = 'h2', cls = '') => `<${tag} class="big ${cls}"${id ? ` id="${id}"` : ''} data-split="chars">${t}</${tag}>`;
  const h2 = (t, id = '', cls = '') => big(t, id, 'h2', cls);
  const lead = (t, cls = '') => (t ? `<p class="lead ${cls}" data-split="lines">${t}</p>` : '');
  const btnArrow = icon('arrow');
  const videos = C.video || {};

  // Видео на фоне: на телефоне и при «уменьшить движение» — только кадр-заставка, видео грузится после страницы
  const bgVideo = (v, cls = '') => {
    if (!v || !filled(v.poster)) return '';
    return `<div class="bgv ${cls}" aria-hidden="true" style="--p:url('${esc(v.poster)}');--pm:url('${esc(v.posterMobile || v.poster)}')">${filled(v.src) ? `<video muted loop playsinline preload="none" disablepictureinpicture data-src="${esc(v.src)}"></video>` : ''}</div>`;
  };

  // Фигура из рамки логотипа AcBroker: верхняя планка, бока и нижние планки с разрывом посередине
  const frame = (cls = '') =>
    `<div class="frame ${cls}" aria-hidden="true" data-parallax="-0.06"><i class="fr-t"></i><i class="fr-l"></i><i class="fr-r"></i><i class="fr-bl"></i><i class="fr-br"></i></div>`;

  // ---------- калькулятор ----------
  const K = C.calculator;
  if (!K.ratesConfirmed) confirm.add('Ставки пошлины в калькуляторе стоят для примера: брокер должен проверить их по ходовым кодам и поставить calculator.ratesConfirmed = true');
  confirm.add(`Таможенный сбор в калькуляторе: ${num(K.fee)} ₸. Проверить сумму на 2026 год`);
  const calcDefaults = { inv: 5000000, del: 400000, cat: 0 };
  const calcMath = (inv, del, rate) => {
    const cv = inv + del;
    const duty = (cv * rate) / 100;
    const vat = ((cv + duty) * K.vat) / 100;
    const fee = K.fee;
    return { cv, duty, vat, fee, total: duty + vat + fee };
  };
  const tg = (n) => `${Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, '\u2009')}\u2009₸`;

  const calcCard = (id = 'calc', loc = 'calculator') => {
    const r0 = K.categories[calcDefaults.cat].rate;
    const m = calcMath(calcDefaults.inv, calcDefaults.del, r0);
    const w = (x) => ((x / m.total) * 100).toFixed(2);
    const brokerFee = filled(K.brokerFeeFrom) ? `Услуги брокера — от ${num(K.brokerFeeFrom)} ₸.` : drafts ? 'Услуги брокера — от <span class="ph">цена</span> ₸.' : '';
    return `<form class="calc" data-calc data-loc="${loc}" id="${id}" novalidate>
  <div class="calc-head"><p class="calc-title">Расчёт платежей</p><span class="calc-tag">НДС ${K.vat}% · ${esc(year)}</span></div>
  <div class="calc-fields">
    <label class="fld"><span class="fld-l">Что везёте</span><span class="sel"><select name="cat">${K.categories.map((c, i) => `<option value="${i}" data-rate="${c.rate}"${i === calcDefaults.cat ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>${icon('chevron')}</span></label>
    <div class="fld"><label class="fld-l" for="${id}-inv">Стоимость товара по инвойсу</label><span class="money"><input id="${id}-inv" name="inv" inputmode="numeric" autocomplete="off" value="${num(calcDefaults.inv)}"><span class="sel sel-cur"><select name="cur" aria-label="Валюта инвойса"><option value="KZT">₸</option></select>${icon('chevron')}</span></span></div>
    <div class="fld-row">
      <div class="fld"><label class="fld-l" for="${id}-del">Доставка до границы</label><span class="money"><input id="${id}-del" name="del" inputmode="numeric" autocomplete="off" value="${num(calcDefaults.del)}"><span class="money-cur" data-cur-label>₸</span></span></div>
      <div class="fld fld-rate"><label class="fld-l" for="${id}-rate">Пошлина</label><span class="money"><input id="${id}-rate" name="rate" inputmode="decimal" autocomplete="off" value="${r0}"><span class="money-cur">%</span></span></div>
    </div>
  </div>
  <div class="calc-out" aria-live="polite">
    <div class="calc-total"><span>Платежи в бюджет, ориентир</span><strong data-out="total">≈ ${tg(m.total)}</strong></div>
    <div class="calc-bar" aria-hidden="true"><i class="b-duty" data-bar="duty" style="width:${w(m.duty)}%"></i><i class="b-vat" data-bar="vat" style="width:${w(m.vat)}%"></i><i class="b-fee" data-bar="fee" style="width:${w(m.fee)}%"></i></div>
    <dl class="calc-rows">
      <div><dt><i class="sw b-duty"></i>Пошлина <span data-out="rate">${r0}%</span></dt><dd data-out="duty">${tg(m.duty)}</dd></div>
      <div><dt><i class="sw b-vat"></i>НДС ${K.vat}%</dt><dd data-out="vat">${tg(m.vat)}</dd></div>
      <div><dt><i class="sw b-fee"></i>${esc(K.feeLabel)}</dt><dd data-out="fee">${tg(m.fee)}</dd></div>
    </dl>
  </div>
  <a class="btn btn-wa btn-block" data-calc-wa ${wa('Здравствуйте! Нужен точный расчёт растаможки.', loc)}>${waIcon()}<span>Точный расчёт брокера</span></a>
  <p class="calc-note">Без акцизов и особых пошлин. Точную ставку по коду ТН ВЭД пришлёт брокер. <span data-rate-note></span>${brokerFee ? ` ${brokerFee}` : ''}</p>
</form>`;
  };

  // ---------- первый экран ----------
  // три подтверждённых факта строкой под кнопками: год, реестр, бесплатная консультация
  const heroTrust = () => {
    const l = [];
    if (filled(co.founded)) l.push(`<b>С ${esc(co.founded)} года</b>`);
    if (hasRegistry) l.push(`<b>Реестр КГД № ${esc(co.registryNumber)}</b>`);
    if (co.freeConsultation) l.push('<b>Консультация бесплатно</b>');
    return l.length ? `<p class="hero-trust" data-reveal>${l.join('<i aria-hidden="true"></i>')}</p>` : '';
  };
  const regText = () => `Таможенный представитель · приказ КГД № ${ph(co.registryNumber, 'номер')}${filled(co.registryDate) ? ` от ${esc(co.registryDate)}` : ''}`;
  const regYear = filled(co.registryDate) ? String(co.registryDate).slice(-4) : '';
  const registryChip = () => (hasRegistry ? `<p class="chip">${icon('shield')}<span>${regText()}</span></p>` : '');

  const replyLine = () => (replyPh ? `<p class="hero-reply"><span>В рабочее время ответим за ${replyPh}</span></p>` : '');

  // Фон первого экрана: фото заказчика, если есть, иначе видео
  const heroBg = (src, path) =>
    filled(src)
      ? `<div class="hero-media" aria-hidden="true">${slot(src, { r: '16/9', cls: 'hero-ph', eager: true })}</div>`
      : `${path ? (missing.add(path), '') : ''}${bgVideo(videos.hero, 'hero-media')}`;

  // Три факта под заголовком: только подтверждённые
  const heroFacts = () => {
    const f = [];
    if (yearsOnMarket !== '') f.push([`${yearsOnMarket} ${plural(yearsOnMarket, ['год', 'года', 'лет'])}`, 'на рынке']);
    if (hasRegistry && regYear) f.push([`с ${regYear}`, 'в реестре таможенных представителей']);
    if (co.freeConsultation) f.push(['0 ₸', 'первичная консультация']);
    else f.push(['Договор', 'счёт и закрывающие для ТОО и ИП']);
    return `<ul class="hero-facts" data-stagger>${f.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}</ul>`;
  };

  const heroHome = () => `<section class="hero hero-home" id="top" data-cta="calc">
  ${heroBg(photos.hero, 'photos.hero')}
  ${filled(photos.heroPerson) ? `<img class="hero-person" src="${esc(photos.heroPerson)}" alt="" aria-hidden="true">` : ''}
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <h1 class="h1" data-hl="h1" data-split="chars">${esc(C.hero.h1)}</h1>
      <p class="hero-lead" data-hl="lead" data-split="lines">${esc(C.hero.lead)}</p>
      <script>abHL(document.currentScript.closest('section'))</script>
      <div class="cta-row" data-reveal>
        <a class="btn btn-primary btn-lg cta-wa" ${wa('Здравствуйте! Нужен таможенный брокер.', 'hero')}>${waIcon()}<span>Написать брокеру</span></a>
        <a class="btn btn-line btn-lg cta-calc" href="#raschet" data-track="cta_calc"><span>Рассчитать платежи</span>${btnArrow}</a>
      </div>
      ${heroTrust()}
    </div>
    <div class="hero-side" id="raschet" data-reveal>${calcCard('calc', 'hero_calc')}</div>
  </div>
</section>`;

  // ---------- нам доверяют: логотипы бегущей строкой ----------
  const clients = () => {
    const list = (co.clientLogos || []).filter((l) => filled(l.src));
    if (!list.length) return '';
    const row = list.map((l) => `<li><img src="${esc(l.src)}" alt="${esc(l.name)}" loading="lazy" decoding="async"></li>`).join('');
    return `<section class="clients" aria-label="Нам доверяют">
  <div class="wrap clients-in">
    <p class="clients-k">Нам доверяют</p>
    <div class="marquee"><ul class="marquee-row">${row}</ul><ul class="marquee-row" aria-hidden="true">${row}</ul></div>
  </div>
</section>`;
  };

  // ---------- услуги: по группам, как направления у референса ----------
  const SVC_GROUPS = [
    ['Оформление', ['tamozhennoe-oformlenie', 'rastamozhka-iz-kitaya', 'eksport']],
    ['Расчёты и документы', ['kod-tn-ved', 'raschet-tamozhennyh-platezhej', 'sertifikaciya']],
    ['Сопровождение', ['soprovozhdenie-ved']],
  ];
  const services_ = () => {
    const urgent = C.situations.find((x) => x.urgent && x.enabled);
    const bySlug = Object.fromEntries(services.filter((x) => x.enabled).map((x) => [x.slug, x]));
    const used = new Set();
    const groups = SVC_GROUPS.map(([title, slugs]) => [title, slugs.map((k) => bySlug[k]).filter(Boolean)]);
    groups.forEach(([, l]) => l.forEach((x) => used.add(x.slug)));
    const rest = Object.values(bySlug).filter((x) => !used.has(x.slug));
    if (rest.length) groups[groups.length - 1][1].push(...rest);
    const row = (x) => `<li><a href="${svcUrl(x)}"><b>${esc(x.card || x.name)}</b><span>${esc(x.short)}</span>${arr('r')}</a></li>`;
    const consult = co.freeConsultation
      ? `<li><a class="grp-free" ${wa('Здравствуйте! Нужна консультация по растаможке. Товар: ', 'services_consult')}><b>Консультация — бесплатно</b><span>Код, платежи, документы и риски по вашей поставке</span>${arr('r')}</a></li>`
      : '';
    return `<section class="sec" id="uslugi" aria-labelledby="uslugi-h">
  <div class="wrap">
    ${kicker('Услуги')}
    <div class="sec-head">${h2('Берём таможню на себя', 'uslugi-h')}<p class="note" data-reveal="fade">Импорт и экспорт под ключ: документы, код ТН ВЭД, платежи, декларация, сертификаты и сопровождение до выпуска.</p></div>
    <div class="grps" data-stagger>
      ${groups
        .filter(([, l]) => l.length)
        .map(([title, l], i) => `<article class="grp"><span class="grp-n">${pad2(i)}</span><h3 class="grp-t">${title}</h3><ul class="grp-list">${l.map(row).join('')}${i === groups.length - 1 ? consult : ''}</ul></article>`)
        .join('')}
    </div>
    ${urgent ? `<a class="urgent sit-urgent" ${wa(urgent.wa, 'situation', ` data-situation="${esc(urgent.key)}"`)} data-reveal>
      <span class="urgent-k">Срочно</span>
      <b class="urgent-t">${esc(urgent.title)}?</b>
      <span class="urgent-x">${esc(urgent.text)}</span>
      <span class="urgent-go">${waIcon()}<span>Написать брокеру</span>${arr('r')}</span>
    </a>` : ''}
  </div>
</section>`;
  };

  // ---------- почему мы: одна цифра + факты ----------
  const numbers = () => {
    const list = [
      { v: yearsOnMarket, l: `${yearsOnMarket !== '' ? plural(yearsOnMarket, ['год', 'года', 'лет']) : 'лет'} на рынке таможенного оформления`, p: 'company.founded', ph: 'N' },
      { v: co.declarationsPerYear, l: `${plural(Number(digits(co.declarationsPerYear) || 5), ['декларация', 'декларации', 'деклараций'])} в год`, p: 'company.declarationsPerYear', ph: 'N' },
      { v: co.clients, l: 'компаний-клиентов', p: 'company.clients', ph: 'N' },
      { v: co.rating2gis, l: `рейтинг в 2ГИС${filled(co.reviews2gis) ? `, ${num(co.reviews2gis)} ${plural(co.reviews2gis, ['отзыв', 'отзыва', 'отзывов'])}` : ''}`, p: 'company.rating2gis', ph: '4,9', raw: true },
    ];
    list.forEach((f) => !filled(f.v) && missing.add(f.p));
    const shown = list.filter((f) => filled(f.v) || drafts);
    const val = (f) => (filled(f.v) ? (f.raw ? esc(f.v) : num(f.v)) : `<span class="ph">${f.ph}</span>`);
    const [first, ...rest] = shown;
    const logos = (co.clientLogos || []).filter((l) => filled(l.src));
    const trust = [];
    if (hasRegistry) trust.push(['В реестре таможенных представителей', `Приказ КГД МФ РК № ${ph(co.registryNumber, 'номер')}${filled(co.registryDate) ? ` от ${esc(co.registryDate)}` : ''}`]);
    trust.push(['Работаем по договору', 'Цену фиксируем до начала работы. Счёт и закрывающие документы для ТОО и ИП']);
    trust.push(['Импорт и экспорт', 'Коммерческие грузы, оборудование, товары народного потребления и транспорт']);
    if (has(co.riskCategory, 'company.riskCategory')) trust.push([`Категория риска: ${ph(co.riskCategory, 'низкая')}`, `Оценка КГД${filled(co.riskYear) ? ` за ${esc(co.riskYear)} год` : ''}`]);
    return `<section class="sec sec-dark why" id="cifry" aria-labelledby="cifry-h">
  <div class="wrap">
    ${kicker(`Почему ${esc(site.name)}`, '', 'cifry-h')}
    <div class="why-top">
      ${first ? `<div class="huge-wrap" data-reveal><p class="huge">${val(first)}</p><p class="huge-l">${first.l}</p></div>` : `<p class="big big-accent" data-split="chars">До отправки груза</p>`}
      <div class="why-r">
        <p class="lead" data-split="lines">${filled(co.about) ? esc(co.about) : 'Проверяем документы, подбираем код ТН ВЭД и считаем платежи, пока груз ещё у поставщика.'}</p>
        ${rest.length ? `<div class="nums" data-stagger>${rest.map((f) => `<div class="num"><b>${val(f)}</b><span class="num-l">${f.l}</span></div>`).join('')}</div>` : ''}
      </div>
    </div>
    ${logos.length ? (() => { const row = logos.map((l) => `<li><img src="${esc(l.src)}" alt="${esc(l.name)}" loading="lazy" decoding="async"${l.ratio ? ` style="--k:${Math.min(1.5, Math.max(0.75, Math.sqrt(3.5 / l.ratio))).toFixed(2)}"` : ''}></li>`).join(''); return `<div class="why-logos" data-reveal="fade"><p class="why-logos-k">Нам доверяют</p><div class="marquee marquee-d"><ul class="marquee-row">${row}</ul><ul class="marquee-row" aria-hidden="true">${row}</ul></div></div>`; })() : ''}
    <ul class="trust" data-stagger>${trust.slice(0, 3).map(([t, x], i) => `<li><span class="trust-n">${pad2(i)}</span><b>${t}</b><span>${x}</span></li>`).join('')}</ul>
  </div>
</section>`;
  };

  // ---------- из любой страны: 3D-глобус ----------
  const route = () => `<section class="sec sec-deep route" id="geografiya" aria-labelledby="geo-h">
  <div class="wrap">
    ${kicker('География')}
    <div class="route-in">
      <div class="route-copy">
        <h2 class="big" id="geo-h" data-split="chars">Растаможим груз из любой страны</h2>
        <p class="lead" data-split="lines">Китай, Турция, Европа, Россия, Корея, ОАЭ — оформим импорт откуда угодно и экспорт куда угодно. В Алматы и по всему Казахстану.</p>
        <a class="btn btn-wa btn-lg" data-reveal ${wa('Здравствуйте! Нужно растаможить груз. Страна отправления: ', 'route')}>${waIcon()}<span>Рассчитать растаможку</span></a>
      </div>
      <div class="globe" data-globe data-src="/assets/vendor/three.module.min.js" data-dots="/assets/data/land-dots.json" data-mod="/assets/js/globe.js" aria-hidden="true"></div>
    </div>
  </div>
</section>`;

  // ---------- услуги и цены ----------
  const priceText = (p, unit) => {
    if (filled(p)) return `<p class="price"><span>от</span> <b>${num(p)}&thinsp;₸</b>${unit ? ` <small>${esc(unit)}</small>` : ''}</p>`;
    missing.add('packages[].priceFrom / services[].priceFrom');
    if (drafts) return `<p class="price"><span>от</span> <b><span class="ph">цена</span>&thinsp;₸</b>${unit ? ` <small>${esc(unit)}</small>` : ''}</p>`;
    return `<p class="price price-ask"><b>Цена — после просмотра документов</b><small>Назовём до начала работы, бесплатно</small></p>`;
  };

  const svcList = (list, title, id = '') => `<div class="svc-index"${id ? ` id="${id}"` : ''}>
      ${kicker(title)}
      <ul class="svc-list" data-stagger>
        ${list
          .map(
            (s, i) => `<li><a href="${svcUrl(s)}"${!s.enabled ? ' class="is-off"' : ''}><span class="svc-n">${pad2(i)}</span><b class="svc-t">${esc(s.name)}</b><span class="svc-x">${esc(s.short)}</span>${arr('r')}</a></li>`
          )
          .join('')}
      </ul>
    </div>`;

  const prices = () => {
    confirm.add('Состав пакетов в «Сколько стоит»: проверить с клиентом, что входит в каждый');
    return `<section class="sec sec-grey" id="ceny" aria-labelledby="ceny-h">
  <div class="wrap">
    ${kicker('Цены')}
    <div class="sec-head">${h2('Сколько стоит', 'ceny-h')}<p class="note" data-reveal="fade">Цена зависит от количества позиций в инвойсе и сложности товара. Называем её до начала работы и фиксируем в договоре.</p></div>
    <div class="tariffs" data-stagger>
      ${C.packages
        .map(
          (p, i) => `<article class="tariff${p.accent ? ' tariff-accent' : ''}">
        <div class="tariff-h"><span class="tariff-n">${pad2(i)}${p.accent ? ' · чаще всего' : ''}</span><h3 class="tariff-t">${esc(p.name)}</h3><p class="tariff-x">${esc(p.text)}</p></div>
        <ul class="tariff-list">${p.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
        <div class="tariff-p">${filled(p.priceFrom) || drafts ? priceText(p.priceFrom, p.unit) : '<p class="tariff-ask">Цену назовём до начала работы — бесплатно</p>'}<a class="btn ${p.accent ? 'btn-primary' : 'btn-wa'}" ${wa(`Здравствуйте! Интересует «${p.name}». Груз: `, 'packages', ` data-package="${esc(p.name)}"`)}>${waIcon()}<span>Узнать цену</span></a></div>
      </article>`
        )
        .join('')}
    </div>
    <p class="pk-note" data-reveal="fade">${esc(C.packagesNote)}</p>
  </div>
</section>`;
  };

  // ---------- как работаем: переписка, которая проигрывается сама ----------
  const chatMessages = [
    { step: 1, who: 'me', t: '10:02', html: 'Здравствуйте! Нужно растаможить груз, документы во вложении' },
    { step: 1, who: 'me', t: '10:02', file: 'invoice.pdf', size: '214 КБ' },
    { step: 2, who: 'br', t: '10:09', html: 'Документы проверили. Код ТН ВЭД подобрали, платежи — около 1,2 млн ₸' },
    { step: 3, who: 'br', t: '10:31', file: 'dogovor.pdf', size: 'договор и счёт' },
    { step: 4, who: 'br', t: '14:05', html: 'Груз прибыл, декларацию подали' },
    { step: 5, who: 'br', t: '16:40', html: 'Груз выпущен. Можно забирать', done: true },
  ];

  const process = (compact = false) => {
    const steps = C.process.map((s) => ({ ...s, time: s.time === '{reply}' ? reply || (drafts ? '<span class="ph">15 минут</span>' : 'сразу') : esc(s.time) }));
    confirm.add('Сроки в блоке «Как работаем» (в день обращения, до прибытия груза): брокеры должны их выдерживать');
    return `<section class="sec${compact ? ' sec-grey' : ''}" id="kak-rabotaem" aria-labelledby="kak-h">
  <div class="wrap">
    ${kicker('Как работаем')}
    <div class="proc" data-proc>
      <div class="proc-l">
        <h2 class="big" id="kak-h" data-split="chars">Всё онлайн, в WhatsApp</h2>
        <ol class="proc-steps" role="tablist" aria-label="Шаги" data-stagger>
          ${steps
            .map(
              (s, i) => `<li><button type="button" role="tab" class="proc-step${i === 0 ? ' is-on' : ''}" aria-selected="${i === 0}" data-step="${i + 1}"><span class="proc-n">${pad2(i)}</span><b>${esc(s.title)}</b><span class="proc-time">${s.time}</span><i class="proc-bar" aria-hidden="true"></i></button></li>`
            )
            .join('')}
        </ol>
        <a class="btn btn-primary btn-lg" data-reveal ${wa('Здравствуйте! Отправляю документы на расчёт.', 'process')}>${waIcon()}<span>Отправить документы</span>${btnArrow}</a>
      </div>
      <div class="phone ip" aria-label="Пример переписки с брокером в WhatsApp" data-reveal>
        <i class="ip-btn ip-btn-a" aria-hidden="true"></i><i class="ip-btn ip-btn-b" aria-hidden="true"></i><i class="ip-btn ip-btn-c" aria-hidden="true"></i><i class="ip-btn ip-btn-p" aria-hidden="true"></i>
        <div class="chat">
          <div class="ip-bar" aria-hidden="true"><span>10:02</span><i class="ip-island"></i><span class="ip-ic"><i class="ip-sig"></i><i class="ip-wifi"></i><i class="ip-bat"></i></span></div>
          <div class="chat-head"><span class="wa-back" aria-hidden="true"><svg viewBox="0 0 12 20"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="chat-av">${logoMark()}</span><span class="chat-who"><b>${esc(site.name)}</b><span data-chat-typing>на связи</span></span><span class="wa-acts" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="2" y="6" width="13" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="m15 10.5 6-3.5v10l-6-3.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><svg viewBox="0 0 24 24"><path d="M6.6 3.5h2.6l1.4 4-2 1.4a12 12 0 0 0 6.5 6.5l1.4-2 4 1.4v2.6A2 2 0 0 1 18.4 20 15.6 15.6 0 0 1 4 5.6a2 2 0 0 1 2.6-2.1Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span></div>
          <div class="chat-body" data-chat data-step="1">
            ${chatMessages
              .map(
                (m) => `<div class="msg msg-${m.who}${m.done ? ' msg-done' : ''}" data-s="${m.step}">${m.file ? `<span class="msg-file">${icon('doc')}<span><b>${m.file}</b><small>${m.size}</small></span></span>` : `<span>${m.done ? `${icon('check')} ` : ''}${m.html}</span>`}<time>${m.t}${m.who === 'me' ? '<svg class="wa-tick" viewBox="0 0 18 11" aria-hidden="true"><path d="m1 6 3.2 3.2L11 1.5M7.5 8.6l.7.6L15.8 1.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</time></div>`
              )
              .join('')}
          </div>
          <div class="chat-foot" aria-hidden="true"><span class="wa-plus">+</span><span class="wa-input">Сообщение</span><span class="wa-mic"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span></div>
          <i class="ip-home" aria-hidden="true"></i>
        </div>
      </div>
    </div>
  </div>
</section>`;
  };

  // ---------- риски ----------
  const risks = () => `<section class="sec sec-dark" id="riski" aria-labelledby="riski-h">
  <div class="wrap">
    ${kicker('Зачем нужен брокер')}
    <div class="sec-head">${h2('Ошибка стоит дороже брокера', 'riski-h')}<p class="note" data-reveal="fade">Пока документы исправляют, груз стоит, а за каждый день на складе временного хранения начисляется плата.</p></div>
    <div class="risk" data-stagger>
      <div class="risk-row risk-hd" aria-hidden="true"><span>Что может пойти не так</span><span>Чем это обернётся</span><span>Что делаем мы</span></div>
      ${C.risks
        .map(
          (r, i) => `<div class="risk-row">
        <span class="risk-n">${pad2(i)}</span>
        <b class="risk-t">${esc(r.risk)}</b>
        <span class="risk-c">${esc(r.cost)}</span>
        <span class="risk-f">${esc(r.fix)}</span>
      </div>`
        )
        .join('')}
    </div>
  </div>
</section>`;

  // ---------- о компании ----------
  const companyStats = [
    { v: co.declarationsTotal, l: 'деклараций оформили', p: 'company.declarationsTotal' },
    { v: co.brokers, l: 'брокеров в штате', p: 'company.brokers' },
  ];
  const leader = co.leader || {};
  const leaderOk = filled(leader.quote) && filled(leader.photo) && filled(leader.name);
  const companyHas = () =>
    drafts || companyStats.some((s) => filled(s.v)) || filled(co.team) || filled(co.timeline) || filled(co.photos) || filled(photos.officeOutside) || filled(photos.officeInside) || leaderOk;

  const quote = () => {
    if (!leaderOk) {
      missing.add('company.leader');
      if (!drafts) return '';
    }
    return `<figure class="quote">
      <div class="quote-ph">${slot(leader.photo, { r: '4/5', what: 'руководитель, портрет', size: '1200×1500', alt: leader.name })}<figcaption class="quote-who"><b data-split="chars">${leader.name ? esc(leader.name) : '<span class="ph">Имя Фамилия</span>'}</b><span>${leader.role ? esc(leader.role) : drafts ? '<span class="ph">должность</span>' : ''}</span></figcaption></div>
      <div class="quote-body"><p class="kicker"><span>Слово руководителя</span></p><span class="quote-mark" aria-hidden="true">“</span><blockquote data-split="lines">${leader.quote ? esc(leader.quote) : '<span class="ph">Несколько предложений от руководителя: почему клиентам можно доверять груз. Только если клиент даст текст и фото.</span>'}</blockquote></div>
    </figure>`;
  };

  const company = () => {
    if (!companyHas()) {
      ['company.about', 'company.team', 'company.timeline', 'company.photos'].forEach((p) => missing.add(p));
      return '';
    }
    const stats = companyStats.filter((s) => filled(s.v) || drafts);
    const teamList = filled(co.team) ? co.team : drafts ? [{}, {}, {}] : [];
    const timeline = filled(co.timeline) ? co.timeline : drafts ? [{}, {}, {}, {}] : [];
    if (!filled(co.team)) missing.add('company.team');
    if (!filled(co.timeline)) missing.add('company.timeline');
    const office = [
      [photos.officeOutside, 'офис снаружи: вход и вывеска', 'photos.officeOutside'],
      [photos.officeInside, 'офис внутри: брокеры за работой', 'photos.officeInside'],
    ].filter(([src, , p]) => (filled(src) ? true : (missing.add(p), drafts)));
    return `<section class="sec sec-deep" id="o-kompanii" aria-labelledby="o-h">
  <div class="wrap">
    ${kicker('О компании')}
    <div class="sec-head">${h2('Кто оформляет ваш груз', 'o-h')}${filled(co.about) ? lead(esc(co.about)) : drafts ? '<p class="lead"><span class="ph">Два-три предложения о компании: с какого года, на чём специализируетесь, чем гордитесь.</span></p>' : ''}</div>
    ${hasRegistry || stats.length ? `<div class="co-facts" data-stagger>
      ${hasRegistry ? `<div class="co-reg"><span>В реестре таможенных представителей, приказ КГД МФ РК</span><b>№ ${ph(co.registryNumber, 'номер')}${filled(co.registryDate) ? ` от ${esc(co.registryDate)}` : ''}</b>${filled(co.registryCheckUrl) ? `<a href="${esc(co.registryCheckUrl)}" target="_blank" rel="noopener" data-track="registry_check">Проверить на сайте КГД ${arr('ur')}</a>` : ''}</div>` : ''}
      ${stats.map((s) => `<div class="num num-s"><b>${filled(s.v) ? num(s.v) : '<span class="ph">N</span>'}</b><span>${esc(s.l)}</span></div>`).join('')}
    </div>` : ''}
    ${office.length ? `<div class="co-photos" data-stagger>${office.map(([src, what]) => slot(src, { r: '4/3', what, size: '1600×1200', alt: `Офис ${site.name}`, parallax: '0.05' })).join('')}</div>` : ''}
    ${filled(co.photos) ? `<div class="co-photos" data-stagger>${co.photos.map((src) => slot(src, { r: '4/3', alt: `Офис ${site.name}` })).join('')}</div>` : ''}
    ${teamList.length ? `<div class="kicker-sub">${kicker('Команда')}</div><div class="team" data-stagger>${teamList
      .map(
        (p) => `<article class="person">
      ${slot(p.photo, { r: '3/4', what: 'брокер, портрет по пояс', size: '900×1200', alt: p.name || '' })}
      <b>${p.name ? esc(p.name) : '<span class="ph">Имя Фамилия</span>'}</b>
      <span class="person-r">${p.role ? esc(p.role) : '<span class="ph">должность, стаж</span>'}</span>
      ${p.focus || drafts ? `<span class="person-f">${p.focus ? esc(p.focus) : '<span class="ph">специализация</span>'}</span>` : ''}
    </article>`
      )
      .join('')}</div>` : ''}
    ${timeline.length ? `<div class="kicker-sub">${kicker('История')}</div><ol class="tl" data-stagger>${timeline.map((t) => `<li><b>${t.year ? esc(t.year) : '<span class="ph">год</span>'}</b><span>${t.text ? esc(t.text) : '<span class="ph">что произошло</span>'}</span></li>`).join('')}</ol>` : ''}
    ${quote()}
  </div>
</section>`;
  };

  // ---------- кейсы и отзывы ----------
  const reviews = () => {
    const cases = C.cases || [];
    const revs = C.reviews || [];
    if (!cases.length) missing.add('cases');
    if (!revs.length) missing.add('reviews');
    if (!cases.length && !revs.length && !drafts) return '';
    const caseList = cases.length ? cases : drafts ? [{}, {}, {}] : [];
    const revList = revs.length ? revs : drafts ? [{}, {}] : [];
    const f = (v, l) => (v ? esc(v) : `<span class="ph">${l}</span>`);
    return `<section class="sec" id="otzyvy" aria-labelledby="otz-h">
  <div class="wrap">
    ${kicker('Кейсы и отзывы')}
    <div class="sec-head">${h2('Такие грузы мы уже оформляли', 'otz-h')}${filled(co.url2gis) ? `<p class="lead"><a class="link" href="${esc(co.url2gis)}" target="_blank" rel="noopener">Все отзывы в 2ГИС ${arr('ur')}</a></p>` : ''}</div>
    ${caseList.length ? `<div class="cases" data-stagger>${caseList
      .map(
        (c, i) => `<article class="case">
      <span class="case-n">${pad2(i)}</span>
      <p class="case-cargo">${f(c.cargo, 'что везли')}</p>
      <p class="case-route">${f(c.route, 'откуда, пост')}</p>
      <dl><div><dt>Сложность</dt><dd>${f(c.problem, 'что было не так')}</dd></div><div><dt>Что сделали</dt><dd>${f(c.solution, 'решение')}</dd></div></dl>
      <p class="case-res">${f(c.result, 'выпуск за N часов')}</p>
    </article>`
      )
      .join('')}</div>` : ''}
    ${revList.length ? `<div class="revs" data-stagger>${revList
      .map(
        (r) => `<figure class="rev">
      <div class="rev-stars" aria-label="Оценка ${esc(r.rating || 5)}">${'★'.repeat(Math.round(Number(r.rating) || 5))}</div>
      <blockquote>${r.text ? `«${esc(r.text)}»` : '<span class="ph">Текст отзыва из 2ГИС или Google</span>'}</blockquote>
      <figcaption><b>${f(r.name, 'имя')}</b><span>${f(r.date, 'дата')} · ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source || 'источник')}</a>` : f(r.source, '2ГИС')}</span></figcaption>
    </figure>`
      )
      .join('')}</div>` : ''}
  </div>
</section>`;
  };

  // ---------- офис и карта («География присутствия») ----------
  const geoMap = () => {
    const posts = filled(co.posts) ? co.posts : [];
    const [ax, ay] = kzXY(...PLACES['Алматы']);
    const pts = posts.map((p) => [p, PLACES[p] || PLACES[String(p).replace(/^(т\/п|пост|МАПП|ПП)\s+/i, '')]]).filter(([, c]) => c);
    return `<svg class="geo-map" viewBox="0 0 ${KZ.w} ${KZ.h}" role="img" aria-label="Карта: офис в Алматы${pts.length ? `, посты: ${pts.map(([p]) => esc(p)).join(', ')}` : ''}">
  <path class="geo-kz" d="${KZ.d}"/>
  ${pts.map(([p, c]) => { const [x, y] = kzXY(...c); return `<g class="geo-post"><line x1="${ax}" y1="${ay}" x2="${x}" y2="${y}"/><circle cx="${x}" cy="${y}" r="7"/><text x="${x + 14}" y="${y + 5}">${esc(p)}</text></g>`; }).join('')}
  <circle class="geo-ring" cx="${ax}" cy="${ay}" r="64"/>
  <circle class="geo-dot" cx="${ax}" cy="${ay}" r="5"/>
</svg>`;
  };

  const office = () => {
    const addr = has(ct.address, 'contacts.address');
    // Блок «Офис» без адреса вызывает больше вопросов, чем доверия: без адреса не показываем
    if (!addr) return '';
    const maps = [
      ['2ГИС', ct.map2gis, 'map_2gis'],
      ['Яндекс Карты', ct.mapYandex, 'map_yandex'],
      ['Google Maps', ct.mapGoogle, 'map_google'],
    ].filter(([, u]) => filled(u));
    if (!maps.length) missing.add('contacts.map2gis');
    return `<section class="sec sec-dark geo" id="gde-my" aria-labelledby="gde-h">
  <div class="wrap">
    ${kicker('Где мы')}
    <div class="geo-top">
      <div class="geo-info">
        <h2 class="big" id="gde-h" data-split="chars">Офис в Алматы</h2>
        <p class="geo-addr" data-reveal>${ph(ct.address, 'Алматы, улица, дом, офис')}${filled(ct.addressNote) ? `<small>${esc(ct.addressNote)}</small>` : ''}</p>
        ${hours ? `<p class="geo-hours" data-reveal>${hoursOk ? esc(ct.hours.label || '') : '<span class="ph">Пн–пт 9:00–18:00</span>'}</p>` : ''}
        ${maps.length ? `<div class="geo-maps" data-reveal>${maps.map(([n, u, t]) => `<a class="btn btn-line btn-sm" href="${esc(u)}" target="_blank" rel="noopener" data-track="${t}"><span>${n}</span>${arr('ur')}</a>`).join('')}</div>` : drafts ? '<div class="geo-maps"><a class="btn btn-line btn-sm" href="#"><span class="ph">Маршрут в 2ГИС</span></a></div>' : ''}
      </div>
      <p class="manifest geo-note" data-split="lines">Приезжать не обязательно: документы, договор и статус груза — в WhatsApp.${filled(co.posts) ? ` Работаем на постах: ${co.posts.map(esc).join(', ')}.` : drafts ? ' Работаем на постах: <span class="ph">список постов</span>.' : ''}</p>
    </div>
    <div class="geo-stage">
      <div class="geo-mapwrap" data-reveal="fade">${geoMap()}<p class="geo-pin"><b>Офис</b><span>Алматы</span></p></div>
      ${hasPhoto(photos.cargo) ? `<div class="geo-photo" data-reveal>${slot(photos.cargo, { r: '4/3', what: 'груз, СВХ или пост', size: '1600×1200', path: 'photos.cargo', alt: 'Груз на складе временного хранения', parallax: '0.06' })}</div>` : ''}
      ${filled(ct.mapEmbed) ? `<div class="geo-embed"><iframe src="${esc(ct.mapEmbed)}" title="Офис на карте" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>` : ''}
    </div>
  </div>
</section>`;
  };

  // ---------- вопросы ----------
  const faqBlock = (items) => `<section class="sec" id="voprosy" aria-labelledby="faq-h">
  <div class="wrap">
    ${kicker('Вопросы', '', 'faq-h')}
    <div class="faq">
      <div class="faq-side">
        <p class="lead" data-split="lines">Не нашли ответ? Спросите брокера — это бесплатно.</p>
        <a class="btn btn-wa" data-reveal ${wa('Здравствуйте! У меня вопрос по растаможке: ', 'faq')}>${waIcon()}<span>Задать вопрос</span></a>
      </div>
      <div class="faq-list" data-stagger>
        ${items.map((f, i) => `<details class="qa"${i === 0 ? ' open' : ''}><summary><span>${esc(f.q)}</span><span class="qa-pm" aria-hidden="true"></span></summary><div class="qa-a"><p>${esc(f.a)}</p></div></details>`).join('')}
      </div>
    </div>
  </div>
</section>`;

  // ---------- контакты с формой ----------
  const contact = () => {
    if (!filled(ct.callbackMinutes)) missing.add('contacts.callbackMinutes');
    const cb = filled(ct.callbackMinutes) ? `Перезвоним за ${ct.callbackMinutes} ${plural(ct.callbackMinutes, ['минуту', 'минуты', 'минут'])} в рабочее время` : 'Перезвоним быстро';
    if (filled(ct.callbackMinutes)) confirm.add(`Обратный звонок за ${ct.callbackMinutes} мин: обещание на сайте`);
    return `<section class="sec sec-dark sec-contact" id="kontakty" aria-labelledby="kontakty-h">
  ${bgVideo(videos.contact, 'contact-bg')}
  <div class="wrap">
    ${kicker('Контакты', statusPill())}
    <div class="contact">
      <div class="contact-l">
        <h2 class="big" id="kontakty-h" data-split="chars">Свяжитесь с нами</h2>
        <p class="lead" data-split="lines">Ответим быстро. Пришлите инвойс или опишите груз — посчитаем платежи и скажем, чего не хватает в документах.</p>
        <div class="contact-btns" data-reveal>
          <a class="btn btn-wa btn-lg" ${wa('Здравствуйте! Нужен расчёт растаможки.', 'contact')}>${waIcon()}<span>WhatsApp</span></a>
          ${filled(ct.telegram) ? `<a class="btn btn-line btn-lg" href="https://t.me/${esc(ct.telegram.replace(/^@/, ''))}" target="_blank" rel="noopener" data-loc="contact">${tgIcon()}<span>Telegram</span></a>` : ''}
          ${phoneLink('btn btn-line btn-lg', 'contact')}
        </div>
        ${filled(ct.email) ? `<p class="contact-mail"><a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a></p>` : ''}
      </div>
      <form class="lead-form" data-lead action="${esc(site.leadEndpoint)}" method="post" enctype="multipart/form-data" novalidate data-reveal>
        <p class="form-k">Или оставьте номер</p>
        <h3 class="form-t">${cb}</h3>
        <label class="fld"><span class="fld-l">Имя</span><input name="name" autocomplete="name" maxlength="80" required placeholder="Как к вам обращаться"></label>
        <label class="fld"><span class="fld-l">Телефон или WhatsApp</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="24" required placeholder="+7 (7__) ___-__-__"></label>
        <label class="fld"><span class="fld-l">Что везёте и откуда <i>необязательно</i></span><textarea name="message" rows="2" maxlength="2000" placeholder="Например: светильники из Гуанчжоу, 2 паллеты"></textarea></label>
        <label class="drop"><input type="file" name="invoice" accept=".pdf,.jpg,.jpeg,.png,.heic,.webp,.xls,.xlsx,.doc,.docx"><span class="drop-ic">${icon('attach')}</span><span class="drop-t"><b data-file-name>Прикрепить инвойс</b><small>PDF, фото или Excel до 10 МБ</small></span></label>
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn btn-primary btn-lg btn-block" type="submit"><span>Отправить брокеру</span>${btnArrow}</button>
        <p class="lead-err" data-lead-err role="alert" hidden></p>
        <p class="lead-legal">Отправляя заявку, вы соглашаетесь с <a href="/privacy/">политикой обработки персональных данных</a>.</p>
        <div class="lead-ok" data-lead-ok hidden>
          <span class="lead-ok-ic">${icon('check')}</span>
          <p class="form-t">Заявка у брокера</p>
          <p>${reply ? `Ответим за ${esc(reply)} в рабочее время.` : 'Ответим быстро.'} Если груз срочный — напишите в WhatsApp, так быстрее.</p>
          <a class="btn btn-wa" ${wa('Здравствуйте! Оставил заявку на сайте, груз срочный.', 'lead_ok')}>${waIcon()}<span>Написать в WhatsApp</span></a>
        </div>
      </form>
    </div>
  </div>
</section>`;
  };

  // ---------- шапка, подвал, страница ----------
  const navLinks = () => [
    ['/#ceny', 'Цены'],
    ['/#kak-rabotaem', 'Как работаем'],
    ...(companyHas() ? [['/#o-kompanii', 'О компании']] : []),
    ['/#voprosy', 'Вопросы'],
    ['/#kontakty', 'Контакты'],
  ];

  const header = () => `<a class="skip" href="#main">К содержанию</a>
<header class="hdr" data-hdr>
  <div class="wrap hdr-top">
    <a class="logo" href="/" aria-label="${esc(site.name)} — на главную">${wordmark()}<span class="logo-t">${esc(site.tagline)}</span></a>
    <div class="hdr-r">
      ${statusPill('status-hdr')}
      ${phoneLink('hdr-phone', 'header')}
      <a class="btn btn-line btn-sm hdr-wa" ${wa('Здравствуйте!', 'header')}>${waIcon()}<span>WhatsApp</span></a>
      <button type="button" class="burger" aria-label="Открыть меню" aria-expanded="false" aria-controls="mnav" data-burger><i></i><i></i></button>
    </div>
  </div>
  <nav class="wrap hdr-nav" aria-label="Основное меню">
    <div class="nav-dd">
      <button type="button" class="nav-a" aria-expanded="false" aria-controls="dd-svc" data-dd>Услуги${icon('chevron')}</button>
      <div class="dd" id="dd-svc" hidden>
        ${services.map((s, i) => `<a href="${svcUrl(s)}"${!s.enabled ? ' class="is-off"' : ''}><span class="dd-n">${pad2(i)}</span><span><b>${esc(s.name)}</b><small>${esc(s.short)}</small></span></a>`).join('')}
      </div>
    </div>
    ${navLinks().map(([h, t]) => `<a class="nav-a" href="${h}">${t}</a>`).join('')}
  </nav>
  <div class="mnav" id="mnav" hidden>
    <div class="wrap">
      <p class="mnav-k">Услуги</p>
      ${services.map((s) => `<a class="mnav-a" href="${svcUrl(s)}">${esc(s.name)}</a>`).join('')}
      <p class="mnav-k">Компания</p>
      ${navLinks().map(([h, t]) => `<a class="mnav-a" href="${h}">${t}</a>`).join('')}
      <div class="mnav-cta">${phoneLink('btn btn-line btn-block', 'menu')}<a class="btn btn-wa btn-block" ${wa('Здравствуйте!', 'menu')}>${waIcon()}<span>Написать в WhatsApp</span></a></div>
    </div>
  </div>
</header>`;

  const footer = () => {
    if (!filled(co.legalName)) missing.add('company.legalName');
    if (!filled(co.bin)) missing.add('company.bin');
    return `<footer class="ftr">
  <div class="wrap">
    <div class="ftr-cta">
      <p class="ftr-cta-t">Растаможим ваш груз</p>
      <div class="ftr-cta-r">
        <p class="ftr-cta-x">Напишите — ответим быстро.${co.freeConsultation ? ' Консультация бесплатно.' : ''}</p>
        <div class="ftr-cta-b">
          <a class="btn btn-primary btn-lg" ${wa('Здравствуйте! Нужно растаможить груз.', 'footer_cta')}>${waIcon()}<span>Написать в WhatsApp</span></a>
          ${filled(ct.phone) ? `<a class="btn btn-line btn-lg" href="${telLink(ct.phone)}" data-loc="footer_cta">${icon('phone')}<span>${esc(ct.phone)}</span></a>` : ''}
        </div>
      </div>
    </div>
    <div class="ftr-top">
      <div class="ftr-brand">
        <p>Таможенное оформление импорта и экспорта в Алматы${filled(co.founded) ? ` с ${esc(co.founded)} года` : ''}.</p>
        ${statusPill()}
      </div>
      <nav class="ftr-col ftr-svc" aria-label="Услуги"><p>Услуги</p>${services.filter((s) => s.enabled).map((s) => `<a href="${svcUrl(s)}">${esc(s.name)}</a>`).join('')}</nav>
      <nav class="ftr-col" aria-label="Компания"><p>Компания</p>${navLinks().map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="/privacy/">Политика конфиденциальности</a></nav>
      <div class="ftr-col"><p>Связаться</p>
        ${filled(ct.phone) ? `<a href="${telLink(ct.phone)}" data-loc="footer">${esc(ct.phone)}</a>` : drafts ? '<span class="ph">+7 телефон</span>' : ''}
        ${filled(ct.phone2) ? `<a href="${telLink(ct.phone2)}" data-loc="footer">${esc(ct.phone2)}</a>` : ''}
        <a ${wa('Здравствуйте!', 'footer')}>WhatsApp</a>
        ${filled(ct.instagram) ? `<a href="${esc(ct.instagram)}" target="_blank" rel="noopener" data-track="instagram">Instagram</a>` : ''}
        ${filled(ct.telegram) ? `<a href="https://t.me/${esc(ct.telegram.replace(/^@/, ''))}" target="_blank" rel="noopener" data-loc="footer">Telegram</a>` : ''}
        ${filled(ct.email) ? `<a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a>` : ''}
        ${has(ct.address) ? `<span>${ph(ct.address, 'адрес офиса')}</span>` : ''}
        ${hoursOk ? `<span>${esc(ct.hours.label)}</span>` : ''}
      </div>
    </div>
    <a class="ftr-logo" href="/" aria-label="${esc(site.name)} — на главную" data-fit>${wordmark('wm-xl')}</a>
    <div class="ftr-legal">
      <span>${filled(co.legalName) ? esc(co.legalName) : drafts ? '<span class="ph">ТОО «Название»</span>' : esc(site.name)}${has(co.bin) ? ` · БИН ${ph(co.bin, '000000000000')}` : ''}${hasRegistry ? ` · Таможенный представитель, приказ КГД МФ РК № ${ph(co.registryNumber, 'номер')}${filled(co.registryDate) ? ` от ${esc(co.registryDate)}` : ''}` : ''}</span>
      <span>© ${year} ${esc(site.name)}</span>
    </div>
  </div>
</footer>
<nav class="mbar" aria-label="Быстрая связь">
  <a class="mbar-wa" ${wa('Здравствуйте!', 'mobile_bar')}>${waIcon()}<span>WhatsApp</span></a>
  ${filled(ct.phone) ? `<a href="${telLink(ct.phone)}" data-loc="mobile_bar">${icon('phone')}<span>Позвонить</span></a>` : `<a href="/#kontakty">${icon('phone')}<span>Перезвоните</span></a>`}
  <a href="/#raschet" data-track="mobile_calc">${icon('calc')}<span>Расчёт</span></a>
</nav>
<a class="fab" data-fab ${wa('Здравствуйте! Нужен таможенный брокер.', 'fab')}>${statusPill('status-fab')}<span class="fab-t">${waIcon()}<span>Написать брокеру</span></span></a>`;
  };

  const cfg = (extra = {}) => ({
    wa: waNumber,
    hours: hours ? { days: hours.days, from: hours.from, to: hours.to, more: hours.more || [] } : null,
    reply,
    lead: site.leadEndpoint,
    rates: site.ratesEndpoint,
    calc: { vat: K.vat, fee: K.fee, feeLabel: K.feeLabel, currencies: K.currencies, fallback: K.fallbackRates || {} },
    drafts,
    ...extra,
  });

  const analyticsCfg = { ...C.analytics };

  const ldOrg = () => {
    const o = {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      '@id': `${base}/#org`,
      name: site.name,
      description: site.description,
      url: `${base}/`,
      logo: `${base}/assets/img/logo.png`,
      image: `${base}/assets/img/og.png`,
      areaServed: { '@type': 'City', name: 'Алматы' },
      address: { '@type': 'PostalAddress', addressLocality: 'Алматы', addressCountry: 'KZ', ...(filled(ct.address) ? { streetAddress: ct.address } : {}) },
    };
    if (filled(co.legalName)) o.legalName = co.legalName;
    if (filled(ct.phone)) o.telephone = `+${digits(ct.phone)}`;
    if (filled(ct.email)) o.email = ct.email;
    if (hoursOk) {
      const dn = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
      o.openingHoursSpecification = [ct.hours, ...(ct.hours.more || [])].map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: h.days.map((d) => dn[d]), opens: h.from, closes: h.to }));
    }
    const same = [co.url2gis, ct.map2gis].filter(filled);
    if (same.length) o.sameAs = [...new Set(same)];
    if (filled(co.rating2gis) && filled(co.reviews2gis)) o.aggregateRating = { '@type': 'AggregateRating', ratingValue: String(co.rating2gis).replace(',', '.'), reviewCount: String(digits(co.reviews2gis)) };
    return o;
  };
  const ldFaq = (items) => ({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  });

  // Шрифт Suisse Intl подключается, только если клиент положил лицензионные файлы в assets/fonts/suisse/ (build.mjs проверяет)
  const suisseCss = suisse
    ? `<style>@font-face{font-family:"Suisse Intl";src:url(/assets/fonts/suisse/SuisseIntl-Regular.woff2) format("woff2");font-weight:400;font-style:normal;font-display:swap}@font-face{font-family:"Suisse Intl";src:url(/assets/fonts/suisse/SuisseIntl-Medium.woff2) format("woff2");font-weight:500;font-style:normal;font-display:swap}</style>`
    : '';
  const fontPreload = suisse
    ? '<link rel="preload" href="/assets/fonts/suisse/SuisseIntl-Medium.woff2" as="font" type="font/woff2" crossorigin>'
    : '<link rel="preload" href="/assets/fonts/inter-tight/inter-tight-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>';

  const page = ({ path, title, description, body, ld = [], extraCfg = {}, noindex = false, cls = '', ns = 'page' }) => `<!DOCTYPE html>
<html lang="ru" data-palette="a"${drafts ? ' class="is-drafts"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex || drafts ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${base}${path}">`}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${base}${path}">
<meta property="og:image" content="${base}/assets/img/og.png">
<meta property="og:locale" content="ru_KZ">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#24333F">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
${fontPreload}
<link rel="stylesheet" href="/assets/css/site.css${v}">
${suisseCss}
<script>${HEAD_JS}</script>
<script id="ab-config" type="application/json">${JSON.stringify(cfg(extraCfg)).replace(/</g, '\\u003c')}</script>
<script id="ab-analytics" type="application/json">${JSON.stringify(analyticsCfg).replace(/</g, '\\u003c')}</script>
${extraCfg.headlines ? `<script id="ab-headlines" type="application/json">${JSON.stringify(C.headlines.map(({ key, match, h1, lead, cta }) => ({ key, match, h1: typoText(h1), lead: typoText(lead), cta }))).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/assets/js/analytics.js${v}" defer></script>
<script src="/assets/js/site.js${v}" defer></script>
<script src="/assets/vendor/splitting.min.js" defer></script>
<script src="/assets/vendor/lenis.min.js" defer></script>
<script src="/assets/vendor/barba.umd.js" defer></script>
<script src="/assets/js/motion.js${v}" defer></script>
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body class="${cls}">
<div data-barba="wrapper">
${header()}
<main id="main" data-barba="container" data-barba-namespace="${ns}" data-body-class="${cls}">
${body}
</main>
${footer()}
</div>
<div class="pt" aria-hidden="true"><i></i></div>
${drafts ? `<div class="draft-bar">Черновик. Подсвеченные поля и сланцевые заглушки фото заполняются в content.json. В рабочей сборке пустые поля скрыты.${hours?.sample ? ' Статус «на связи» работает по примерному графику пн–пт 9–18.' : ''}</div>` : ''}
${analyticsCfg.consentRequired ? `<div class="ck" id="cookies" role="dialog" aria-live="polite" aria-label="Cookie и аналитика" hidden><p>Мы используем cookie и сервисы аналитики, чтобы понимать, какие страницы полезны. <a href="/privacy/">Подробнее</a></p><div><button type="button" class="btn btn-primary btn-sm" data-consent="all">Разрешить</button><button type="button" class="btn btn-ghost btn-sm" data-consent="necessary">Только необходимые</button></div></div>` : ''}
</body>
</html>
`;

  // Шапка для страниц без фото: тёмная плоскость с рамкой логотипа
  const pageHead = (kick, title, sub = '', extra = '') => `<section class="hero hero-plain">
  <div class="wrap">
    <p class="kicker"><span>${kick}</span></p>
    <h1 class="h1 h1-page" data-split="chars">${title}</h1>
    ${sub ? `<p class="hero-lead" data-split="lines">${sub}</p>` : ''}
    ${extra}
  </div>
</section>`;

  // ---------- страницы ----------
  const pages = [];
  const homeFaq = C.faq;

  pages.push({
    path: '/',
    html: page({
      path: '/',
      title: `Таможенный брокер в Алматы — растаможка грузов | ${site.name}`,
      description: site.description,
      extraCfg: { headlines: true },
      ld: [ldOrg(), { '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: `${base}/` }, ldFaq(homeFaq)],
      cls: 'p-home',
      ns: 'home',
      body: join(heroHome(), numbers(), services_(), process(), prices(), risks(), route(), company(), reviews(), office(), faqBlock(homeFaq), contact()),
    }),
  });

  // Страницы услуг
  for (const s of services) {
    const faq = [...(s.faq || []), ...homeFaq.slice(0, 3)];
    // Внутренняя страница как у референса: свой большой заголовок на фото, короткий абзац, карточки «что входит», красный блок документов
    const hero = `<section class="hero hero-inner" data-cta="${s.side === 'calc' ? 'calc' : 'wa'}">
  ${heroBg(s.photo || photos.hero, `services[${s.slug}].photo`)}
  <div class="wrap inner-grid">
    <nav class="crumbs" aria-label="Навигация"><a href="/">Главная</a><span>/</span><a href="/#uslugi">Услуги</a><span>/</span><span>${esc(s.card || s.name)}</span></nav>
    ${!s.enabled ? '<p class="chip">Страница выключена: включить, если компания это делает</p>' : ''}
    <h1 class="h1 h1-inner" data-split="chars">${esc(s.card || s.name)}</h1>
    <div class="inner-intro">
      <p class="lead" data-split="lines">${esc(s.lead)}</p>
      <div class="cta-row" data-reveal>
        <a class="btn btn-primary btn-lg cta-wa" ${wa(`Здравствуйте! Интересует «${s.name}».`, `svc_${s.slug}`)}>${waIcon()}<span>Написать брокеру</span></a>
        ${s.side === 'calc' ? `<a class="btn btn-line btn-lg cta-calc" href="#raschet" data-track="cta_calc"><span>Рассчитать платежи</span>${btnArrow}</a>` : s.side === 'describe' ? `<a class="btn btn-line btn-lg" href="#raschet"><span>Описать товар</span>${btnArrow}</a>` : ''}
      </div>
    </div>
  </div>
</section>`;
    const includes = `<section class="sec sec-dark inc-sec" aria-labelledby="inc-h"><div class="wrap">
    <p class="ghost" aria-hidden="true">Что входит</p>
    <h2 class="sr-only" id="inc-h">Что входит в услугу «${esc(s.name)}»</h2>
    <ul class="inc-cards" data-stagger>${s.includes.map((t, i) => `<li><span class="inc-n">${pad2(i)}</span><span class="inc-plus" aria-hidden="true"></span><b>${esc(t)}</b></li>`).join('')}</ul>
    ${s.priceFrom || drafts ? `<div class="inc-price">${priceText(s.priceFrom, s.priceUnit)}</div>` : ''}
  </div></section>`;
    const tool =
      s.side === 'calc'
        ? `<section class="sec sec-grey tool" id="raschet" aria-labelledby="tool-h"><div class="wrap tool-in">
      <div class="tool-l">${kicker('Калькулятор')}<h2 class="big" id="tool-h" data-split="chars">Посчитайте платежи</h2><p class="note">Ориентир за минуту, без регистрации. Точную ставку по коду ТН ВЭД пришлёт брокер.</p></div>
      <div class="tool-r" data-reveal>${calcCard('calc', `svc_${s.slug}`)}</div>
    </div></section>`
        : s.side === 'describe'
          ? `<section class="sec sec-grey tool" id="raschet" aria-labelledby="tool-h"><div class="wrap tool-in">
      <div class="tool-l">${kicker('Подбор кода')}<h2 class="big" id="tool-h" data-split="chars">Опишите товар</h2><p class="note">Что это, из чего сделано и для чего. Фото удобнее прислать уже в чате.</p></div>
      <form class="calc side-card tool-r" data-describe data-loc="svc_${s.slug}" data-reveal>
        <label class="fld"><span class="fld-l">Описание товара</span><textarea name="what" rows="5" maxlength="600" placeholder="Например: светодиодные панели 60×60, алюминиевый корпус, для офисов"></textarea></label>
        <a class="btn btn-wa btn-block" data-describe-wa ${wa('Здравствуйте! Нужно подобрать код ТН ВЭД. Товар: ', `svc_${s.slug}`)}>${waIcon()}<span>Отправить брокеру в WhatsApp</span></a>
        <p class="calc-note">Брокер ответит с кодом, ставкой пошлины и списком нужных документов.</p>
      </form>
    </div></section>`
          : '';
    const formula = s.formula
      ? `<section class="sec" aria-labelledby="f-h"><div class="wrap">
      ${kicker('Как считаем')}
      <div class="sec-head">${h2('Формула', 'f-h')}<p class="note" data-reveal="fade">Так считает калькулятор выше. Брокер считает так же, но по точному коду ТН ВЭД и вашим документам.</p></div>
      <ol class="f-rows" data-stagger>
        <li><b>Таможенная стоимость</b><span>стоимость товара + доставка до границы ЕАЭС</span></li>
        <li><b>Пошлина</b><span>таможенная стоимость × ставка по коду ТН ВЭД</span></li>
        <li><b>НДС ${K.vat}%</b><span>(таможенная стоимость + пошлина) × ${K.vat}%</span></li>
        <li><b>Сбор</b><span>фиксированная сумма за декларацию</span></li>
        <li class="f-sum"><b>Итого платежей</b><span>пошлина + НДС + сбор</span></li>
      </ol>
    </div></section>`
      : '';
    const docs = `<section class="sec sec-accent docs-sec" aria-labelledby="docs-h"><div class="wrap docs-in">
      <div class="docs-l"><h2 class="big" id="docs-h" data-split="chars">Документы</h2><p class="note">Не уверены, что всё есть? Пришлите, что есть — брокер скажет, чего не хватает.</p><a class="btn btn-white btn-lg" data-reveal ${wa(`Здравствуйте! Проверьте, пожалуйста, документы. Услуга: ${s.name}.`, 'svc_docs')}>${waIcon()}<span>Прислать документы</span></a></div>
      <ol class="docs" data-stagger>${s.docs.map((d, i) => `<li><span class="docs-n">${pad2(i)}</span><span>${esc(d)}</span></li>`).join('')}</ol>
    </div></section>`;
    const others = `<section class="sec" aria-label="Другие услуги"><div class="wrap">${svcList(services.filter((o) => o.slug !== s.slug && (o.enabled || drafts)), 'Другие услуги')}</div></section>`;
    pages.push({
      path: svcUrl(s),
      html: page({
        path: svcUrl(s),
        title: `${s.title} | ${site.name}`,
        description: `${s.lead} ${site.name} — ${site.tagline.toLowerCase()}.`,
        noindex: !s.enabled,
        cls: 'p-svc',
        ns: 'service',
        ld: [
          { '@context': 'https://schema.org', '@type': 'Service', name: s.name, description: s.lead, provider: { '@id': `${base}/#org` }, areaServed: { '@type': 'City', name: 'Алматы' }, url: `${base}${svcUrl(s)}` },
          { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Главная', item: `${base}/` }, { '@type': 'ListItem', position: 2, name: s.name, item: `${base}${svcUrl(s)}` }] },
          ldFaq(faq),
          ldOrg(),
        ],
        body: join(hero, includes, tool, formula, docs, process(true), faqBlock(faq), others, contact()),
      }),
    });
  }

  // Спасибо: сюда ведёт форма без JavaScript (и цель по адресу для рекламных кабинетов)
  pages.push({
    path: '/spasibo/',
    html: page({
      path: '/spasibo/',
      title: `Заявка отправлена | ${site.name}`,
      description: 'Заявка у брокера.',
      noindex: true,
      cls: 'p-thanks',
      ns: 'thanks',
      body: pageHead(
        'Заявка отправлена',
        'Заявка у брокера',
        `${reply ? `Ответим за ${esc(reply)} в рабочее время.` : 'Ответим быстро.'} Если груз срочный, напишите в WhatsApp — так быстрее.`,
        `<div class="cta-row" data-reveal><a class="btn btn-wa btn-lg" ${wa('Здравствуйте! Оставил заявку на сайте.', 'thanks')}>${waIcon()}<span>Написать в WhatsApp</span></a><a class="btn btn-line btn-lg" href="/"><span>На главную</span>${btnArrow}</a></div>`
      ),
    }),
  });

  pages.push({
    path: '/privacy/',
    html: page({
      path: '/privacy/',
      title: `Политика обработки персональных данных | ${site.name}`,
      description: `Как ${site.name} обрабатывает персональные данные посетителей сайта.`,
      cls: 'p-legal',
      ns: 'legal',
      body: pageHead('Документ', 'Политика обработки персональных данных', `Редакция от ${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}. Сайт: ${esc(base)}`) + privacyBody({ C, esc, filled, drafts }),
    }),
  });

  pages.push({
    path: '/404.html',
    html: page({
      path: '/404.html',
      title: `Страница не найдена | ${site.name}`,
      description: 'Страница не найдена.',
      noindex: true,
      cls: 'p-404',
      ns: 'notfound',
      body: pageHead(
        'Ошибка 404',
        'Такой страницы нет',
        'Возможно, ссылка устарела. Начните с главной или сразу напишите брокеру.',
        `<div class="cta-row" data-reveal><a class="btn btn-primary btn-lg" href="/"><span>На главную</span>${btnArrow}</a><a class="btn btn-wa btn-lg" ${wa('Здравствуйте!', '404')}>${waIcon()}<span>WhatsApp</span></a></div>`
      ),
    }),
  });

  return { pages, missing: [...missing].filter(Boolean), confirm: [...confirm], services };
}

// Скрипт в <head>: класс anim для анимаций (снимается, если скрипты не запустились) и подстановка заголовка под объявление.
// Заголовок: ?h=kitay или слова из utm_term / utm_campaign. abHL вызывается сразу после заголовка, до первой отрисовки,
// поэтому подмена не мигает; после перехода Barba его вызывает site.js.
const HEAD_JS = `(function(){var d=document.documentElement;d.classList.add('js');try{if(!matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('anim');setTimeout(function(){if(!window.abMotion)d.classList.remove('anim')},4000)}}catch(e){}})();window.abHL=function(s){try{var el=document.getElementById('ab-headlines');if(!s||!el)return;var c=JSON.parse(el.textContent),q=new URLSearchParams(location.search),k=q.get('h'),t=[q.get('utm_term'),q.get('utm_campaign'),q.get('keyword')].join(' ').toLowerCase().replace(/ё/g,'е'),m=null,i,h;for(i=0;i<c.length;i++){h=c[i];if(k?h.key===k:h.match.some(function(w){return t.indexOf(w.replace(/ё/g,'е'))>-1})){m=h;break}}if(!m)return;s.querySelector('[data-hl="h1"]').textContent=m.h1;s.querySelector('[data-hl="lead"]').textContent=m.lead;s.setAttribute('data-cta',m.cta);document.documentElement.setAttribute('data-hl',m.key)}catch(e){}};`;

function privacyBody({ C, esc, filled, drafts }) {
  const co = C.company;
  const ct = C.contacts;
  const name = filled(co.legalName) ? esc(co.legalName) : drafts ? '<span class="ph">ТОО «Название»</span>' : esc(C.site.name);
  const contactsLine = [ct.email && `электронной почте ${esc(ct.email)}`, ct.phone && `телефону ${esc(ct.phone)}`].filter(Boolean).join(' или ') || 'контактам, указанным на сайте';
  const a = C.analytics;
  const tools = [a.ga4 && 'Google Analytics', a.ym && 'Яндекс Метрика', a.mixpanel && 'Mixpanel', a.gads && 'Google Ads'].filter(Boolean);
  return `<section class="sec legal"><div class="wrap legal-in">
  <h2>1. Кто обрабатывает данные</h2>
  <p>Оператор персональных данных — ${name}${filled(co.bin) ? `, БИН ${esc(co.bin)}` : ''}${filled(ct.address) ? `, адрес: ${esc(ct.address)}` : ''} (далее — Компания). Политика составлена в соответствии с Законом Республики Казахстан «О персональных данных и их защите».</p>
  <h2>2. Какие данные мы получаем</h2>
  <p>Имя, номер телефона, описание груза и файлы, которые вы прикрепляете к заявке (например, инвойс). Если вы пишете нам в WhatsApp или Telegram, мы получаем данные, которые вы сами отправили в переписке.</p>
  <p>Технические данные: адрес страницы, источник перехода и рекламные метки, тип устройства и браузера. Эти данные не позволяют установить вашу личность без дополнительных сведений.</p>
  <h2>3. Зачем мы их обрабатываем</h2>
  <p>Чтобы ответить на заявку, рассчитать таможенные платежи, подготовить договор и оказать услуги таможенного представителя. Технические данные — чтобы понимать, какие страницы и рекламные кампании полезны посетителям.</p>
  <h2>4. Согласие</h2>
  <p>Отправляя заявку на сайте или сообщение в мессенджер, вы даёте согласие на обработку персональных данных для целей из раздела 3. Согласие можно отозвать, написав нам по ${contactsLine}.</p>
  <h2>5. Кому передаём</h2>
  <p>Данные не продаются и не передаются третьим лицам, кроме случаев, когда это нужно для оказания услуги (например, подача декларации в органы государственных доходов) или требуется по закону.</p>
  ${tools.length ? `<p>Для статистики посещений сайт использует ${tools.join(', ')}. Эти сервисы получают обезличенные технические данные и сохраняют cookie в браузере. Отключить cookie можно в настройках браузера.</p>` : '<p>Для статистики посещений сайт может использовать сервисы веб-аналитики. Они получают обезличенные технические данные и сохраняют cookie в браузере. Отключить cookie можно в настройках браузера.</p>'}
  <h2>6. Сколько храним</h2>
  <p>Данные заявок храним, пока это нужно для целей из раздела 3 и для исполнения требований законодательства, после чего удаляем.</p>
  <h2>7. Ваши права</h2>
  <p>Вы можете узнать, какие ваши данные мы храним, попросить их исправить или удалить, отозвать согласие. Напишите нам по ${contactsLine}.</p>
</div></section>`;
}
