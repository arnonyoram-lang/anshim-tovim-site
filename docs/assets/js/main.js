/* אנשים טובים — התנהגות האתר. בלי ספריות. האתר עובד גם בלי JavaScript (כל הקישורים רגילים). */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  var TOPICS = {
    foreign: 'עובדים זרים לפרויקט',
    placement: 'מנהל עבודה / מהנדס ביצוע לפרויקט',
    job: 'אני מחפש משרה',
    contractors: 'חיבור קבלנים ויזמים',
    other: 'משהו אחר'
  };
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* מצב פרטי */ } }
  };

  /* ---------- כותרת: צל בגלילה ---------- */
  var hdr = $('[data-hdr]');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- תפריט בטלפון ---------- */
  var burger = $('[data-burger]'), nav = $('#nav');
  function setNav(open) {
    if (!burger || !nav) return;
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
  }
  if (burger) {
    burger.addEventListener('click', function () { setNav(burger.getAttribute('aria-expanded') !== 'true'); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setNav(false); burger.focus(); } });
    var mq = window.matchMedia('(min-width: 1141px)');
    if (mq.addEventListener) mq.addEventListener('change', function (m) { if (m.matches) setNav(false); });
  }

  /* ---------- הופעה בגלילה ---------- */
  var items = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    items.forEach(function (el, i) { el.style.transitionDelay = Math.min(i % 4, 3) * 70 + 'ms'; io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- טופס "השאר פרטים" → וואטסאפ או מייל ---------- */
  var form = $('[data-lead]');
  if (form) {
    var waNum = form.getAttribute('data-wa');
    var mailTo = form.getAttribute('data-mail');
    // נושא מתוך הכתובת: ?topic=foreign
    var q = new URLSearchParams(location.search);
    var t = q.get('topic');
    if (t && TOPICS[t]) { var r = form.querySelector('input[name="topic"][value="' + t + '"]'); if (r) r.checked = true; }
    var err = $('[data-err]', form);
    var lastBtn = 'wa';
    $$('button[type="submit"]', form).forEach(function (b) { b.addEventListener('click', function () { lastBtn = b.value; }); });
    var showErr = function (msg, field) {
      err.textContent = msg; err.hidden = false;
      if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
    };
    $$('input, textarea', form).forEach(function (f) { f.addEventListener('input', function () { f.removeAttribute('aria-invalid'); err.hidden = true; }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name.value.trim();
      var phone = form.elements.phone.value.trim();
      var msg = form.elements.msg.value.trim();
      var topicEl = form.querySelector('input[name="topic"]:checked');
      var topic = TOPICS[topicEl ? topicEl.value : 'other'];
      if (name.length < 2) return showErr('נא לכתוב שם, כדי שנדע איך לפנות אליך.', form.elements.name);
      var digits = phone.replace(/[^\d]/g, '');
      if (digits.length < 9 || digits.length > 13) return showErr('נא לכתוב מספר טלפון תקין, כדי שנוכל לחזור אליך.', form.elements.phone);
      err.hidden = true;
      var text = 'שלום יורם, הגעתי דרך האתר.\n' +
        'נושא: ' + topic + '\n' +
        'שם: ' + name + '\n' +
        'טלפון: ' + phone + (msg ? '\n\n' + msg : '');
      if (lastBtn === 'mail') {
        location.href = 'mailto:' + mailTo + '?subject=' + encodeURIComponent('פנייה מהאתר – ' + topic) + '&body=' + encodeURIComponent(text);
      } else {
        var url = 'https://wa.me/' + waNum + '?text=' + encodeURIComponent(text);
        var w = window.open(url, '_blank', 'noopener');
        if (!w) location.href = url;
      }
    });
  }
  // "השאר פרטים" בפס התחתון: אם יש טופס בדף – גוללים אליו במקום לעבור דף
  $$('[data-lead-link]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var f = $('#lead');
      if (f) { e.preventDefault(); f.scrollIntoView({ behavior: 'smooth', block: 'start' }); var n = f.querySelector('input[name="name"]'); if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 400); }
    });
  });

  /* ---------- העתקת קישור (מאמרים) ---------- */
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var url = b.getAttribute('data-copy');
      var done = function () { var old = b.innerHTML; b.textContent = 'הקישור הועתק ✓'; setTimeout(function () { b.innerHTML = old; }, 1800); };
      if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) { navigator.share({ title: document.title, url: url }).catch(function () {}); return; }
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, function () { prompt('העתק את הקישור:', url); });
      else prompt('העתק את הקישור:', url);
    });
  });

  /* ---------- גלריה ---------- */
  var gal = $('[data-gallery]'), lb = $('[data-lightbox]');
  if (gal && lb) {
    var links = $$('a', gal), cur = 0, opener = null;
    var lbImg = $('[data-lb-img]', lb), lbCap = $('[data-lb-cap]', lb);
    var show = function (i) {
      cur = (i + links.length) % links.length;
      lbImg.src = links[cur].getAttribute('data-full');
      lbImg.alt = links[cur].getAttribute('data-alt') || '';
      lbCap.textContent = (links[cur].getAttribute('data-alt') || '') + ' · ' + (cur + 1) + ' מתוך ' + links.length;
    };
    var open = function (i) { opener = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('[data-lb="close"]', lb).focus(); };
    var close = function () { lb.hidden = true; document.body.style.overflow = ''; if (opener && opener.focus) opener.focus(); };
    links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i); }); });
    lb.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lb]');
      if (b) { var act = b.getAttribute('data-lb'); if (act === 'close') close(); else show(cur + (act === 'next' ? 1 : -1)); }
      else if (e.target === lb) close();
    });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(cur + 1);   // מימין לשמאל: שמאלה = הבא
      else if (e.key === 'ArrowRight') show(cur - 1);
      else if (e.key === 'Tab') { // לכידת פוקוס בתוך החלון
        var f = $$('button', lb), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
    var sx = null;
    lb.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(cur + (dx > 0 ? 1 : -1)); sx = null; });
    // הגעה מכתובת ישנה של תמונה (#p3) – פותחים אותה
    var m = location.hash.match(/^#p(\d+)$/);
    if (m && links[m[1] - 1]) setTimeout(function () { open(m[1] - 1); }, 300);
  }

  /* ---------- תפריט נגישות ---------- */
  var aBtn = $('[data-a11y-btn]'), aPanel = $('[data-a11y]');
  var A11Y_KEY = 'gp-a11y';
  var state = { scale: 1, contrast: false, links: false, motion: false };
  try { var saved = JSON.parse(store.get(A11Y_KEY) || '{}'); for (var k in saved) state[k] = saved[k]; } catch (e) { /* התעלמות */ }
  function apply() {
    doc.style.setProperty('--scale', state.scale);
    doc.classList.toggle('a11y-contrast', !!state.contrast);
    doc.classList.toggle('a11y-links', !!state.links);
    doc.classList.toggle('a11y-nomotion', !!state.motion);
    $$('[data-a11y-act]').forEach(function (b) {
      var a = b.getAttribute('data-a11y-act');
      if (a === 'contrast' || a === 'links' || a === 'motion') b.setAttribute('aria-pressed', state[a] ? 'true' : 'false');
    });
    store.set(A11Y_KEY, JSON.stringify(state));
  }
  apply();
  if (aBtn && aPanel) {
    var setPanel = function (open) { aPanel.hidden = !open; aBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) { var f = aPanel.querySelector('button'); if (f) f.focus(); } };
    aBtn.addEventListener('click', function () { setPanel(aPanel.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !aPanel.hidden) { setPanel(false); aBtn.focus(); } });
    document.addEventListener('click', function (e) { if (!aPanel.hidden && !aPanel.contains(e.target) && !aBtn.contains(e.target)) setPanel(false); });
    aPanel.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a11y-act]'); if (!b) return;
      var a = b.getAttribute('data-a11y-act');
      if (a === 'bigger') state.scale = Math.min(1.5, Math.round((state.scale + 0.1) * 10) / 10);
      else if (a === 'smaller') state.scale = Math.max(0.9, Math.round((state.scale - 0.1) * 10) / 10);
      else if (a === 'reset') state = { scale: 1, contrast: false, links: false, motion: false };
      else state[a] = !state[a];
      apply();
    });
  }
})();
