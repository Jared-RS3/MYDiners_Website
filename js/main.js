/* =====================================================================
   MY Diners — page behaviour
   ---------------------------------------------------------------------
   The loader lives in loader.js (it also opens the hero); nothing
   here touches it.
   (hero.js, the old Masala Bhai goo, is no longer loaded.)
   Below it:

     about      the paragraph assembles letter by letter as you scroll:
                each letter grows out of a dot in its own place
     biryani    one dish, carried down the page from About into the
                carousel's first slot, the way naughtyberry's cup travels
     specials   a 3D carousel. The dish in front leans toward the
                pointer; the others wait, small and faint, at the edges
     spiral     a line of type running along a band over the marble
     reviews    the room, the word and the owner arrive at three
                different speeds, the word swings up into his hands;
                quote cards pop in one by one and stick around him
     occasions  the statement fills in word by word
     visit      the route between the two tables draws itself
   ===================================================================== */
(() => {
  const $  = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine    = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion  = !reduced && window.gsap && window.ScrollTrigger;

  /* --- small things ------------------------------------------------ */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* the local time in the restaurants */
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Africa/Johannesburg' });
  const footClock = $('#footClock');
  const tick = () => {
    const t = fmt.format(new Date());
    if (clock) clock.textContent = t;
    if (footClock) footClock.textContent = t;
  };
  if (clock || footClock) { tick(); setInterval(tick, 15000); }

  /* the footer's sign-off: one span per letter, so each can hop */
  const footWord = $('.foot__word');
  if (footWord) {
    footWord.innerHTML = footWord.textContent.split('').map(c =>
      c === ' ' ? '<span class="fl fl--gap" aria-hidden="true"></span>' : `<span class="fl" aria-hidden="true"><span>${c}</span></span>`).join('');
  }

  /* hero: a few petals off the blossom tree. They start over its
     canopy (where it falls in each crop of the photo) and drift down
     and a little left, each on its own clock, already mid-fall */
  const petals = $('#petals');
  if (petals && !reduced) {
    const upright = matchMedia('(max-aspect-ratio: 1/1)').matches;
    const [x0, x1, y0, y1, n] = upright ? [44, 74, 30, 52, 7] : [55, 74, 6, 38, 10];
    const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
    let html = '';
    for (let i = 0; i < n; i++) {
      const d = r(9, 15);
      html += `<i style="--x:${r(x0, x1)}%;--y:${r(y0, y1)}%;--s:${r(.6, 1.15)};--d:${d}s;--dl:-${r(0, d)}s;--dx:${r(-16, 6)}vw;--rt:${r(180, 640)}deg"></i>`;
    }
    petals.innerHTML = html;
  }

  /* the drifting row of occasions loops, so it is doubled */
  const track = $('.rail__track');
  if (track && !reduced) {
    $$('.occ', track).forEach(c => {
      const copy = c.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      track.appendChild(copy);
    });
  }

  /* occasion clips (real Instagram moments): muted is set as a property too, or iOS
     won't play them inline. Only the cards actually on screen play; the rail drifts on
     the compositor, so while it is in view a light timer checks which ones are visible.
     Reduced motion or data saver keeps the posters. */
  const saveData = navigator.connection && navigator.connection.saveData;
  const clips = $$('.occ__img video');
  clips.forEach(v => { v.muted = true; v.defaultMuted = true; v.playsInline = true; });
  const rail = $('#rail');
  if (clips.length && rail && !reduced && !saveData && 'IntersectionObserver' in window) {
    let timer = 0;
    const sync = () => {
      if (document.hidden) return;
      const w = innerWidth;
      clips.forEach(v => {
        const r = v.getBoundingClientRect();
        const on = r.right > -40 && r.left < w + 40 && r.width > 0;
        if (on && v.paused) {
          if (v.preload !== 'auto') v.preload = 'auto';
          const p = v.play();
          if (p) p.catch(() => {});
        } else if (!on && !v.paused) v.pause();
      });
    };
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting) { sync(); timer = setInterval(sync, 350); }
      else clips.forEach(v => v.pause());
    }, { rootMargin: '100px 0px' }).observe(rail);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clips.forEach(v => v.pause());
    });
  }

  /* FAQ: one open at a time */
  $$('.qa').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) $$('.qa').forEach(o => { if (o !== d) o.open = false; });
  }));

  /* the menu's photo card: each tab's photo from the food shoot, or the
     photo of the dish under the pointer (tap on a phone). A list's
     data-img is the tab photo; a dish's own data-img overrides it.
     Two stacked layers crossfade, and the new photo is decoded first
     so it never pops in half-drawn. */
  const card = $('#menuCard'), cap = $('#menuCap');
  const layers = card ? $$('img', card) : [];
  let cardWant = layers[0]?.getAttribute('src') || '';

  function setCard(src, alt, text) {
    if (!card || layers.length < 2) return;
    card.classList.toggle('is-empty', !src);     // a tab with no photo yet
    if (!src || src === cardWant) return;
    cardWant = src;
    const front = layers.find(i => i.classList.contains('is-shown')) || layers[0];
    const back = layers.find(i => i !== front);
    // load the hidden layer itself and wait until it can paint, or the
    // old picture on it would show for a moment
    back.src = src;
    (back.decode ? back.decode() : Promise.resolve()).catch(() => {}).then(() => {
      if (cardWant !== src) return;              // the pointer has already moved on
      back.alt = alt || ''; back.removeAttribute('aria-hidden');
      front.alt = ''; front.setAttribute('aria-hidden', 'true');
      back.classList.add('is-shown'); front.classList.remove('is-shown');
      if (cap) cap.textContent = text || '';
    });
  }
  const cardFrom = el => el && setCard(el.dataset.img || '', el.dataset.alt, el.dataset.cap);

  /* menu tabs, and the search across every tab */
  const tabs = $$('.menu__tabs button');
  const search = $('#menuSearch'), results = $('#menuResults');
  let lastTab = tabs[0]?.dataset.tab;

  function showList(name, animate) {
    $$('.menu__list').forEach(l => {
      const on = l.dataset.list === name;
      l.classList.toggle('is-on', on);
      if (on && animate && motion) {
        gsap.fromTo($$('li', l), { yPercent: 70, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.55, ease: 'power3.out', stagger: 0.05 });
      }
    });
    if (name !== 'search') cardFrom($(`.menu__list[data-list="${name}"]`));
  }

  /* a dish with its own photo shows it; any other dish shows the tab's.
     Mouse only for hover: on touch, pointerleave fires right after a tap,
     so phones use the tap instead and the photo stays until the next one. */
  const lists = $('.menu__lists');
  if (lists && card) {
    const backToTab = () => {
      const on = $('.menu__list.is-on');
      if (on && on !== results) cardFrom(on);
    };
    lists.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const li = e.target.closest('li');
      if (!li) return;
      li.dataset.img ? cardFrom(li) : backToTab();
    });
    lists.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') backToTab(); });
    lists.addEventListener('click', e => cardFrom(e.target.closest('li[data-img]')));

    /* fetch the tab photos as the menu comes near, so switching tabs is instant;
       the dish photos follow the first time a mouse goes over the list */
    const warm = sel => [...new Set($$(sel).map(el => el.dataset.img))].forEach(src => {
      const i = new Image(); i.decoding = 'async'; i.src = src;
    });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(es => {
        if (es.some(en => en.isIntersecting)) { io.disconnect(); warm('.menu__list[data-img]'); }
      }, { rootMargin: '600px 0px' });
      io.observe(card);
    }
    lists.addEventListener('pointerenter', () => warm('.menu__list li[data-img]'), { once: true });
  }
  tabs.forEach(btn => btn.addEventListener('click', () => {
    lastTab = btn.dataset.tab;
    if (search) { search.value = ''; search.closest('.menu')?.classList.remove('is-searching'); }
    tabs.forEach(b => b.setAttribute('aria-selected', String(b === btn)));
    showList(lastTab, true);
  }));

  /* links that land on a particular menu tab ("See the family platters") */
  $$('[data-menu-tab]').forEach(a => a.addEventListener('click', () => {
    $(`.menu__tabs [data-tab="${a.dataset.menuTab}"]`)?.click();
  }));

  if (search && results) {
    const dishes = $$('.menu__list:not(#menuResults) li');
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '');
    search.addEventListener('input', () => {
      const q = norm(search.value.trim());
      search.closest('.menu')?.classList.toggle('is-searching', !!q);
      if (!q) {
        tabs.forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === lastTab)));
        showList(lastTab, false);
        return;
      }
      const words = q.split(/\s+/);
      const seen = new Set();
      const hits = dishes.filter(li => {
        const t = norm(li.textContent);
        if (!words.every(w => t.includes(w)) || seen.has(t)) return false;
        seen.add(t); return true;
      });
      results.innerHTML = hits.length
        ? hits.map(li => li.outerHTML).join('')
        : '<li class="menu__none"><span>Nothing by that name here. Try the full menu below, or ask us on WhatsApp.</span></li>';
      tabs.forEach(b => b.setAttribute('aria-selected', 'false'));
      showList('search', false);
    });
  }

  /* ================================================================
     THE SHEET — book a table, or leave feedback.
     Each writes a WhatsApp message to the branch. When a reservation
     platform is chosen, set bookingUrl and "Book a table" opens it
     instead (feedback stays on WhatsApp).
     ================================================================ */
  const BRANCHES = {
    rosebank: {
      name: 'MY Diners Rosebank', where: 'Rosebank, Johannesburg',
      wa: '27797222048', tel: '+27102039572', telShown: '010 203 9572',
      review: 'https://www.google.com/maps/search/?api=1&query=MY+Diners+Rosebank+The+Zone+Oxford+Road+Rosebank',
      bookingUrl: ''
    },
    claremont: {
      name: 'MY Diners on Main', where: 'Claremont, Cape Town',
      wa: '27825675940', tel: '+27824902929', telShown: '082 490 2929',
      review: 'https://www.google.com/maps/search/?api=1&query=MY+Diners+on+Main+91+Main+Road+Claremont+Cape+Town',
      bookingUrl: ''
    }
  };
  const MODES = {
    book:     { kicker: 'Your table’s waiting', title: 'Book a table',          send: 'Send on WhatsApp', name: 'Your name' },
    feedback: { kicker: 'Straight to management',   title: 'How did we do?',        send: 'Send feedback on WhatsApp', name: 'Your name (optional)' }
  };

  const sheet = $('#sheet'), form = $('#sheetForm');
  if (sheet && form && typeof sheet.showModal === 'function') {
    let mode = 'book';
    const today = new Date();
    const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    $$('input[type="date"]', form).forEach(i => { i.min = iso(today); });

    const branchOf = () => form.elements.branch.value;
    const syncReview = () => {
      const b = BRANCHES[branchOf()];
      $('#sheetReview').href = b ? b.review : 'https://www.google.com/maps/search/?api=1&query=MY+Diners';
    };

    function setMode(m) {
      mode = MODES[m] ? m : 'book';
      const t = MODES[mode];
      $('#sheetKicker').textContent = t.kicker;
      $('#sheetTitle').textContent = t.title;
      $('#sheetSendText').textContent = t.send;
      $('#nameLabel').textContent = t.name;
      form.elements.name.required = mode !== 'feedback';
      $$('.sheet__modes button', sheet).forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode)));
      /* only the fields for this mode take part: the others are hidden
         and disabled, so their "required" doesn't block sending */
      $$('[data-for]', form).forEach(g => {
        const on = g.dataset.for.split(' ').includes(mode);
        g.hidden = !on;
        $$('input,select,textarea', g).forEach(el => { el.disabled = !on; });
        if (g.matches('input,select,textarea')) g.disabled = !on;
      });
      syncReview();
    }

    function openSheet(m, branch) {
      form.reset();
      $('#sheetDone').hidden = true;
      $('#sheetBody').hidden = false; $('.sheet__foot', sheet).hidden = false; $('.sheet__modes', sheet).hidden = false;
      if (branch && form.querySelector(`input[name="branch"][value="${branch}"]`)) {
        form.querySelector(`input[name="branch"][value="${branch}"]`).checked = true;
      }
      setMode(m || 'book');
      sheet.showModal();
      document.documentElement.classList.add('is-locked');
      window.__lenis?.stop();
    }
    const closeSheet = () => sheet.close();
    sheet.addEventListener('close', () => {
      document.documentElement.classList.remove('is-locked');
      window.__lenis?.start();
      if (/^#(book|feedback)$/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    });
    /* a click on the backdrop closes it */
    sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
    $$('[data-close]', sheet).forEach(b => b.addEventListener('click', closeSheet));
    $$('.sheet__modes button', sheet).forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
    form.addEventListener('change', e => { if (e.target.name === 'branch') syncReview(); });

    /* every "Book a Table" on the page. Registered before Lenis's
       anchor handler, so it can stop that from scrolling the page. */
    $$('[data-book]').forEach(a => a.addEventListener('click', e => {
      e.preventDefault();
      e.stopImmediatePropagation();
      openSheet(a.dataset.mode, a.dataset.branch);
    }));

    /* links from the Instagram bio or a QR code on the table */
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (h === 'book') openSheet('book');
      else if (h === 'feedback') openSheet('feedback');
    };
    fromHash();
    addEventListener('hashchange', fromHash);

    const nice = v => v ? new Date(v + 'T12:00').toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : '';
    const stars = v => v ? '★'.repeat(+v) + '☆'.repeat(5 - v) + ` (${v}/5)` : 'not rated';

    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = form.elements, b = BRANCHES[branchOf()];
      if (!b) return;
      const val = n => (f[n] && f[n].value || '').trim();
      const lines = [];
      if (mode === 'book') {
        lines.push(`Hi ${b.name}! I'd like to book a table.`, '',
          `• Date: ${nice(val('date'))}`, `• Time: ${val('time')}`,
          `• Guests: ${val('guests')}`, `• Occasion: ${val('occasion')}`, `• Name: ${val('name')}`);
        if (val('notes')) lines.push(`• Notes: ${val('notes')}`);
      } else {
        lines.push(`Feedback for ${b.name}`, '',
          `• Food: ${stars(val('food'))}`, `• Service: ${stars(val('service'))}`, '', val('comment'));
        if (val('name')) lines.push('', `From: ${val('name')}`);
      }
      lines.push('', '(Sent from the MY Diners website)');

      const url = mode === 'book' && b.bookingUrl
        ? b.bookingUrl
        : `https://wa.me/${b.wa}?text=${encodeURIComponent(lines.join('\n'))}`;
      window.open(url, '_blank', 'noopener');

      $('#doneBranch').textContent = b.name;
      const tel = $('#doneTel'); tel.href = 'tel:' + b.tel; tel.textContent = b.telShown;
      $('#sheetBody').hidden = true; $('.sheet__foot', sheet).hidden = true; $('.sheet__modes', sheet).hidden = true;
      $('#sheetDone').hidden = false;
    });
  }

  /* "Open now · closes 22:30" on each branch that lists its hours,
     in South African time whatever the visitor's clock says */
  const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const shown = s => s === '24:00' ? 'midnight' : s;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  $$('[data-hours]').forEach(card => {
    const out = $('.branch__open', card);
    let hours;
    try { hours = JSON.parse(card.dataset.hours); } catch { return; }
    if (!out) return;
    const update = () => {
      const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Africa/Johannesburg' }));
      const day = now.getDay(), mins = now.getHours() * 60 + now.getMinutes();
      const today = hours[day];
      let text, open = false;
      if (today && mins >= toMin(today[0]) && mins < toMin(today[1])) {
        open = true; text = `Open now · closes ${shown(today[1])}`;
      } else if (today && mins < toMin(today[0])) {
        text = `Closed · opens ${today[0]} today`;
      } else {
        for (let i = 1; i <= 7; i++) {
          const d = (day + i) % 7;
          if (hours[d]) { text = `Closed · opens ${hours[d][0]} ${i === 1 ? 'tomorrow' : DAYS[d]}`; break; }
        }
      }
      out.textContent = text || '';
      out.classList.toggle('is-open', open);
    };
    update();
    setInterval(update, 60000);
  });

  /* with no scroll effects, the floating Book button is simply on */
  if (!motion) $('#order')?.classList.add('is-on');

  /* things that lean toward the pointer */
  function lean(el, target, deg) {
    if (!el || reduced || !fine) return;
    el.addEventListener('pointermove', e => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
      (target() || el).style.transform = `perspective(900px) rotateY(${x * deg}deg) rotateX(${-y * deg}deg)`;
    });
    el.addEventListener('pointerleave', () => { const t = target() || el; t.style.transform = ''; });
  }
  lean($('#menuCard'), () => $('#menuCard'), 10);

  /* buttons that pull toward the pointer */
  if (fine && !reduced) {
    $$('.btn--solid, .car__nav').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.25}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
      });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  /* ================================================================
     SPECIALS — the 3D carousel
     ================================================================ */
  const car = $('#car');
  let carousel = null;                      // what the biryani traveller needs to know (below)
  if (car) {
    const items = $$('.car__item', car);
    const n = items.length;
    const name = $('#carName'), desc = $('#carDesc'), price = $('#carPrice');
    const idx = $('#carIdx'), total = $('#carTotal'), bar = $('#carBar');
    const home = Math.max(0, items.findIndex(it => it.querySelector('#carBiryani')));
    let active = 0, lastDir = -1, infoTl = null;

    total.textContent = String(n).padStart(2, '0');

    /* where each dish stands relative to the one in front */
    const offsetOf = i => {
      let o = i - active;
      if (n > 2) { o = ((o % n) + n) % n; if (o > n / 2) o -= n; }
      else if (o !== 0) o = -lastDir;          // with two, the other waits on the side it left by
      return o;
    };

    /* the neighbours are hints, not rivals: half size, faint, and far
       enough out to leave clear space around the dish in front. On a
       phone there is no room for them at all. */
    function layout() {
      const phone = innerWidth <= 720;
      const gap = Math.min(innerWidth * 0.4, 600);
      items.forEach((it, i) => {
        const o = offsetOf(i), a = Math.abs(o);
        const shown = a === 0 || (a === 1 && !phone);
        it.dataset.pos = o;
        it.style.zIndex = o === 0 ? 3 : 1;
        it.style.transform = `translateX(${o * gap}px) rotateY(${-o * 24}deg) scale(${a ? 0.5 : 1})`;
        it.style.opacity = shown ? (a ? 0.3 : 1) : 0;
        it.style.filter = a ? 'saturate(.5) blur(2px)' : 'none';
        it.style.pointerEvents = shown ? '' : 'none';
        it.setAttribute('aria-hidden', String(o !== 0));
      });
    }

    function info(quiet) {
      const it = items[active];
      const set = () => {
        name.textContent = it.dataset.name;
        desc.textContent = it.dataset.desc;
        price.textContent = it.dataset.price;
      };
      idx.textContent = String(active + 1).padStart(2, '0');
      bar.style.width = ((active + 1) / n * 100) + '%';
      if (!motion) return set();
      if (quiet) {
        if (infoTl) infoTl.kill();
        gsap.set([name, desc, price], { opacity: 1, y: 0 });
        return set();
      }
      infoTl = gsap.timeline()
        .to([name, desc, price], { opacity: 0, y: 14, duration: 0.25, ease: 'power2.in', stagger: 0.03 })
        .add(set)
        .to([name, desc, price], { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06 });
    }

    /* the word hops, letter by letter, every time the dish changes */
    const word = $('#carWord');
    word.innerHTML = word.textContent.split('').map(c => `<span class="cw">${c}</span>`).join('');
    const hop = () => motion && gsap.fromTo($$('.cw', word), { yPercent: 0 },
      { keyframes: [{ yPercent: -14, duration: 0.22, ease: 'power2.out' }, { yPercent: 0, duration: 0.5, ease: 'bounce.out' }], stagger: 0.035 });

    function go(dir) {
      lastDir = dir;
      active = (active + dir + n) % n;
      layout(); info(); hop();
    }

    $('#carPrev').addEventListener('click', () => go(-1));
    $('#carNext').addEventListener('click', () => go(1));
    items.forEach((it, i) => it.addEventListener('click', () => {
      const o = offsetOf(i);
      if (o) go(o > 0 ? 1 : -1);
    }));

    /* swipe / drag */
    let downX = null;
    car.addEventListener('pointerdown', e => { if (!e.target.closest('button')) downX = e.clientX; });
    addEventListener('pointerup', e => {
      if (downX === null) return;
      const dx = e.clientX - downX; downX = null;
      if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
    });

    /* arrow keys, while it is on screen */
    let onScreen = false;
    new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; }, { threshold: 0.4 }).observe(car);
    addEventListener('keydown', e => {
      if (!onScreen || e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    });

    /* the dish in front leans toward the pointer */
    lean(car, () => $('.car__item[data-pos="0"] .car__tilt', car), 18);

    layout();
    addEventListener('resize', layout);

    /* the biryani traveller turns the carousel back to the biryani once
       you are up in About and the dishes are out of sight, so the next
       trip down lands it in front. No sweep: the dishes just stand in
       their new places. */
    carousel = {
      atHome: () => active === home,
      outOfSight: () => items[active].getBoundingClientRect().top >= innerHeight,
      goHome() {
        items.forEach(it => { it.style.transition = 'none'; });
        lastDir = -1; active = home;
        layout(); info(true);
        void car.offsetWidth;               // the jump lands before the transitions come back
        items.forEach(it => { it.style.transition = ''; });
      }
    };
  }

  /* ================================================================
     THE SPIRALS — type running along a path
     Each path starts well off to the left, so the text can be walked
     along it with a positive startOffset, which every browser draws.
     The line is repeated to cover the path, and its offset wraps by
     exactly one repeat, so the loop has no seam.
     ================================================================ */
  const LEAD = 1560;                         // path length before it comes on screen
  const snakes = [
    { text: $('#snakeText'), path: $('#snakePath'), speed: 70 }
  ].filter(s => s.text && s.path);

  /* phones get their own route (data-sm-viewbox / data-sm-d in the
     markup), so the whole band fits the screen instead of being cropped */
  const smSnake = matchMedia('(max-width: 720px)');
  snakes.forEach(s => {
    const svg = s.path.ownerSVGElement;
    s.unitText = s.text.textContent;
    s.shapes = {
      lg: [svg.getAttribute('viewBox'), s.path.getAttribute('d')],
      sm: [svg.dataset.smViewbox, s.path.dataset.smD]
    };
  });
  function shapeSnake(s) {
    const [viewBox, d] = s.shapes[smSnake.matches && s.shapes.sm[1] ? 'sm' : 'lg'];
    s.path.ownerSVGElement.setAttribute('viewBox', viewBox);
    s.path.setAttribute('d', d);
  }
  snakes.forEach(shapeSnake);

  function fillSnake(s) {
    shapeSnake(s);
    const svg = s.path.ownerSVGElement;
    const unitText = s.unitText;
    const probe = document.createElementNS('http://www.w3.org/2000/svg', 'text');
    probe.setAttribute('class', s.text.parentNode.getAttribute('class'));
    probe.textContent = unitText;
    svg.appendChild(probe);
    s.unit = probe.getComputedTextLength() || 800;
    probe.remove();
    s.base = LEAD - s.unit;
    const reps = Math.ceil((s.path.getTotalLength() - s.base) / s.unit) + 1;
    s.text.textContent = unitText.repeat(reps);
    s.offset = 0;
    s.text.setAttribute('startOffset', s.base.toFixed(1));
  }
  const startSnakes = () => {
    snakes.forEach(fillSnake);
    smSnake.addEventListener('change', () => snakes.forEach(fillSnake));
    if (reduced) return;
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const boost = 1 + Math.min(4, Math.abs(window.__lenisVelocity || 0) * 0.08);
      snakes.forEach(s => {
        s.offset = (((s.offset + s.speed * boost * dt) % s.unit) + s.unit) % s.unit;
        s.text.setAttribute('startOffset', (s.base + s.offset).toFixed(1));
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(startSnakes);

  /* the route on the map is revealed through a mask, so it can keep
     its dotted stroke while it draws */
  const route = $('#route');
  let routeMask = null;
  if (route) {
    const ns = 'http://www.w3.org/2000/svg', svg = route.ownerSVGElement;
    const defs = document.createElementNS(ns, 'defs');
    const mask = document.createElementNS(ns, 'mask');
    mask.setAttribute('id', 'routeMask');
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    routeMask = document.createElementNS(ns, 'path');
    routeMask.setAttribute('d', route.getAttribute('d'));
    Object.entries({ fill: 'none', stroke: '#fff', 'stroke-width': '24', 'stroke-linecap': 'round', pathLength: '1', 'stroke-dasharray': '1', 'stroke-dashoffset': reduced ? '0' : '1' })
      .forEach(([k, v]) => routeMask.setAttribute(k, v));
    mask.appendChild(routeMask); defs.appendChild(mask); svg.prepend(defs);
    route.setAttribute('mask', 'url(#routeMask)');
  }

  if (!motion) return;

  /* ================================================================ */
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, touchMultiplier: 1.3 });
    window.__lenis = lenis;           // the sheet pauses it while it is open
    lenis.on('scroll', e => { window.__lenisVelocity = e.velocity; ScrollTrigger.update(); });
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    }));
  }

  /* nav: the brand bows out and the order pill drops in once About
     has covered the hero */
  const nav = $('#nav'), order = $('#order');
  ScrollTrigger.create({
    trigger: '#about', start: 'top 12%',
    onEnter: () => { nav.classList.add('is-past'); order?.classList.add('is-on'); },
    onLeaveBack: () => { nav.classList.remove('is-past'); order?.classList.remove('is-on'); }
  });
  /* once About has covered the hero, its petals and sticker stop */
  const stageEl = $('#top');
  if (stageEl) ScrollTrigger.create({
    trigger: '#about', start: 'top top',
    onEnter: () => stageEl.classList.add('is-off'),
    onLeaveBack: () => stageEl.classList.remove('is-off')
  });

  /* --- split helpers ---------------------------------------------- */
  function splitChars(el) {
    const chars = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = node => {
      Array.from(node.childNodes).forEach(nd => {
        if (nd.nodeType === 3) {
          const frag = document.createDocumentFragment();
          nd.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const wd = document.createElement('span');
            wd.className = 'wd'; wd.setAttribute('aria-hidden', 'true');
            for (const c of part) {
              const ch = document.createElement('span');
              ch.className = 'ch'; ch.textContent = c;
              wd.appendChild(ch); chars.push(ch);
            }
            frag.appendChild(wd);
          });
          nd.replaceWith(frag);
        } else if (nd.nodeType === 1) walk(nd);
      });
    };
    walk(el);
    return chars;
  }

  function splitWords(el, cls, inner) {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(w => inner
      ? `<span class="${cls}" aria-hidden="true"><span>${w}</span></span>`
      : `<span class="${cls}" aria-hidden="true">${w}</span>`).join(' ');
    return $$(inner ? `.${cls} > span` : `.${cls}`, el);
  }

  /* --- about: letters grow out of dots ---------------------------- */
  const aboutText = $('[data-chars]');
  if (aboutText) {
    const chars = splitChars(aboutText);
    gsap.fromTo(chars,
      { scale: 0.12, opacity: 0.35, yPercent: 35 },
      {
        scale: 1, opacity: 1, yPercent: 0, ease: 'power2.out',
        stagger: { each: 0.012 },
        scrollTrigger: { trigger: aboutText, start: 'top 92%', end: 'bottom 55%', scrub: 0.5 }
      });
  }

  gsap.fromTo('#pot', { yPercent: 38, scale: 0.88 }, {
    yPercent: 0, scale: 1, ease: 'none',
    scrollTrigger: { trigger: '#pot', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 }
  });

  /* --- the biryani travels from About into the carousel -------------
     The way naughtyberry's cup does: one dish, carried down the page
     between the two places it sits. It is a single image laid over the
     page in document coordinates, flown from the About slot to the
     carousel's first slot while the two real images stand hidden, so
     there is only ever one biryani on screen. Its path is read off the
     two slots every frame, so it lands wherever the carousel has put
     the biryani, and flies home again on the way back up.             */
  const potImg = $('#potImg'), carBir = $('#carBiryani');
  if (potImg && carBir) {
    const pot = $('#pot');
    const trav = new Image();
    trav.className = 'traveller'; trav.alt = ''; trav.setAttribute('aria-hidden', 'true');
    trav.src = carBir.getAttribute('src');
    document.body.appendChild(trav);

    /* the dish's visible box inside an img, allowing for object-fit:
       contain, in document coordinates */
    const content = img => {
      const r = img.getBoundingClientRect();
      const ar = (img.naturalWidth / img.naturalHeight) || (1200 / 846);
      let w = r.width, h = r.width / ar;
      if (h > r.height) { h = r.height; w = h * ar; }
      return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, w, h };
    };
    const mix = (a, b, t) => a + (b - a) * t;

    let p = 0, state = '', fly = true, drawn = 0;
    const place = () => {
      /* it only flies while it is the dish in front of the carousel.
         Turn the carousel to another dish and the two stand apart: the
         bowl stays in About and the carousel keeps the dish you chose
         (flying it to a side slot sent it off the edge of the screen).
         Back up in About, with the dishes out of sight, the carousel is
         quietly turned back to the biryani, so the next trip down flies.
         Turned back to the biryani part way, it waits for either end
         before it flies again, rather than jump into the air. */
      if (carousel && !carousel.atHome()) {
        fly = false;
        if (p <= 0 && carousel.outOfSight()) { carousel.goHome(); fly = true; }
      } else if (!fly && (p <= 0 || p >= 1)) fly = true;

      const now = !fly ? 'apart' : p <= 0 ? 'home' : p >= 1 ? 'landed' : 'flying';
      if (now !== state) {
        state = now;
        potImg.style.visibility = now === 'home' || now === 'apart' ? '' : 'hidden';
        carBir.style.visibility = now === 'landed' || now === 'apart' ? '' : 'hidden';
        pot.classList.toggle('is-away', now === 'flying' || now === 'landed');
        trav.style.visibility = now === 'flying' ? 'visible' : 'hidden';
      }
      if (now !== 'flying') return;
      const a = content(potImg), b = content(carBir);
      const arc = Math.sin(Math.PI * p);          // 0 at both ends, 1 half way
      const e = p * p * (3 - 2 * p);
      const phone = innerWidth <= 720;
      const grow = phone ? 0.04 : 0.14;
      const w = mix(a.w, b.w, e) * (1 + grow * arc);
      /* it is drawn once, at the largest size it reaches, and scaled down
         from there: setting its width every frame made the browser lay
         it out and repaint its shadow every frame, which is what lagged */
      const big = Math.max(a.w, b.w) * (1 + grow);
      if (big > drawn || big < drawn * 0.85) { drawn = big; trav.style.width = drawn.toFixed(1) + 'px'; }
      const h = drawn * a.h / a.w;
      /* straight down it moves with the scroll, so it holds its place
         on screen; it swings out to the side and tips toward you on the
         way, and is square again by the time it lands. The swing never
         takes it past the edge of the screen: tilted and tipped it is
         wider than it is flat, so that is the width it is kept inside. */
      const turn = arc * 9 * Math.PI / 180, tip = arc * 22 * Math.PI / 180;
      const hw = w * a.h / a.w;
      const half = (w * Math.cos(turn) + hw * Math.sin(turn)) / 2 * (900 / (900 - hw / 2 * Math.sin(tip)));
      const mid = mix(a.x, b.x, p);
      const room = Math.max(0, document.documentElement.clientWidth - 12 - (mid - scrollX) - half);
      const x = mid + arc * Math.min(innerWidth * 0.2, 280, room);
      const y = mix(a.y, b.y, p);
      trav.style.transform = `translate(${(x - drawn / 2).toFixed(1)}px, ${(y - h / 2).toFixed(1)}px) perspective(900px) rotateX(${(arc * 22).toFixed(2)}deg) rotate(${(arc * -9).toFixed(2)}deg) scale(${(w / drawn).toFixed(4)})`;
    };

    ScrollTrigger.create({
      trigger: pot, start: 'center 50%',
      endTrigger: '#car', end: 'center 50%',
      onUpdate: self => { p = self.progress; },
      onRefresh: self => { p = self.progress; }
    });
    gsap.ticker.add(place);
  }

  /* --- specials: the controls rise in (the stage itself stays put, so
     the biryani has somewhere to land) ------------------------------- */
  gsap.from('.car__foot', {
    y: 30, opacity: 0, duration: 0.9, ease: 'power3.out',
    scrollTrigger: { trigger: '#car', start: 'top 70%' }
  });
  gsap.from($$('.cw'), {
    yPercent: 100, opacity: 0, duration: 0.8, ease: 'power3.out', stagger: 0.05,
    scrollTrigger: { trigger: '#car', start: 'top 80%' }
  });

  /* --- statements: word by word ------------------------------------ */
  $$('[data-words]').forEach(el => {
    const words = splitWords(el, 'w', true);
    gsap.fromTo(words, { yPercent: 110 }, {
      yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.04,
      scrollTrigger: { trigger: el, start: 'top 82%', toggleActions: 'play none none reverse' }
    });
  });

  /* ...and filling in, the way naughtyberry's story does */
  $$('[data-fill]').forEach(el => {
    const words = splitWords(el, 'fw', false);
    gsap.fromTo(words, { color: 'rgba(202,47,96,.28)' }, {
      color: '#3A312C', ease: 'none', stagger: 0.1,
      scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom 45%', scrub: 0.4 }
    });
  });

  /* --- menu rows land one after another ---------------------------- */
  gsap.from('.menu__list.is-on li', {
    yPercent: 70, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.06,
    scrollTrigger: { trigger: '.menu__lists', start: 'top 80%' }
  });

  /* --- reviews ------------------------------------------------------ */
  /* the camera arrives. Each depth travels at its own rate as the
     section comes up: the room (far) a little less than the page, him
     (near) a little more, so the space between them shows. The word
     swings up from flat into his hands. Transforms only. */
  const revIn = () => ({ trigger: '#reviews', start: 'top bottom', end: 'top top', scrub: 0.6 });
  gsap.fromTo('#revRoom', { yPercent: -5 }, { yPercent: 0, ease: 'none', scrollTrigger: revIn() });
  gsap.fromTo('#revHim', { yPercent: 22 }, { yPercent: 0, ease: 'none', scrollTrigger: revIn() });
  const revWord = $('#revWord');
  if (revWord) {
    /* the same perspective as the CSS (160cqw of his box) */
    const persp = () => ($('#revHim').offsetWidth || 900) * 1.6;
    gsap.fromTo(revWord,
      { rotationX: 78, yPercent: 35, transformPerspective: persp, transformOrigin: '50% 100%' },
      { rotationX: 24, yPercent: 0, transformPerspective: persp, ease: 'power2.out',
        scrollTrigger: { trigger: '#reviews', start: 'top 70%', end: 'top top', scrub: 0.6, invalidateOnRefresh: true } });
  }
  /* on a desk, the pointer moves the camera a little: the room slides
     against him, the way a real room would behind someone close */
  if (fine && $('#revStage')) {
    const roomX = gsap.quickTo('#revRoom', 'xPercent', { duration: 0.9, ease: 'power3' });
    const roomY = gsap.quickTo('#revRoom', 'y', { duration: 0.9, ease: 'power3' });
    const himX  = gsap.quickTo('#revHim', 'x', { duration: 0.9, ease: 'power3' });
    $('#reviews').addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      roomX(-nx * 3.2); roomY(-ny * 14); himX(nx * 22);
    }, { passive: true });
  }
  /* the little comments only fall while the section is on screen */
  const reviewsEl = $('#reviews');
  if (reviewsEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => reviewsEl.classList.toggle('is-live', e.isIntersecting))
      .observe(reviewsEl);
  }
  /* the cards drop out of his hands one at a time while the section
     is pinned, and land in their slots: left-column cards from his
     left hand, right-column from his right (on a phone, whichever
     hand is nearer). Each starts tiny at the fingertip, falls with
     gravity (y eases in) while it drifts out to its slot (x eases
     out) and tumbles, then settles at its tilt. Measured in layout
     (offsets, not rects) so the transforms don't skew it */
  const cards = $$('.review');
  const him = $('#revHim');
  if (cards.length && him) {
    /* fingertips, as fractions of the cut-out (see .drop in the CSS) */
    const HANDS = [[0.28, 0.12], [0.69, 0.14]];
    const from = c => {
      const pin = him.parentNode.parentNode;          // .reviews__pin
      const hw = him.offsetWidth, hh = him.offsetHeight;
      const left = pin.offsetWidth / 2 - 0.535 * hw;  // his translate:-53.5%
      const top = pin.offsetHeight - hh;
      const cx = c.offsetLeft + c.offsetWidth / 2, cy = c.offsetTop + c.offsetHeight / 2;
      const hands = HANDS.map(([fx, fy]) => [left + fx * hw, top + fy * hh]);
      const [hx, hy] = hands.reduce((a, b) => (Math.abs(b[0] - cx) < Math.abs(a[0] - cx) ? b : a));
      return { x: hx - cx, y: hy - cy };
    };
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '#reviews', start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true }
    });
    cards.forEach((c, i) => {
      const tilt = parseFloat(c.dataset.tilt) || 0;
      const at = i * 0.8;
      tl.fromTo(c, { x: () => from(c).x, scale: 0.12, rotate: tilt * 9 },
          { x: 0, scale: 1, rotate: tilt * 0.5, duration: 1, ease: 'power2.out' }, at)
        .fromTo(c, { y: () => from(c).y }, { y: 0, duration: 1, ease: 'power2.in' }, at)
        .fromTo(c, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none' }, at)
        /* a small bounce as it lands */
        .to(c, { keyframes: { y: [0, -10, 0] }, duration: 0.3, ease: 'power1.out' }, at + 1);
    });
    tl.to({}, { duration: 1 });              // a beat with all six up before it lets go
  }

  /* --- footer: the word comes up, then Masala Bhai rises behind it -- */
  if ($('#footSign')) {
    gsap.timeline({ scrollTrigger: { trigger: '#footSign', start: 'top 95%', end: 'bottom bottom', scrub: 0.6 } })
      .fromTo('.foot__word .fl', { yPercent: 100 }, { yPercent: 0, ease: 'power3.out', stagger: 0.04, duration: 0.6 }, 0)
      .fromTo('#footBhai', { xPercent: -50, x: 0, yPercent: 70 }, { xPercent: -50, x: 0, yPercent: 12, ease: 'power2.out', duration: 1 }, 0.25);
  }

  /* --- visit: the line closes up, the route draws, the pins drop ---- */
  $$('[data-track]').forEach(el => {
    gsap.fromTo(el, { letterSpacing: '0.45em', opacity: 0.25 }, {
      letterSpacing: '0em', opacity: 1, ease: 'none',
      scrollTrigger: { trigger: el, start: 'top 95%', end: 'top 55%', scrub: 0.5 }
    });
  });
  if (routeMask) {
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#map', start: 'top 80%', end: 'bottom 60%', scrub: 0.6 } });
    tl.from('#pinJhb', { scale: 0, y: -40, duration: 0.15, ease: 'back.out(2)' }, 0.08)
      .to(routeMask, { attr: { 'stroke-dashoffset': 0 }, duration: 0.7, ease: 'none' }, 0.1)
      .from('#pinCpt', { scale: 0, y: -40, duration: 0.15, ease: 'back.out(2)' }, 0.8);
  }

  /* fonts change every measurement above, so re-measure once they land */
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
