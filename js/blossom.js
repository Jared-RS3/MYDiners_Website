/* =====================================================================
   MY Diners — under the blossom
   ---------------------------------------------------------------------
   The hero opens as one shot. The camera starts up in the cherry
   blossom tree and comes down through it, and everything arrives in
   that one move, so nothing has to come in afterwards:

     boughs   blossom.webp (and its soft copy), the tree cut out of the
              old hero still, sweep up and out of frame, the nearer the
              faster (the nearest are out of focus). Each is flipped or
              turned so the edge where the tree ran off that photo
              always sits on an edge of the frame, or above it
     petals   pour down with the camera (js/ambience.js reads its speed
              from window.__heroCam)
     title    its letters fall out of the blossom with the petals,
              swaying and turning over like them, and settle into the
              headline one after another as the camera lands
     hero     everything it lands on rises into view from below: the
              copy and the arch into the restaurant. They are two
              layers (the light and the petals fall between them), so
              both get the same move

   c is how far up the camera is looking, in frame heights. Everything
   moves by c times its nearness, so a frame only ever changes
   transforms and opacity (nothing is laid out per frame).

   loader.js waits for window.heroDescent.ready, then calls play() as
   its card slides away. Once landed, scrolling carries the hero up a
   little while About covers it. With reduced motion none of this
   runs, and everything is simply in place.
   ===================================================================== */
(() => {
  const root  = document.documentElement;
  const stage = document.getElementById('top');
  const hero  = document.getElementById('hero');
  const img   = document.getElementById('heroImg');
  const title = document.getElementById('heroTitle');
  const back  = document.getElementById('boughs');
  const front = document.getElementById('boughsNear');
  if (!stage || !hero) return;
  const halves = Array.from(hero.children);      // the copy and the scene

  const motion = root.classList.contains('intro');   // not set with reduced motion

  const SHARP = { src: 'assets/blossom.webp', w: 560, h: 1215 };
  const SOFT  = { src: 'assets/blossom-soft.webp', w: 581, h: 1257 };

  const C0   = 0.9;      // how far up the camera starts, in frame heights
  const DUR  = 4600;     // ms for the descent
  const NEAR = { far: 1.05, mid: 1.35, near: 2 };     // how fast each layer passes (the hero is 1)

  /* --- the boughs ---------------------------------------------------
     o   how it is hung. U upright, H hanging from above, T turned so
         its cut edge runs along the top; L / R which side the cut is
     L   its long side, in frame heights
     x   (turned ones) where it starts across, in frame widths
     y   its top when the shot starts, in frame heights. Each one is
         gone above the frame by the time the camera lands, so
         y + its height < C0 * its layer's speed
     stay  (none now) one long enough that its tips would still hang
         into the frame when it lands; the blossom that stays is the
         arch's own (.arch__boughs, CSS)
     a   opacity: the far ones are a little lost in the light */
  const WIDE = [
    { layer: 'far',  o: 'HL', L: 1.00, y: -.18, a: .9 },
    { layer: 'far',  o: 'HR', L: 1.00, y: -.32, a: .88 },
    { layer: 'far',  o: 'T',  L: 1.10, x: .20, y: -.08, a: .82 },
    { layer: 'far',  o: 'TL', L: 1.05, x: .46, y: -.06, a: .85 },
    { layer: 'mid',  o: 'HL', L: 1.35, y: -.55 },
    { layer: 'mid',  o: 'T',  L: 1.25, x: -.04, y: -.05 },
    { layer: 'mid',  o: 'TL', L: 1.20, x: .32, y: -.10 },
    { layer: 'mid',  o: 'HR', L: 1.45, y: -.12 },
    { layer: 'mid',  o: 'UL', L: .85, y: .34 },
    { layer: 'near', o: 'T',  L: 1.50, x: -.06, y: -.20, soft: 1 },
    { layer: 'near', o: 'UR', L: 1.40, y: .30, soft: 1 },
    { layer: 'near', o: 'UL', L: 1.00, y: .78, soft: 1 }      // comes up past the lens halfway down
  ];
  const TALL = [
    { layer: 'far',  o: 'HL', L: .62, y: -.20, a: .88 },
    { layer: 'far',  o: 'HR', L: .58, y: -.12, a: .88 },
    { layer: 'far',  o: 'T',  L: .55, x: -.20, y: -.05, a: .85 },
    { layer: 'mid',  o: 'HL', L: .78, y: -.30 },
    { layer: 'mid',  o: 'T',  L: .60, x: -.15, y: -.06 },
    { layer: 'mid',  o: 'HR', L: .85, y: -.25 },
    { layer: 'mid',  o: 'UL', L: .62, y: .45 },
    { layer: 'near', o: 'TL', L: .75, x: -.35, y: -.12, soft: 1 },
    { layer: 'near', o: 'UR', L: .90, y: .62, soft: 1 },
    { layer: 'near', o: 'UL', L: .80, y: .95, soft: 1 }
  ];
  /* [degrees, flip x, flip y]: the sprite's cut edge is its left side */
  const TURN = { UL: [0, 1, 1], UR: [0, -1, 1], HL: [0, 1, -1], HR: [0, -1, -1], T: [90, 1, 1], TL: [90, 1, -1] };

  const layers = {};
  if (back && front) {
    ['far', 'mid'].forEach(k => { layers[k] = back.appendChild(document.createElement('div')); });
    layers.near = front.appendChild(document.createElement('div'));
  }

  /* --- the headline, one letter at a time ---------------------------
     Each letter falls for FALL of the descent and lands at its own
     moment, roughly in reading order, so the words form as they
     settle. A fixed seed: the fall is the same every visit. */
  const letters = [];
  if (title) {
    title.setAttribute('aria-label', title.textContent.replace(/\s+/g, ' ').trim());
    title.querySelectorAll('.hw').forEach(w => {
      const text = w.textContent;
      w.textContent = '';
      for (const ch of text) {
        const el = document.createElement('span');
        el.className = 'hl'; el.textContent = ch; el.setAttribute('aria-hidden', 'true');
        w.appendChild(el);
        letters.push({ el, word: w });
      }
    });
  }
  const FALL = .46;
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  letters.forEach((p, i) => {
    p.land  = .6 + .27 * (i / Math.max(1, letters.length - 1)) + (rand() - .5) * .08;
    p.start = p.land - FALL;
    p.amp   = (rand() < .5 ? -1 : 1) * (.45 + rand() * .55);   // sway, in letter widths' worth (scaled on resize)
    p.ph    = rand() * 6.283;
    p.rot   = (rand() - .5) * 56;                               // turned as it comes, degrees
    p.flip  = 35 + rand() * 45;                                 // and tumbling, degrees
    p.dy = 0; p.sway = 0;
  });

  /* --- layout: only on resize ---------------------------------------- */
  let W = 0, H = 0, heroY = 0;

  /* once landed (or with reduced motion) only the one that stays */
  function layoutBoughs(stayOnly) {
    if (!layers.far) return;
    const tall = W / H < 1;
    Object.values(layers).forEach(l => { l.textContent = ''; });
    (tall ? TALL : WIDE).forEach(b => {
      if (stayOnly && !b.stay) return;
      const sp = b.soft ? SOFT : SHARP;
      const [rot, fx, fy] = TURN[b.o];
      const hs = b.L * H, ws = hs * sp.w / sp.h;
      const vw = rot ? hs : ws, vh = rot ? ws : hs;     // its box on screen, once turned
      const over = .02 * W;                              // the cut edge tucks past the frame
      const vx = 'x' in b ? b.x * W : fx > 0 ? -over : W - vw + over;
      const vy = b.y * H;
      const el = new Image();
      el.alt = ''; el.decoding = 'async'; el.src = sp.src;
      if (b.stay) el.className = 'is-stay';
      el.style.cssText = `width:${ws}px;height:${hs}px;left:${vx + (vw - ws) / 2}px;top:${vy + (vh - hs) / 2}px;` +
        `transform:rotate(${rot}deg) scale(${fx},${fy});opacity:${b.a || 1}`;
      layers[b.layer].appendChild(el);
    });
  }

  /* each letter starts just above the frame, over its own place. Its
     place is measured with the hero at rest (heroY is where the hero
     is drawn right now) */
  function layoutLetters() {
    if (!title) return;
    const size = parseFloat(getComputedStyle(title).fontSize) || 100;
    const top = stage.getBoundingClientRect().top;
    letters.forEach(p => {
      const bottom = p.word.getBoundingClientRect().bottom - top - heroY;
      p.dy = -(bottom + .1 * H);
      p.sway = p.amp * size * .5;
    });
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h;
    layoutBoughs(state === 'rest');
    if (state !== 'rest') layoutLetters();
    kick();
  }

  /* --- the camera ---------------------------------------------------- */
  function bezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    return x => {
      let t = x;
      for (let i = 0; i < 8; i++) {
        const d = (3 * ax * t + 2 * bx) * t + cx;
        if (Math.abs(d) < 1e-6) break;
        t -= (((ax * t + bx) * t + cx) * t - x) / d;
      }
      t = Math.min(1, Math.max(0, t));
      return ((ay * t + by) * t + cy) * t;
    };
  }
  /* it lingers in the blossom while the loader's card lifts, glides,
     and takes a long time to settle */
  const ease = bezier(.45, 0, .12, 1);

  let state = motion ? 'wait' : 'rest';
  let t0 = 0, lastY = null, lastT = 0, raf = 0, covered = false;
  const cam = window.__heroCam = { y: 0, v: 0, t: 0 };

  /* u: how far through the descent; c: where the camera is. The
     letters are inside the hero, which is already c frames down, so a
     letter's own offset takes that back off while it is still falling,
     and is nothing once it has landed. */
  function fallLetters(u, c) {
    for (const p of letters) {
      const g = Math.min(1, (u - p.start) / FALL);
      if (g <= 0) {
        if (p.on !== false) { p.el.style.opacity = '0'; p.on = false; }
        continue;
      }
      p.on = true;
      const L = 1 - Math.pow(1 - g, 2.2), k = 1 - L;       // falls, then settles softly
      const y = k * (p.dy - c * H);
      const x = k * p.sway * Math.sin(g * 6.5 + p.ph);
      const rz = k * (p.rot + 12 * Math.sin(g * 5 + p.ph));
      const ry = k * p.flip * Math.sin(g * 4.4 + p.ph * .7);
      p.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rz.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(${(1 + .3 * k).toFixed(3)})`;
      p.el.style.opacity = Math.min(1, g * 3).toFixed(2);
    }
  }

  function land() {
    state = 'rest';
    stage.classList.add('is-in', 'is-landed');
    /* the boughs that passed go, so their layers are freed */
    Object.values(layers).forEach(l => l.querySelectorAll('img:not(.is-stay)').forEach(i => i.remove()));
    letters.forEach(p => { p.el.style.transform = ''; p.el.style.opacity = ''; });
  }

  function frame(now) {
    raf = 0;
    if (!H) return;
    let c = 0, u = 1;
    if (state === 'wait') { c = C0; u = 0; }
    else if (state === 'play') {
      u = Math.min(1, (now - t0) / DUR);
      c = C0 * (1 - ease(u));
      if (u >= .7) stage.classList.add('is-in');
      if (u >= 1) land();
    }

    /* once landed, scrolling carries the hero up a little while About
       slides up over it */
    const s = motion ? Math.min(1.2, Math.max(0, window.scrollY / H)) : 0;
    if ((s > 1) !== covered) { covered = s > 1; stage.classList.toggle('is-covered', covered); }
    if (s > 1.15 && state === 'rest') { cam.v = 0; return; }   // covered: nothing to move

    const y = c - .12 * s;                           // the hero, in frame heights (down is +)
    heroY = y * H;
    const ht = `translate3d(0,${heroY.toFixed(1)}px,0)`;
    for (const h of halves) h.style.transform = ht;

    if (state !== 'rest') fallLetters(u, c);
    /* the boughs; once landed only the one that stays is left, and
       the breeze is its own (CSS). Scrolling lifts it away first. */
    const sec = now / 1000;
    for (const k in layers) {
      const d = NEAR[k];
      const sway = state === 'rest' ? 0 : Math.sin(sec * (1.3 - d * .3) + d * 2) * 5 * d * Math.min(1, c / C0 * 3);
      layers[k].style.transform = `translate3d(${sway.toFixed(1)}px,${((-(C0 - c) * d - .3 * s) * H).toFixed(1)}px,0)`;
    }

    /* how fast the world is moving up the screen, for the petals */
    const dt = lastT ? (now - lastT) / 1000 : 0;
    cam.v = lastY !== null && dt > 0 && dt < .1 ? (lastY - y) / dt : 0;
    cam.y = y; cam.t = now;
    lastY = y; lastT = now;

    if (state === 'play') raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }

  function play() {
    if (state !== 'wait') return;
    /* reloaded halfway down the page: there is no shot to see */
    if (window.scrollY > (H || innerHeight)) { land(); kick(); return; }
    state = 'play';
    t0 = performance.now();
    kick();
  }

  /* --- go ------------------------------------------------------------ */
  addEventListener('scroll', kick, { passive: true });
  new ResizeObserver(resize).observe(stage);
  resize();
  /* the headline's face changes the letters' places once it is in */
  if (document.fonts) document.fonts.ready.then(() => { if (state !== 'rest') layoutLetters(); });

  if (state === 'rest') { stage.classList.add('is-in', 'is-landed'); return; }

  const decode = el => (!el ? Promise.resolve() : el.complete && el.naturalWidth ? Promise.resolve() : new Promise(ok => {
    el.addEventListener('load', ok, { once: true });
    el.addEventListener('error', ok, { once: true });
  })).then(() => el && el.decode ? el.decode().catch(() => {}) : null);
  const sprite = src => { const i = new Image(); i.src = src; return decode(i); };
  window.heroDescent = {
    ready: Promise.all([decode(img), sprite(SHARP.src), sprite(SOFT.src), sprite('assets/arch-bough.webp')]),
    play
  };
  /* if the loader never calls, play anyway */
  setTimeout(play, 9000);
})();
