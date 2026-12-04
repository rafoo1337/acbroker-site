// Поведение страницы: статус «на связи», WhatsApp с меткой источника, калькулятор, шаги, форма заявки.
// Всё, что живёт внутри <main>, запускается через window.abInit(root): при загрузке и заново после
// перехода Barba (assets/js/motion.js). Шапка, подвал и нижняя панель общие — запускаются один раз.
(function () {
  'use strict';
  var C = {};
  try { C = JSON.parse(document.getElementById('ab-config').textContent) || {}; } catch (e) {}
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var track = function (n, p) { if (window.abTrack) window.abTrack(n, p || {}); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fmt = function (n) { return Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, '\u2009'); };
  var parse = function (v) { var n = parseFloat(String(v).replace(/\s|\u2009|\u00a0/g, '').replace(',', '.').replace(/[^\d.]/g, '')); return isFinite(n) ? n : 0; };

  // ---------- статус «на связи» по времени Алматы (UTC+5) ----------
  var DAY_ACC = ['', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу', 'в воскресенье'];
  var DAY_SHORT = ['', 'в пн', 'во вт', 'в ср', 'в чт', 'в пт', 'в сб', 'в вс'];
  var toMin = function (s) { var p = String(s).split(':'); return (+p[0]) * 60 + (+(p[1] || 0)); };
  var hhmm = function (s) { return String(s).replace(/^0/, ''); };
  function almatyNow() { var d = new Date(); return new Date(d.getTime() + d.getTimezoneOffset() * 60000 + 5 * 3600000); }
  function getStatus() {
    var H = C.hours;
    if (!H || !H.days || !H.days.length) return null;
    var n = almatyNow();
    var dow = n.getDay() || 7;
    var m = n.getHours() * 60 + n.getMinutes();
    // основной график + дополнительные (например, суббота с другими часами)
    var ranges = [{ days: H.days, from: H.from, to: H.to }].concat(H.more || []);
    var rangeFor = function (d) { for (var k = 0; k < ranges.length; k++) if (ranges[k].days.indexOf(d) > -1) return ranges[k]; return null; };
    var today = rangeFor(dow);
    if (today && m >= toMin(today.from) && m < toMin(today.to)) return { on: true, text: 'Брокеры на связи', short: 'Брокеры на связи' };
    for (var i = 0; i < 8; i++) {
      var d = ((dow - 1 + i) % 7) + 1;
      var r = rangeFor(d);
      if (!r) continue;
      if (i === 0 && m >= toMin(r.from)) continue;
      var when = i === 0 ? 'сегодня' : i === 1 ? 'завтра' : DAY_ACC[d];
      var shortWhen = i === 0 ? 'в ' + hhmm(r.from) : i === 1 ? 'завтра' : DAY_SHORT[d];
      return { on: false, text: 'Ответим быстро', short: 'Ответим быстро', when: when + ' в ' + hhmm(r.from), shortWhen: shortWhen };
    }
    return { on: false, text: 'Ответим быстро', short: 'Ответим в WhatsApp' };
  }
  function paintStatus() {
    var st = getStatus();
    if (!st) return;
    $$('[data-status]').forEach(function (el) {
      el.classList.toggle('is-on', st.on);
      el.classList.toggle('is-off', !st.on);
      var t = $('.status-t', el);
      if (t) t.textContent = st.text;
      el.setAttribute('data-short', st.short);
    });
    $$('[data-offhours]').forEach(function (el) { el.hidden = st.on; });
  }
  setInterval(paintStatus, 60000);

  // ---------- WhatsApp: текст + метка источника (G)/(Я) для учёта заявок в WhatsApp Business ----------
  function srcTag() {
    var a = window.abAttr ? window.abAttr() : {};
    if (a.source === 'google_ads') return ' (G)';
    if (a.source === 'yandex_direct') return ' (Я)';
    return '';
  }
  function waHref(text) {
    if (!C.wa) return '#kontakty';
    return 'https://wa.me/' + C.wa + '?text=' + encodeURIComponent((text || 'Здравствуйте!').trim() + srcTag());
  }
  function paintWa(root) {
    $$('a[data-wa]', root).forEach(function (a) {
      if (a.hasAttribute('data-calc-wa') || a.hasAttribute('data-describe-wa')) return;
      a.href = waHref(a.getAttribute('data-wa'));
    });
  }

  // ---------- шапка (один раз) ----------
  var hdr = $('[data-hdr]');
  var lastY = window.scrollY;
  var onScroll = function () {
    if (!hdr) return;
    var y = window.scrollY;
    var menuOpen = mnav && !mnav.hidden;
    if (y < 160 && !menuOpen) { hdr.classList.remove('is-pinned', 'is-shown'); }
    else if (y > 640) {
      if (!hdr.classList.contains('is-pinned')) hdr.classList.add('is-pinned');
      if (y < lastY - 4 || menuOpen) hdr.classList.add('is-shown');
      else if (y > lastY + 4) { hdr.classList.remove('is-shown'); closeDd(); }
    }
    lastY = y;
    if (fab) {
      var k = document.getElementById('kontakty');
      var nearEnd = k && k.getBoundingClientRect().top < window.innerHeight;
      fab.classList.toggle('is-on', y > window.innerHeight * 0.9 && !nearEnd && !menuOpen);
    }
  };
  var fab = $('[data-fab]');
  window.addEventListener('scroll', onScroll, { passive: true });

  var ddSets = [];
  var closeDd = function () { ddSets.forEach(function (f) { f(false); }); };
  $$('[data-dd]').forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var set = function (open) { btn.setAttribute('aria-expanded', String(open)); panel.hidden = !open; };
    ddSets.push(set);
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(panel.hidden); });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) set(false); });
    document.addEventListener('click', function (e) { if (!panel.hidden && !panel.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { set(false); btn.focus(); } });
  });

  var burger = $('[data-burger]');
  var mnav = $('#mnav');
  var setMenu = function () {};
  if (burger && mnav) {
    setMenu = function (open) {
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      mnav.hidden = !open;
      document.documentElement.style.overflow = open ? 'hidden' : '';
      if (window.abLenis) { if (open) window.abLenis.stop(); else window.abLenis.start(); }
    };
    burger.addEventListener('click', function () { setMenu(mnav.hidden); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) setMenu(false); });
  }
  window.abCloseMenus = function () { setMenu(false); closeDd(); };

  // ---------- калькулятор ----------
  var CUR = { KZT: '₸', USD: '$', CNY: '¥', EUR: '€', RUB: '₽' };
  var rates = { KZT: 1 };
  var rateDate = '';
  var ratesState = 'idle';
  var K = C.calc || { vat: 16, fee: 0 };
  Object.keys(K.fallback || {}).forEach(function (k) { if (K.fallback[k] > 0) rates[k] = K.fallback[k]; });

  function initCalc(form) {
    if (form._ab) return;
    form._ab = 1;
    var f = form.elements;
    var lastCur = 'KZT';
    form.addEventListener('submit', function (e) { e.preventDefault(); });

    function fillCurrencies() {
      var sel = f.cur;
      if (!sel) return;
      (K.currencies || ['KZT']).forEach(function (c) {
        if (!rates[c] || sel.querySelector('option[value="' + c + '"]')) return;
        var o = document.createElement('option');
        o.value = c; o.textContent = CUR[c] || c;
        sel.appendChild(o);
      });
    }

    function compute(emit) {
      var cur = f.cur ? f.cur.value : 'KZT';
      var k = rates[cur] || 1;
      var inv = parse(f.inv.value) * k;
      var del = parse(f.del.value) * k;
      var rate = Math.min(Math.max(parse(f.rate.value), 0), 100);
      var cv = inv + del;
      var duty = cv * rate / 100;
      var vat = (cv + duty) * (K.vat || 0) / 100;
      var fee = cv > 0 ? (K.fee || 0) : 0;
      var total = duty + vat + fee;
      var out = function (n, v) { var el = $('[data-out="' + n + '"]', form); if (el) el.textContent = v; };
      out('total', total > 0 ? '≈ ' + fmt(total) + ' ₸' : '—');
      out('duty', fmt(duty) + ' ₸');
      out('vat', fmt(vat) + ' ₸');
      out('fee', fmt(fee) + ' ₸');
      out('rate', String(rate).replace('.', ',') + '%');
      ['duty', 'vat', 'fee'].forEach(function (b) {
        var el = $('[data-bar="' + b + '"]', form);
        var val = b === 'duty' ? duty : b === 'vat' ? vat : fee;
        if (el) el.style.width = (total > 0 ? (val / total) * 100 : 0) + '%';
      });
      var lbl = $('[data-cur-label]', form);
      if (lbl) lbl.textContent = CUR[cur] || cur;
      var note = $('[data-rate-note]', form);
      if (note) note.textContent = cur !== 'KZT' ? 'Курс НБ РК' + (rateDate ? ' на ' + rateDate : '') + ': 1 ' + (CUR[cur] || cur) + ' = ' + String(Math.round(rates[cur] * 100) / 100).replace('.', ',') + ' ₸.' : '';

      var catName = f.cat.options[f.cat.selectedIndex].text;
      var c = CUR[cur] || cur;
      var text = 'Здравствуйте! Нужен точный расчёт растаможки.\nТовар: ' + catName +
        '\nСтоимость по инвойсу: ' + fmt(parse(f.inv.value)) + ' ' + c +
        '\nДоставка до границы: ' + fmt(parse(f.del.value)) + ' ' + c +
        (total > 0 ? '\nОриентир с сайта: ≈ ' + fmt(total) + ' ₸' : '');
      var btn = $('[data-calc-wa]', form);
      if (btn) btn.href = waHref(text);
      window.abCalcState = { category: catName, currency: cur, rate: rate, total: Math.round(total), value: Math.round(cv), text: text };
      if (emit) document.dispatchEvent(new CustomEvent('ab:calc', { detail: window.abCalcState }));
    }

    var money = function (input) {
      input.addEventListener('input', function () {
        var atEnd = input.selectionStart === input.value.length;
        var raw = input.value.replace(/[^\d]/g, '').slice(0, 13);
        if (atEnd) input.value = raw ? fmt(Number(raw)) : '';
        compute(true);
      });
      input.addEventListener('blur', function () { var n = parse(input.value); input.value = n ? fmt(n) : ''; });
    };
    money(f.inv);
    money(f.del);
    f.rate.addEventListener('input', function () { compute(true); });
    f.cat.addEventListener('change', function () {
      var o = f.cat.options[f.cat.selectedIndex];
      f.rate.value = o.getAttribute('data-rate');
      compute(true);
    });
    if (f.cur) f.cur.addEventListener('change', function () {
      // Пересчитываем введённые суммы в новую валюту, чтобы итог не прыгал
      var from = rates[lastCur] || 1;
      var to = rates[f.cur.value] || 1;
      [f.inv, f.del].forEach(function (i) { var n = parse(i.value); if (n) i.value = fmt(n * from / to); });
      lastCur = f.cur.value;
      compute(true);
    });
    form._fill = fillCurrencies;
    form._compute = compute;
    fillCurrencies();
    compute(false);
  }

  // Курсы Нацбанка подтягиваются с сервера один раз; если сервера нет — калькулятор работает в тенге
  function loadRates() {
    if (ratesState !== 'idle' || !C.rates) return;
    ratesState = 'loading';
    fetch(C.rates, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        ratesState = 'done';
        if (!d || !d.rates) return;
        Object.keys(d.rates).forEach(function (k) { if (d.rates[k] > 0) rates[k] = d.rates[k]; });
        rateDate = d.date || '';
        $$('[data-calc]').forEach(function (f) { if (f._fill) { f._fill(); f._compute(false); } });
      })
      .catch(function () { ratesState = 'done'; });
  }

  // ---------- «Опишите товар» → WhatsApp ----------
  function initDescribe(form) {
    if (form._ab) return;
    form._ab = 1;
    var ta = form.elements.what;
    var btn = $('[data-describe-wa]', form);
    var upd = function () { btn.href = waHref(btn.getAttribute('data-wa') + (ta.value.trim() || '')); };
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    ta.addEventListener('input', upd);
    upd();
  }

  // ---------- шаги «Как работаем» ----------
  function initProc(proc) {
    if (proc._ab) return;
    proc._ab = 1;
    var btns = $$('.proc-step', proc);
    var chat = $('[data-chat]', proc);
    var msgs = $$('.msg', chat);
    var timer = 0;
    var auto = !reduced;
    var cur = 1;
    var show = function (n, user) {
      cur = n;
      btns.forEach(function (b) {
        var on = +b.getAttribute('data-step') === n;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', String(on));
      });
      msgs.forEach(function (m) { m.hidden = +m.getAttribute('data-s') > n; });
      var typing = $('[data-chat-typing]', proc);
      if (typing && n > 1 && !reduced) { typing.textContent = 'печатает…'; clearTimeout(proc._ty); proc._ty = setTimeout(function () { typing.textContent = 'на связи'; }, 900); }
      proc.classList.toggle('is-auto', auto);
      if (user) { auto = false; clearTimeout(timer); track('process_step', { step: n }); }
    };
    var tick = function () {
      if (!auto) return;
      timer = setTimeout(function () {
        if (!auto || !document.contains(proc)) return;
        show(cur >= btns.length ? 1 : cur + 1);
        tick();
      }, cur >= btns.length ? 5200 : 2800);
    };
    btns.forEach(function (b) { b.addEventListener('click', function () { show(+b.getAttribute('data-step'), true); }); });
    show(1);
    if ('IntersectionObserver' in window && auto) {
      var io = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { io.disconnect(); tick(); }
      }, { threshold: 0.4 });
      io.observe(proc);
    }
  }

  // ---------- форма заявки ----------
  var cookie = function (n) { var m = document.cookie.match(new RegExp('(?:^|;\\s*)' + n + '=([^;]+)')); return m ? decodeURIComponent(m[1]) : ''; };
  var fmtPhone = function (v) {
    var d = v.replace(/\D/g, '');
    if (!d) return '';
    if (d[0] === '8') d = '7' + d.slice(1);
    if (d[0] !== '7') return '+' + d.slice(0, 15);
    d = d.slice(0, 11);
    var r = '+7';
    if (d.length > 1) r += ' (' + d.slice(1, 4);
    if (d.length >= 4) r += ')';
    if (d.length > 4) r += ' ' + d.slice(4, 7);
    if (d.length > 7) r += '-' + d.slice(7, 9);
    if (d.length > 9) r += '-' + d.slice(9, 11);
    return r;
  };

  function initLead(form) {
    if (form._ab) return;
    form._ab = 1;
    var f = form.elements;
    var err = $('[data-lead-err]', form);
    var ok = $('[data-lead-ok]', form);
    var drop = $('.drop', form);
    var started = false;
    var t0 = Date.now();
    var MAX = 10 * 1024 * 1024;

    var begin = function () { if (!started) { started = true; track('form_start', { form: 'contact' }); } };
    form.addEventListener('focusin', begin);
    f.phone.addEventListener('input', function () {
      var atEnd = f.phone.selectionStart === f.phone.value.length;
      if (atEnd) f.phone.value = fmtPhone(f.phone.value);
      f.phone.classList.remove('is-bad');
    });
    f.name.addEventListener('input', function () { f.name.classList.remove('is-bad'); });
    f.invoice.addEventListener('change', function () {
      var file = f.invoice.files && f.invoice.files[0];
      var label = $('[data-file-name]', form);
      if (file && file.size > MAX) {
        f.invoice.value = '';
        file = null;
        showErr('Файл больше 10 МБ. Пришлите его в WhatsApp после отправки заявки.');
      }
      drop.classList.toggle('has-file', !!file);
      label.textContent = file ? file.name : 'Прикрепить инвойс';
    });

    function showErr(html) { err.innerHTML = html; err.hidden = false; }
    function fallbackText() {
      return 'Здравствуйте! Меня зовут ' + (f.name.value.trim() || '…') + '. ' + (f.message.value.trim() ? 'Груз: ' + f.message.value.trim() + '. ' : '') + 'Нужен расчёт растаможки.';
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      var name = f.name.value.trim();
      var phoneDigits = f.phone.value.replace(/\D/g, '');
      var bad = [];
      if (name.length < 2) { f.name.classList.add('is-bad'); bad.push('name'); }
      if (phoneDigits.length < 10) { f.phone.classList.add('is-bad'); bad.push('phone'); }
      if (bad.length) {
        showErr(bad.indexOf('phone') > -1 ? 'Проверьте номер: нужен телефон или WhatsApp, по которому брокер сможет связаться.' : 'Напишите, как к вам обращаться.');
        track('form_error', { reason: bad.join(',') });
        (bad[0] === 'name' ? f.name : f.phone).focus();
        return;
      }
      var fd = new FormData(form);
      var all = window.abAttrAll ? window.abAttrAll() : {};
      fd.append('page', location.pathname);
      fd.append('page_title', document.title.slice(0, 120));
      fd.append('headline', document.documentElement.getAttribute('data-hl') || '');
      if (window.abCalcState) fd.append('calc', window.abCalcState.text.replace(/^Здравствуйте! Нужен точный расчёт растаможки\.\n/, ''));
      fd.append('attr', JSON.stringify(all));
      fd.append('ga_cid', (cookie('_ga').match(/\d+\.\d+$/) || [''])[0]);
      fd.append('ym_uid', cookie('_ym_uid'));
      fd.append('elapsed', String(Math.round((Date.now() - t0) / 1000)));

      var btn = form.querySelector('button[type="submit"]');
      btn.disabled = true;
      var label = btn.querySelector('span');
      var was = label.textContent;
      label.textContent = 'Отправляем…';
      var hasFile = !!(f.invoice.files && f.invoice.files[0]);

      fetch(form.getAttribute('action'), { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (d) { return { status: r.status, d: d }; }); })
        .then(function (res) {
          if (!res.d || !res.d.ok) throw new Error(String(res.status));
          track('generate_lead', { form: 'contact', has_file: hasFile, page: location.pathname, _phone: '+' + (phoneDigits[0] === '8' ? '7' + phoneDigits.slice(1) : phoneDigits) });
          ok.hidden = false;
          form.reset();
          drop.classList.remove('has-file');
          $('[data-file-name]', form).textContent = 'Прикрепить инвойс';
        })
        .catch(function (x) {
          track('form_error', { reason: 'send_' + (x && x.message || 'network') });
          var link = waHref(fallbackText());
          showErr('Не получилось отправить заявку. ' + (C.wa ? '<a href="' + link + '" target="_blank" rel="noopener" data-wa="">Напишите в WhatsApp</a> — так даже быстрее.' : 'Позвоните нам или попробуйте ещё раз.'));
        })
        .then(function () { btn.disabled = false; label.textContent = was; });
    });
  }


  // ---------- ситуации: вкладки ----------
  function initSit(box) {
    if (box._ab) return;
    box._ab = 1;
    var tabs = $$('[data-sit-tab]', box);
    var panels = $$('.sit-panel', box);
    var n = $('[data-sit-n]', box.closest('section') || document);
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x, j) { x.classList.toggle('is-on', j === i); x.setAttribute('aria-selected', String(j === i)); });
        panels.forEach(function (p, j) {
          p.hidden = j !== i;
          if (j === i) $$('[data-split]', p).forEach(function (e) { e.classList.toggle('is-in', false); void e.offsetWidth; e.classList.toggle('is-in', true); });
        });
        if (n) n.textContent = String(i + 1);
      });
    });
  }

  // ---------- видео на фоне: только на широком экране, без «экономии трафика» и «уменьшить движение» ----------
  function initVideo(root) {
    var conn = navigator.connection || {};
    if (reduced || conn.saveData || window.innerWidth < 768) return;
    $$('video[data-src]', root).forEach(function (v) {
      if (v._ab) return;
      v._ab = 1;
      var go = function () {
        var src = v.getAttribute('data-src');
        // MP4 (H.264) — основной; где он не играет (сборки Chromium без кодека), берём WebM с тем же именем
        if (v.canPlayType && !v.canPlayType('video/mp4; codecs="avc1.42E01E"') && v.canPlayType('video/webm; codecs="vp9"')) src = src.replace(/\.mp4$/, '.webm');
        v.src = src;
        v.playbackRate = 0.85;
        v.addEventListener('playing', function () { v.classList.add('is-on'); }, { once: true });
        var pr = v.play && v.play();
        if (pr && pr.catch) pr.catch(function () {});
      };
      if (!('IntersectionObserver' in window)) return go();
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { io.disconnect(); go(); } }, { rootMargin: '200px' });
      io.observe(v);
    });
  }

  // ---------- запуск страницы ----------
  // root — <main> текущей страницы. Повторный вызов на тех же элементах ничего не ломает (флаг _ab).
  window.abInit = function (root) {
    root = root || document;
    // заголовок под объявление: при первой загрузке его ставит скрипт в разметке, после перехода — здесь
    var hero = $('.hero[data-cta]', root);
    if (hero && window.abHL && $('[data-hl="h1"]', hero)) window.abHL(hero);
    paintWa(root);
    paintStatus();
    $$('[data-calc]', root).forEach(initCalc);
    if ($('[data-calc]', root)) loadRates();
    $$('[data-describe]', root).forEach(initDescribe);
    $$('[data-proc]', root).forEach(initProc);
    $$('[data-lead]', root).forEach(initLead);
    $$('[data-sit]', root).forEach(initSit);
    if (document.readyState === 'complete') initVideo(root);
    else window.addEventListener('load', function () { initVideo(root); }, { once: true });
  };

  // Кнопка «Рассчитать платежи»: подсветить калькулятор (делегирование — работает и после переходов)
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href="#raschet"], a[href="/#raschet"]');
    if (!a || reduced) return;
    var card = $('#raschet .calc');
    if (!card) return;
    setTimeout(function () { card.classList.remove('is-flash'); void card.offsetWidth; card.classList.add('is-flash'); }, 500);
  });

  paintWa(document);
  // логотип в подвале — ровно по ширине сетки, при любом экране
  function fitWm() {
    $$('[data-fit]').forEach(function (box) {
      var w = box.firstElementChild;
      if (!w) return;
      w.style.fontSize = '100px';
      var k = box.clientWidth / w.getBoundingClientRect().width;
      w.style.fontSize = Math.floor(100 * k * 0.995 * 10) / 10 + 'px';
    });
  }
  fitWm();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWm);
  var fitT = 0;
  window.addEventListener('resize', function () { clearTimeout(fitT); fitT = setTimeout(fitWm, 120); });
  window.abInit($('main') || document);
  onScroll();
})();
