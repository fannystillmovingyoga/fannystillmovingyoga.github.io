/* Still Moving Yoga: shared script for every page (menu, schedule, forms). */
(function () {
  var doc = document;
  doc.documentElement.classList.add('js');
  var MYSORE_URL = doc.body.getAttribute('data-mysore-url') || 'mysore-living-room.html';

  /* ---------- Menu on small screens ---------- */
  var toggle = doc.querySelector('.nav-toggle');
  var nav = doc.getElementById('site-nav');
  function closeMenu() { if (nav) nav.classList.remove('open'); if (toggle) toggle.setAttribute('aria-expanded', 'false'); }
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  /* ================================================================
     STUDIO SCHEDULE: SYNCED WITH BSPORT
     On the live site the classes come from data/schedule.json, which a
     GitHub Action (.github/workflows/schedule.yml) rebuilds about once an
     hour from Fanny's private bsport calendar links (scripts/build_schedule.py).
     Mysore Living Room Saturdays come from data/mysore.json.
     The list below is EXAMPLE data, shown only while data/schedule.json
     is missing (for example in the design preview). When real data loads,
     the "Example dates" lines (class="sample") are hidden automatically.
     ================================================================ */
  var raw = [
    ['Tue', '08', 'Dec', '19:30', 'Slow Flow', 'Yoga Moves'],
    ['Wed', '09', 'Dec', '07:00', 'Ashtanga', 'Yogapoint'],
    ['Wed', '09', 'Dec', '20:00', 'Yin', 'De Flow Studio'],
    ['Fri', '11', 'Dec', '18:30', 'Vinyasa', 'Yoga Moves'],
    ['Sun', '13', 'Dec', '10:00', 'Slow Flow', 'Yogapoint'],
    ['Mon', '14', 'Dec', '12:15', 'Vinyasa', 'De Flow Studio'],
    ['Tue', '15', 'Dec', '07:00', 'Ashtanga', 'Yogapoint'],
    ['Wed', '16', 'Dec', '19:00', 'Yin', 'Yoga Moves'],
    ['Sat', '19', 'Dec', '07:30', 'Mysore', 'Mysore Living Room', 'full']
  ];
  var studios = {
    'Yogapoint': 'https://yogapoint.nl/lesrooster/oudegracht-utrecht/',
    'De Flow Studio': 'https://deflowstudio.nl/lesrooster/',
    'Yoga Moves': 'https://www.yogamoves.nl/schedule1',
    'Mysore Living Room': MYSORE_URL,
    'Kids yoga': 'kids-yoga.html',
    'Bluebirds West': 'https://blue-birds.nl/schedule/'
  };
  /* How the place is shown in the schedule (the studio key above still decides the Book link). */
  var placeNames = { 'Mysore Living Room': 'Home', 'Kids yoga': 'Home' };
  var colors = { Ashtanga: '#4A3626', Mysore: '#4A3626', Vinyasa: '#7D5F45', 'Slow Flow': '#B39C83', Yin: '#D3C3AE',
    Peuteryoga: '#C9A27E', Kleuteryoga: '#C9A27E', '(Groot)ouder & Kind yoga': '#C9A27E' };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ext(href) { return /^https?:\/\//.test(href) ? ' target="_blank" rel="noopener"' : ''; }
  function dot(style) { return '<i class="dot" style="background:' + (colors[style] || '#B39C83') + '"></i>'; }
  function classes(filter) {
    return raw.filter(function (r) {
      return filter === 'All' || r[4] === filter || (filter === 'Ashtanga' && r[4] === 'Mysore') ||
        (filter === 'Kids' && r[5] === 'Kids yoga');
    }).map(function (r) {
      return { day: r[0], num: r[1], month: r[2], time: r[3], style: r[4], href: r[9] || studios[r[5]] || '#',
        name: r[7] || r[4], place: (placeNames[r[5]] || r[5]) + (r[8] ? ' · ' + r[8] : ''),
        full: r[6] === 'full', cta: r[6] === 'full' ? 'Fully booked' : (r[10] ? r[10] + ' · ' : '') + 'Book' };
    });
  }

  var nextList = doc.getElementById('nextList');
  function renderNext() {
    if (!nextList) return;
    nextList.innerHTML = classes('All').slice(0, 6).map(function (c) {
      var open = c.full ? '<div class="next-row is-full">' : '<a class="next-row" href="' + esc(c.href) + '"' + ext(c.href) + '>';
      return open +
        '<span class="next-date"><b>' + esc(c.num) + '</b><span>' + esc(c.day) + '</span></span>' +
        '<span class="next-what"><b>' + dot(c.style) + esc(c.name) + '</b><span>' + esc(c.time) + ' · ' + esc(c.place) + '</span></span>' +
        '<span class="next-cta">' + esc(c.cta) + (c.full ? '</span></div>' : ' →</span></a>');
    }).join('');
  }
  renderNext();

  var allList = doc.getElementById('allList');
  var chips = [].slice.call(doc.querySelectorAll('[data-chip]'));
  var empty = doc.getElementById('schedEmpty');
  function renderAll(filter) {
    if (!allList) return;
    var list = classes(filter);
    allList.innerHTML = list.map(function (c) {
      return '<div class="sched-row">' +
        '<span class="s-meta"><span class="s-date">' + esc(c.day + ' ' + c.num + ' ' + c.month) + '</span><span class="s-time">' + esc(c.time) + '</span></span>' +
        '<span class="s-style">' + dot(c.style) + esc(c.name) + '</span>' +
        '<span class="s-place">' + esc(c.place) + '</span>' +
        (c.full ? '<span class="s-cta is-full">' + esc(c.cta) + '</span>' :
          '<a class="s-cta" href="' + esc(c.href) + '"' + ext(c.href) + '>' + esc(c.cta) + ' →</a>') + '</div>';
    }).join('');
    if (empty) empty.hidden = list.length !== 0;
    chips.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-chip') === filter)); });
  }
  chips.forEach(function (b) { b.addEventListener('click', function () { renderAll(b.getAttribute('data-chip')); }); });
  renderAll('All');

  /* Load the live schedule (data/schedule.json) when it exists. */
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if ((nextList || allList) && window.fetch) {
    fetch('data/schedule.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (data) {
      liveClasses = data.classes || [];
      showLive();
      [].slice.call(doc.querySelectorAll('.sample')).forEach(function (el) { el.hidden = true; });
      setInterval(showLive, 60 * 1000); /* also while the page stays open */
    }).catch(function () { /* no live data yet: keep the example dates */ });
  }
  /* A class leaves every list 1 hour after it ends (its "end", else start + 90 minutes). */
  var liveClasses = null;
  function classGone(c, now) {
    var end = c.end ? new Date(c.end).getTime() : new Date(c.start).getTime() + 90 * 60000;
    return now >= end + 3600000;
  }
  function showLive() {
    var now = Date.now();
    var live = liveClasses.filter(function (c) { return !classGone(c, now); });
    raw = live.map(function (c) {
        // c.start is already in Amsterdam time: read the parts straight from the string.
        var d = c.start.slice(0, 10).split('-'), t = c.start.slice(11, 16);
        var wd = DAYS[new Date(Date.UTC(+d[0], +d[1] - 1, +d[2])).getUTCDay()];
        return [wd, d[2], MONTHS[+d[1] - 1], t, c.style, c.studio, c.full ? 'full' : '', c.title || '', c.room || '', c.url || '', c.note || ''];
    });
    renderNext();
    var pressed = chips.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0];
    renderAll(pressed ? pressed.getAttribute('data-chip') : 'All');
  }

  /* Anything marked data-end="2027-01-02T09:00" (for example a date in a booking form)
     is removed 1 hour after that time, Amsterdam time. */
  function pruneEnded() {
    var now = Date.now();
    [].slice.call(doc.querySelectorAll('[data-end]')).forEach(function (el) {
      var v = el.getAttribute('data-end');
      if (!/[+-]\d\d:\d\d$|Z$/.test(v)) v += amsOffset(v);
      if (now >= new Date(v).getTime() + 3600000) {
        var sel = el.parentNode;
        el.parentNode.removeChild(el);
        if (sel && sel.tagName === 'SELECT' && el.selected) {
          var first = [].slice.call(sel.options).filter(function (o) { return !o.disabled; })[0];
          if (first) first.selected = true;
        }
      }
    });
  }
  /* Amsterdam's UTC offset on that date: +01:00 in winter, +02:00 in summer (last Sunday of March to last Sunday of October). */
  function amsOffset(v) {
    var y = +v.slice(0, 4), m = +v.slice(5, 7), d = +v.slice(8, 10);
    function lastSun(month) { var x = new Date(Date.UTC(y, month, 0)); return x.getUTCDate() - x.getUTCDay(); }
    var summer = (m > 3 && m < 10) || (m === 3 && d >= lastSun(3)) || (m === 10 && d < lastSun(10));
    return summer ? '+02:00' : '+01:00';
  }
  pruneEnded();
  setInterval(pruneEnded, 60 * 1000);

  /* ---------- Forms (Web3Forms) ----------
     Until YOUR_WEB3FORMS_ACCESS_KEY is replaced in the three form pages,
     a form only shows its thank-you message and sends NOTHING. */
  /* What Web3Forms receives, and so how the notification email looks:
     - each field with data-label is sent under that label (e.g. "Les", "Kind"),
       in data-order order, and empty optional fields are left out;
     - data-subject on the <form> fills in {fieldname} with the chosen values;
     - replyto is the visitor's email, so "Reply" in Gmail goes to them. */
  function payload(form) {
    var data = {}, labelled = [], subject = form.getAttribute('data-subject');
    [].slice.call(form.elements).forEach(function (el, i) {
      if (!el.name || el.disabled || el.type === 'submit') return;
      if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) return;
      var label = el.getAttribute('data-label');
      if (label) {
        if (el.type === 'email') data.replyto = el.value.trim();
        labelled.push({ label: label, value: el.value.trim(), order: +el.getAttribute('data-order') || 100 + i });
      } else data[el.name] = el.value;
      if (subject) subject = subject.split('{' + el.name + '}').join(el.value.trim());
    });
    if (subject) data.subject = subject.replace(/\{[^}]*\}/g, '').replace(/( · )+$/, '').trim();
    labelled.sort(function (a, b) { return a.order - b.order; }).forEach(function (f) {
      if (f.value) data[f.label] = f.value;
    });
    return data;
  }
  [].slice.call(doc.querySelectorAll('form[data-form]')).forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var wrap = form.closest('[data-form-wrap]');
      var thanks = wrap.parentNode.querySelector('[data-form-thanks]');
      var btn = form.querySelector('button[type=submit]');
      var key = form.querySelector('[name=access_key]');
      function done() { wrap.hidden = true; thanks.hidden = false; }
      if (!key || key.value === 'YOUR_WEB3FORMS_ACCESS_KEY') { done(); return; }
      var label = btn.textContent; btn.disabled = true; btn.textContent = '…';
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload(form))
      }).then(function (r) {
        if (r.status !== 200) throw new Error('status ' + r.status);
        form.reset(); done();
        track(form.getAttribute('data-track') || 'booking_form', { page: location.pathname });
      }).catch(function () {
        btn.disabled = false; btn.textContent = label;
        var msg = form.querySelector('.form-error');
        if (!msg) { msg = doc.createElement('p'); msg.className = 'form-error'; msg.setAttribute('role', 'alert'); form.appendChild(msg); }
        msg.textContent = 'Sending did not work. Please try again or email fanny.stillmovingyoga@gmail.com. / Versturen is niet gelukt. Probeer het opnieuw of mail naar fanny.stillmovingyoga@gmail.com.';
      });
    });
  });

  /* ---------- Booking tracking (Google Analytics events) ----------
     Sent only when the visitor accepted cookies (window.gtag exists only then).
     - booking_mysore / booking_kids / booking_private: a form was sent successfully
       (name set by data-track on the <form>).
     - booking_studio: a click on a studio "Book" link (Yogapoint, De Flow Studio,
       Yoga Moves, Bluebirds), with the studio's name in "studio".
     - retreat_click: a click on the link to the retreat website.
     In Google Analytics, mark these as key events (Admin > Events). */
  function track(name, params) {
    if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
  }
  var studioHosts = { 'yogapoint.nl': 'Yogapoint', 'deflowstudio.nl': 'De Flow Studio',
    'yogamoves.nl': 'Yoga Moves', 'blue-birds.nl': 'Bluebirds West' };
  doc.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || !a.hostname) return;
    var host = a.hostname.replace(/^www\./, '');
    if (studioHosts[host]) {
      track('booking_studio', { studio: studioHosts[host], page: location.pathname });
    } else if (host === 'stillmovingretreat.github.io') {
      track('retreat_click', { page: location.pathname });
    }
  });

  /* ---------- Preview only: all pages in one file, switched by the #name in the address ---------- */
  if (doc.body.hasAttribute('data-router')) {
    var pages = [].slice.call(doc.querySelectorAll('main[data-route]'));
    var links = nav ? [].slice.call(nav.querySelectorAll('a')) : [];
    var go = function () {
      var name = (location.hash || '').slice(1) || 'home';
      var target = null;
      var page = pages.filter(function (p) { return p.getAttribute('data-route') === name; })[0];
      if (!page) { target = doc.getElementById(name); page = target && target.closest('main[data-route]'); }
      if (!page) page = pages[0];
      pages.forEach(function (p) { p.hidden = p !== page; });
      links.forEach(function (a) {
        if (a.getAttribute('href') === '#' + page.getAttribute('data-route')) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      closeMenu();
      if (target) target.scrollIntoView();
      else window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', go);
    go();
  }
})();

/* ---------- Google Analytics, only after consent ----------
   GA (G-E5F032SEFM) loads only after a visitor clicks Accept.
   The choice is kept in localStorage ('sm-consent' = 'yes' or 'no').
   Any element with data-cookie-settings reopens the banner. */
(function () {
  var GA_ID = 'G-E5F032SEFM';
  var KEY = 'sm-consent';
  var nl = !!document.querySelector('main[lang="nl"]');
  var t = nl ? {
    text: 'Mag ik met cookies van Google Analytics bijhouden hoe deze website wordt bezocht? Zo zie ik welke pagina\'s nuttig zijn. Je kunt je keuze altijd wijzigen onderaan de pagina.',
    yes: 'Accepteren', no: 'Weigeren', label: 'Cookies'
  } : {
    text: 'May I use Google Analytics cookies to see how this website is visited? It helps me know which pages are useful. You can change your choice anytime at the bottom of the page.',
    yes: 'Accept', no: 'Reject', label: 'Cookies'
  };
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var loaded = false;
  function loadGA() {
    if (loaded) return; loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', GA_ID);
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
  }
  function clearGA() {
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (/^_ga/.test(n)) {
        var host = location.hostname.replace(/^www\./, '');
        ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
        });
      }
    });
  }
  var bar;
  function show() {
    if (bar) { bar.hidden = false; return; }
    bar = document.createElement('div');
    bar.className = 'consent';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', t.label);
    bar.innerHTML = '<p></p><div class="consent-actions"><button type="button" class="btn btn-ghost" data-c="no"></button><button type="button" class="btn btn-ghost" data-c="yes"></button></div>';
    bar.querySelector('p').textContent = t.text;
    bar.querySelector('[data-c="no"]').textContent = t.no;
    bar.querySelector('[data-c="yes"]').textContent = t.yes;
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('[data-c]'); if (!b) return;
      var v = b.getAttribute('data-c');
      var before = get();
      set(v); bar.hidden = true;
      if (v === 'yes') loadGA();
      else { clearGA(); if (before === 'yes') location.reload(); }
    });
    document.body.appendChild(bar);
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-cookie-settings]')) { e.preventDefault(); show(); }
  });
  var c = get();
  if (c === 'yes') loadGA();
  else if (c !== 'no') show();
})();
