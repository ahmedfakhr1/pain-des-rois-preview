(function () {
  'use strict';
  var d = document, de = d.documentElement;
  var RM = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };

  /* fonts hold: lift as soon as the faces are ready, never later than 1.2 s */
  (function () {
    var lift = function () { de.classList.remove('fl-wait'); };
    if (!de.classList.contains('fl-wait')) return;
    if (d.fonts && d.fonts.ready) { d.fonts.ready.then(lift); }
    setTimeout(lift, 1200);
  })();

  /* drawer */
  (function () {
    var drawer = $('#drawer'), burger = $('.burger'), close = $('.drawer__close');
    if (!drawer || !burger) return;
    function set(open) {
      drawer.classList.toggle('is-open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      de.classList.toggle('nav-open', open);
      if (open) { close.focus(); } else if (d.activeElement && drawer.contains(d.activeElement)) { burger.focus(); }
    }
    burger.addEventListener('click', function () { set(true); });
    close.addEventListener('click', function () { set(false); });
    $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { set(false); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('is-open')) set(false); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 900 && drawer.classList.contains('is-open')) set(false); });
  })();

  /* quiet reveals, once */
  (function () {
    var els = $$('.rv');
    if (!els.length) return;
    if (!('IntersectionObserver' in window) || RM) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    els.forEach(function (e) { io.observe(e); });
  })();

  /* pastry tabs */
  (function () {
    var list = $('.tabs');
    if (!list) return;
    var tabs = $$('.tab', list), panels = $$('.tabpanel'), imgs = $$('.pastry__stage img');
    function select(i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        if (panels[k]) { panels[k].hidden = !on; panels[k].classList.toggle('is-on', on); }
        if (imgs[k]) imgs[k].classList.toggle('is-on', on);
      });
      if (focus) tabs[i].focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i); });
      t.addEventListener('keydown', function (e) {
        var n = tabs.length;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select((i + 1) % n, true); }
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select((i + n - 1) % n, true); }
      });
    });
  })();

  /* the arch window: one frame, the picture changes on its own and on tap */
  (function () {
    var frame = $('.win__frame');
    if (!frame) return;
    var imgs = $$('img', frame), cap = $('.win__cap');
    if (imgs.length < 2) return;
    var idx = 0, timer = null, seen = true;
    function show(i) {
      imgs[idx].classList.remove('is-on');
      idx = (i + imgs.length) % imgs.length;
      imgs[idx].classList.add('is-on');
      var c = imgs[idx].getAttribute('data-cap') || '';
      if (cap) cap.textContent = c;
      frame.setAttribute('aria-label', 'Show the next picture. Now showing: ' + c);
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() { stop(); if (!RM && seen) timer = setInterval(function () { show(idx + 1); }, 2400); }
    frame.addEventListener('click', function () { show(idx + 1); start(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { seen = es[0].isIntersecting; seen ? start() : stop(); }, { threshold: 0.25 }).observe(frame);
    } else { start(); }
    show(0);
  })();

  /* menu chips: jump, stay sticky, follow the scroll */
  (function () {
    var row = $('.chips__row');
    if (!row) return;
    var chips = $$('.chip', row);
    var secs = chips.map(function (c) { return d.getElementById(c.getAttribute('href').slice(1)); });
    var lock = false, lockTimer = null, current = -1;
    function setCurrent(i) {
      if (i === current) return;
      current = i;
      chips.forEach(function (c, k) { if (k === i) c.setAttribute('aria-current', 'true'); else c.removeAttribute('aria-current'); });
      if (i >= 0) {
        var c = chips[i], left = c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2;
        row.scrollTo({ left: Math.max(0, left), behavior: RM ? 'auto' : 'smooth' });
      }
    }
    function release() { lock = false; }
    function holdLock() { lock = true; clearTimeout(lockTimer); lockTimer = setTimeout(release, 900); }
    chips.forEach(function (c, i) {
      c.addEventListener('click', function () { holdLock(); setCurrent(i); });
    });
    var nav = $$('.chips__btn');
    function arrows() {
      if (nav.length < 2) return;
      nav[0].disabled = row.scrollLeft <= 2;
      nav[1].disabled = row.scrollLeft + row.clientWidth >= row.scrollWidth - 2;
    }
    nav.forEach(function (b) {
      b.addEventListener('click', function () {
        row.scrollBy({ left: row.clientWidth * 0.7 * parseInt(b.getAttribute('data-dir'), 10), behavior: RM ? 'auto' : 'smooth' });
      });
    });
    row.addEventListener('scroll', arrows, { passive: true });
    window.addEventListener('resize', arrows);
    arrows();
    window.addEventListener('scroll', function () { if (lock) { clearTimeout(lockTimer); lockTimer = setTimeout(release, 160); } }, { passive: true });
    if ('IntersectionObserver' in window) {
      var inView = {};
      var hh = parseInt(getComputedStyle(de).getPropertyValue('--hh'), 10) || 72;
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { inView[e.target.id] = e.isIntersecting; });
        if (lock) return;
        var best = -1;
        secs.forEach(function (s, k) { if (s && inView[s.id]) best = k; });
        setCurrent(best);
      }, { rootMargin: '-' + (hh + 76) + 'px 0px -62% 0px', threshold: 0 });
      secs.forEach(function (s) { if (s) io.observe(s); });
    }
  })();

  /* boxes: the chooser writes the pre-order */
  (function () {
    var form = $('#preorder');
    if (!form) return;
    var cards = $$('.box'), sel = $('#f-box'), qtyOut = $('#f-qty'), day = $('#f-day'), time = $('#f-time'), name = $('#f-name'), notes = $('#f-notes');
    var qty = 1;
    var fmtDay = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

    /* days */
    var now = new Date(), start = now.getHours() >= 22 ? 1 : 0, i, dt, o;
    for (i = start; i < start + 8; i++) {
      dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      o = d.createElement('option');
      o.value = fmtDay.format(dt);
      o.textContent = (i === 0 ? 'Today, ' : i === 1 ? 'Tomorrow, ' : '') + fmtDay.format(dt);
      o.setAttribute('data-offset', String(i));
      day.appendChild(o);
    }
    /* times, every half hour, 7 am to 10:30 pm */
    function label(h, m) { var ap = h >= 12 ? 'pm' : 'am', hh = h % 12 === 0 ? 12 : h % 12; return hh + ':' + (m ? '30' : '00') + ' ' + ap; }
    for (var h = 7; h <= 22; h++) { [0, 30].forEach(function (m) {
      var op = d.createElement('option'); op.value = label(h, m); op.textContent = label(h, m); op.setAttribute('data-min', String(h * 60 + m)); time.appendChild(op);
    }); }
    function gateTimes() {
      var today = day.selectedOptions[0] && day.selectedOptions[0].getAttribute('data-offset') === '0';
      var nowMin = new Date().getHours() * 60 + new Date().getMinutes() + 60;
      var first = null;
      $$('option', time).forEach(function (op) {
        var dis = today && +op.getAttribute('data-min') < nowMin;
        op.disabled = !!dis;
        if (!dis && !first) first = op;
      });
      if (today && !first && day.options.length > 1) { day.selectedIndex = 1; gateTimes(); return; }
      if (time.selectedOptions[0] && time.selectedOptions[0].disabled && first) time.value = first.value;
    }
    day.addEventListener('change', gateTimes);
    gateTimes();

    function mark() {
      cards.forEach(function (c) {
        var on = c.getAttribute('data-box') === sel.value;
        c.classList.toggle('is-chosen', on);
        var b = $('.choose', c); if (b) { b.textContent = on ? 'Chosen' : 'Choose this box'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
      });
    }
    function stamp() {
      sel.classList.remove('stamp'); void sel.offsetWidth; sel.classList.add('stamp');
    }
    function chooseBox(v, scroll) {
      sel.value = v; mark(); stamp(); setErr('box', '');
      if (scroll) { var t = $('#order'); if (t) t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' }); }
    }
    cards.forEach(function (c) {
      var b = $('.choose', c);
      b.addEventListener('click', function () { chooseBox(c.getAttribute('data-box'), true); });
    });
    sel.addEventListener('change', function () { mark(); stamp(); setErr('box', ''); });

    /* quantity */
    function setQty(n) { qty = Math.min(20, Math.max(1, n)); qtyOut.textContent = String(qty); }
    $('#qty-minus').addEventListener('click', function () { setQty(qty - 1); });
    $('#qty-plus').addEventListener('click', function () { setQty(qty + 1); });

    function setErr(k, msg) {
      var el = $('#err-' + k); if (el) el.textContent = msg;
      var inp = { box: sel, name: name }[k]; if (inp) inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    var hash = (location.hash || '').replace('#', '');
    cards.forEach(function (c) { if (c.id === hash || c.getAttribute('data-box') === decodeURIComponent(hash)) chooseBox(c.getAttribute('data-box'), false); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      if (!sel.value) { setErr('box', 'Please choose a box.'); ok = false; }
      if (!name.value.trim()) { setErr('name', 'Please add your name.'); ok = false; } else { setErr('name', ''); }
      if (!ok) { var bad = !sel.value ? sel : name; bad.focus(); return; }
      var lines = [
        'Hello Pain des Rois, I would like to pre-order:',
        qty + ' x ' + sel.value,
        'Pick-up: ' + day.value + ', ' + time.value,
        'Name: ' + name.value.trim()
      ];
      if (notes.value.trim()) lines.push('Notes: ' + notes.value.trim());
      lines.push('Thank you!');
      var url = 'https://wa.me/201222289000?text=' + encodeURIComponent(lines.join('\n'));
      var w = window.open(url, '_blank', 'noopener');
      if (!w) window.location.href = url;
    });
  })();
})();
