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

  function init() {
    fillReviewCount();
    initHeader();
    initNav();
    initSmoothScroll();
    initReveal();
    initLockOn();
    initSms();
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
