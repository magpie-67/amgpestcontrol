/* A.M.G Pest Management — one script for every page. No dependencies. */
(function () {
  'use strict';

  /* Single source of truth for the Google review count.
     Live on Google Business Profile: 5.0 stars, 884 reviews (6 Dec 2026). */
  var REVIEW_COUNT = 884;

  var PHONE = '0410045884';

  var doc = document;
  var root = doc.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  root.classList.add('js');

  /* ---------- Review count ---------- */
  function fillReviewCount() {
    var nodes = doc.querySelectorAll('[data-review-count]');
    var text = REVIEW_COUNT.toLocaleString('en-AU');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].textContent = text;
    }
  }

  /* ---------- Sticky header border ---------- */
  function initHeader() {
    var header = doc.querySelector('.site-header');
    if (!header) return;
    var update = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 4);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* ---------- Mobile nav ---------- */
  function initNav() {
    var toggle = doc.querySelector('.nav-toggle');
    if (!toggle) return;
    var nav = doc.getElementById(toggle.getAttribute('aria-controls'));
    if (!nav) return;

    function open() {
      nav.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'Close menu');
    }

    function close(returnFocus) {
      if (toggle.getAttribute('aria-expanded') !== 'true') return;
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
      if (returnFocus) toggle.focus();
    }

    toggle.addEventListener('click', function () {
      if (toggle.getAttribute('aria-expanded') === 'true') {
        close(true);
      } else {
        open();
      }
    });

    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.key === 'Esc') close(true);
    });

    doc.addEventListener('click', function (e) {
      if (!nav.contains(e.target) && !toggle.contains(e.target)) close(false);
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) close(false);
    });
  }

  /* ---------- Smooth scroll for same-page anchors ---------- */
  function initSmoothScroll() {
    doc.addEventListener('click', function (e) {
      var link = e.target.closest('a[href*="#"]');
      if (!link || reduceMotion.matches) return;
      var url = new URL(link.href, window.location.href);
      if (url.pathname !== window.location.pathname || !url.hash || url.hash === '#') return;
      var target = doc.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', url.hash);
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  }

  /* ---------- Scroll reveal (skipped entirely under reduced motion) ---------- */
  function initReveal() {
    if (reduceMotion.matches || !('IntersectionObserver' in window)) return;
    var items = doc.querySelectorAll('.reveal');
    if (!items.length) return;

    root.classList.add('motion-ok');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    for (var i = 0; i < items.length; i++) io.observe(items[i]);
  }

  /* ---------- Crosshair lock-on ----------
     The effect itself is CSS (:hover / :focus-visible / .is-locked).
     JS writes the label from data attributes, and on touch makes the first tap
     lock on and the second tap follow the link. */
  function initLockOn() {
    var cards = doc.querySelectorAll('.pest-card__link');
    if (!cards.length) return;
    var lastPointer = 'mouse';

    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var label = card.querySelector('.pest-card__label');
      if (label && card.dataset.pest) {
        label.textContent = 'Locked on: ' + card.dataset.pest +
          (card.dataset.service ? ' — covered in ' + card.dataset.service + '.' : '.');
      }

      card.addEventListener('pointerdown', function (e) {
        lastPointer = e.pointerType || 'mouse';
      });

      card.addEventListener('click', function (e) {
        if (lastPointer !== 'touch') return;
        if (this.classList.contains('is-locked')) return;
        e.preventDefault();
        for (var j = 0; j < cards.length; j++) cards[j].classList.remove('is-locked');
        this.classList.add('is-locked');
      });

      card.addEventListener('blur', function () {
        this.classList.remove('is-locked');
      });
    }
  }

  /* ---------- SMS links ----------
     "sms:NUMBER?&body=" is read correctly by both iOS and Android. */
  function initSms() {
    var links = doc.querySelectorAll('a[data-sms]');
    for (var i = 0; i < links.length; i++) {
      var body = links[i].getAttribute('data-sms') || '';
      links[i].setAttribute('href', 'sms:' + PHONE + (body ? '?&body=' + encodeURIComponent(body) : ''));
    }
  }

  /* ---------- Copy phone number (site-features #7: "Copied") ---------- */
  function initCopy() {
    var btns = doc.querySelectorAll('[data-copy]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener('click', function () {
        var btn = this, text = btn.getAttribute('data-copy');
        var label = btn.querySelector('.copy-btn__text');
        var status = btn.parentNode.querySelector('[data-copy-status]');
        var done = function (ok) {
          btn.classList.toggle('is-copied', ok);
          if (label) label.textContent = ok ? 'Copied' : 'Press Ctrl+C';
          if (status) status.textContent = ok ? 'Phone number copied' : 'Copy blocked. Select the number and copy it.';
          clearTimeout(btn._t);
          btn._t = setTimeout(function () {
            btn.classList.remove('is-copied');
            if (label) label.textContent = 'Copy';
            if (status) status.textContent = '';
          }, 1800);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        } else { done(false); }
      });
    }
  }

  /* ---------- GSAP: masked heading reveal + timeline fill ----------
     Content is complete without JS or GSAP; motion only adds to it.
     Under reduced motion nothing animates and the timeline shows fully reached. */
  function initMotion() {
    var timeline = doc.querySelector('[data-timeline]');
    var steps = timeline ? timeline.querySelectorAll('.timeline__step') : [];
    var markAll = function () { for (var i = 0; i < steps.length; i++) steps[i].classList.add('is-reached'); };
    if (!window.gsap || !window.ScrollTrigger) { markAll(); return; }
    var gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);
    var mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: reduce)', markAll);

    mm.add('(prefers-reduced-motion: no-preference)', function () {
      /* Section headings rise word by word through a mask (plain-text h2s only). */
      var heads = doc.querySelectorAll('main h2:not(.visually-hidden)');
      for (var i = 0; i < heads.length; i++) {
        var h = heads[i];
        if (h.children.length || h.closest('.band--dark.guarantee')) continue;
        var words = h.textContent.trim().split(/\s+/);
        h.setAttribute('aria-label', h.textContent.trim());
        h.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true"><span>' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></span>'; }).join(' ');
        h.classList.add('split-heading');
        gsap.from(h.querySelectorAll('.w > span'), {
          yPercent: 110, duration: 0.7, ease: 'power3.out', stagger: 0.04,
          scrollTrigger: { trigger: h, start: 'top 85%', once: true }
        });
      }

      /* Timeline: the red line fills with scroll; each crosshair locks on as the line reaches it. */
      if (timeline) {
        var fill = timeline.querySelector('.timeline__fill');
        var desktop = window.matchMedia('(min-width: 56em)').matches;
        var prop = desktop ? 'scaleX' : 'scaleY';
        var from = {}; from[prop] = 0;
        var to = { ease: 'none', scrollTrigger: {
          trigger: timeline, start: 'top 75%', end: 'bottom 55%', scrub: 0.4,
          onUpdate: function (self) {
            for (var j = 0; j < steps.length; j++) {
              var at = steps.length > 1 ? j / (steps.length - 1) : 0;
              steps[j].classList.toggle('is-reached', self.progress >= at - 0.001);
            }
          }
        } };
        to[prop] = 1;
        gsap.fromTo(fill, from, to);
      }
    });
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { window.ScrollTrigger.refresh(); });
  }

  function init() {
    fillReviewCount();
    initHeader();
    initNav();
    initSmoothScroll();
    initReveal();
    initLockOn();
    initSms();
    initCopy();
    initMotion();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
