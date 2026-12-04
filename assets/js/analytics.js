// Аналитика AcBroker: GA4, Google Ads, Яндекс Метрика и Mixpanel.
// Та же схема, что на Финлабе: одно событие уходит во все подключённые системы.
// Контакты клиентов сюда не попадают — только действия на странице. Номер телефона уходит
// в Google Ads только если включены расширенные конверсии (analytics.gadsEnhanced).
(function () {
  var cfg = {};
  try { cfg = JSON.parse(document.getElementById('ab-analytics').textContent) || {}; } catch (e) {}

  // ---------- согласие ----------
  // Если consentRequired = false (по умолчанию), счётчики запускаются сразу.
  // Если true — после «Разрешить» в плашке; до выбора события копятся в очереди страницы.
  var CONSENT = 'ab_consent';
  var readConsent = function () {
    var m = document.cookie.match(/(?:^|;\s*)ab_consent=(all|necessary)/);
    return m ? m[1] : '';
  };
  var consent = cfg.consentRequired ? readConsent() : 'all';
  var pending = [];
  var started = false;
  var mpReady = false;
  var mpQueue = [];
  var gtagOn = false;

  var loadScript = function (src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
    return s;
  };

  var start = function () {
    if (started) return;
    started = true;

    // GA4 и Google Ads работают через один gtag.js
    if (cfg.ga4 || cfg.gads) {
      loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(cfg.ga4 || cfg.gads));
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (cfg.ga4) { window['ga-disable-' + cfg.ga4] = false; window.gtag('config', cfg.ga4); }
      if (cfg.gads) window.gtag('config', cfg.gads, cfg.gadsEnhanced ? { allow_enhanced_conversions: true } : {});
      gtagOn = true;
    }

    // Яндекс Метрика: официальный код счётчика
    if (cfg.ym) {
      (function (m, e, t, r, i) {
        m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
        m[i].l = 1 * new Date();
        var k = e.createElement(t), a = e.getElementsByTagName(t)[0];
        k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
      })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
      window.ym(Number(cfg.ym), 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: cfg.ymWebvisor !== false });
    }

    // Mixpanel: библиотека запускается поверх заглушки из официального сниппета
    if (cfg.mixpanel) {
      var stub = [];
      stub._i = [];
      stub.__SV = 1.2;
      stub._i.push([cfg.mixpanel, { api_host: cfg.mixpanelHost || undefined, track_pageview: true, persistence: 'localStorage' }, 'mixpanel']);
      window.mixpanel = stub;
      var mp = loadScript('https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js');
      mp.onload = function () {
        if (!window.mixpanel || window.mixpanel === stub || typeof window.mixpanel.track !== 'function') return;
        mpReady = true;
        var a = attr();
        if (a.source) window.mixpanel.register({ traffic_source: a.source, utm_campaign: a.utm_campaign || undefined });
        mpQueue.splice(0).forEach(function (ev) { window.mixpanel.track(ev[0], ev[1]); });
      };
    }
    pending.splice(0).forEach(function (ev) { send(ev[0], ev[1], ev[2]); });
  };

  var stop = function () {
    pending.length = 0;
    if (!started) return;
    if (cfg.ga4) window['ga-disable-' + cfg.ga4] = true;
    if (mpReady && window.mixpanel.opt_out_tracking) window.mixpanel.opt_out_tracking();
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl|_ym|mp_)/.test(name)) return;
      ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; Path=/' + d;
      });
    });
    try { Object.keys(localStorage).forEach(function (k) { if (/^(mp_|_ym)/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
  };

  // Какие события считаются конверсиями в Google Ads (метки задаются в analytics.gadsLabels)
  var ADS = { generate_lead: 'lead', whatsapp_click: 'whatsapp', phone_click: 'phone' };

  // phone передаётся отдельно и уходит только в Google Ads при включённых расширенных конверсиях
  var send = function (name, props, phone) {
    if (gtagOn && cfg.ga4) window.gtag('event', name, props);
    if (gtagOn && cfg.gads && ADS[name] && cfg.gadsLabels && cfg.gadsLabels[ADS[name]]) {
      if (cfg.gadsEnhanced && phone) window.gtag('set', 'user_data', { phone_number: phone });
      window.gtag('event', 'conversion', { send_to: cfg.gads + '/' + cfg.gadsLabels[ADS[name]] });
    }
    if (cfg.ym && window.ym) window.ym(Number(cfg.ym), 'reachGoal', name, props);
    if (cfg.mixpanel) { if (mpReady) window.mixpanel.track(name, props); else mpQueue.push([name, props]); }
  };

  var clean = function (props) {
    var out = {};
    Object.keys(props || {}).forEach(function (k) {
      if (k.charAt(0) !== '_' && props[k] !== undefined && props[k] !== '') out[k] = props[k];
    });
    return out;
  };

  window.abTrack = function (name, props) {
    props = props || {};
    var hl = document.documentElement.getAttribute('data-hl');
    if (hl && !props.headline) props.headline = hl;
    var a = attr();
    if (a.source && !props.traffic_source) props.traffic_source = a.source;
    if (cfg.debug && window.console) console.info('[analytics]', name, clean(props), consent || 'ждём согласия');
    var full = clean(props);
    if (consent === 'all') send(name, full, props._phone);
    else if (!consent && pending.length < 100) pending.push([name, full, props._phone]);
  };

  // ---------- плашка cookie (только если consentRequired) ----------
  var bar = document.getElementById('cookies');
  var showBar = function () {
    if (!bar) return;
    bar.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add('is-on'); }); });
  };
  var hideBar = function () {
    if (!bar) return;
    bar.classList.remove('is-on');
    setTimeout(function () { if (!bar.classList.contains('is-on')) bar.hidden = true; }, 320);
  };
  var choose = function (value) {
    consent = value;
    document.cookie = CONSENT + '=' + value + '; Max-Age=' + (395 * 86400) + '; Path=/; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    if (value === 'all') start(); else stop();
    hideBar();
  };
  if (bar) {
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-consent]');
      if (b) choose(b.getAttribute('data-consent'));
    });
  }
  if (consent === 'all') start();
  if (bar && cfg.consentRequired && !consent) showBar();

  // ---------- откуда пришёл человек ----------
  // Последний рекламный переход хранится 90 дней и уходит вместе с заявкой:
  // так в Telegram видно «Google Ads / кампания / ключ», а gclid и yclid пригодятся для офлайн-конверсий.
  var KEY = 'ab_attr';
  var TTL = 90 * 86400000;
  var store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { store = {}; }
  if (store.exp && store.exp < Date.now()) store = {};

  var detect = function (p, ref) {
    var src = (p.utm_source || '').toLowerCase();
    if (p.gclid || p.gbraid || p.wbraid || /google/.test(src)) return 'google_ads';
    if (p.yclid || /yandex|^ya$|direct/.test(src)) return 'yandex_direct';
    if (src) return src;
    if (!ref) return 'direct';
    if (/google\./.test(ref)) return 'google_organic';
    if (/yandex\.|ya\.ru/.test(ref)) return 'yandex_organic';
    if (/2gis\./.test(ref)) return '2gis';
    if (/instagram\.|facebook\.|t\.co|vk\.com|tiktok/.test(ref)) return 'social';
    return 'referral';
  };

  try {
    var q = new URLSearchParams(location.search);
    var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'yclid'];
    var touch = {};
    var any = false;
    keys.forEach(function (k) { var v = q.get(k); if (v) { touch[k] = v.slice(0, 200); any = true; } });
    var ref = document.referrer && document.referrer.indexOf(location.host) === -1 ? document.referrer : '';
    if (any || (ref && !store.last)) {
      touch.source = detect(touch, ref);
      touch.landing = location.href.split('#')[0].slice(0, 500);
      touch.referrer = ref.slice(0, 300);
      touch.ts = new Date().toISOString();
      if (!store.first) store.first = touch;
      store.last = touch;
      store.exp = Date.now() + TTL;
      localStorage.setItem(KEY, JSON.stringify(store));
    } else if (!store.last) {
      store.last = { source: 'direct', landing: location.href.split('#')[0].slice(0, 500), ts: new Date().toISOString() };
      store.first = store.first || store.last;
      store.exp = Date.now() + TTL;
      localStorage.setItem(KEY, JSON.stringify(store));
    }
  } catch (e) {}

  function attr() { return store.last || {}; }
  window.abAttr = attr;
  window.abAttrAll = function () { return { first: store.first || {}, last: store.last || {} }; };

  // ---------- клики ----------
  var place = function (el) {
    var l = el.closest('[data-loc]');
    if (l) return l.getAttribute('data-loc');
    if (el.closest('.hdr')) return 'header';
    if (el.closest('.mbar')) return 'mobile_bar';
    if (el.closest('footer')) return 'footer';
    var sec = el.closest('section[id]');
    return sec ? sec.id : 'page';
  };

  document.addEventListener('click', function (e) {
    var el = e.target.closest('a, button, summary');
    if (!el) return;
    var where = place(el);
    var href = el.getAttribute('href') || '';
    if (el.hasAttribute('data-wa') || /wa\.me|whatsapp/i.test(href)) {
      var props = { location: where };
      if (el.getAttribute('data-situation')) props.situation = el.getAttribute('data-situation');
      if (el.getAttribute('data-package')) props.package = el.getAttribute('data-package');
      if (el.hasAttribute('data-calc-wa') && window.abCalcState) { props.calc_total_kzt = window.abCalcState.total; props.calc_category = window.abCalcState.category; }
      window.abTrack('whatsapp_click', props);
      if (props.situation) window.abTrack('situation_click', { situation: props.situation });
    } else if (/^tel:/.test(href)) {
      window.abTrack('phone_click', { location: where });
    } else if (/t\.me\//.test(href)) {
      window.abTrack('telegram_click', { location: where });
    } else if (/^mailto:/.test(href)) {
      window.abTrack('email_click', { location: where });
    } else if (el.hasAttribute('data-track')) {
      var t = el.getAttribute('data-track');
      if (/^map_/.test(t)) window.abTrack('map_click', { service: t.slice(4) });
      else window.abTrack('cta_click', { label: t, location: where });
    } else if (el.matches('.qa summary')) {
      if (!el.parentNode.open) window.abTrack('faq_open', { question: el.textContent.trim().slice(0, 90) });
    } else if (el.hasAttribute('data-burger')) {
      window.abTrack('menu_toggle', {});
    }
  }, true);

  // Калькулятор: одно событие после того, как человек перестал вводить
  var calcTimer = 0;
  document.addEventListener('ab:calc', function (e) {
    clearTimeout(calcTimer);
    var d = e.detail || {};
    calcTimer = setTimeout(function () {
      window.abTrack('calc_change', { category: d.category, currency: d.currency, rate: d.rate, total_kzt: d.total, value_kzt: d.value });
    }, 1500);
  });

  // Какие блоки досмотрели. abPage() вызывается при загрузке и после каждого перехода Barba (assets/js/motion.js)
  var SECTIONS = ['uslugi', 'situacii', 'ceny', 'cifry', 'geografiya', 'kak-rabotaem', 'riski', 'o-kompanii', 'otzyvy', 'gde-my', 'voprosy', 'kontakty'];
  var io = null;
  var seen = {};
  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var id = en.target.id;
        if (en.isIntersecting && !seen[id]) { seen[id] = 1; window.abTrack('section_view', { section: id }); io.unobserve(en.target); }
      });
    }, { threshold: 0.35 });
  }
  var observeSections = function () {
    if (!io) return;
    io.disconnect();
    seen = {};
    SECTIONS.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) io.observe(el);
    });
  };

  // Просмотр страницы после перехода без перезагрузки: GA4 page_view, Метрика hit, Mixpanel pageview.
  // Первый просмотр счётчики отправляют сами при запуске.
  var lastUrl = location.href;
  window.abPage = function (nav) {
    observeSections();
    if (!nav || location.href === lastUrl) return;
    var ref = lastUrl;
    lastUrl = location.href;
    if (cfg.debug && window.console) console.info('[analytics] page_view', location.pathname);
    if (consent !== 'all') return;
    if (gtagOn && cfg.ga4) window.gtag('event', 'page_view', { page_location: location.href, page_path: location.pathname, page_title: document.title, page_referrer: ref });
    if (cfg.ym && window.ym) window.ym(Number(cfg.ym), 'hit', location.href, { title: document.title, referer: ref });
    if (cfg.mixpanel) {
      if (mpReady && window.mixpanel.track_pageview) window.mixpanel.track_pageview();
      else if (!mpReady) mpQueue.push(['$mp_web_page_view', { current_url_path: location.pathname, current_page_title: document.title }]);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { observeSections(); });
  else observeSections();
})();
