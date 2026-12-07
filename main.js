/* A.M.G Pest Management — one script for every page. No dependencies. */
(function () {
  'use strict';

  /* Single source of truth for the Google review count (live 6 Dec 2026). */
  var REVIEW_COUNT = 884;

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var coarsePointer = window.matchMedia('(hover: none), (pointer: coarse)');
  var motionOK = !reduceMotion.matches;

  /* ---------- Review count ---------- */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-review-count]'), function (el) {
    el.textContent = String(REVIEW_COUNT);
  });

  /* ---------- SMS links: body separator for iOS vs everything else ---------- */
  (function () {
    var ua = navigator.userAgent || '';
    var isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var sep = isIOS ? '&' : '?';
    Array.prototype.forEach.call(doc.querySelectorAll('a[data-sms]'), function (a) {
      var href = a.getAttribute('href');
      var m = href.match(/^sms:([^?&]+)[?&]+body=(.*)$/);
      if (m) a.setAttribute('href', 'sms:' + m[1] + sep + 'body=' + m[2]);
    });
  })();

  /* ---------- Sticky header border after scroll ---------- */
  (function () {
    var header = doc.querySelector('[data-header]');
    if (!header) return;
    var ticking = false;
    function update() {
      header.classList.toggle('is-scrolled', window.scrollY > 4);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
    }, { passive: true });
    update();
  })();

  /* ---------- Mobile nav toggle ---------- */
  (function () {
    var toggle = doc.querySelector('[data-nav-toggle]');
    var list = doc.querySelector('[data-nav-list]');
    if (!toggle || !list) return;

    var label = toggle.querySelector('.nav-toggle__text');
    var header = toggle.closest('.site-header');

    function isOpen() { return toggle.getAttribute('aria-expanded') === 'true'; }
    function open() {
      toggle.setAttribute('aria-expanded', 'true');
      list.classList.add('is-open');
      root.classList.add('menu-open');
      if (label) label.textContent = 'Close';
    }
    function close(returnFocus) {
      if (!isOpen()) return;
      toggle.setAttribute('aria-expanded', 'false');
      list.classList.remove('is-open');
      root.classList.remove('menu-open');
      if (label) label.textContent = 'Menu';
      if (returnFocus) toggle.focus();
    }

    // Keep Tab inside the full-screen menu while it's open.
    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !isOpen()) return;
      var items = Array.prototype.filter.call(
        header.querySelectorAll('a[href], button'),
        function (el) { return el.offsetParent !== null || el === toggle; });
      if (!items.length) return;
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    // Choosing a link on this page (or any link) closes the menu.
    list.addEventListener('click', function (e) { if (e.target.closest('a')) close(false); });

    toggle.addEventListener('click', function () {
      if (isOpen()) { close(false); } else { open(); }
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen()) close(true);
    });
    doc.addEventListener('click', function (e) {
      if (isOpen() && !list.contains(e.target) && !toggle.contains(e.target)) close(true);
    });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function (mq) {
      if (mq.matches) close(false);
    });
  })();

  /* ---------- Smooth scroll for on-page anchors (off under reduced motion) ---------- */
  doc.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href').slice(1);
    var target = id && doc.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (history.pushState) history.pushState(null, '', '#' + id);
  });

  /* ---------- Scroll reveal (skipped entirely under reduced motion) ---------- */
  if (motionOK && 'IntersectionObserver' in window) {
    // Grids reveal card by card instead of all at once.
    Array.prototype.forEach.call(doc.querySelectorAll(
      '.pest-grid, .signs__list, .licence-list, .prevent__list'), function (grid) {
      grid.classList.remove('reveal');
      Array.prototype.forEach.call(grid.children, function (child) { child.classList.add('reveal'); });
    });
    // Each reveal waits a beat behind the sibling before it (staggered entrance).
    Array.prototype.forEach.call(doc.querySelectorAll('.reveal'), function (el) {
      var i = 0, prev = el.previousElementSibling;
      while (prev) { if (prev.classList.contains('reveal')) i++; prev = prev.previousElementSibling; }
      el.style.setProperty('--i', String(Math.min(i, 6)));
    });
    root.classList.add('motion-ok');
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealIO.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    Array.prototype.forEach.call(doc.querySelectorAll('.reveal'), function (el) { revealIO.observe(el); });
  }

  /* ---------- Hero headline: split into words for the staggered entrance ---------- */
  (function () {
    var h1 = doc.querySelector('.hero h1');
    if (!h1 || !motionOK) return;
    var i = 0;
    function wrap(node) {
      var span = doc.createElement('span');
      span.className = 'word';
      span.style.setProperty('--i', String(i++));
      return span;
    }
    Array.prototype.slice.call(h1.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        var frag = doc.createDocumentFragment();
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(doc.createTextNode(part)); return; }
          var w = wrap(); w.textContent = part; frag.appendChild(w);
        });
        h1.replaceChild(frag, node);
      } else if (node.nodeType === 1) {
        var w = wrap(); h1.replaceChild(w, node); w.appendChild(node);
      }
    });
    h1.classList.add('is-split');
  })();

  /* ---------- Count-up for the review count and the 5.0 rating ---------- */
  (function () {
    if (!motionOK || !('IntersectionObserver' in window)) return;
    var targets = doc.querySelectorAll('.hero [data-review-count], .stat [data-review-count], .stat__big');
    if (!targets.length) return;
    function run(el) {
      var end = parseFloat(el.textContent);
      var decimals = (el.textContent.split('.')[1] || '').length;
      var start = performance.now(), dur = 1600;
      function tick(now) {
        var t = Math.min(1, (now - start) / dur);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (end * eased).toFixed(decimals);
        if (t < 1) window.requestAnimationFrame(tick);
      }
      window.requestAnimationFrame(tick);
    }
    var countIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { run(entry.target); countIO.unobserve(entry.target); }
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(targets, function (el) { countIO.observe(el); });
  })();

  /* ---------- Crosshair lock-on: labels + touch support ---------- */
  (function () {
    var cards = doc.querySelectorAll('.pest-card[data-pest]');
    if (!cards.length) return;

    Array.prototype.forEach.call(cards, function (card) {
      var label = card.querySelector('.lock-label');
      if (label) {
        label.textContent = 'Locked on: ' + card.getAttribute('data-pest') +
          ' — covered in ' + card.getAttribute('data-service') + '.';
      }
      // A tap shows the lock-on immediately, before the link navigates.
      card.addEventListener('touchstart', function () { setLocked(card); }, { passive: true });
    });

    function setLocked(card) {
      Array.prototype.forEach.call(cards, function (c) { c.classList.toggle('is-locked', c === card); });
    }

    // On touch screens there's no hover, so the card crossing the middle of
    // the screen locks on as you scroll.
    if (coarsePointer.matches && 'IntersectionObserver' in window) {
      var lockIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { setLocked(entry.target); }
          else { entry.target.classList.remove('is-locked'); }
        });
      }, { rootMargin: '-42% 0px -42% 0px', threshold: 0 });
      Array.prototype.forEach.call(cards, function (c) { lockIO.observe(c); });
    }
  })();

  /* ---------- Pill sliders: header nav (desktop) and the services jump bar ---------- */
  function pillSlider(track, isActive) {
    var links = track.querySelectorAll('a:not(.nav-cta)');
    if (!links.length) return null;
    var pill = doc.createElement('span');
    pill.className = 'nav-pill';
    pill.setAttribute('aria-hidden', 'true');
    track.insertBefore(pill, track.firstChild);
    track.classList.add('pill-track');
    var current = null;

    function place(a) {
      Array.prototype.forEach.call(links, function (l) { l.classList.toggle('is-pilled', l === a); });
      if (!a || !isActive()) { pill.classList.remove('is-on'); return; }
      var tr = track.getBoundingClientRect(), r = a.getBoundingClientRect();
      pill.style.setProperty('--x', (r.left - tr.left + track.scrollLeft) + 'px');
      pill.style.setProperty('--y', (r.top - tr.top) + 'px');
      pill.style.setProperty('--w', r.width + 'px');
      pill.style.setProperty('--h', r.height + 'px');
      pill.classList.add('is-on');
    }
    function rest() { place(current); }

    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener('mouseenter', function () { place(a); });
      a.addEventListener('focus', function () { place(a); });
    });
    track.addEventListener('mouseleave', rest);
    track.addEventListener('focusout', function (e) { if (!track.contains(e.relatedTarget)) rest(); });
    window.addEventListener('resize', rest);
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(rest);

    return {
      setCurrent: function (a) { current = a; rest(); }
    };
  }

  (function () {
    var navList = doc.querySelector('[data-nav-list]');
    if (navList) {
      var desktop = window.matchMedia('(min-width: 900px)');
      var nav = pillSlider(navList, function () { return desktop.matches; });
      if (nav) {
        nav.setCurrent(navList.querySelector('a[aria-current="page"]'));
        desktop.addEventListener('change', function () { nav.setCurrent(navList.querySelector('a[aria-current="page"]')); });
      }
    }

    var jump = doc.querySelector('.jump');
    if (!jump) return;
    var bar = pillSlider(jump, function () { return true; });
    if (!bar || !('IntersectionObserver' in window)) return;
    // Scrollspy: the pill follows whichever section you're reading.
    var map = {};
    Array.prototype.forEach.call(jump.querySelectorAll('a[href^="#"]'), function (a) {
      var sec = doc.getElementById(a.getAttribute('href').slice(1));
      if (sec) map[sec.id] = a;
    });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && map[entry.target.id]) bar.setCurrent(map[entry.target.id]);
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { spy.observe(doc.getElementById(id)); });
  })();

  /* ---------- Filmstrip pause / play ---------- */
  (function () {
    var btn = doc.querySelector('[data-film-toggle]');
    if (!btn) return;
    var strip = btn.closest('.filmstrip');
    if (!motionOK) { btn.hidden = true; return; }
    btn.addEventListener('click', function () {
      var paused = strip.classList.toggle('is-paused');
      btn.setAttribute('aria-pressed', paused ? 'true' : 'false');
      btn.textContent = paused ? 'Play photos' : 'Pause photos';
    });
  })();
})();
