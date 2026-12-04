// Движение как у референса (docs/DESIGN.md, раздел 7):
//   Splitting.js — буквы заголовков и строки абзацев выезжают из-под маски;
//   IntersectionObserver + CSS-transitions — появление блоков, кривая cubic-bezier(.25,.74,.22,.99) 1.6s;
//   свой параллакс на requestAnimationFrame + lerp; Lenis — плавный скролл колесом;
//   Barba.js — переходы между страницами без перезагрузки.
// При prefers-reduced-motion ничего из этого не включается. Без JS контент виден (скрытие только под html.anim).
(function () {
  'use strict';
  var html = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var anim = !reduced && html.classList.contains('anim');
  window.abMotion = true;

  // ---------- разбивка текста ----------
  function split(root) {
    if (!anim || !window.Splitting) return;
    $$('[data-split]', root).forEach(function (el) {
      if (el.classList.contains('splitting')) return;
      var mode = el.getAttribute('data-split');
      var text = el.textContent.replace(/\s+/g, ' ').trim();
      if (!text) return;
      // ссылки и заглушки внутри абзаца не режем, чтобы не сломать разметку
      if (mode === 'lines' && el.querySelector('a, .ph, br')) { el.removeAttribute('data-split'); el.setAttribute('data-reveal', 'fade'); return; }
      if (mode === 'chars' && el.querySelector('a, .ph')) { el.removeAttribute('data-split'); el.setAttribute('data-reveal', ''); return; }
      var raw = el.textContent.trim().match(/\s+/g) || [];
      window.Splitting({ target: el, by: mode === 'lines' ? 'lines' : 'chars' });
      // где в тексте неразрывный пробел («в Алматы»), после разбивки он тоже должен остаться неразрывным
      var ws = $$('.whitespace', el);
      if (ws.length === raw.length) ws.forEach(function (w, i) {
        if (raw[i].indexOf('\u00a0') < 0) return;
        var prev = w.previousElementSibling, next = w.nextElementSibling;
        if (!prev || !next) return;
        w.textContent = '\u00a0';
        var box = prev.classList.contains('nw') ? prev : null;
        if (!box) { box = document.createElement('span'); box.className = 'nw'; el.insertBefore(box, prev); box.appendChild(prev); }
        box.appendChild(w); box.appendChild(next);
      });
      if (mode === 'chars') {
        // скринридер читает заголовок целиком
        el.setAttribute('aria-label', text);
        $$('.word', el).forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
      }
    });
  }

  // ---------- появление при прокрутке ----------
  var io = null;
  // показать блок; у разрезанного текста после анимации убрать маску, чтобы буквы не обрезались
  function done(e) {
    e.classList.add('is-in');
    if (e.hasAttribute('data-split')) setTimeout(function () { e.classList.add('is-done'); }, 2800);
  }
  function reveal(root) {
    $$('[data-stagger]', root).forEach(function (g) {
      Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty('--i', Math.min(i, 8)); });
    });
    var els = $$('[data-reveal], [data-stagger], [data-split], .hero-frame, .geo-mapwrap', root);
    if (!anim || !('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('is-in'); }); return; }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { done(en.target); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
    }
    els.forEach(function (e) { io.observe(e); });
    // первый экран показываем сразу
    $$('.hero [data-split], .hero [data-reveal], .hero [data-stagger], .hero-frame', root).forEach(function (e) {
      requestAnimationFrame(function () { done(e); });
    });
  }

  // ---------- параллакс: rAF + lerp ----------
  var px = [];
  function collectParallax(root) {
    px = $$('[data-parallax]', root || document).map(function (el) {
      return { el: el, k: parseFloat(el.getAttribute('data-parallax')) || 0, cur: 0 };
    });
  }
  var pxOn = false;
  function loopParallax() {
    // крутится, только пока есть что двигать: без холостой нагрузки на каждый кадр
    if (!px.length) { pxOn = false; return; }
    pxOn = true;
    var vh = window.innerHeight;
    for (var i = 0; i < px.length; i++) {
      var p = px[i];
      var r = p.el.parentNode.getBoundingClientRect();
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) continue;
      var target = (r.top + r.height / 2 - vh / 2) * -p.k;
      p.cur += (target - p.cur) * 0.1;
      if (Math.abs(target - p.cur) < 0.05) p.cur = target;
      p.el.style.transform = 'translate3d(0,' + p.cur.toFixed(2) + 'px,0)';
    }
    requestAnimationFrame(loopParallax);
  }

  // ---------- плавный скролл ----------
  var lenis = null;
  if (anim && window.Lenis) {
    // мягкая инерция колеса (lerp), без рывков в конце
    lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    window.abLenis = lenis;
    var raf = function (t) { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  var headerOffset = function () { return window.innerWidth < 1024 ? 72 : 96; };
  function scrollToHash(hash, instant) {
    var id = decodeURIComponent((hash || '').replace(/^#/, ''));
    var el = id && document.getElementById(id);
    if (!el) return false;
    if (lenis && !instant) {
      // к якорю — одним плавным движением фиксированной длины, колесо на это время не мешает
      var dist = Math.abs(el.getBoundingClientRect().top);
      lenis.scrollTo(el, { offset: -headerOffset() + (id === 'raschet' ? 0 : 1), duration: Math.min(2.2, 1.1 + dist / 6000), easing: function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, lock: true });
    }
    else { var y = el.getBoundingClientRect().top + window.scrollY - headerOffset(); window.scrollTo(0, Math.max(0, y)); }
    return true;
  }
  // Якоря на этой же странице (в том числе «/#ceny», когда мы уже на главной) — плавно, без перехода
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest('a[href*="#"]');
    if (!a || a.target === '_blank') return;
    var url;
    try { url = new URL(a.getAttribute('href'), location.href); } catch (x) { return; }
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    if (!document.getElementById(decodeURIComponent(url.hash.slice(1)))) return;
    e.preventDefault();
    if (window.abCloseMenus) window.abCloseMenus();
    scrollToHash(url.hash);
    if (history.replaceState) history.replaceState(history.state, '', url.hash);
  });

  // ---------- 3D-глобус (Three.js): грузится, только когда блок рядом с экраном ----------
  function globes(root) {
    $$('[data-globe]', root).forEach(function (el) {
      if (el._ab) return;
      el._ab = 1;
      var gl = false;
      try { var c = document.createElement('canvas'); gl = !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) {}
      if (!gl || !('IntersectionObserver' in window)) { el.classList.add('is-static'); return; }
      var io2 = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return;
        io2.disconnect();
        var abs = function (u) { return new URL(el.getAttribute(u), location.href).href; };
        Promise.all([import(abs('data-src')), import(abs('data-mod'))])
          .then(function (m) { return m[1].initGlobe(el, m[0], abs('data-dots')); })
          .catch(function () { el.classList.add('is-static'); });
      }, { rootMargin: '400px' });
      io2.observe(el);
    });
  }

  // ---------- запуск страницы ----------
  function initPage(container, nav) {
    if (window.abInit && nav) window.abInit(container);
    split(container);
    reveal(container);
    globes(container);
    collectParallax(document);
    if (anim && px.length && !pxOn) requestAnimationFrame(loopParallax);
    if (window.abPage) window.abPage(nav);
  }

  // ---------- Barba: переходы между страницами ----------
  // В <head> меняются заголовок, описание, canonical, OG, JSON-LD и данные для заголовка под объявление.
  var HEAD_SEL = 'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"], meta[name^="twitter:"], script[type="application/ld+json"], script#ab-headlines';
  function syncHead(nextHtml) {
    var doc = new DOMParser().parseFromString(nextHtml, 'text/html');
    $$(HEAD_SEL, document.head).forEach(function (n) { n.parentNode.removeChild(n); });
    var anchor = $('link[rel="stylesheet"]', document.head);
    $$(HEAD_SEL, doc.head).forEach(function (n) {
      var c = document.importNode(n, true);
      if (c.tagName === 'SCRIPT') { var s = document.createElement('script'); s.type = c.type; if (c.id) s.id = c.id; s.textContent = c.textContent; c = s; }
      if (c.tagName === 'TITLE' || c.tagName === 'META' || c.tagName === 'LINK') document.head.insertBefore(c, anchor);
      else document.head.appendChild(c);
    });
    document.title = (doc.querySelector('title') || {}).textContent || document.title;
  }

  var pt = $('.pt');
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  if (anim && window.barba && window.Promise && 'pushState' in history) {
    try {
      window.barba.init({
        debug: false,
        timeout: 8000,
        // не перехватываем: внешние, файлы, WhatsApp/телефон/почта, якоря на этой же странице, черновик-админку
        prevent: function (o) {
          var el = o.el;
          var href = el.getAttribute('href') || '';
          if (/^(tel:|mailto:)/.test(href) || el.origin !== location.origin) return true;
          if (el.origin === location.origin && el.pathname === location.pathname && el.hash) return true;
          if (/\.(pdf|xml|txt|jpg|png|svg|webp)$/i.test(el.pathname)) return true;
          return false;
        },
        transitions: [{
          name: 'curtain',
          leave: function () {
            if (window.abCloseMenus) window.abCloseMenus();
            if (lenis) lenis.stop();
            pt.classList.remove('is-out');
            pt.classList.add('is-in');
            return wait(800);
          },
          enter: function (data) {
            var next = data.next.container;
            document.body.className = next.getAttribute('data-body-class') || '';
            syncHead(data.next.html);
            var hash = location.hash;
            window.scrollTo(0, 0);
            if (lenis) { lenis.scrollTo(0, { immediate: true }); lenis.start(); }
            initPage(next, true);
            if (hash) setTimeout(function () { scrollToHash(hash, true); }, 50);
            var hdr = $('[data-hdr]');
            if (hdr && !hash) hdr.classList.remove('is-pinned', 'is-shown');
            pt.classList.remove('is-in');
            pt.classList.add('is-out');
            return wait(900).then(function () { pt.classList.remove('is-out'); });
          },
        }],
      });
    } catch (e) { if (window.console) console.warn('barba', e); }
  }

  initPage($('main') || document, false);
  // если пришли по ссылке с якорем — после разбивки текста высоты могли измениться
  if (location.hash) setTimeout(function () { scrollToHash(location.hash, true); }, 60);
})();
