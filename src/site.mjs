// Все страницы сайта собираются здесь из content.json.
// buildSite() возвращает список { path, html } и списки незаполненного и того, что надо согласовать.
import { esc, filled, join, num, digits, waLink, telLink, plural, facts } from './util.mjs';
import { icon, waIcon, tgIcon, logoMark } from './icons.mjs';

export function buildSite(C, { drafts = false, version = '', year = new Date().getFullYear() } = {}) {
  const missing = new Set();
  const confirm = new Set();
  const { ph, has } = facts(drafts, missing);
  const site = C.site;
  const co = C.company;
  const ct = C.contacts;
  const base = site.url.replace(/\/$/, '');
  const services = C.services.filter((s) => s.enabled || drafts);
  const svcUrl = (s) => `/uslugi/${s.slug}/`;
  const v = version ? `?v=${version}` : '';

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

  // ---------- компания ----------
  const yearsOnMarket = filled(co.founded) ? year - Number(co.founded) : '';
  const yearsLabel = yearsOnMarket !== '' ? `${yearsOnMarket} ${plural(yearsOnMarket, ['год', 'года', 'лет'])}` : '';
  const hasRegistry = has(co.registryNumber, 'company.registryNumber');
  const companyFacts = [
    { v: yearsLabel, l: 'на рынке', p: 'company.founded', ph: 'N лет' },
    { v: filled(co.declarationsPerYear) ? num(co.declarationsPerYear) : '', l: `${plural(Number(digits(co.declarationsPerYear) || 5), ['декларация', 'декларации', 'деклараций'])} в год`, p: 'company.declarationsPerYear', ph: 'N', lph: 'деклараций в год' },
    { v: filled(co.rating2gis) ? `★ ${esc(co.rating2gis)}` : '', l: 'в 2ГИС', p: 'company.rating2gis', ph: '★ 4,9' },
  ];

  // ---------- общие куски ----------
  const kicker = (t) => `<p class="kicker">${t}</p>`;
  const secHead = (k, h, lead = '', id = '') =>
    `<header class="sec-head">${join('<div>', kicker(k), `<h2 class="h2"${id ? ` id="${id}"` : ''}>${h}</h2>`, '</div>', lead ? `<p class="sec-lead">${lead}</p>` : '')}</header>`;

  const lanes = () => {
    const paths = [
      'M-40 70 C 380 40, 660 200, 1040 318 S 1380 352, 1500 344',
      'M-40 200 C 360 190, 700 270, 1040 338 S 1400 370, 1500 366',
      'M-40 352 C 400 376, 720 352, 1040 358 S 1400 386, 1500 388',
      'M-40 508 C 380 528, 700 440, 1040 378 S 1400 400, 1500 410',
      'M-40 660 C 420 640, 720 512, 1040 398 S 1400 416, 1500 432',
      'M180 -30 C 420 120, 760 292, 1040 348',
    ];
    const dots = [
      [0, 13, 'var(--navy)'], [1, 17, 'var(--line-3)'], [2, 11, 'var(--amber)'], [3, 15, 'var(--navy)'], [4, 19, 'var(--line-3)'], [5, 14, 'var(--line-3)'], [1, 9, 'var(--navy)'], [3, 21, 'var(--amber)'],
    ];
    return `<svg class="lanes" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
${paths.map((d, i) => `<path id="ln${i}" d="${d}" />`).join('')}
${paths.map((_, i) => `<g class="ln-ticks"><use href="#ln${i}" /></g>`).join('')}
${dots.map(([p, dur, c], i) => `<circle r="${i % 3 === 0 ? 3.2 : 2.4}" fill="${c}" class="ln-dot"><animateMotion dur="${dur}s" begin="-${(i * 2.7).toFixed(1)}s" repeatCount="indefinite"><mpath href="#ln${p}"/></animateMotion></circle>`).join('')}
</svg>`;
  };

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
    return `<form class="calc card" data-calc data-loc="${loc}" id="${id}" novalidate>
  <div class="calc-head">
    <div><p class="calc-title">${icon('calc')}Расчёт платежей</p><p class="calc-sub">Ориентир сразу, без регистрации</p></div>
    <span class="calc-tag">НДС ${K.vat}% · ${esc(year)}</span>
  </div>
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
  <a class="btn btn-wa btn-block" data-calc-wa ${wa('Здравствуйте! Нужен точный расчёт растаможки.', loc)}>${waIcon()}<span>Получить точный расчёт в WhatsApp</span></a>
  <p class="calc-note">Без акцизов и особых пошлин. Точную ставку по коду ТН ВЭД пришлёт брокер. <span data-rate-note></span>${brokerFee ? ` ${brokerFee}` : ''}</p>
</form>`;
  };

  // ---------- блоки ----------
  const registryChip = () =>
    hasRegistry
      ? `<p class="chip chip-verify">${icon('shield')}<span>Таможенный представитель · реестр КГД № ${ph(co.registryNumber, 'номер')}</span></p>`
      : `<p class="chip">${icon('pin')}<span>${esc(site.tagline)}</span></p>`;

  const heroFacts = () => {
    const shown = companyFacts.filter((f) => filled(f.v) || drafts);
    companyFacts.forEach((f) => !filled(f.v) && missing.add(f.p));
    if (shown.length) {
      return `<ul class="hero-facts">${shown.map((f) => `<li><b>${filled(f.v) ? f.v : `<span class="ph">${f.ph}</span>`}</b><span>${filled(f.v) ? f.l : f.lph || f.l}</span></li>`).join('')}</ul>`;
    }
    return `<ul class="hero-points"><li>${icon('check')}Работаем по договору</li><li>${icon('check')}Документы и статус в WhatsApp</li><li>${icon('check')}Приезжать в офис не нужно</li></ul>`;
  };

  const replyLine = () =>
    replyPh ? `<p class="hero-reply">${icon('clock')}<span>В рабочее время ответим за ${replyPh}</span></p>` : '';

  const heroHome = () => `<section class="hero" id="top" data-cta="calc">
  <div class="hero-bg" aria-hidden="true">${lanes()}</div>
  <div class="wrap hero-in">
    <div class="hero-copy">
      ${registryChip()}
      <h1 class="h1" data-hl="h1">${esc(C.hero.h1)}</h1>
      <p class="lead" data-hl="lead">${esc(C.hero.lead)}</p>
      <script>${HEADLINE_SWAP}</script>
      <div class="cta-row">
        <a class="btn btn-primary btn-lg cta-calc" href="#raschet" data-track="cta_calc">${icon('calc')}<span>Рассчитать платежи</span></a>
        <a class="btn btn-wa btn-lg cta-wa" ${wa('Здравствуйте! Нужен таможенный брокер.', 'hero')}>${waIcon()}<span>Написать брокеру</span></a>
      </div>
      ${replyLine()}
      ${heroFacts()}
    </div>
    <div class="hero-side" id="raschet">${calcCard('calc', 'hero_calc')}</div>
  </div>
</section>`;

  const trust = () => {
    const items = [];
    if (hasRegistry)
      items.push(`<li>${icon('shield')}<div><b>Реестр таможенных представителей</b><span>№ ${ph(co.registryNumber, 'номер')}${filled(co.registryDate) ? ` от ${esc(co.registryDate)}` : ''}</span>${filled(co.registryCheckUrl) ? `<a href="${esc(co.registryCheckUrl)}" target="_blank" rel="noopener" data-track="registry_check">Проверить на сайте КГД ${icon('arrowUpRight')}</a>` : drafts ? '<a href="#" class="ph-link">Проверить на сайте КГД</a>' : ''}</div></li>`);
    if (has(co.riskCategory, 'company.riskCategory'))
      items.push(`<li>${icon('scale')}<div><b>Категория риска: ${ph(co.riskCategory, 'низкая')}</b><span>Оценка КГД${filled(co.riskYear) ? ` за ${esc(co.riskYear)} год` : ''}</span></div></li>`);
    items.push(`<li>${icon('contract')}<div><b>Работаем по договору</b><span>Счёт и закрывающие документы для ТОО и ИП</span></div></li>`);
    if (has(co.posts, 'company.posts'))
      items.push(`<li>${icon('pin')}<div><b>Посты</b><span>${filled(co.posts) ? co.posts.map(esc).join(', ') : '<span class="ph">Алматы, Хоргос…</span>'}</span></div></li>`);
    if (has(co.rating2gis, 'company.rating2gis'))
      items.push(`<li>${icon('star')}<div><b>${ph(co.rating2gis, '4,9')} в 2ГИС</b><span>${filled(co.reviews2gis) ? `${num(co.reviews2gis)} ${plural(co.reviews2gis, ['отзыв', 'отзыва', 'отзывов'])}` : drafts ? '<span class="ph">N отзывов</span>' : 'Отзывы клиентов'}</span>${filled(co.url2gis) ? `<a href="${esc(co.url2gis)}" target="_blank" rel="noopener" data-track="reviews_2gis">Читать отзывы ${icon('arrowUpRight')}</a>` : ''}</div></li>`);
    items.push(`<li>${icon('bolt')}<div><b>Всё онлайн</b><span>Документы, договор и статус в WhatsApp</span></div></li>`);
    if (items.length < 4) items.push(`<li>${icon('calc')}<div><b>Расчёт на сайте</b><span>Пошлина, НДС и сбор за минуту, без регистрации</span></div></li>`);
    return `<section class="trust" aria-label="Факты о компании"><div class="wrap"><ul class="trust-in" style="--n:${Math.min(items.length, 5)}">${items.slice(0, 5).join('')}</ul></div></section>`;
  };

  const situations = () => {
    const list = C.situations.filter((s) => s.enabled || drafts);
    C.situations.filter((s) => s.confirm && !s.enabled).forEach((s) => confirm.add(`Ситуация «${s.title}» выключена: включить, если компания это делает`));
    return `<section class="sec" id="situacii" aria-labelledby="situacii-h">
  <div class="wrap">
    ${secHead('С чем приходят к брокеру', 'Какая у вас ситуация?', 'Нажмите на свою — откроется WhatsApp с готовым сообщением. Брокер сразу поймёт задачу.', 'situacii-h')}
    <div class="sit-grid" style="--cols:${list.length === 4 ? 4 : list.length >= 5 ? 3 : list.length}">
      ${list
        .map(
          (s) => `<a class="sit${s.urgent ? ' sit-urgent' : ''}${!s.enabled ? ' is-off' : ''}" ${wa(s.wa, 'situation', ` data-situation="${esc(s.key)}"`)}>
        <span class="sit-ic">${icon(s.icon)}</span>
        ${s.urgent ? '<span class="sit-badge">Срочно</span>' : ''}${!s.enabled ? '<span class="sit-badge sit-badge-off">включить, если делаете</span>' : ''}
        <b class="sit-t">${esc(s.title)}</b>
        <span class="sit-x">${esc(s.text)}</span>
        <span class="sit-go">${waIcon()}Написать брокеру${icon('arrow')}</span>
      </a>`
        )
        .join('')}
    </div>
  </div>
</section>`;
  };

  const priceText = (p, unit) => {
    if (filled(p)) return `<p class="price"><span>от</span> <b>${num(p)}&thinsp;₸</b>${unit ? ` <small>${esc(unit)}</small>` : ''}</p>`;
    missing.add('packages[].priceFrom / services[].priceFrom');
    if (drafts) return `<p class="price"><span>от</span> <b><span class="ph">цена</span>&thinsp;₸</b>${unit ? ` <small>${esc(unit)}</small>` : ''}</p>`;
    return `<p class="price price-ask"><b>Цена после просмотра документов</b></p>`;
  };

  const prices = () => {
    confirm.add('Состав пакетов в «Услуги и цены»: проверить с клиентом, что входит в каждый');
    return `<section class="sec" id="ceny" aria-labelledby="ceny-h">
  <div class="wrap">
    ${secHead('Услуги и цены', 'Цену называем до начала работы', 'Цена зависит от количества позиций в инвойсе и сложности товара. Точную сумму брокер назовёт после просмотра документов.', 'ceny-h')}
    <div class="pk-grid">
      ${C.packages
        .map(
          (p) => `<article class="pk${p.accent ? ' pk-accent' : ''}">
        <h3 class="pk-t">${esc(p.name)}</h3>
        <p class="pk-x">${esc(p.text)}</p>
        ${priceText(p.priceFrom, p.unit)}
        <ul class="ticks">${p.items.map((i) => `<li>${icon('check')}${esc(i)}</li>`).join('')}</ul>
        <a class="btn ${p.accent ? 'btn-amber' : 'btn-ghost'} btn-block" ${wa(`Здравствуйте! Интересует «${p.name}». Груз: `, 'packages', ` data-package="${esc(p.name)}"`)}>Узнать цену для своего груза</a>
      </article>`
        )
        .join('')}
    </div>
    <p class="pk-note">${icon('doc')}<span>${esc(C.packagesNote)}</span></p>
    <div class="svc-index" id="uslugi">
      <h3 class="h3">Все услуги</h3>
      <ul>
        ${services
          .map(
            (s) => `<li><a href="${svcUrl(s)}"${!s.enabled ? ' class="is-off"' : ''}><span class="svc-ic">${icon(s.icon)}</span><span class="svc-t"><b>${esc(s.name)}</b><span>${esc(s.short)}</span></span>${icon('arrow', 'svc-arr')}</a></li>`
          )
          .join('')}
      </ul>
    </div>
  </div>
</section>`;
  };

  const chatMessages = [
    { step: 1, who: 'me', t: '10:02', html: 'Здравствуйте! Нужно растаможить груз из Китая, документы во вложении' },
    { step: 1, who: 'me', t: '10:02', file: 'invoice.pdf', size: '214 КБ' },
    { step: 1, who: 'me', t: '10:02', file: 'packing-list.xlsx', size: '38 КБ' },
    { step: 2, who: 'br', t: '10:09', html: 'Документы проверили, всё на месте. Код ТН ВЭД подобрали, платежи в бюджет — около 1,2 млн ₸. Расчёт во вложении.' },
    { step: 2, who: 'br', t: '10:09', file: 'raschet-platezhej.pdf', size: '96 КБ' },
    { step: 3, who: 'br', t: '10:31', html: 'Отправляем договор и счёт. Подпишите удобным способом, приезжать не нужно.' },
    { step: 3, who: 'br', t: '10:31', file: 'dogovor.pdf', size: '180 КБ' },
    { step: 4, who: 'br', t: '14:05', html: 'Груз прибыл, декларацию подали. Ждём решения таможни.' },
    { step: 5, who: 'br', t: '16:40', html: 'Груз выпущен ✅ Можно забирать.' },
  ];

  const process = (compact = false) => {
    const steps = C.process.map((s) => ({ ...s, time: s.time === '{reply}' ? reply || (drafts ? '<span class="ph">15 минут</span>' : 'в рабочее время') : esc(s.time) }));
    confirm.add('Сроки в блоке «Как работаем» (в день обращения, до прибытия груза): брокеры должны их выдерживать');
    return `<section class="sec${compact ? ' sec-tight' : ''}" id="kak-rabotaem" aria-labelledby="kak-h">
  <div class="wrap">
    ${secHead('Как работаем', 'Пять шагов от инвойса до выпуска', 'Всё общение в WhatsApp: документы, расчёт, договор и статус груза. Приезжать в офис не нужно.', 'kak-h')}
    <div class="proc" data-proc>
      <ol class="proc-steps" role="tablist" aria-label="Шаги">
        ${steps
          .map(
            (s, i) => `<li><button type="button" role="tab" class="proc-step${i === 0 ? ' is-on' : ''}" aria-selected="${i === 0}" data-step="${i + 1}">
          <span class="proc-n">${i + 1}</span>
          <span class="proc-b"><span class="proc-time">${s.time}</span><b>${esc(s.title)}</b><span class="proc-x">${esc(s.text)}</span></span>
        </button></li>`
          )
          .join('')}
      </ol>
      <div class="chat card" aria-label="Пример переписки с брокером">
        <div class="chat-head">
          <span class="chat-av">${logoMark()}</span>
          <span class="chat-who"><b>${esc(site.name)}</b><span>брокер · в сети</span></span>
          <span class="chat-ex">Пример переписки</span>
        </div>
        <div class="chat-body" data-chat data-step="1">
          ${chatMessages
            .map(
              (m) => `<div class="msg msg-${m.who}" data-s="${m.step}">${m.file ? `<span class="msg-file">${icon('doc')}<span><b>${m.file}</b><small>${m.size}</small></span></span>` : `<span>${m.html}</span>`}<time>${m.t}</time></div>`
            )
            .join('')}
        </div>
        <div class="chat-foot"><span>Сообщение</span>${icon('attach')}</div>
      </div>
    </div>
    <div class="sec-cta"><a class="btn btn-wa btn-lg" ${wa('Здравствуйте! Отправляю документы на расчёт.', 'process')}>${waIcon()}<span>Отправить документы брокеру</span></a></div>
  </div>
</section>`;
  };

  const risks = () => `<section class="sec" id="riski" aria-labelledby="riski-h">
  <div class="wrap">
    ${secHead('Зачем нужен брокер', 'Ошибка на таможне стоит дороже брокера', 'Груз стоит, пока документы исправляют, а за каждый день на складе временного хранения начисляется плата. Мы закрываем эти риски до отправки груза.', 'riski-h')}
    <div class="risk card">
      <div class="risk-row risk-hd" aria-hidden="true"><span>Что может пойти не так</span><span>Чем это обернётся</span><span>Что делаем мы</span></div>
      ${C.risks
        .map(
          (r) => `<div class="risk-row">
        <b class="risk-t"><span class="risk-x">${icon('x')}</span>${esc(r.risk)}</b>
        <span class="risk-c">${esc(r.cost)}</span>
        <span class="risk-f"><span class="risk-ok">${icon('check')}</span>${esc(r.fix)}</span>
      </div>`
        )
        .join('')}
    </div>
  </div>
</section>`;

  const companyStats = [
    { v: yearsOnMarket, l: `${yearsOnMarket !== '' ? plural(yearsOnMarket, ['год', 'года', 'лет']) : 'лет'} на рынке`, p: 'company.founded' },
    { v: co.declarationsTotal, l: 'деклараций оформили', p: 'company.declarationsTotal' },
    { v: co.clients, l: 'компаний-клиентов', p: 'company.clients' },
    { v: co.brokers, l: 'брокеров в штате', p: 'company.brokers' },
  ];
  const companyHas = () =>
    drafts || filled(co.about) || companyStats.some((s) => filled(s.v)) || filled(co.team) || filled(co.timeline) || filled(co.photos);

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
    if (!filled(co.photos)) missing.add('company.photos');
    return `<section class="sec" id="o-kompanii" aria-labelledby="o-h">
  <div class="wrap">
    ${secHead('О компании', `Кто оформляет ваш груз`, filled(co.about) ? esc(co.about) : drafts ? '<span class="ph">Два-три предложения о компании: с какого года, на чём специализируетесь, чем гордитесь.</span>' : '', 'o-h')}
    ${stats.length ? `<div class="stats">${stats.map((s, i) => `<div class="stat" style="--i:${i}"><b>${filled(s.v) ? num(s.v) : '<span class="ph">N</span>'}</b><span>${esc(s.l)}</span></div>`).join('')}</div>` : ''}
    ${timeline.length ? `<ol class="tl">${timeline.map((t) => `<li><b>${t.year ? esc(t.year) : '<span class="ph">год</span>'}</b><span>${t.text ? esc(t.text) : '<span class="ph">что произошло</span>'}</span></li>`).join('')}</ol>` : ''}
    ${teamList.length ? `<div class="team">${teamList
      .map(
        (p) => `<article class="person">
      <div class="person-ph">${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" width="320" height="380">` : `<span>${icon('user')}${drafts && !p.photo ? '<small>фото</small>' : ''}</span>`}</div>
      <b>${p.name ? esc(p.name) : '<span class="ph">Имя Фамилия</span>'}</b>
      <span class="person-r">${p.role ? esc(p.role) : '<span class="ph">должность, стаж</span>'}</span>
      ${p.focus || drafts ? `<span class="person-f">${p.focus ? esc(p.focus) : '<span class="ph">специализация</span>'}</span>` : ''}
    </article>`
      )
      .join('')}</div>` : ''}
    ${filled(co.photos) ? `<div class="photos">${co.photos.map((src) => `<img src="${esc(src)}" alt="Офис ${esc(site.name)}" loading="lazy">`).join('')}</div>` : drafts ? '<div class="photos photos-ph"><span>фото офиса снаружи</span><span>фото офиса внутри</span><span>брокер за работой</span></div>' : ''}
  </div>
</section>`;
  };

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
    ${secHead('Кейсы и отзывы', 'Такие грузы мы уже оформляли', filled(co.url2gis) ? `<a class="link" href="${esc(co.url2gis)}" target="_blank" rel="noopener">Все отзывы в 2ГИС ${icon('arrowUpRight')}</a>` : '', 'otz-h')}
    ${caseList.length ? `<div class="cases">${caseList
      .map(
        (c) => `<article class="case card">
      <p class="case-cargo">${icon('box')}${f(c.cargo, 'что везли')}</p>
      <p class="case-route">${f(c.route, 'откуда, пост')}</p>
      <dl><div><dt>Сложность</dt><dd>${f(c.problem, 'что было не так')}</dd></div><div><dt>Что сделали</dt><dd>${f(c.solution, 'решение')}</dd></div></dl>
      <p class="case-res"><b>${f(c.result, 'выпуск за N часов')}</b></p>
    </article>`
      )
      .join('')}</div>` : ''}
    ${revList.length ? `<div class="revs">${revList
      .map(
        (r) => `<figure class="rev card">
      <div class="rev-stars" aria-label="Оценка ${esc(r.rating || 5)}">${'★'.repeat(Math.round(Number(r.rating) || 5))}</div>
      <blockquote>${r.text ? `«${esc(r.text)}»` : '<span class="ph">Текст отзыва из 2ГИС или Google</span>'}</blockquote>
      <figcaption><b>${f(r.name, 'имя')}</b><span>${f(r.date, 'дата')} · ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source || 'источник')}</a>` : f(r.source, '2ГИС')}</span></figcaption>
    </figure>`
      )
      .join('')}</div>` : ''}
  </div>
</section>`;
  };

  const almatyMap = () => `<svg class="mapart" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Схема: офис в Алматы">
  <defs><pattern id="mg" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="var(--line)" stroke-width="1"/></pattern></defs>
  <rect width="640" height="480" fill="var(--bg-2)"/>
  <rect width="640" height="480" fill="url(#mg)" opacity=".7"/>
  <g fill="none" stroke="#fff" stroke-linecap="round">
    <path d="M-10 150 C 160 160, 320 120, 650 140" stroke-width="14"/>
    <path d="M-10 300 C 200 290, 420 310, 650 290" stroke-width="18"/>
    <path d="M210 -10 C 200 140, 230 300, 220 490" stroke-width="12"/>
    <path d="M430 -10 C 440 160, 420 300, 450 490" stroke-width="16"/>
    <path d="M-10 60 L 650 230" stroke-width="8" opacity=".9"/>
  </g>
  <g fill="#E6E2D7"><rect x="250" y="170" width="140" height="90" rx="10"/><rect x="40" y="180" width="140" height="80" rx="10"/><rect x="470" y="170" width="140" height="90" rx="10"/><rect x="40" y="20" width="130" height="90" rx="10"/><rect x="480" y="30" width="130" height="70" rx="10"/></g>
  <path d="M0 400 L60 352 L104 380 L170 318 L226 366 L280 330 L332 372 L398 300 L452 352 L506 322 L566 368 L640 330 L640 480 L0 480Z" fill="#DCD7CA"/>
  <path d="M170 318 L188 334 L176 334 Z M398 300 L418 318 L402 316Z M506 322 L522 336 L510 335Z" fill="#fff" opacity=".9"/>
  <path d="M0 430 L80 398 L150 420 L240 386 L330 418 L420 392 L520 420 L640 396 L640 480 L0 480Z" fill="#D2CCBD"/>
  <g transform="translate(320 224)"><circle r="30" fill="var(--navy)" opacity=".10"><animate attributeName="r" values="18;40;18" dur="3s" repeatCount="indefinite"/><animate attributeName="opacity" values=".18;0;.18" dur="3s" repeatCount="indefinite"/></circle><path d="M0 -6c0-13 -22-13 -22-30a22 22 0 0 1 44 0c0 17-22 17-22 30z" transform="translate(0 2)" fill="var(--navy)"/><circle cy="-34" r="8" fill="#fff"/></g>
</svg>`;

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
    return `<section class="sec" id="gde-my" aria-labelledby="gde-h">
  <div class="wrap">
    <div class="office card">
      <div class="office-info">
        ${kicker('Где мы')}
        <h2 class="h2" id="gde-h">Офис в Алматы</h2>
        ${addr ? `<p class="office-addr">${icon('pin')}<span>${ph(ct.address, 'Алматы, улица, дом, офис')}${filled(ct.addressNote) ? `<small>${esc(ct.addressNote)}</small>` : ''}</span></p>` : ''}
        ${hours ? `<p class="office-addr">${icon('clock')}<span>${hoursOk ? esc(ct.hours.label || '') : '<span class="ph">Пн–пт 9:00–18:00</span>'}</span></p>` : ''}
        ${maps.length ? `<div class="office-maps">${maps.map(([n, u, t]) => `<a class="btn btn-ghost btn-sm" href="${esc(u)}" target="_blank" rel="noopener" data-track="${t}">${icon('route')}${n}</a>`).join('')}</div>` : drafts ? '<div class="office-maps"><a class="btn btn-ghost btn-sm" href="#">Маршрут в 2ГИС</a></div>' : ''}
        <p class="office-note">${icon('bolt')}<span>Приезжать не обязательно: документы, договор и статус груза — в WhatsApp.</span></p>
        ${has(co.posts, '') ? `<div class="office-posts"><span>Работаем на постах</span><ul>${filled(co.posts) ? co.posts.map((p) => `<li>${esc(p)}</li>`).join('') : '<li><span class="ph">список постов</span></li>'}</ul></div>` : ''}
      </div>
      <div class="office-map">${filled(ct.mapEmbed) ? `<iframe src="${esc(ct.mapEmbed)}" title="Офис на карте" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>` : almatyMap()}</div>
    </div>
  </div>
</section>`;
  };

  const faqBlock = (items, title = 'Частые вопросы') => `<section class="sec" id="voprosy" aria-labelledby="faq-h">
  <div class="wrap faq">
    <div class="faq-side">
      ${kicker('Вопросы')}
      <h2 class="h2" id="faq-h">${title}</h2>
      <p class="sec-lead">Не нашли ответ? Спросите брокера — это бесплатно.</p>
      <a class="btn btn-wa" ${wa('Здравствуйте! У меня вопрос по растаможке: ', 'faq')}>${waIcon()}<span>Задать вопрос</span></a>
    </div>
    <div class="faq-list">
      ${items.map((f, i) => `<details class="qa"${i === 0 ? ' open' : ''}><summary><span>${esc(f.q)}</span>${icon('plus')}</summary><div class="qa-a"><p>${esc(f.a)}</p></div></details>`).join('')}
    </div>
  </div>
</section>`;

  const contact = () => {
    if (!filled(ct.callbackMinutes)) missing.add('contacts.callbackMinutes');
    const cb = filled(ct.callbackMinutes) ? ` — перезвоним за ${ct.callbackMinutes} ${plural(ct.callbackMinutes, ['минуту', 'минуты', 'минут'])} в рабочее время` : ' — перезвоним в рабочее время';
    if (filled(ct.callbackMinutes)) confirm.add(`Обратный звонок за ${ct.callbackMinutes} мин: обещание на сайте`);
    return `<section class="sec sec-contact" id="kontakty" aria-labelledby="kontakty-h">
  <div class="wrap">
    <div class="contact">
      <div class="contact-l">
        ${statusPill('status-lg')}
        <h2 class="h2" id="kontakty-h">Пришлите инвойс — посчитаем платежи</h2>
        <p class="sec-lead">Фото инвойса или описание груза своими словами. ${reply ? `Брокер ответит за ${esc(reply)} в рабочее время.` : 'Брокер ответит в рабочее время.'} <span data-offhours hidden>Сейчас нерабочее время: заявку разберём утром первым делом.</span></p>
        <div class="contact-btns">
          <a class="btn btn-wa btn-lg" ${wa('Здравствуйте! Нужен расчёт растаможки.', 'contact')}>${waIcon()}<span>WhatsApp</span></a>
          ${filled(ct.telegram) ? `<a class="btn btn-ghost btn-lg" href="https://t.me/${esc(ct.telegram.replace(/^@/, ''))}" target="_blank" rel="noopener" data-loc="contact">${tgIcon()}<span>Telegram</span></a>` : ''}
          ${phoneLink('btn btn-ghost btn-lg', 'contact')}
        </div>
        <ul class="contact-what"><li>${icon('doc')}Инвойс или коммерческое предложение</li><li>${icon('doc')}Упаковочный лист</li><li>${icon('box')}Фото товара и маркировки</li></ul>
        ${filled(ct.email) ? `<p class="contact-mail">${icon('mail')}<a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a></p>` : ''}
      </div>
      <form class="lead-form card" data-lead action="${esc(site.leadEndpoint)}" method="post" enctype="multipart/form-data" novalidate>
        <h3 class="h3">Или оставьте номер${cb}</h3>
        <label class="fld"><span class="fld-l">Имя</span><input name="name" autocomplete="name" maxlength="80" required placeholder="Как к вам обращаться"></label>
        <label class="fld"><span class="fld-l">Телефон или WhatsApp</span><input name="phone" type="tel" autocomplete="tel" inputmode="tel" maxlength="24" required placeholder="+7 (7__) ___-__-__"></label>
        <label class="fld"><span class="fld-l">Что везёте и откуда <i>необязательно</i></span><textarea name="message" rows="3" maxlength="2000" placeholder="Например: светильники из Гуанчжоу, 2 паллеты"></textarea></label>
        <label class="drop"><input type="file" name="invoice" accept=".pdf,.jpg,.jpeg,.png,.heic,.webp,.xls,.xlsx,.doc,.docx"><span class="drop-ic">${icon('upload')}</span><span class="drop-t"><b data-file-name>Прикрепить инвойс</b><small>PDF, фото или Excel до 10 МБ</small></span></label>
        <input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn btn-primary btn-lg btn-block" type="submit"><span>Отправить брокеру</span>${icon('arrow')}</button>
        <p class="lead-err" data-lead-err role="alert" hidden></p>
        <p class="lead-legal">Отправляя заявку, вы соглашаетесь с <a href="/privacy/">политикой обработки персональных данных</a>.</p>
        <div class="lead-ok" data-lead-ok hidden>
          <span class="lead-ok-ic">${icon('check')}</span>
          <h3 class="h3">Заявка у брокера</h3>
          <p>${reply ? `Ответим за ${esc(reply)} в рабочее время.` : 'Ответим в рабочее время.'} Если груз срочный — напишите в WhatsApp, так быстрее.</p>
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
  <div class="wrap hdr-in">
    <a class="logo" href="/" aria-label="${esc(site.name)} — на главную">${logoMark()}<span class="logo-t"><b>${esc(site.name)}</b><small>${esc(site.tagline)}</small></span></a>
    <nav class="nav" aria-label="Основное меню">
      <div class="nav-dd">
        <button type="button" class="nav-a" aria-expanded="false" aria-controls="dd-svc" data-dd>Услуги${icon('chevron')}</button>
        <div class="dd" id="dd-svc" hidden>
          ${services.map((s) => `<a href="${svcUrl(s)}"${!s.enabled ? ' class="is-off"' : ''}><span class="svc-ic">${icon(s.icon)}</span><span><b>${esc(s.name)}</b><small>${esc(s.short)}</small></span></a>`).join('')}
        </div>
      </div>
      ${navLinks().filter(([h]) => h !== '/#voprosy').map(([h, t]) => `<a class="nav-a" href="${h}">${t}</a>`).join('')}
    </nav>
    <div class="hdr-r">
      ${statusPill('status-hdr')}
      ${phoneLink('hdr-phone', 'header')}
      <a class="btn btn-wa btn-sm hdr-wa" ${wa('Здравствуйте!', 'header')}>${waIcon()}<span>WhatsApp</span></a>
      <button type="button" class="burger" aria-label="Открыть меню" aria-expanded="false" aria-controls="mnav" data-burger>${icon('menu')}</button>
    </div>
  </div>
  <div class="mnav" id="mnav" hidden>
    <div class="wrap">
      <p class="mnav-k">Услуги</p>
      ${services.map((s) => `<a class="mnav-a" href="${svcUrl(s)}">${icon(s.icon)}${esc(s.name)}</a>`).join('')}
      <p class="mnav-k">Компания</p>
      ${navLinks().map(([h, t]) => `<a class="mnav-a" href="${h}">${t}</a>`).join('')}
      <div class="mnav-cta">${phoneLink('btn btn-ghost btn-block', 'menu')}<a class="btn btn-wa btn-block" ${wa('Здравствуйте!', 'menu')}>${waIcon()}<span>Написать в WhatsApp</span></a></div>
    </div>
  </div>
</header>`;

  const footer = () => {
    if (!filled(co.legalName)) missing.add('company.legalName');
    if (!filled(co.bin)) missing.add('company.bin');
    return `<footer class="ftr">
  <div class="wrap">
    <div class="ftr-top">
      <div class="ftr-brand">
        <a class="logo" href="/">${logoMark()}<span class="logo-t"><b>${esc(site.name)}</b><small>${esc(site.tagline)}</small></span></a>
        <p>Таможенное оформление импорта в Алматы. Документы, расчёт и статус груза — в WhatsApp.</p>
        ${statusPill()}
      </div>
      <nav class="ftr-col" aria-label="Услуги"><p>Услуги</p>${services.filter((s) => s.enabled).map((s) => `<a href="${svcUrl(s)}">${esc(s.name)}</a>`).join('')}</nav>
      <nav class="ftr-col" aria-label="Компания"><p>Компания</p>${navLinks().map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="/privacy/">Политика конфиденциальности</a></nav>
      <div class="ftr-col"><p>Связаться</p>
        ${filled(ct.phone) ? `<a href="${telLink(ct.phone)}" data-loc="footer">${esc(ct.phone)}</a>` : drafts ? '<span class="ph">+7 телефон</span>' : ''}
        <a ${wa('Здравствуйте!', 'footer')}>WhatsApp</a>
        ${filled(ct.telegram) ? `<a href="https://t.me/${esc(ct.telegram.replace(/^@/, ''))}" target="_blank" rel="noopener" data-loc="footer">Telegram</a>` : ''}
        ${filled(ct.email) ? `<a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a>` : ''}
        ${has(ct.address) ? `<span>${ph(ct.address, 'адрес офиса')}</span>` : ''}
        ${hoursOk ? `<span>${esc(ct.hours.label)}</span>` : ''}
      </div>
    </div>
    <div class="ftr-legal">
      <span>${filled(co.legalName) ? esc(co.legalName) : drafts ? '<span class="ph">ТОО «Название»</span>' : esc(site.name)}${has(co.bin) ? ` · БИН ${ph(co.bin, '000000000000')}` : ''}${hasRegistry ? ` · Реестр таможенных представителей № ${ph(co.registryNumber, 'номер')}` : ''}</span>
      <span>© ${year} ${esc(site.name)}</span>
    </div>
  </div>
  <div class="ftr-word" aria-hidden="true">${esc(site.name)}</div>
</footer>
<nav class="mbar" aria-label="Быстрая связь">
  <a class="mbar-wa" ${wa('Здравствуйте!', 'mobile_bar')}>${waIcon()}<span>WhatsApp</span></a>
  ${filled(ct.phone) ? `<a href="${telLink(ct.phone)}" data-loc="mobile_bar">${icon('phone')}<span>Позвонить</span></a>` : `<a href="#kontakty">${icon('phone')}<span>Перезвоните</span></a>`}
  <a href="/#raschet" data-track="mobile_calc">${icon('calc')}<span>Расчёт</span></a>
</nav>`;
  };

  const cfg = (extra = {}) => ({
    wa: waNumber,
    hours: hours ? { days: hours.days, from: hours.from, to: hours.to } : null,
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
      o.openingHoursSpecification = [{ '@type': 'OpeningHoursSpecification', dayOfWeek: ct.hours.days.map((d) => dn[d]), opens: ct.hours.from, closes: ct.hours.to }];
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

  const page = ({ path, title, description, body, ld = [], extraCfg = {}, noindex = false, cls = '' }) => `<!DOCTYPE html>
<html lang="ru"${drafts ? ' class="is-drafts"' : ''}>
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
<meta name="theme-color" content="#F6F4EF">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="32x32">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/onest-cyrillic-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/onest-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/site.css${v}">
<script id="ab-config" type="application/json">${JSON.stringify(cfg(extraCfg)).replace(/</g, '\\u003c')}</script>
<script id="ab-analytics" type="application/json">${JSON.stringify(analyticsCfg).replace(/</g, '\\u003c')}</script>
${extraCfg.headlines ? `<script id="ab-headlines" type="application/json">${JSON.stringify(C.headlines.map(({ key, match, h1, lead, cta }) => ({ key, match, h1, lead, cta }))).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/assets/js/analytics.js${v}" defer></script>
<script src="/assets/js/site.js${v}" defer></script>
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>
<body class="${cls}">
${drafts ? `<div class="draft-bar">Черновик: подсвеченные поля заполняются фактами клиента в content.json. В рабочей сборке пустые поля скрыты.${hours?.sample ? ' Статус «на связи» работает по примерному графику пн–пт 9–18.' : ''}</div>` : ''}
${header()}
<main id="main">
${body}
</main>
${footer()}
${analyticsCfg.consentRequired ? `<div class="ck" id="cookies" role="dialog" aria-live="polite" aria-label="Cookie и аналитика" hidden><p>Мы используем cookie и сервисы аналитики, чтобы понимать, какие страницы полезны. <a href="/privacy/">Подробнее</a></p><div><button type="button" class="btn btn-primary btn-sm" data-consent="all">Разрешить</button><button type="button" class="btn btn-ghost btn-sm" data-consent="necessary">Только необходимые</button></div></div>` : ''}
</body>
</html>
`;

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
      body: join(heroHome(), trust(), situations(), prices(), process(), risks(), company(), reviews(), office(), faqBlock(homeFaq), contact()),
    }),
  });

  // Страницы услуг
  for (const s of services) {
    const sideCard =
      s.side === 'calc'
        ? calcCard('calc', `svc_${s.slug}`)
        : s.side === 'describe'
          ? `<form class="card side-card" data-describe data-loc="svc_${s.slug}">
        <p class="calc-title">${icon('search')}Опишите товар</p>
        <p class="calc-sub">Что это, из чего сделано и для чего. Фото удобнее прислать уже в чате.</p>
        <label class="fld"><span class="fld-l">Описание товара</span><textarea name="what" rows="4" maxlength="600" placeholder="Например: светодиодные панели 60×60, алюминиевый корпус, для офисов"></textarea></label>
        <a class="btn btn-wa btn-block" data-describe-wa ${wa('Здравствуйте! Нужно подобрать код ТН ВЭД. Товар: ', `svc_${s.slug}`)}>${waIcon()}<span>Отправить брокеру в WhatsApp</span></a>
        <p class="calc-note">Брокер ответит с кодом, ставкой пошлины и списком нужных документов.</p>
      </form>`
          : `<div class="card side-card">
        <div class="side-top">${statusPill()}</div>
        <p class="calc-title">${icon('user')}Персональный брокер</p>
        <ul class="ticks">${s.includes.slice(0, 3).map((i) => `<li>${icon('check')}${esc(i)}</li>`).join('')}</ul>
        <a class="btn btn-wa btn-block" ${wa(`Здравствуйте! Интересует «${s.name}».`, `svc_${s.slug}`)}>${waIcon()}<span>Обсудить в WhatsApp</span></a>
        ${phoneLink('btn btn-ghost btn-block', `svc_${s.slug}`)}
      </div>`;
    const faq = [...(s.faq || []), ...homeFaq.slice(0, 3)];
    const hero = `<section class="hero hero-svc" data-cta="${s.side === 'calc' ? 'calc' : 'wa'}">
  <div class="hero-bg" aria-hidden="true">${lanes()}</div>
  <div class="wrap">
    <nav class="crumbs" aria-label="Навигация"><a href="/">Главная</a>${icon('chevron')}<a href="/#uslugi">Услуги</a>${icon('chevron')}<span>${esc(s.name)}</span></nav>
    <div class="hero-in">
      <div class="hero-copy">
        ${!s.enabled ? '<p class="chip chip-off">Страница выключена: включить, если компания это делает</p>' : registryChip()}
        <h1 class="h1 h1-svc">${esc(s.h1)}</h1>
        <p class="lead">${esc(s.lead)}</p>
        <div class="cta-row">
          ${s.side === 'calc' ? `<a class="btn btn-primary btn-lg cta-calc" href="#raschet" data-track="cta_calc">${icon('calc')}<span>Рассчитать платежи</span></a>` : ''}
          <a class="btn btn-wa btn-lg cta-wa" ${wa(`Здравствуйте! Интересует «${s.name}».`, `svc_${s.slug}`)}>${waIcon()}<span>Написать брокеру</span></a>
        </div>
        ${replyLine()}
        ${heroFacts()}
      </div>
      <div class="hero-side" id="raschet">${sideCard}</div>
    </div>
  </div>
</section>`;
    const formula = s.formula
      ? `<section class="sec sec-tight" aria-labelledby="f-h"><div class="wrap"><div class="formula card">
      <div>${kicker('Как считаем')}<h2 class="h2" id="f-h">Формула растаможки</h2><p class="sec-lead">Так считает калькулятор выше. Брокер считает так же, но по точному коду ТН ВЭД и вашим документам.</p></div>
      <ol class="f-rows">
        <li><b>Таможенная стоимость</b><span>стоимость товара + доставка до границы ЕАЭС</span></li>
        <li><b>Пошлина</b><span>таможенная стоимость × ставка по коду ТН ВЭД</span></li>
        <li><b>НДС ${K.vat}%</b><span>(таможенная стоимость + пошлина) × ${K.vat}%</span></li>
        <li><b>Сбор</b><span>фиксированная сумма за декларацию</span></li>
        <li class="f-sum"><b>Итого платежей</b><span>пошлина + НДС + сбор</span></li>
      </ol>
    </div></div></section>`
      : '';
    const includes = `<section class="sec sec-tight" aria-labelledby="inc-h"><div class="wrap">
    <div class="inc">
      <div class="inc-card card">
        ${kicker('Что входит')}
        <h2 class="h2 h2-s" id="inc-h">${esc(s.name)}</h2>
        <ul class="ticks ticks-l">${s.includes.map((i) => `<li>${icon('check')}${esc(i)}</li>`).join('')}</ul>
        ${s.priceFrom || drafts ? `<div class="inc-price">${priceText(s.priceFrom, s.priceUnit)}</div>` : ''}
      </div>
      <div class="inc-card inc-docs card">
        ${kicker('Документы')}
        <h2 class="h2 h2-s">Что понадобится</h2>
        <ul class="docs">${s.docs.map((d) => `<li>${icon('doc')}<span>${esc(d)}</span></li>`).join('')}</ul>
        <div class="inc-help"><p>Не уверены, что всё есть? Пришлите, что есть — брокер скажет, чего не хватает.</p><a class="btn btn-wa" ${wa(`Здравствуйте! Проверьте, пожалуйста, документы. Услуга: ${s.name}.`, `svc_docs`)}>${waIcon()}<span>Прислать документы</span></a></div>
      </div>
    </div>
  </div></section>`;
    const others = `<section class="sec sec-tight" aria-label="Другие услуги"><div class="wrap"><div class="svc-index">
      <h3 class="h3">Другие услуги</h3>
      <ul>${services.filter((o) => o.slug !== s.slug && (o.enabled || drafts)).map((o) => `<li><a href="${svcUrl(o)}"${!o.enabled ? ' class="is-off"' : ''}><span class="svc-ic">${icon(o.icon)}</span><span class="svc-t"><b>${esc(o.name)}</b><span>${esc(o.short)}</span></span>${icon('arrow', 'svc-arr')}</a></li>`).join('')}</ul>
    </div></div></section>`;
    pages.push({
      path: svcUrl(s),
      html: page({
        path: svcUrl(s),
        title: `${s.title} | ${site.name}`,
        description: `${s.lead} ${site.name} — ${site.tagline.toLowerCase()}.`,
        noindex: !s.enabled,
        cls: 'p-svc',
        ld: [
          { '@context': 'https://schema.org', '@type': 'Service', name: s.name, description: s.lead, provider: { '@id': `${base}/#org` }, areaServed: { '@type': 'City', name: 'Алматы' }, url: `${base}${svcUrl(s)}` },
          { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Главная', item: `${base}/` }, { '@type': 'ListItem', position: 2, name: s.name, item: `${base}${svcUrl(s)}` }] },
          ldFaq(faq),
          ldOrg(),
        ],
        body: join(hero, trust(), includes, formula, process(true), faqBlock(faq), others, contact()),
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
      body: `<section class="sec thanks"><div class="wrap"><div class="thanks-card card">
      <span class="lead-ok-ic">${icon('check')}</span>
      <h1 class="h2">Заявка у брокера</h1>
      <p class="sec-lead">${reply ? `Ответим за ${esc(reply)} в рабочее время.` : 'Ответим в рабочее время.'} Если груз срочный, напишите в WhatsApp — так быстрее.</p>
      <div class="cta-row"><a class="btn btn-wa btn-lg" ${wa('Здравствуйте! Оставил заявку на сайте.', 'thanks')}>${waIcon()}<span>Написать в WhatsApp</span></a><a class="btn btn-ghost btn-lg" href="/">На главную</a></div>
    </div></div></section>`,
    }),
  });

  pages.push({
    path: '/privacy/',
    html: page({
      path: '/privacy/',
      title: `Политика обработки персональных данных | ${site.name}`,
      description: `Как ${site.name} обрабатывает персональные данные посетителей сайта.`,
      cls: 'p-legal',
      body: privacyBody({ C, esc, filled, ph, drafts, base }),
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
      body: `<section class="sec thanks"><div class="wrap"><div class="thanks-card card">
      <p class="kicker">Ошибка 404</p>
      <h1 class="h2">Такой страницы нет</h1>
      <p class="sec-lead">Возможно, ссылка устарела. Начните с главной или сразу напишите брокеру.</p>
      <div class="cta-row"><a class="btn btn-primary btn-lg" href="/">На главную</a><a class="btn btn-wa btn-lg" ${wa('Здравствуйте!', '404')}>${waIcon()}<span>WhatsApp</span></a></div>
    </div></div></section>`,
    }),
  });

  return { pages, missing: [...missing].filter(Boolean), confirm: [...confirm], services };
}

// Подстановка заголовка под объявление: ?h=kitay или слова из utm_term / utm_campaign.
// Выполняется сразу после заголовка, до первой отрисовки, поэтому подмена не мигает.
const HEADLINE_SWAP = `(function(){try{var s=document.currentScript.closest('section'),c=JSON.parse(document.getElementById('ab-headlines').textContent),q=new URLSearchParams(location.search),k=q.get('h'),t=[q.get('utm_term'),q.get('utm_campaign'),q.get('keyword')].join(' ').toLowerCase().replace(/ё/g,'е'),m=null,i,h;for(i=0;i<c.length;i++){h=c[i];if(k?h.key===k:h.match.some(function(w){return t.indexOf(w.replace(/ё/g,'е'))>-1})){m=h;break}}if(!m)return;s.querySelector('[data-hl="h1"]').textContent=m.h1;s.querySelector('[data-hl="lead"]').textContent=m.lead;s.setAttribute('data-cta',m.cta);document.documentElement.setAttribute('data-hl',m.key)}catch(e){}})();`;

function privacyBody({ C, esc, filled, ph, drafts, base }) {
  const co = C.company;
  const ct = C.contacts;
  const name = filled(co.legalName) ? esc(co.legalName) : drafts ? '<span class="ph">ТОО «Название»</span>' : esc(C.site.name);
  const contactsLine = [ct.email && `электронной почте ${esc(ct.email)}`, ct.phone && `телефону ${esc(ct.phone)}`].filter(Boolean).join(' или ') || 'контактам, указанным на сайте';
  const a = C.analytics;
  const tools = [a.ga4 && 'Google Analytics', a.ym && 'Яндекс Метрика', a.mixpanel && 'Mixpanel', a.gads && 'Google Ads'].filter(Boolean);
  return `<section class="sec legal"><div class="wrap legal-in">
  <p class="kicker">Документ</p>
  <h1 class="h2">Политика обработки персональных данных</h1>
  <p class="legal-meta">Редакция от ${new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}. Сайт: ${esc(base)}</p>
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
