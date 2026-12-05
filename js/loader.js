/* =====================================================================
   MY Diners — the loader, and its handoff to the hero
   ---------------------------------------------------------------------
   A card over the whole page is the sign on the wall at the
   restaurant (title.webp). That sign is the client's logo, so the
   loader signs the logo itself (#wordmark), lights it, and then hands
   it to the hero:

     cut    each letter of #wordmark becomes its own small svg, so each
            can sign in alone and the blur stays letter-sized
     sign   the letters rise out of a blur, one after another
     light  the glow behind them flickers on
     hold   the card waits for the room photo to be decoded
     land   the stone lifts away like a curtain (the glow, which is
            light on the wall, goes with it) while the sign drops into
            the room, growing and turning blossom pink. It lands exactly
            on the hero's logo (both read --mw / --mb in the CSS), and
            .is-landed swaps one for the other. The hero's copy rises in
            while the stone is still uncovering it (.is-in)

   With reduced motion <html> never gets .intro (see the <head>), and
   the card never shows.
   ===================================================================== */
(() => {
  const root   = document.documentElement;
  const loader = document.getElementById('loader');
  const stage  = document.getElementById('top');
  clearTimeout(window.__introBail);
  if (!loader) return;
  if (!root.classList.contains('intro')) return loader.remove();

  const LIGHT = 700;      // ms the glow takes to flicker on (@keyframes lightup)
  const HOLD = 250;       // ms the lit sign rests before it drops
  const MAX = 6500;       // drop by then, whatever is still loading
  const wait = ms => new Promise(ok => setTimeout(ok, ms));

  /* the page stays put under the card, but anyone who tries to scroll
     (or taps) is in a hurry: the sign finishes at once and drops as soon
     as the photo behind it is ready (see skip) */
  const KEYS = [' ', 'PageDown', 'PageUp', 'Home', 'End', 'ArrowDown', 'ArrowUp'];
  const block = e => {
    if (e.type === 'keydown' && !KEYS.includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    skip();
  };
  const opts = { passive: false, capture: true };
  ['wheel', 'touchmove', 'keydown'].forEach(t => window.addEventListener(t, block, opts));
  window.addEventListener('pointerdown', () => skip(), { capture: true, once: true });

  /* --- cut ------------------------------------------------------------ */
  const NS = 'http://www.w3.org/2000/svg';
  const VB = [37.1, 51.0, 1116.3, 386.6];          // #wordmark's viewBox
  const mark = loader.querySelector('.loader__mark');
  const ink = loader.querySelector('.loader__ink');
  const letters = Array.from(document.querySelectorAll('#wordmark path')).map((p, i) => {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', VB.join(' '));
    svg.style.cssText = `left:0;top:0;width:100%;height:100%;--i:${i}`;
    const path = p.cloneNode(true);
    svg.appendChild(path);
    ink.appendChild(svg);
    return { svg, path };
  });
  /* read every box first, then shrink each svg to its own letter */
  letters.forEach(l => { try { l.box = l.path.getBBox(); } catch (e) {} });
  letters.forEach(({ svg, box: b }) => {
    if (!b || !b.width) return;
    svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.width} ${b.height}`);
    svg.style.left   = (b.x - VB[0]) / VB[2] * 100 + '%';
    svg.style.top    = (b.y - VB[1]) / VB[3] * 100 + '%';
    svg.style.width  = b.width / VB[2] * 100 + '%';
    svg.style.height = b.height / VB[3] * 100 + '%';
  });

  /* --- write ---------------------------------------------------------
     The logo is filled script, not strokes, so each letter is written
     through a mask: a fat round pen (white, in the mask) runs along the
     letter's own outline, starting from its leftmost point. Script
     strokes are thin, so by the time the pen is halfway round the
     outline it has covered the whole letter, in the order a hand would
     have laid it down. Each subpath is re-started at its leftmost point
     so the writing runs left to right. Paths are only M / C / Z; on
     anything else (or no getTotalLength) we fall back to the blur-in. */
  const PEN = 44;            // mask pen width, in the logo's own units
  const SPEED = 3.2;         // logo units of outline per ms (~1.35s for the name)
  const REACH = .56;         // share of the outline that writes the letter
  function subpaths(d) {
    const out = [];
    const re = /([MCZ])([^MCZ]*)/g;
    let m, cur = null;
    if (/[^MCZ0-9.,\s-]/i.test(d.replace(/[MCZ]/g, ''))) return null;
    while ((m = re.exec(d))) {
      const n = (m[2].match(/-?\d*\.?\d+/g) || []).map(Number);
      if (m[1] === 'M') { cur = { start: n.slice(0, 2), segs: [] }; out.push(cur); }
      else if (m[1] === 'C' && cur) for (let i = 0; i + 5 < n.length; i += 6) cur.segs.push(n.slice(i, i + 6));
    }
    return out.filter(s => s.segs.length);
  }
  /* the same closed outline, begun at the segment end furthest left */
  function fromLeft({ start, segs }) {
    const pts = [start, ...segs.map(s => [s[4], s[5]])];
    let k = 0;
    pts.forEach((p, i) => { if (p[0] < pts[k][0]) k = i; });
    if (k === pts.length - 1) k = 0;          // the last end is (nearly) the start
    const c = s => `C${s.join(' ')}`;
    const p0 = pts[k];
    return `M${p0[0]} ${p0[1]}` + segs.slice(k).map(c).join('') +
      `L${start[0]} ${start[1]}` + segs.slice(0, k).map(c).join('') + 'Z';
  }
  const strokes = [];        // { el, len } in writing order
  let writable = letters.length > 0;
  letters.forEach(({ svg, path }, li) => {
    if (!writable) return;
    const subs = subpaths(path.getAttribute('d'));
    if (!subs || !subs.length) { writable = false; return; }
    const mask = document.createElementNS(NS, 'mask');
    const id = `pen${li}`;
    mask.id = id;
    mask.setAttribute('maskUnits', 'userSpaceOnUse');
    mask.setAttribute('x', VB[0] - 100); mask.setAttribute('y', VB[1] - 100);
    mask.setAttribute('width', VB[2] + 200); mask.setAttribute('height', VB[3] + 200);
    svg.insertBefore(mask, path);              // in the page, so it can be measured
    const pens = subs.map(s => {
      const pen = document.createElementNS(NS, 'path');
      pen.setAttribute('d', fromLeft(s));
      pen.setAttribute('fill', 'none');
      pen.setAttribute('stroke', '#fff');
      pen.setAttribute('stroke-width', PEN);
      pen.setAttribute('stroke-linecap', 'round');
      pen.setAttribute('stroke-linejoin', 'round');
      mask.appendChild(pen);
      let len = 0, area = 0;
      try { len = pen.getTotalLength(); } catch (e) {}
      const xs = s.segs.map(g => g[4]), ys = s.segs.map(g => g[5]);
      area = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
      return { el: pen, len, area };
    });
    if (pens.some(p => !p.len)) { writable = false; return; }
    /* the body of the letter first, then its dot / counters */
    pens.sort((a, b) => b.area - a.area);
    pens.forEach(p => {
      p.el.style.strokeDasharray = `${p.len} ${p.len}`;
      p.el.style.strokeDashoffset = p.len;
      strokes.push(p);
    });
    path.setAttribute('mask', `url(#${id})`);
  });
  if (!writable) {
    letters.forEach(({ svg, path }) => {
      path.removeAttribute('mask');
      const m = svg.querySelector('mask'); m && m.remove();
    });
  }

  const anims = [];
  function write() {
    loader.classList.add('is-writing');
    let t = 0;
    const runs = strokes.map(({ el, len }) => {
      const dur = Math.max(90, len * REACH / SPEED);
      const a = el.animate([
        { strokeDashoffset: len },
        { strokeDashoffset: len * (1 - REACH), offset: .9 },
        { strokeDashoffset: 0 }
      ], { duration: dur / .9, delay: t, easing: 'linear', fill: 'forwards' });
      anims.push(a);
      t += dur;                      // the next stroke starts as this one is written
      return a.finished.catch(() => {});
    });
    return Promise.race([Promise.all(runs), wait(t + 1200)]).then(() => {
      /* fully inked: let the masks go, so nothing that flies carries one */
      letters.forEach(({ svg, path }) => {
        path.removeAttribute('mask');
        const m = svg.querySelector('mask'); m && m.remove();
      });
    });
  }

  /* --- sign, light ---------------------------------------------------- */
  const last = letters.length ? letters[letters.length - 1].svg : null;
  const signed = wait(80).then(() => {          // a beat of bare stone first
    if (writable) return write();
    loader.classList.add('is-signing');
    return Promise.race([
      last ? new Promise(ok => last.addEventListener('animationend', ok, { once: true })) : null,
      wait(2200)
    ]);
  }).then(() => {
    loader.classList.add('is-signed', 'is-lit');
    return wait(LIGHT + HOLD);
  });

  /* --- skip -----------------------------------------------------------
     A scroll, swipe, scroll key or tap: ink every letter now, light the
     glow, and stop waiting for the slow write-and-hold */
  let skipNow;
  const skipped = new Promise(ok => { skipNow = ok; });
  function skip() {
    if (!skipNow) return;
    anims.forEach(a => { try { a.finish(); } catch (e) {} });
    loader.classList.add('is-signed', 'is-lit');
    skipNow();
    skipNow = null;
  }

  /* --- hold ----------------------------------------------------------- */
  const img = document.getElementById('heroImg');
  const drawn = !img ? Promise.resolve() : (img.complete ? Promise.resolve() : new Promise(ok => {
    img.addEventListener('load', ok, { once: true });
    img.addEventListener('error', ok, { once: true });
  })).then(() => img.decode ? img.decode().catch(() => {}) : null);

  /* --- land ----------------------------------------------------------- */
  let gone = false, landed = false;
  function land() {
    if (landed) return;
    landed = true;
    stage && stage.classList.add('is-landed');
    loader.remove();
  }
  function drop() {
    if (gone) return;
    gone = true;
    ['wheel', 'touchmove', 'keydown'].forEach(t => window.removeEventListener(t, block, opts));
    /* the stone still covers the page: back to the top (if anything
       moved it) so the sign lands on the hero. Only a link to a
       #section opens further down, with no hero to land on */
    if (!location.hash && window.scrollY > 4) {
      window.__lenis ? window.__lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0);
    }
    if (window.scrollY > 4) loader.classList.add('is-away');
    loader.classList.add('is-signed', 'is-out');
    stage && stage.classList.add('is-in');
    mark.addEventListener('transitionend', e => {
      if (e.target === mark && e.propertyName === 'transform') land();
    });
    setTimeout(land, 2000);
  }

  Promise.race([Promise.all([Promise.race([signed, skipped]), drawn]), wait(MAX)]).then(drop);
})();
