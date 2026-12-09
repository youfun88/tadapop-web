/**
 * Site motion. Progressive enhancement only.
 *
 * Loaded by nav.js, so every page that has the site header gets it without
 * another <script> tag to keep in sync across ~45 documents.
 *
 * - Every page reads fine with this file missing or JS off: nothing starts
 *   hidden in CSS, only blocks this script marks.
 * - Only blocks still BELOW the fold are marked, so nothing the visitor
 *   already sees ever blinks out.
 * - Only opacity and transform animate, so there is no layout shift.
 * - prefers-reduced-motion: the header shadow, reading bar and arrow spans
 *   still apply (they are state, not motion); reveals, ticks and confetti
 *   are skipped.
 */
(function () {
  var d = document;
  var root = d.documentElement;
  var reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var canObserve = 'IntersectionObserver' in window;
  var bar = d.getElementById('siteNav');

  /* ---------- Header: soft shadow once the page has scrolled ---------- */
  if (bar) {
    var onScroll = function () { bar.classList.toggle('is-scrolled', window.scrollY > 4); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- Arrows: a trailing "→" becomes its own span so it can nudge on hover ---------- */
  d.querySelectorAll('main a, footer a').forEach(function (a) {
    var host = a;
    // The QR cards keep their arrow in a child span (.beta-action).
    var inner = a.querySelector('.beta-action');
    if (inner) host = inner;
    var last = host.lastChild;
    if (last && last.nodeType === 3 && /\s→\s*$/.test(last.nodeValue)) {
      last.nodeValue = last.nodeValue.replace(/\s*→\s*$/, '');
      var s = d.createElement('span');
      s.className = 'arw'; s.setAttribute('aria-hidden', 'true'); s.textContent = '→';
      host.appendChild(s);
    }
  });

  /* ---------- Long reading pages: thin progress bar under the header ---------- */
  var doc = d.querySelector('main.doc');
  if (doc && bar && doc.offsetHeight > window.innerHeight * 2.2) {
    var rb = d.createElement('div');
    rb.className = 'readbar'; rb.setAttribute('aria-hidden', 'true');
    bar.appendChild(rb);
    var ticking = false;
    var onRead = function () {
      ticking = false;
      var r = doc.getBoundingClientRect();
      var total = r.height - window.innerHeight * 0.6;
      var p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
      rb.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    };
    var queue = function () { if (!ticking) { ticking = true; requestAnimationFrame(onRead); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    onRead();
  }

  if (reduce) return;

  /* ---------- Confetti pop on the install buttons ----------
     A dozen amber/green/blue bits from the press point. Fixed-position,
     pointer-events none, removed after it plays: it cannot block the link. */
  var COLORS = ['#E8861A', '#FFB454', '#1F9A58', '#7FA9FF', '#FF9A7C'];
  function pop(x, y) {
    if (!Element.prototype.animate) return;
    var box = d.createElement('div');
    box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    box.style.left = x + 'px'; box.style.top = y + 'px';
    d.body.appendChild(box);
    for (var i = 0; i < 12; i++) {
      var p = d.createElement('i');
      p.style.background = COLORS[i % COLORS.length];
      if (i % 3 === 0) p.style.borderRadius = '50%';
      box.appendChild(p);
      var ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
      var dist = 34 + Math.random() * 30;
      p.animate([
        { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + (Math.cos(ang) * dist - 3) + 'px,' + (Math.sin(ang) * dist + 10) + 'px) scale(.6) rotate(' + (Math.random() * 360) + 'deg)', opacity: 0 }
      ], { duration: 650 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
    }
    setTimeout(function () { box.remove(); }, 950);
  }
  d.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.store-badge, .beta-card, .site-cta, .about-cta a');
    if (!t) return;
    var r = t.getBoundingClientRect();
    // Keyboard activation has no pointer position: pop from the middle.
    var x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    pop(x, y);
  });

  if (!canObserve) return;

  /* ---------- Scroll reveal, staggered ---------- */
  var groups = [
    '.hsec-head > *', '.facts > .fact', '.rules-grid > .home-card', '.shots > .shot',
    '.appshow > *', '.plans > .plan', '.plans-note > p', '.faq > .faq-item',
    '.beta-grid > .beta-card', '.about-faq > h3', '.footer-links > .footer-col'
  ];
  var singles = [
    '.arena-panel', '.get-wrap', '.about-part', '.about-cta', '.doc > h2', '.about-faq > h2'
  ];
  var fold = window.innerHeight * 0.92;
  var items = [];
  function mark(el, delay) {
    if (el.classList.contains('rv') || el.closest('.home-hero, .player')) return;
    if (el.getBoundingClientRect().top < fold) return;
    el.classList.add('rv');
    if (delay) el.style.transitionDelay = delay + 'ms';
    items.push(el);
  }
  groups.forEach(function (sel) {
    d.querySelectorAll(sel).forEach(function (el) {
      // Siblings stagger, capped so long lists (the FAQ) never drag.
      var idx = Array.prototype.indexOf.call(el.parentNode.children, el);
      mark(el, Math.min(idx % 6, 5) * 70);
    });
  });
  singles.forEach(function (sel) {
    d.querySelectorAll(sel).forEach(function (el) { mark(el, 0); });
  });

  /* The plan checkboxes start empty and tick one by one as the card lands.
     Without JS (or with reduced motion) they are simply ticked. */
  var plans = [];
  d.querySelectorAll('.plan').forEach(function (p) {
    if (p.getBoundingClientRect().top < fold) return;
    p.classList.add('tick-wait');
    plans.push(p);
  });

  if (!items.length && !plans.length) return;
  root.classList.add('js-rv');

  function done(el) {
    var delay = parseInt(el.style.transitionDelay, 10) || 0;
    setTimeout(function () {
      el.classList.remove('rv', 'in');
      el.style.transitionDelay = '';
    }, delay + 800);
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      var el = e.target;
      if (el.classList.contains('tick-wait')) {
        setTimeout(function () { el.classList.remove('tick-wait'); }, 350);
      }
      if (el.classList.contains('rv')) {
        el.classList.add('in');
        done(el);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  items.concat(plans).forEach(function (el) { io.observe(el); });
})();
