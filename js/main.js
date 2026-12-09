/* =====================================================================
   MY Diners — page behaviour
   ---------------------------------------------------------------------
   The loader lives in loader.js (it also opens the hero); nothing
   here touches it.
   (hero.js, the old Masala Bhai goo, is no longer loaded.)
   Below it:

     about      the paragraph assembles letter by letter as you scroll:
                each letter grows out of a dot in its own place
     tikka      one dish, carried down the page from About into the
                carousel's first slot, the way naughtyberry's cup travels
     specials   a 3D carousel. The dish in front leans toward the
                pointer; the others wait, small and faint, at the edges
     spiral     a line of type running along a band over the marble
     reviews    the room, the word and the owner arrive at three
                different speeds, the word swings up into his hands;
                quote cards drop out of his hands one by one and stick
                around him. A phone gets one unpinned screen with a
                row of the quotes to swipe
     occasions  the statement fills in word by word
     visit      a single fade-up on arrival; nothing tied to the scroll
   ===================================================================== */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const motion = !reduced && window.gsap && window.ScrollTrigger;

  /* Choose a review branch without navigating or moving the page. */
  const reviewDialog = $("#reviewDialog");
  if (reviewDialog) {
    let reviewOpener;
    $$("[data-review]").forEach((button) =>
      button.addEventListener("click", () => {
        reviewOpener = button;
        reviewDialog.showModal();
        $("#reviewDialogTitle").focus({ preventScroll: true });
        document.documentElement.classList.add("is-locked");
        window.__lenis?.stop();
      }),
    );
    $("[data-review-close]", reviewDialog).addEventListener("click", () =>
      reviewDialog.close(),
    );
    reviewDialog.addEventListener("click", (event) => {
      if (event.target === reviewDialog) reviewDialog.close();
    });
    $$("a", reviewDialog).forEach((link) =>
      link.addEventListener("click", () => reviewDialog.close()),
    );
    reviewDialog.addEventListener("close", () => {
      if (!$("dialog[open]")) {
        document.documentElement.classList.remove("is-locked");
        window.__lenis?.start();
      }
      reviewOpener?.focus({ preventScroll: true });
    });
  }

  /* Branch pickers: native disclosures, with outside and Escape dismissal. */
  $$(".nav__dropdown").forEach((picker) => {
    const closePicker = (e) => {
      if (!picker.contains(e.target)) picker.open = false;
    };
    document.addEventListener("click", closePicker);
    document.addEventListener("focusin", closePicker);
    picker.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && picker.open) {
        picker.open = false;
        $("summary", picker).focus();
        e.preventDefault();
      }
    });
    $$(".nav__dropdown-menu a", picker).forEach((a) =>
      a.addEventListener("click", () => {
        picker.open = false;
      }),
    );
  });

  /* --- on screen ----------------------------------------------------
     .is-live while an element is on (or within `margin` of) the screen.
     The CSS uses it to pause what loops when nobody can see it (the
     drifting rail, the spinning stickers, the steam, the dishes' bob),
     and to give the Reviews pieces their own layers only while that
     section is near: every layer on the page costs a little on every
     frame, wherever it is. */
  const live = (el, margin, cb, cls = "is-live") => {
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      el.classList.add(cls);
      cb && cb(true);
      return;
    }
    new IntersectionObserver(
      ([e]) => {
        el.classList.toggle(cls, e.isIntersecting);
        cb && cb(e.isIntersecting);
      },
      { rootMargin: margin || "0px" },
    ).observe(el);
  };
  live($("#rail"), "80px 0px");
  live($("#menu"));
  live($("#pot"));
  live($("#car"));
  const reviewsEl = $("#reviews");
  let reviewsPrepared = false;
  live(
    reviewsEl,
    `${Math.ceil(innerHeight * 1.5)}px 0px`,
    (near) => {
      if (!near || reviewsPrepared) return;
      reviewsPrepared = true;
      // Decode the selected picture source before the scene scrolls into view.
      $$("img", reviewsEl).forEach((img) => {
        img.loading = "eager";
        if (img.decode) img.decode().catch(() => {});
      });
    },
    "is-near",
  );

  /* --- small things ------------------------------------------------ */
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  /* the local time in the restaurants */
  const clock = $("#clock");
  const fmt = new Intl.DateTimeFormat("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Africa/Johannesburg",
  });
  const footClock = $("#footClock");
  const tick = () => {
    const t = fmt.format(new Date());
    if (clock) clock.textContent = t;
    if (footClock) footClock.textContent = t;
  };
  if (clock || footClock) {
    tick();
    setInterval(tick, 15000);
  }

  /* the footer's sign-off: one span per letter, so each can hop */
  const footWord = $(".foot__word");
  if (footWord) {
    footWord.innerHTML = footWord.textContent
      .split("")
      .map((c) =>
        c === " "
          ? '<span class="fl fl--gap" aria-hidden="true"></span>'
          : `<span class="fl" aria-hidden="true"><span>${c}</span></span>`,
      )
      .join("");
  }

  /* hero: a few petals off the blossom tree. They start over its
     canopy (where it falls in each crop of the photo) and drift down
     and a little left, each on its own clock, already mid-fall */
  const petals = $("#petals");
  if (petals && !reduced) {
    const upright = matchMedia("(max-aspect-ratio: 1/1)").matches;
    const [x0, x1, y0, y1, n] = upright
      ? [1, 22, 15, 37, 7]
      : [38, 52, 16, 44, 10];
    const r = (a, b) => (a + Math.random() * (b - a)).toFixed(2);
    let html = "";
    for (let i = 0; i < n; i++) {
      const d = r(9, 15);
      html += `<i style="--x:${r(x0, x1)}%;--y:${r(y0, y1)}%;--s:${r(0.6, 1.15)};--d:${d}s;--dl:-${r(0, d)}s;--dx:${r(-16, 6)}vw;--rt:${r(180, 640)}deg"></i>`;
    }
    petals.innerHTML = html;
  }

  /* the drifting row of occasions loops, so it is doubled */
  const track = $(".rail__track");
  if (track && !reduced) {
    $$(".occ", track).forEach((c) => {
      const copy = c.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      track.appendChild(copy);
    });
  }

  /* occasion clips (real Instagram moments): muted is set as a property too, or iOS
     won't play them inline. Only the cards actually on screen play; the rail drifts on
     the compositor, so while it is in view a light timer checks which ones are visible.
     Reduced motion or data saver keeps the posters. */
  const saveData = navigator.connection && navigator.connection.saveData;
  const clips = $$(".occ__img video");
  clips.forEach((v) => {
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
  });
  const rail = $("#rail");
  if (
    clips.length &&
    rail &&
    !reduced &&
    !saveData &&
    "IntersectionObserver" in window
  ) {
    let timer = 0;
    const sync = () => {
      if (document.hidden) return;
      const w = innerWidth;
      clips.forEach((v) => {
        const r = v.getBoundingClientRect();
        const on = r.right > -40 && r.left < w + 40 && r.width > 0;
        if (on && v.paused) {
          if (v.preload !== "auto") v.preload = "auto";
          const p = v.play();
          if (p) p.catch(() => {});
        } else if (!on && !v.paused) v.pause();
      });
    };
    new IntersectionObserver(
      ([e]) => {
        clearInterval(timer);
        if (e.isIntersecting) {
          sync();
          timer = setInterval(sync, 350);
        } else clips.forEach((v) => v.pause());
      },
      { rootMargin: "100px 0px" },
    ).observe(rail);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clips.forEach((v) => v.pause());
    });
  }

  /* a drifting row by hand: the occasions rail, and the review cards
     on a phone. Each drifts on a CSS animation (`name`) that moves its
     doubled track by one set of cards per loop. A sideways drag, swipe
     or trackpad scroll winds that animation's clock instead, so the row
     follows the finger, glides a little after letting go, and a moment
     later drifts on from there. Up and down are left to the page
     (touch-action: pan-y in the CSS). `on()` says whether it applies. */
  function dragDrift(area, track, name, on = () => true) {
    if (!area || !track || reduced || !track.getAnimations) return;
    const drift = () =>
      track.getAnimations().find((a) => a.animationName === name);
    /* how far one loop moves the row: -50% - half a gap */
    const span = () =>
      track.offsetWidth / 2 +
        (parseFloat(getComputedStyle(track).columnGap) || 0) / 2 || 1;
    const nudge = (dx) => {
      const a = drift();
      if (!a) return;
      const dur = a.effect.getComputedTiming().duration;
      const t = (a.currentTime || 0) - (dx * dur) / span();
      a.currentTime = ((t % dur) + dur) % dur;
    };
    let id = null,
      decided = false,
      dragging = false,
      x0 = 0,
      y0 = 0,
      lastX = 0,
      lastT = 0,
      v = 0,
      glide = 0,
      rest = 0;
    const hold = () => {
      clearTimeout(rest);
      cancelAnimationFrame(glide);
      area.classList.add("is-held");
    };
    const letGo = (ms = 1500) => {
      clearTimeout(rest);
      rest = setTimeout(() => area.classList.remove("is-held"), ms);
    };
    area.addEventListener("pointerdown", (e) => {
      if (!on() || (e.pointerType === "mouse" && e.button !== 0)) return;
      id = e.pointerId;
      decided = dragging = false;
      x0 = lastX = e.clientX;
      y0 = e.clientY;
      lastT = e.timeStamp;
      v = 0;
    });
    area.addEventListener("pointermove", (e) => {
      if (e.pointerId !== id) return;
      if (!decided) {
        const dx = Math.abs(e.clientX - x0),
          dy = Math.abs(e.clientY - y0);
        if (dx < 6 && dy < 6) return;
        decided = true;
        if (dy > dx) return (id = null); // scrolling the page
        dragging = true;
        hold();
        area.classList.add("is-dragging");
        try {
          area.setPointerCapture(id);
        } catch (err) {}
      }
      if (!dragging) return;
      const dx = e.clientX - lastX,
        dt = Math.max(1, e.timeStamp - lastT);
      nudge(dx);
      v = 0.8 * (dx / dt) + 0.2 * v;
      lastX = e.clientX;
      lastT = e.timeStamp;
    });
    const end = (e) => {
      if (e.pointerId !== id) return;
      id = null;
      if (!dragging) return;
      dragging = false;
      area.classList.remove("is-dragging");
      if (e.timeStamp - lastT > 90) v = 0; // held still before letting go
      let t = performance.now();
      const step = (now) => {
        const dt = Math.min(48, now - t);
        t = now;
        nudge(v * dt);
        v *= Math.pow(0.94, dt / 16);
        if (Math.abs(v) > 0.02) glide = requestAnimationFrame(step);
        else letGo();
      };
      glide = requestAnimationFrame(step);
    };
    area.addEventListener("pointerup", end);
    area.addEventListener("pointercancel", end);
    area.addEventListener("dragstart", (e) => e.preventDefault());
    /* a trackpad's sideways scroll */
    area.addEventListener(
      "wheel",
      (e) => {
        if (!on() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        hold();
        nudge(-e.deltaX * (e.deltaMode === 1 ? 16 : 1));
        letGo();
      },
      { passive: false },
    );
  }
  dragDrift(rail, track, "rail");

  /* FAQ: one open at a time */
  $$(".qa").forEach((d) =>
    d.addEventListener("toggle", () => {
      if (d.open)
        $$(".qa").forEach((o) => {
          if (o !== d) o.open = false;
        });
    }),
  );

  /* the menu's photo card: each tab's photo from the food shoot, or the
     photo of the dish under the pointer (tap on a phone). A list's
     data-img is the tab photo; a dish's own data-img overrides it.
     Two stacked layers crossfade, and the new photo is decoded first
     so it never pops in half-drawn. */
  const card = $("#menuCard"),
    cap = $("#menuCap");
  const layers = card ? $$("img", card) : [];
  let cardWant = layers[0]?.getAttribute("src") || "";

  function setCard(src, alt, text) {
    if (!card || layers.length < 2) return;
    card.classList.toggle("is-empty", !src); // a tab with no photo yet
    if (!src || src === cardWant) return;
    cardWant = src;
    const front =
      layers.find((i) => i.classList.contains("is-shown")) || layers[0];
    const back = layers.find((i) => i !== front);
    // load the hidden layer itself and wait until it can paint, or the
    // old picture on it would show for a moment
    back.src = src;
    (back.decode ? back.decode() : Promise.resolve())
      .catch(() => {})
      .then(() => {
        if (cardWant !== src) return; // the pointer has already moved on
        back.alt = alt || "";
        back.removeAttribute("aria-hidden");
        front.alt = "";
        front.setAttribute("aria-hidden", "true");
        back.classList.add("is-shown");
        front.classList.remove("is-shown");
        if (cap) cap.textContent = text || "";
      });
  }
  const cardFrom = (el) =>
    el && setCard(el.dataset.img || "", el.dataset.alt, el.dataset.cap);

  /* menu tabs, and the search across every tab */
  const tabs = $$(".menu__tabs button");
  const search = $("#menuSearch"),
    results = $("#menuResults");
  let lastTab = tabs[0]?.dataset.tab;

  function showList(name, animate) {
    $$(".menu__list").forEach((l) => {
      const on = l.dataset.list === name;
      l.classList.toggle("is-on", on);
      if (on && animate && motion) {
        gsap.fromTo(
          $$("li", l),
          { yPercent: 70, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.55,
            ease: "power3.out",
            stagger: 0.05,
          },
        );
      }
    });
    if (name !== "search") cardFrom($(`.menu__list[data-list="${name}"]`));
  }

  /* a dish with its own photo shows it; any other dish shows the tab's.
     Mouse only for hover: on touch, pointerleave fires right after a tap,
     so phones use the tap instead and the photo stays until the next one. */
  const lists = $(".menu__lists");
  if (lists && card) {
    const backToTab = () => {
      const on = $(".menu__list.is-on");
      if (on && on !== results) cardFrom(on);
    };
    lists.addEventListener("pointerover", (e) => {
      if (e.pointerType !== "mouse") return;
      const li = e.target.closest("li");
      if (!li) return;
      li.dataset.img ? cardFrom(li) : backToTab();
    });
    lists.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") backToTab();
    });
    lists.addEventListener("click", (e) =>
      cardFrom(e.target.closest("li[data-img]")),
    );

    /* fetch the tab photos as the menu comes near, so switching tabs is instant;
       the dish photos follow the first time a mouse goes over the list */
    const warm = (sel) =>
      [...new Set($$(sel).map((el) => el.dataset.img))].forEach((src) => {
        const i = new Image();
        i.decoding = "async";
        i.src = src;
      });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (es) => {
          if (es.some((en) => en.isIntersecting)) {
            io.disconnect();
            warm(".menu__list[data-img]");
          }
        },
        { rootMargin: "600px 0px" },
      );
      io.observe(card);
    }
    lists.addEventListener(
      "pointerenter",
      () => warm(".menu__list li[data-img]"),
      { once: true },
    );
  }
  tabs.forEach((btn) =>
    btn.addEventListener("click", () => {
      lastTab = btn.dataset.tab;
      if (search) {
        search.value = "";
        search.closest(".menu")?.classList.remove("is-searching");
      }
      tabs.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
      showList(lastTab, true);
    }),
  );

  /* links that land on a particular menu tab ("See the family platters") */
  $$("[data-menu-tab]").forEach((a) =>
    a.addEventListener("click", () => {
      $(`.menu__tabs [data-tab="${a.dataset.menuTab}"]`)?.click();
    }),
  );

  if (search && results) {
    const dishes = $$(".menu__list:not(#menuResults) li");
    const norm = (s) =>
      s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[’']/g, "");
    search.addEventListener("input", () => {
      const q = norm(search.value.trim());
      search.closest(".menu")?.classList.toggle("is-searching", !!q);
      if (!q) {
        tabs.forEach((b) =>
          b.setAttribute("aria-selected", String(b.dataset.tab === lastTab)),
        );
        showList(lastTab, false);
        return;
      }
      const words = q.split(/\s+/);
      const seen = new Set();
      const hits = dishes.filter((li) => {
        const t = norm(li.textContent + " " + (li.dataset.keys || ""));
        if (!words.every((w) => t.includes(w)) || seen.has(t)) return false;
        seen.add(t);
        return true;
      });
      results.innerHTML = hits.length
        ? hits.map((li) => li.outerHTML).join("")
        : '<li class="menu__none"><span>Nothing by that name here. Try the full menu below, or ask us on WhatsApp.</span></li>';
      tabs.forEach((b) => b.setAttribute("aria-selected", "false"));
      showList("search", false);
    });
  }

  /* ================================================================
     THE BRANCHES — one place for everything the page needs to know
     about each one: the open-now badge, the booking sheet's times,
     the WhatsApp message, the Google links and the parking note all
     read from here. Hours: 0 = Sunday, "24:00" = midnight. Open till
     midnight every night at both (the client, 5 Dec 2026); the cards
     in index.html and the JSON-LD in its <head> say the same.
     ================================================================ */
  const SITE = "my-diners.co.za";
  const everyDay = (h) => ({ 0: h, 1: h, 2: h, 3: h, 4: h, 5: h, 6: h });
  const BRANCHES = {
    rosebank: {
      name: "MY Diners Rosebank",
      where: "Rosebank, Joburg",
      wa: "27656269843",
      waShown: "+27 65 626 9843",
      tel: "+27797220248",
      telShown: "079 722 0248",
      hours: everyDay(["10:00", "24:00"]),
      place: "ChIJ845oJAMNlR4RMRTPZO3nCnE",
      park: "Park undercover at The Zone @ Rosebank (the entrances are on Oxford Road and Cradock Avenue), then head up to the first floor: we’re shop FF27.",
      bookingUrl: "",
    },
    claremont: {
      name: "MY Diners on Main",
      where: "Claremont, Cape Town",
      wa: "27721615991",
      waShown: "+27 72 161 5991",
      tel: "+27210652028",
      telShown: "021 065 2028",
      hours: everyDay(["09:30", "24:00"]),
      place: "ChIJRcz_qvZDzB0RZuteDaIWNN8",
      park: "Park undercover in the Stadium on Main parkade: the entrance is at 25 Stegman Road, off Main Road. Follow the ramps up to Level 1 and our door is straight off the parking deck (same building as Rush Trampolines).",
      parkDir:
        "https://www.google.com/maps/dir/?api=1&destination=Stadium+on+Main+Parkade%2C+25+Stegman+Road%2C+Claremont%2C+Cape+Town",
      bookingUrl: "",
    },
  };
  Object.values(BRANCHES).forEach((b) => {
    b.review = `https://search.google.com/local/writereview?placeid=${b.place}`;
    b.maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.name)}&query_place_id=${b.place}`;
  });

  /* South African time, whatever the visitor's own clock says */
  const toMin = (s) => {
    const [h, m] = s.split(":").map(Number);
    return h * 60 + m;
  };
  const hhmm = (m) =>
    `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const shown = (s) => (s === "24:00" ? "midnight" : s);
  const saParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const saNow = () => {
    const p = Object.fromEntries(
      saParts.formatToParts(new Date()).map((x) => [x.type, x.value]),
    );
    return {
      date: `${p.year}-${p.month}-${p.day}`,
      mins: (+p.hour % 24) * 60 + +p.minute,
    };
  };
  const noon = (iso) => new Date(iso + "T12:00:00Z");
  const addDays = (iso, n) => {
    const d = noon(iso);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const dow = (iso) => noon(iso).getUTCDay();
  const fmtDay = (iso, o) =>
    noon(iso).toLocaleDateString("en-ZA", { timeZone: "UTC", ...o });
  const DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  /* "Open now · closes midnight" on each branch card */
  $$("[data-branch-card]").forEach((card) => {
    const b = BRANCHES[card.dataset.branchCard],
      out = $(".branch__open", card);
    if (!b || !out) return;
    const update = () => {
      const { date, mins } = saNow(),
        day = dow(date),
        today = b.hours[day];
      let text = "",
        open = false;
      if (today && mins >= toMin(today[0]) && mins < toMin(today[1])) {
        open = true;
        text = `Open now · till ${shown(today[1])}`;
      } else if (today && mins < toMin(today[0])) {
        text = `Opens ${today[0]} today · till ${shown(today[1])}`;
      } else {
        for (let i = 1; i <= 7; i++) {
          const d = (day + i) % 7;
          if (b.hours[d]) {
            text = `Closed · opens ${b.hours[d][0]} ${i === 1 ? "tomorrow" : DAYS[d]}`;
            break;
          }
        }
      }
      out.textContent = text;
      out.classList.toggle("is-open", open);
    };
    update();
    setInterval(update, 60000);
  });

  /* ================================================================
     THE SHEET — book a table, or leave feedback, on WhatsApp.
     Fill it in, see the exact message, send it. On a computer the
     preview sits beside the form and updates as you type; on a phone
     "Preview message" shows it full size, with the real WhatsApp link
     under it (a real link, so the app opens reliably on iOS and
     Android). When a reservation platform is chosen, set bookingUrl
     and "Book a table" opens it instead (feedback stays on WhatsApp).
     ================================================================ */
  const sheet = $("#sheet"),
    form = $("#sheetForm");
  if (sheet && form && typeof sheet.showModal === "function") {
    const STEP = 30; // a time every half hour
    const LAST = 60; // last booking an hour before closing
    const LEAD = 30; // today, nothing sooner than half an hour from now
    const wide = matchMedia("(min-width: 960px)");
    const F = form.elements;
    const daysEl = $("#sheetDays"),
      dateWrap = $("#sheetDateWrap"),
      dateIn = $("#sheetDate");
    const timeSel = $("#sheetTime"),
      waLink = $("#sheetWa"),
      doneEl = $("#sheetDone");
    const cols = $(".sheet__cols", sheet),
      modes = $(".sheet__modes", sheet),
      notes = $(".field--more", sheet);
    let mode = "book";

    const MODES = {
      book: {
        kicker: "Your table’s waiting",
        title: "Book a table",
        send: "Send on WhatsApp",
        name: "Name",
        surname: "Surname",
      },
      feedback: {
        kicker: "Straight to management",
        title: "How did we do?",
        send: "Send feedback on WhatsApp",
        name: "Name (optional)",
        surname: "Surname (optional)",
      },
    };
    const branch = () => BRANCHES[F.branch.value];
    const val = (n) => ((F[n] && F[n].value) || "").trim();
    const partyWrap = $("#sheetPartyWrap");
    /* 10+ guests: the exact number, 10 to 500 */
    const bigGroup = () => F.guests.value === "10+";
    const partyOk = () => {
      const n = Number(val("party"));
      return Number.isInteger(n) && n >= 10 && n <= 500;
    };
    const setRadio = (n, v) => {
      const r = form.querySelector(
        `input[name="${n}"][value="${CSS.escape(v)}"]`,
      );
      if (r) r.checked = true;
    };

    /* the guest's name, surname and branch, kept in their own browser for
       next time. Saved before there was a surname field, "name" may hold
       both, so that is split on its last space. */
    const KEY = "mydiners:guest";
    const recall = () => {
      try {
        const s = JSON.parse(localStorage.getItem(KEY)) || {};
        if (typeof s.name === "string" && s.surname === undefined) {
          const i = s.name.trim().lastIndexOf(" ");
          if (i > 0) {
            s.surname = s.name.slice(i + 1);
            s.name = s.name.slice(0, i);
          }
        }
        return s;
      } catch (e) {
        return {};
      }
    };
    const remember = () => {
      try {
        localStorage.setItem(
          KEY,
          JSON.stringify({
            name: val("name"),
            surname: val("surname"),
            branch: F.branch.value,
          }),
        );
      } catch (e) {}
    };

    /* --- days: today (while there's still a time left), tomorrow, the
       five after, and any other date ------------------------------- */
    function slots(b, iso) {
      const h = b && iso && b.hours[dow(iso)];
      if (!h) return [];
      const open = Math.ceil(toMin(h[0]) / STEP) * STEP,
        last = toMin(h[1]) - LAST;
      const now = saNow();
      const from =
        iso === now.date
          ? Math.max(open, Math.ceil((now.mins + LEAD) / STEP) * STEP)
          : open;
      const out = [];
      for (let m = from; m <= last; m += STEP) out.push(m);
      return out;
    }
    function buildDays() {
      const today = saNow().date;
      const late = !slots(branch() || BRANCHES.rosebank, today).length;
      const list = [];
      for (let i = late ? 1 : 0; list.length < 7; i++)
        list.push(addDays(today, i));
      daysEl.innerHTML =
        list
          .map((iso, i) => {
            const top =
              iso === today
                ? "Today"
                : iso === addDays(today, 1)
                  ? "Tomorrow"
                  : fmtDay(iso, { weekday: "short" });
            return `<label><input type="radio" name="day" value="${iso}"${i === 0 ? " checked" : ""} /><span>${top}<small>${fmtDay(iso, { day: "numeric", month: "short" })}</small></span></label>`;
          })
          .join("") +
        '<label><input type="radio" name="day" value="other" /><span>Other<small>date</small></span></label>';
      dateIn.min = today;
      dateIn.max = addDays(today, 120);
      dateIn.value = "";
      dateWrap.hidden = true;
    }
    const chosenDate = () =>
      F.day && F.day.value === "other"
        ? dateIn.value
        : (F.day && F.day.value) || "";

    /* --- times: the branch's hours for that day, grouped -------------- */
    const GROUPS = [
      [0, "Morning"],
      [720, "Lunch"],
      [900, "Afternoon"],
      [1080, "Dinner"],
      [1320, "Late night"],
    ];
    function buildTimes() {
      const b = branch(),
        iso = chosenDate(),
        keep = timeSel.value;
      const note = $("#sheetHoursNote");
      if (!b) {
        timeSel.innerHTML = '<option value="">Pick a branch first</option>';
        timeSel.disabled = true;
        note.textContent = "";
        return;
      }
      timeSel.disabled = mode !== "book";
      const h = iso ? b.hours[dow(iso)] : null;
      note.textContent = h ? `· open ${h[0]}–${shown(h[1])}` : "";
      const list = slots(b, iso);
      if (!iso) {
        timeSel.innerHTML = '<option value="">Choose a day first</option>';
        return;
      }
      if (!list.length) {
        timeSel.innerHTML = '<option value="">No times left that day</option>';
        return;
      }
      let html = '<option value="">Choose a time</option>',
        cur = "";
      list.forEach((m) => {
        const g = GROUPS.filter(([at]) => m >= at).pop()[1];
        if (g !== cur) {
          html += `${cur ? "</optgroup>" : ""}<optgroup label="${g}">`;
          cur = g;
        }
        html += `<option value="${hhmm(m)}">${hhmm(m)}</option>`;
      });
      if (cur) html += "</optgroup>";
      timeSel.innerHTML = html;
      if (keep && list.some((m) => hhmm(m) === keep)) timeSel.value = keep;
    }

    /* --- the message itself --------------------------------------------
       Gaps (things not filled in yet) are marked ‹like this› so the
       preview can show them as blanks; they never reach WhatsApp,
       because nothing is sent until every gap is filled. */
    const EMOJI = {
      Birthday: " 🎂",
      Celebration: " 🎉",
      "Date night": " 🌹",
      "Family get-together": " 👨‍👩‍👧‍👦",
    };
    const gap = (s) => `‹${s}›`;
    const clean = (s) => s.replace(/[‹›]/g, "");
    const stars = (v) =>
      v ? `${"★".repeat(+v)}${"☆".repeat(5 - v)} ${v}/5` : "not rated";
    const fullName = () =>
      [val("name"), val("surname")].map(clean).filter(Boolean).join(" ");
    /* email is optional; ticking news & offers makes it needed */
    const emailOk = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val("email"));
    const optedIn = () => !!(F.optin && F.optin.checked && !F.optin.disabled);
    function message() {
      const b = branch();
      const to = b ? b.name : "MY Diners";
      const L = [];
      if (mode === "book") {
        const iso = chosenDate();
        const day = iso
          ? fmtDay(iso, { weekday: "long", day: "numeric", month: "long" })
          : gap("pick a day");
        const occ = F.occasion.value;
        const guests = bigGroup()
          ? partyOk()
            ? `${Number(val("party"))} (big group)`
            : gap("how many exactly")
          : F.guests.value || gap("how many");
        L.push(
          `Hi ${to}! I'd like to book a table, please.`,
          "",
          `*Name:* ${clean(val("name")) || gap("name")} ${clean(val("surname")) || gap("surname")}`,
          `*Day:* ${day}`,
          `*Time:* ${val("time") || gap("pick a time")}`,
          `*Guests:* ${guests}`,
        );
        if (occ && occ !== "Just eating")
          L.push(`*Occasion:* ${occ}${EMOJI[occ] || ""}`);
        if (val("notes")) L.push(`*Note:* ${clean(val("notes"))}`);
        /* the branch adds the address to the mailing list only on a yes */
        if (val("email") || optedIn())
          L.push(
            `*Email:* ${clean(val("email")) || gap("your email")}`,
            `*News & offers by email:* ${optedIn() ? "Yes please" : "No thanks"}`,
          );
        L.push("", "Please confirm if that works. Thank you!");
      } else {
        L.push(
          `Hi ${to}, some feedback from my visit:`,
          "",
          `*Food:* ${stars(F.food.value)}`,
          `*Service:* ${stars(F.service.value)}`,
          "",
          clean(val("comment")) || gap("tell us more"),
        );
        if (fullName()) L.push("", `— ${fullName()}`);
      }
      /* signed off at the very bottom, so the branch knows where it came from */
      L.push("", `_Sent from ${SITE}_`);
      return L.join("\n");
    }
    const esc = (s) =>
      s.replace(
        /[&<>"]/g,
        (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
      );
    /* WhatsApp's own formatting: *bold*, _italic_ */
    const toHtml = (t) =>
      esc(t)
        .replace(/\*([^*\n]+)\*/g, "<b>$1</b>")
        .replace(/(^|\s)_([^_\n]+)_(?=\s|$)/g, "$1<i>$2</i>")
        .replace(/‹([^›]*)›/g, '<span class="wa__gap">$1</span>')
        .replace(/\n/g, "<br>");
    const waUrl = () =>
      `https://wa.me/${branch().wa}?text=${encodeURIComponent(message())}`;

    function render() {
      const b = branch();
      $("#waName").textContent = b ? b.name : "MY Diners";
      $("#waNum").textContent = b ? `${b.waShown} · WhatsApp` : "Pick a branch";
      $("#waText").innerHTML = toHtml(message());
      $("#waTime").textContent = new Date().toTimeString().slice(0, 5);
      waLink.href = b
        ? mode === "book" && b.bookingUrl
          ? b.bookingUrl
          : waUrl()
        : "https://wa.me/";
      if (b) $("#sheetReview").href = b.review;
    }

    /* --- checking: say exactly what's missing, beside it -------------- */
    function check() {
      /* email: wrong if it's filled in badly, or missing with the box ticked */
      const noEmail = optedIn() && !val("email");
      $('[data-err="email"]', form).textContent = noEmail
        ? "Add your email so we can send you news & offers."
        : "That email doesn’t look right.";
      const need =
        mode === "book"
          ? [
              ["branch", !F.branch.value],
              ["day", !chosenDate()],
              ["time", !val("time")],
              ["guests", !F.guests.value],
              ["party", bigGroup() && !partyOk()],
              ["name", !val("name")],
              ["surname", !val("surname")],
              ["email", noEmail || (!!val("email") && !emailOk())],
            ]
          : [
              ["branch", !F.branch.value],
              ["comment", !val("comment")],
            ];
      let first = null;
      need.forEach(([k, bad]) => {
        const err = $(`[data-err="${k}"]`, form),
          field = $(`[data-field="${k}"]`, form);
        if (err) err.hidden = !bad;
        if (field) field.classList.toggle("is-bad", bad);
        if (bad && !first) first = field;
      });
      if (first) {
        first.scrollIntoView({
          block: "center",
          behavior: reduced ? "auto" : "smooth",
        });
        const el = $(
          "input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea",
          first,
        );
        if (el) el.focus({ preventScroll: true });
        return false;
      }
      return true;
    }
    const clearErr = (el) => {
      const field = el && el.closest("[data-field]");
      if (!field || !field.classList.contains("is-bad")) return;
      field.classList.remove("is-bad");
      const err = $(`[data-err="${field.dataset.field}"]`, form);
      if (err) err.hidden = true;
    };

    function setMode(m) {
      mode = MODES[m] ? m : "book";
      const t = MODES[mode];
      $("#sheetKicker").textContent = t.kicker;
      $("#sheetTitle").textContent = t.title;
      $("#nameLabel").textContent = t.name;
      $("#surnameLabel").textContent = t.surname;
      $("#sheetWaText").textContent = t.send;
      sendLabel();
      $$(".sheet__modes button", sheet).forEach((b) =>
        b.setAttribute("aria-selected", String(b.dataset.mode === mode)),
      );
      /* only the fields for this mode take part: the others are hidden
         and disabled */
      $$("[data-for]", form).forEach((g) => {
        const on = g.dataset.for.split(" ").includes(mode);
        g.hidden = !on;
        $$("input,select,textarea", g).forEach((el) => {
          el.disabled = !on;
        });
      });
      $$(".field.is-bad", form).forEach((f) =>
        clearErr(f.querySelector("input,select,textarea") || f),
      );
      buildTimes();
      render();
    }
    const sendLabel = () => {
      $("#sheetSendText").textContent = wide.matches
        ? MODES[mode].send
        : "Preview message";
    };
    wide.addEventListener("change", () => {
      sendLabel();
      if (wide.matches) sheet.classList.remove("is-preview");
    });

    const showPreview = () => {
      sheet.classList.add("is-preview");
      sheet.scrollTop = 0;
      waLink.focus({ preventScroll: true });
    };
    const hidePreview = () => sheet.classList.remove("is-preview");
    $("#sheetBack").addEventListener("click", () => {
      hidePreview();
      sheet.scrollTop = 0;
    });

    function openSheet(m, which) {
      form.reset();
      hidePreview();
      doneEl.hidden = true;
      cols.hidden = false;
      modes.hidden = false;
      if (notes) notes.open = false;
      const saved = recall();
      const b = which || saved.branch;
      if (b && BRANCHES[b]) setRadio("branch", b);
      if (saved.name) F.name.value = saved.name;
      if (saved.surname) F.surname.value = saved.surname;
      setRadio("guests", "2");
      partyWrap.hidden = true;
      buildDays();
      setMode(m || "book");
      sheet.showModal();
      $("#sheetTitle").focus({ preventScroll: true });
      sheet.scrollTop = 0;
      document.documentElement.classList.add("is-locked");
      window.__lenis?.stop();
    }
    const closeSheet = () => sheet.close();
    sheet.addEventListener("close", () => {
      document.documentElement.classList.remove("is-locked");
      window.__lenis?.start();
      if (/^#(book|feedback)$/.test(location.hash))
        history.replaceState(null, "", location.pathname + location.search);
    });
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet) closeSheet();
    }); // the backdrop
    $$("[data-close]", sheet).forEach((b) =>
      b.addEventListener("click", closeSheet),
    );
    $$(".sheet__modes button", sheet).forEach((b) =>
      b.addEventListener("click", () => setMode(b.dataset.mode)),
    );

    form.addEventListener("change", (e) => {
      const n = e.target.name;
      if (n === "branch") {
        buildDays();
        buildTimes();
      }
      if (n === "day") {
        dateWrap.hidden = F.day.value !== "other";
        if (!dateWrap.hidden) {
          dateIn.focus();
          try {
            dateIn.showPicker();
          } catch (err) {}
        }
        buildTimes();
      }
      if (n === "date") buildTimes();
      if (n === "guests") {
        partyWrap.hidden = !bigGroup();
        if (bigGroup()) F.party.focus();
        else clearErr(F.party);
      }
      /* ticking news & offers with no email yet: go to the email box */
      if (n === "optin") {
        clearErr(F.email);
        if (optedIn() && !val("email")) F.email.focus();
      }
      clearErr(e.target);
      render();
    });
    form.addEventListener("input", (e) => {
      clearErr(e.target);
      render();
    });

    function done() {
      const b = branch();
      remember();
      $("#doneBig").textContent =
        mode === "book" ? "Check WhatsApp" : "Thank you!";
      $("#doneBranch").textContent = b.name;
      const tel = $("#doneTel");
      tel.href = "tel:" + b.tel;
      tel.textContent = b.telShown;
      $("#donePark").hidden = mode !== "book";
      $("#doneParkText").textContent = b.park;
      $("#doneDir").href = b.parkDir || b.maps;
      $("#doneDir").textContent = b.parkDir
        ? "Directions to the parkade →"
        : "Directions →";
      /* happy feedback: ask for the same words on Google */
      const happy =
        mode === "feedback" &&
        +F.food.value >= 4 &&
        (!F.service.value || +F.service.value >= 4);
      $("#doneGoogle").hidden = !happy;
      $("#doneGoogleLink").href = b.review;
      cols.hidden = true;
      modes.hidden = true;
      doneEl.hidden = false;
      sheet.scrollTop = 0;
    }

    /* "Preview message" on a phone; on a computer the preview is already
       on screen, so this sends */
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!check()) return;
      render();
      if (!wide.matches) return showPreview();
      const w = window.open(waLink.href, "_blank");
      if (w) {
        try {
          w.opener = null;
        } catch (err) {}
      } else {
        location.href = waLink.href;
        return;
      }
      done();
    });
    /* Google needs to know which branch: ask for one first */
    $("#sheetReview").addEventListener("click", (e) => {
      if (branch()) return;
      e.preventDefault();
      const field = $('[data-field="branch"]', form);
      field.classList.add("is-bad");
      $('[data-err="branch"]', form).hidden = false;
      field.scrollIntoView({
        block: "center",
        behavior: reduced ? "auto" : "smooth",
      });
    });
    /* the real link under the phone preview opens WhatsApp itself */
    waLink.addEventListener("click", (e) => {
      if (!branch() || !check()) {
        e.preventDefault();
        hidePreview();
        return;
      }
      setTimeout(done, 250);
    });

    /* every "Book a Table" on the page. Registered before Lenis's
       anchor handler, so it can stop that from scrolling the page. */
    $$("[data-book]").forEach((a) =>
      a.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        openSheet(a.dataset.mode, a.dataset.branch);
      }),
    );

    /* links from the Instagram bio or a QR code on the table */
    const fromHash = () => {
      const h = location.hash.slice(1);
      if (h === "book") openSheet("book");
      else if (h === "feedback") openSheet("feedback");
    };
    fromHash();
    addEventListener("hashchange", fromHash);
  }

  /* with no scroll effects, the floating actions are simply on */
  if (!motion) $("#order")?.classList.add("is-on");

  /* things that lean toward the pointer */
  function lean(el, target, deg) {
    if (!el || reduced || !fine) return;
    el.addEventListener("pointermove", (e) => {
      const b = el.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5,
        y = (e.clientY - b.top) / b.height - 0.5;
      (target() || el).style.transform =
        `perspective(900px) rotateY(${x * deg}deg) rotateX(${-y * deg}deg)`;
    });
    el.addEventListener("pointerleave", () => {
      const t = target() || el;
      t.style.transform = "";
    });
  }
  lean($("#menuCard"), () => $("#menuCard"), 10);

  /* buttons that pull toward the pointer */
  if (fine && !reduced) {
    $$(".btn--solid, .car__nav").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.25}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
      });
      b.addEventListener("pointerleave", () => {
        b.style.translate = "";
      });
    });
  }

  /* ================================================================
     SPECIALS — the 3D carousel
     ================================================================ */
  const car = $("#car");
  let carousel = null; // what the signature dish traveller needs to know (below)
  if (car) {
    const items = $$(".car__item", car);
    const n = items.length;
    const name = $("#carName"),
      desc = $("#carDesc"),
      price = $("#carPrice");
    const idx = $("#carIdx"),
      total = $("#carTotal"),
      bar = $("#carBar");
    const home = Math.max(
      0,
      items.findIndex((it) => it.querySelector("#carSignature")),
    );
    let active = 0,
      lastDir = -1,
      infoTl = null;

    total.textContent = String(n).padStart(2, "0");

    /* where each dish stands relative to the one in front */
    const offsetOf = (i) => {
      let o = i - active;
      if (n > 2) {
        o = ((o % n) + n) % n;
        if (o > n / 2) o -= n;
      } else if (o !== 0) o = -lastDir; // with two, the other waits on the side it left by
      return o;
    };

    /* the neighbours are hints, not rivals: half size, faint, and far
       enough out to leave clear space around the dish in front. On a
       phone there is no room for them at all. */
    function layout() {
      const phone = innerWidth <= 720;
      const gap = Math.min(innerWidth * 0.4, 600);
      items.forEach((it, i) => {
        const o = offsetOf(i),
          a = Math.abs(o);
        const shown = a === 0 || (a === 1 && !phone);
        it.dataset.pos = o;
        it.style.zIndex = o === 0 ? 3 : 1;
        it.style.transform = `translateX(${o * gap}px) rotateY(${-o * 24}deg) scale(${a ? 0.5 : 1})`;
        it.style.opacity = shown ? (a ? 0.3 : 1) : 0;
        it.style.pointerEvents = shown ? "" : "none";
        it.setAttribute("aria-hidden", String(o !== 0));
      });
    }

    function info(quiet) {
      const it = items[active];
      const set = () => {
        name.textContent = it.dataset.name;
        desc.textContent = it.dataset.desc;
        price.textContent = it.dataset.price;
      };
      idx.textContent = String(active + 1).padStart(2, "0");
      bar.style.width = ((active + 1) / n) * 100 + "%";
      if (!motion) return set();
      if (quiet) {
        if (infoTl) infoTl.kill();
        gsap.set([name, desc, price], { opacity: 1, y: 0 });
        return set();
      }
      infoTl = gsap
        .timeline()
        .to([name, desc, price], {
          opacity: 0,
          y: 14,
          duration: 0.25,
          ease: "power2.in",
          stagger: 0.03,
        })
        .add(set)
        .to([name, desc, price], {
          opacity: 1,
          y: 0,
          duration: 0.5,
          ease: "power3.out",
          stagger: 0.06,
        });
    }

    /* the word hops, letter by letter, every time the dish changes */
    const word = $("#carWord");
    word.innerHTML = word.textContent
      .split("")
      .map((c) => `<span class="cw">${c}</span>`)
      .join("");
    const hop = () =>
      motion &&
      gsap.fromTo(
        $$(".cw", word),
        { yPercent: 0 },
        {
          keyframes: [
            { yPercent: -14, duration: 0.22, ease: "power2.out" },
            { yPercent: 0, duration: 0.5, ease: "bounce.out" },
          ],
          stagger: 0.035,
        },
      );

    /* Prepare the reel's click as Specials comes near. Unlock Web Audio
       synchronously inside a gesture, including touchend on iOS. A swipe
       can deliver pointerup before touchend, so keep one pending click
       until the context is running and the file is decoded. */
    const click = (() => {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !window.fetch) return () => {};
      let ctx = null,
        out = null,
        sound = null,
        loading = null,
        pendingUntil = 0;
      const play = () => {
        if (!sound || ctx.state !== "running" || !pendingUntil) return;
        const fresh = performance.now() <= pendingUntil;
        pendingUntil = 0;
        if (!fresh || document.hidden) return;
        const src = ctx.createBufferSource();
        src.buffer = sound;
        src.connect(out);
        src.onended = () => src.disconnect();
        src.start();
      };
      const prepare = () => {
        if (loading) return;
        try {
          if (!ctx) {
            ctx = new AC();
            out = ctx.createGain();
            out.gain.value = 0.5;
            out.connect(ctx.destination);
          }
          loading = fetch("assets/specials-click.wav")
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((data) =>
              data &&
              new Promise((ok) => ctx.decodeAudioData(data, ok, () => ok(null))),
            )
            .then((buf) => {
              sound = buf;
              if (!buf) loading = null;
              play();
            })
            .catch(() => {
              loading = null;
            });
        } catch (e) {
          // Audio is optional; a device limitation must not stop the carousel.
        }
      };
      new IntersectionObserver(
        ([en], io) => {
          if (!en.isIntersecting) return;
          prepare();
          io.disconnect();
        },
        { rootMargin: "100% 0px" },
      ).observe(car);
      const wake = () => {
        prepare();
        if (!ctx || ctx.state === "closed") return;
        if (ctx.state !== "running") {
          // Starting a silent buffer inside the gesture also unlocks older iOS.
          const silent = ctx.createBufferSource();
          silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
          silent.connect(ctx.destination);
          silent.onended = () => silent.disconnect();
          silent.start();
          ctx.resume().then(play).catch(() => {});
        }
        play();
      };
      // The cookie choice, menu tabs and carousel arrows can all unlock sound.
      ["touchend", "click", "keydown"].forEach((t) =>
        document.addEventListener(t, wake, { capture: true, passive: true }),
      );
      return () => {
        pendingUntil = performance.now() + 500;
        wake();
      };
    })();

    function go(dir) {
      lastDir = dir;
      active = (active + dir + n) % n;
      layout();
      info();
      hop();
      click();
    }

    /* swipe / drag. A mouse drag ends in a click on the dish it started
       on, which by then has moved aside: that click is the drag's, not
       a pick, so it is let go (or the dish would come straight back).
       Up and down still scroll the page (touch-action in style.css); a
       scroll cancels the pointer, and so the swipe. */
    let downX = null,
      dragged = false;
    car.addEventListener("pointerdown", (e) => {
      dragged = false;
      if (!e.target.closest("button")) downX = e.clientX;
    });
    addEventListener("pointercancel", () => {
      downX = null;
    });
    addEventListener("pointerup", (e) => {
      if (downX === null) return;
      const dx = e.clientX - downX;
      downX = null;
      if (Math.abs(dx) > 50) {
        dragged = true;
        go(dx < 0 ? 1 : -1);
      }
    });

    $("#carPrev").addEventListener("click", () => go(-1));
    $("#carNext").addEventListener("click", () => go(1));
    items.forEach((it, i) =>
      it.addEventListener("click", () => {
        if (dragged) return;
        const o = offsetOf(i);
        if (o) go(o > 0 ? 1 : -1);
      }),
    );

    /* arrow keys, while it is on screen */
    let onScreen = false;
    new IntersectionObserver(
      ([en]) => {
        onScreen = en.isIntersecting;
      },
      { threshold: 0.4 },
    ).observe(car);
    addEventListener("keydown", (e) => {
      if (!onScreen || e.target.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    });

    /* the dish in front leans toward the pointer */
    lean(car, () => $('.car__item[data-pos="0"] .car__tilt', car), 18);

    layout();
    addEventListener("resize", layout);

    /* the signature dish traveller turns the carousel back to the tikka once
       you are up in About and the dishes are out of sight, so the next
       trip down lands it in front. No sweep: the dishes just stand in
       their new places. */
    carousel = {
      atHome: () => active === home,
      outOfSight: () =>
        items[active].getBoundingClientRect().top >= innerHeight,
      goHome() {
        items.forEach((it) => {
          it.style.transition = "none";
        });
        lastDir = -1;
        active = home;
        layout();
        info(true);
        void car.offsetWidth; // the jump lands before the transitions come back
        items.forEach((it) => {
          it.style.transition = "";
        });
      },
    };
  }

  /* ================================================================
     THE SPIRALS — type running along a path
     Each path starts well off to the left, so the text can be walked
     along it with a positive startOffset, which every browser draws.
     The line is repeated to cover the path, and its offset wraps by
     exactly one repeat, so the loop has no seam.
     ================================================================ */
  const LEAD = 1560; // path length before it comes on screen
  const snakes = [
    {
      text: $("#snakeText"),
      path: $("#snakePath"),
      band: $("#snakeBand"),
      speed: 70,
    },
  ].filter((s) => s.text && s.path);

  /* phones get their own route (data-sm-viewbox / data-sm-d in the
     markup): a tighter copy of the laptop one, so the band keeps its
     size instead of being cropped or shrunk */
  const smSnake = matchMedia("(max-width: 720px)");
  snakes.forEach((s) => {
    const svg = s.path.ownerSVGElement;
    s.svgs = [svg, s.band && s.band.ownerSVGElement].filter(Boolean);
    s.unitText = s.text.textContent;
    s.shapes = {
      lg: [svg.getAttribute("viewBox"), s.path.getAttribute("d")],
      sm: [svg.dataset.smViewbox, s.path.dataset.smD],
    };
  });
  function shapeSnake(s) {
    const [viewBox, d] =
      s.shapes[smSnake.matches && s.shapes.sm[1] ? "sm" : "lg"];
    s.svgs.forEach((svg) => svg.setAttribute("viewBox", viewBox));
    s.path.setAttribute("d", d);
    if (s.band) s.band.setAttribute("d", d);
  }
  snakes.forEach(shapeSnake);

  function fillSnake(s) {
    shapeSnake(s);
    const svg = s.path.ownerSVGElement;
    const unitText = s.unitText;
    const probe = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "text",
    );
    probe.setAttribute("class", s.text.parentNode.getAttribute("class"));
    probe.textContent = unitText;
    svg.appendChild(probe);
    s.unit = probe.getComputedTextLength() || 800;
    probe.remove();
    s.base = LEAD - s.unit;
    const reps = Math.ceil((s.path.getTotalLength() - s.base) / s.unit) + 1;
    s.text.textContent = unitText.repeat(reps);
    s.offset = 0;
    s.text.setAttribute("startOffset", s.base.toFixed(1));
  }
  const startSnakes = () => {
    snakes.forEach(fillSnake);
    smSnake.addEventListener("change", () => snakes.forEach(fillSnake));
    if (reduced) return;
    /* the words only run while the panel is on screen: a loop that never
       stopped kept the page busy (and the laptop warm) everywhere else */
    let last = 0,
      raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const boost =
        1 + Math.min(4, Math.abs(window.__lenisVelocity || 0) * 0.08);
      snakes.forEach((s) => {
        s.offset =
          (((s.offset + s.speed * boost * dt) % s.unit) + s.unit) % s.unit;
        s.text.setAttribute("startOffset", (s.base + s.offset).toFixed(1));
      });
      raf = requestAnimationFrame(loop);
    };
    live($(".snake"), "120px 0px", (on) => {
      cancelAnimationFrame(raf);
      if (on) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    });
  };
  (document.fonts && document.fonts.ready
    ? document.fonts.ready
    : Promise.resolve()
  ).then(startSnakes);

  /* visit: one quiet fade-up the first time the section comes into
     view, then nothing. Nothing here follows the scroll: the scrubbed
     letter-spacing, route mask and pin drops it used to have re-laid
     out and repainted the section on every frame you scrolled it */
  const visit = $("#visit");
  if (visit && !reduced && "IntersectionObserver" in window) {
    visit.classList.add("is-pending");
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        visit.classList.replace("is-pending", "is-shown");
        setTimeout(() => visit.classList.remove("is-shown"), 1600); // drop the transitions once they're done
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    io.observe(visit);
  }

  /* --- Google reviews: the bill ------------------------------------
     The slip for the checked table is shown by the CSS alone; this
     holds it in the slot until the till comes on screen, then lets
     it print (the light blinks while it feeds). It stamps today's
     date and the time in SA on the slips, and when a stub is clicked
     (the link still opens Google) the stub tears off, the box gets
     its tick and a fresh stub prints. */
  const grv = $("#google-reviews");
  const till = $("#till");
  if (grv && till) {
    live(grv); // the slip sways only while it's on screen
    const day = new Intl.DateTimeFormat("en-ZA", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Johannesburg",
    });
    const stamp = () => {
      const now = new Date();
      $$("[data-slip-date]", grv).forEach((el) => {
        el.textContent = day.format(now);
      });
      $$("[data-slip-time]", grv).forEach((el) => {
        el.textContent = fmt.format(now);
      });
    };
    stamp();
    let feeding;
    const print = () => {
      stamp();
      grv.classList.add("is-printed");
      if (reduced) return;
      till.classList.add("is-printing");
      clearTimeout(feeding);
      feeding = setTimeout(() => till.classList.remove("is-printing"), 2200);
    };
    if (!reduced && "IntersectionObserver" in window) {
      grv.classList.add("is-armed");
      const io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          io.disconnect();
          print();
        },
        { rootMargin: "0px 0px -25% 0px" },
      );
      io.observe(till);
    }
    $$('input[name="grvTable"]', grv).forEach((r) =>
      r.addEventListener("change", print),
    );
    $$(".slip__stub", grv).forEach((stub) =>
      stub.addEventListener("click", () => {
        stub.closest(".slip").classList.add("is-done");
        if (reduced) return;
        stub.classList.remove("is-back");
        stub.classList.add("is-torn");
        setTimeout(() => {
          stub.classList.remove("is-torn");
          stub.classList.add("is-back");
        }, 1300);
      }),
    );
  }

  /* --- reviews on a phone: a slow drifting row ----------------------
     "2 / 6" on each card (the CSS shows it on a phone). On a phone the
     cards drift slowly along the bottom of the frame, like the
     occasions rail: the row is doubled so it loops (the copies are
     hidden on a computer, where the six land in their slots), and it
     can be swiped by hand (dragDrift). It drifts only while the
     section is on screen. */
  const revCards = $$(".review");
  revCards.forEach((c, i) => {
    const h = $("header", c);
    if (h) h.dataset.n = `${i + 1} / ${revCards.length}`;
  });
  const revRow = $(".reviews__cards");
  if (revRow && revCards.length > 1 && !reduced) {
    revCards.forEach((c) => {
      const copy = c.cloneNode(true);
      copy.classList.add("review--copy");
      copy.setAttribute("aria-hidden", "true");
      revRow.appendChild(copy);
    });
    live(reviewsEl);
    const phone = matchMedia("(max-width: 720px)");
    dragDrift(revRow, revRow, "revDrift", () => phone.matches);
  }

  if (!motion) return;

  /* ================================================================ */
  gsap.registerPlugin(ScrollTrigger);

  if (window.Lenis) {
    /* lerp, not a fixed duration: the page follows the wheel closely and
       settles quickly, where a 1.1s ease on every nudge read as lag */
    const lenis = new Lenis({
      lerp: 0.14,
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.3,
    });
    window.__lenis = lenis; // the sheet pauses it while it is open
    lenis.on("scroll", (e) => {
      window.__lenisVelocity = e.velocity;
      ScrollTrigger.update();
    });
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) =>
      a.addEventListener("click", (e) => {
        const id = a.getAttribute("href") || "";
        if (id.length < 2 || id[0] !== "#") return;
        let target = null;
        try {
          target = $(id);
        } catch (err) {
          return;
        }
        if (!target) return;
        e.preventDefault();
        // data-offset keeps a target that isn't a whole panel (the parking
        // sign) clear of the nav instead of flush with the top
        lenis.scrollTo(target, {
          offset: -(+target.dataset.offset || 0),
          duration: 1.1,
        });
      }),
    );
  }

  /* nav: the brand bows out and the floating actions drop in once About
     has covered the hero */
  const nav = $("#nav"),
    order = $("#order");
  ScrollTrigger.create({
    trigger: "#about",
    start: "top 12%",
    onEnter: () => {
      nav.classList.add("is-past");
      order?.classList.add("is-on");
    },
    onLeaveBack: () => {
      nav.classList.remove("is-past");
      order?.classList.remove("is-on");
    },
  });
  /* once About has covered the hero, its petals and sticker stop */
  const stageEl = $("#top");
  if (stageEl)
    ScrollTrigger.create({
      trigger: "#about",
      start: "top top",
      onEnter: () => stageEl.classList.add("is-off"),
      onLeaveBack: () => stageEl.classList.remove("is-off"),
    });

  /* --- split helpers ---------------------------------------------- */
  function splitChars(el) {
    const chars = [];
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    const walk = (node) => {
      Array.from(node.childNodes).forEach((nd) => {
        if (nd.nodeType === 3) {
          const frag = document.createDocumentFragment();
          nd.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              frag.appendChild(document.createTextNode(" "));
              return;
            }
            const wd = document.createElement("span");
            wd.className = "wd";
            wd.setAttribute("aria-hidden", "true");
            for (const c of part) {
              const ch = document.createElement("span");
              ch.className = "ch";
              ch.textContent = c;
              wd.appendChild(ch);
              chars.push(ch);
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
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
      .map((w) =>
        inner
          ? `<span class="${cls}" aria-hidden="true"><span>${w}</span></span>`
          : `<span class="${cls}" aria-hidden="true">${w}</span>`,
      )
      .join(" ");
    return $$(inner ? `.${cls} > span` : `.${cls}`, el);
  }

  /* --- about: letters grow out of dots ---------------------------- */
  const aboutText = $("[data-chars]");
  if (aboutText) {
    const chars = splitChars(aboutText);
    gsap.fromTo(
      chars,
      { scale: 0.12, opacity: 0.35, yPercent: 35 },
      {
        scale: 1,
        opacity: 1,
        yPercent: 0,
        ease: "power2.out",
        stagger: { each: 0.012 },
        scrollTrigger: {
          trigger: aboutText,
          start: "top 92%",
          end: "bottom 55%",
          scrub: 0.5,
        },
      },
    );
  }

  gsap.fromTo(
    "#pot",
    { yPercent: 38, scale: 0.88 },
    {
      yPercent: 0,
      scale: 1,
      ease: "none",
      scrollTrigger: {
        trigger: "#pot",
        start: "top bottom",
        end: "bottom bottom",
        scrub: 0.6,
      },
    },
  );

  /* --- the tikka travels from About into the carousel -------------
     The way naughtyberry's cup does: one dish, carried down the page
     between the two places it sits. It is a single picture flown from
     the About slot to the carousel's first slot while the two real
     images stand hidden, so there is only ever one tikka on screen.
     Its path is read off the two slots every frame, so it lands
     wherever the carousel has put the tikka, and flies home again on
     the way back up.
     It is fixed to the screen, not laid on the page. Straight down,
     the flight cancels the scroll (the dish holds the middle of the
     screen), and a phone scrolls the page on its own thread, ahead of
     any script: laid on the page, the dish went up with every scroll
     and was pulled back down a frame later, which is the judder it
     had on phones. Fixed, scrolling can't move it; the script only
     sets the slow swing and tilt.
     Its shadow is baked in once, on a canvas: a drop-shadow filter on
     something that moves every frame is blurred again every frame.  */
  const potImg = $("#potImg"),
    carSignature = $("#carSignature");
  if (potImg && carSignature) {
    const pot = $("#pot");
    const trav = document.createElement("canvas");
    trav.className = "traveller";
    trav.setAttribute("aria-hidden", "true");
    document.body.appendChild(trav);
    const src = new Image();

    const FALLBACK = 1080 / 1080;
    const ratio = (img) => img.naturalWidth / img.naturalHeight || FALLBACK;
    const growth = () => (innerWidth <= 720 ? 0.04 : 0.14); // how much it swells mid-flight
    /* the dish's visible box inside an img, allowing for object-fit:
       contain, on screen */
    const content = (img) => {
      const r = img.getBoundingClientRect();
      const ar = ratio(img);
      let w = r.width,
        h = r.width / ar;
      if (h > r.height) {
        h = r.height;
        w = h * ar;
      }
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w, h };
    };
    /* the same box's width at rest, leaving out transforms (the pot's
       rise, the carousel's turn), for the size to bake it at */
    const restW = (img) => {
      const W = img.offsetWidth,
        H = img.offsetHeight,
        ar = ratio(img);
      return H && W / ar > H ? H * ar : W;
    };
    const mix = (a, b, t) => a + (b - a) * t;

    /* baked at the largest size it reaches and scaled down from there,
       with the shadow the CSS used to give it, drop-shadow(0 34px 34px).
       A canvas shadow blurs by the same measure as a CSS one, in canvas
       pixels, which the context's transform doesn't touch. */
    const SHADOW = 34,
      PAD = SHADOW * 1.5; // room for the blur to fade out
    let drawn = 0,
      dh = 0; // the dish's size in the canvas
    const bake = () => {
      if (!src.naturalWidth) return;
      const w = Math.max(restW(potImg), restW(carSignature)) * (1 + growth());
      if (!w || Math.abs(w - drawn) < 1) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      drawn = w;
      dh = w / ratio(src);
      trav.width = Math.ceil((w + PAD * 2) * dpr);
      trav.height = Math.ceil((dh + PAD * 2 + SHADOW) * dpr);
      trav.style.width = trav.width / dpr + "px";
      trav.style.height = trav.height / dpr + "px";
      trav.style.transformOrigin = `${PAD + w / 2}px ${PAD + dh / 2}px`; // the dish's middle
      const ctx = trav.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.shadowColor = "rgba(58,49,44,.4)";
      ctx.shadowBlur = SHADOW * dpr;
      ctx.shadowOffsetY = SHADOW * dpr;
      ctx.drawImage(src, PAD, PAD, w, dh);
    };
    src.onload = bake;
    src.src = carSignature.currentSrc || carSignature.getAttribute("src");

    let state = "",
      fly = true;
    const place = () => {
      /* progress straight from the scroll, so it always agrees with the
         slots measured below in the same frame */
      const span = st.end - st.start;
      const p =
        span > 0 ? Math.min(1, Math.max(0, (scrollY - st.start) / span)) : 0;
      if (!drawn && p > 0) bake();

      /* it only flies while it is the dish in front of the carousel.
         Turn the carousel to another dish and the two stand apart: the
         dish stays in About and the carousel keeps the dish you chose
         (flying it to a side slot sent it off the edge of the screen).
         Back up in About, with the dishes out of sight, the carousel is
         quietly turned back to the tikka, so the next trip down flies.
         Turned back to the tikka part way, it waits for either end
         before it flies again, rather than jump into the air. */
      if (carousel && !carousel.atHome()) {
        fly = false;
        if (p <= 0 && carousel.outOfSight()) {
          carousel.goHome();
          fly = true;
        }
      } else if (!fly && (p <= 0 || p >= 1)) fly = true;

      /* (not baked yet, so nothing to fly: both stay where they are) */
      const now =
        !fly || !drawn
          ? "apart"
          : p <= 0
            ? "home"
            : p >= 1
              ? "landed"
              : "flying";
      if (now !== state) {
        state = now;
        potImg.style.visibility =
          now === "home" || now === "apart" ? "" : "hidden";
        carSignature.style.visibility =
          now === "landed" || now === "apart" ? "" : "hidden";
        pot.classList.toggle("is-away", now === "flying" || now === "landed");
        trav.style.visibility = now === "flying" ? "visible" : "hidden";
      }
      if (now !== "flying") return;
      const a = content(potImg),
        b = content(carSignature);
      const arc = Math.sin(Math.PI * p); // 0 at both ends, 1 half way
      const e = p * p * (3 - 2 * p);
      const w = mix(a.w, b.w, e) * (1 + growth() * arc);
      /* it holds its place on screen on the way down; it swings out to
         the side and tips toward you, and is square again by the time it
         lands. The swing never takes it past the edge of the screen. */
      const room = Math.max(0, (innerWidth - w) / 2 - 12);
      const x = mix(a.x, b.x, p) + arc * Math.min(innerWidth * 0.2, 280, room);
      const y = mix(a.y, b.y, p);
      trav.style.transform = `translate(${(x - PAD - drawn / 2).toFixed(1)}px, ${(y - PAD - dh / 2).toFixed(1)}px) perspective(900px) rotateX(${(arc * 22).toFixed(2)}deg) rotate(${(arc * -9).toFixed(2)}deg) scale(${(w / drawn).toFixed(4)})`;
    };

    const st = ScrollTrigger.create({
      trigger: pot,
      start: "center 50%",
      endTrigger: "#car",
      end: "center 50%",
      onRefresh: bake, // a new layout may mean a new size
    });
    gsap.ticker.add(place);
  }

  /* --- specials: the controls rise in (the stage itself stays put, so
     the tikka has somewhere to land) ------------------------------- */
  gsap.from(".car__foot", {
    y: 30,
    opacity: 0,
    duration: 0.9,
    ease: "power3.out",
    scrollTrigger: { trigger: "#car", start: "top 70%" },
  });
  gsap.from($$(".cw"), {
    yPercent: 100,
    opacity: 0,
    duration: 0.8,
    ease: "power3.out",
    stagger: 0.05,
    scrollTrigger: { trigger: "#car", start: "top 80%" },
  });

  /* --- statements: word by word ------------------------------------ */
  $$("[data-words]").forEach((el) => {
    const words = splitWords(el, "w", true);
    gsap.fromTo(
      words,
      { yPercent: 110 },
      {
        yPercent: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.04,
        scrollTrigger: {
          trigger: el,
          start: "top 82%",
          toggleActions: "play none none reverse",
        },
      },
    );
  });

  /* ...and filling in, the way naughtyberry's story does */
  $$("[data-fill]").forEach((el) => {
    const words = splitWords(el, "fw", false);
    gsap.fromTo(
      words,
      { color: "rgba(202,47,96,.28)" },
      {
        color: "#3A312C",
        ease: "none",
        stagger: 0.1,
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          end: "bottom 45%",
          scrub: 0.4,
        },
      },
    );
  });

  /* --- menu rows land one after another ---------------------------- */
  gsap.from(".menu__list.is-on li", {
    yPercent: 70,
    opacity: 0,
    duration: 0.7,
    ease: "power3.out",
    stagger: 0.06,
    scrollTrigger: { trigger: ".menu__lists", start: "top 80%" },
  });

  /* --- reviews ------------------------------------------------------ */
  /* the camera arrives. Each depth travels at its own rate as the
     section comes up: the room (far) a little less than the page, him
     (near) a little more, so the space between them shows. The word
     swings up from flat into his hands. Transforms only. */
  const reviewMedia = gsap.matchMedia();
  reviewMedia.add(
    { mobile: "(max-width: 720px)", desktop: "(min-width: 721px)" },
    (context) => {
      const mobile = context.conditions.mobile;
      const revIn = () => ({
        trigger: reviewsEl,
        start: "top bottom",
        end: "top top",
        scrub: mobile ? 0.45 : 0.6,
      });
      gsap.fromTo(
        "#revRoom",
        { yPercent: mobile ? -2 : -5 },
        { yPercent: 0, ease: "none", scrollTrigger: revIn() },
      );
      gsap.set("#revHim", { xPercent: -53.5, x: 0 });
      gsap.fromTo(
        "#revHim",
        { yPercent: mobile ? 8 : 22 },
        { yPercent: 0, ease: "none", scrollTrigger: revIn() },
      );
      const revWord = $("#revWord");
      if (revWord) {
        /* the same perspective as the CSS (160cqw of his box) */
        const persp = () => ($("#revHim").offsetWidth || 900) * 1.6;
        gsap.fromTo(
          revWord,
          {
            rotationX: mobile ? 48 : 78,
            yPercent: mobile ? 12 : 35,
            transformPerspective: persp,
            transformOrigin: "50% 100%",
          },
          {
            rotationX: 24,
            yPercent: 0,
            transformPerspective: persp,
            ease: "power2.out",
            scrollTrigger: {
              trigger: reviewsEl,
              start: "top 70%",
              end: "top top",
              scrub: mobile ? 0.45 : 0.6,
              invalidateOnRefresh: true,
            },
          },
        );
      }
    },
  );
  /* on a desk, the pointer moves the camera a little: the room slides
     against him, the way a real room would behind someone close */
  if (fine && $("#revStage")) {
    const roomX = gsap.quickTo("#revRoom", "xPercent", {
      duration: 0.9,
      ease: "power3",
    });
    const roomY = gsap.quickTo("#revRoom", "y", {
      duration: 0.9,
      ease: "power3",
    });
    const himX = gsap.quickTo("#revHim", "x", {
      duration: 0.9,
      ease: "power3",
    });
    $("#reviews").addEventListener(
      "pointermove",
      (e) => {
        const nx = e.clientX / innerWidth - 0.5,
          ny = e.clientY / innerHeight - 0.5;
        roomX(-nx * 3.2);
        roomY(-ny * 14);
        himX(nx * 22);
      },
      { passive: true },
    );
  }
  /* the little comments only fall while the section is on screen */
  if (reviewsEl && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) =>
      reviewsEl.classList.toggle("is-live", e.isIntersecting),
    ).observe(reviewsEl);
  }
  const cards = revCards;
  const him = $("#revHim");
  if (cards.length && him) {
    /* a computer: the cards drop out of his hands one at a time while
       the section is pinned, and land in their slots: left-column cards
       from his left hand, right-column from his right. Each starts tiny
       at the fingertip, falls with gravity (y eases in) while it drifts
       out to its slot (x eases out) and tumbles, then settles at its
       tilt. Measured in layout (offsets, not rects) so the transforms
       don't skew it. */
    /* fingertips, as fractions of the cut-out (see .drop in the CSS) */
    const HANDS = [
      [0.28, 0.12],
      [0.69, 0.14],
    ];
    const from = (c) => {
      const hw = him.offsetWidth,
        hh = him.offsetHeight;
      const left = him.offsetLeft - 0.535 * hw; // his translate:-53.5%
      const top = him.offsetTop;
      const cx = c.offsetLeft + c.offsetWidth / 2,
        cy = c.offsetTop + c.offsetHeight / 2;
      const hands = HANDS.map(([fx, fy]) => [left + fx * hw, top + fy * hh]);
      const [hx, hy] = hands.reduce((a, b) =>
        Math.abs(b[0] - cx) < Math.abs(a[0] - cx) ? b : a,
      );
      return { x: hx - cx, y: hy - cy };
    };
    /* (phones get the swipe row above, no drop and no pin) */
    reviewMedia.add("(min-width: 721px)", () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: "#reviews",
          start: "top top",
          end: "bottom bottom",
          scrub: 0.5,
          invalidateOnRefresh: true,
        },
      });
      cards.forEach((c, i) => {
        const tilt = parseFloat(c.dataset.tilt) || 0;
        const at = i * 0.8;
        tl.fromTo(
          c,
          { x: () => from(c).x, scale: 0.12, rotate: tilt * 9 },
          {
            x: 0,
            scale: 1,
            rotate: tilt * 0.5,
            duration: 1,
            ease: "power2.out",
          },
          at,
        )
          .fromTo(
            c,
            { y: () => from(c).y },
            { y: 0, duration: 1, ease: "power2.in" },
            at,
          )
          .fromTo(
            c,
            { opacity: 0 },
            { opacity: 1, duration: 0.15, ease: "none" },
            at,
          )
          /* a small bounce as it lands */
          .to(
            c,
            {
              keyframes: { y: [0, -10, 0] },
              duration: 0.3,
              ease: "power1.out",
            },
            at + 1,
          );
      });
      tl.to({}, { duration: 1 }); // a beat with all six up before it lets go
    });
  }

  /* --- footer: the word comes up, then Masala Bhai rises behind it -- */
  if ($("#footSign")) {
    gsap
      .timeline({
        scrollTrigger: {
          trigger: "#footSign",
          start: "top 95%",
          end: "bottom bottom",
          scrub: 0.6,
        },
      })
      .fromTo(
        ".foot__word .fl",
        { yPercent: 100 },
        { yPercent: 0, ease: "power3.out", stagger: 0.04, duration: 0.6 },
        0,
      )
      .fromTo(
        "#footBhai",
        { xPercent: -50, x: 0, yPercent: 70 },
        { xPercent: -50, x: 0, yPercent: 12, ease: "power2.out", duration: 1 },
        0.25,
      );
  }

  /* fonts change every measurement above, so re-measure once they land */
  if (document.fonts && document.fonts.ready)
    document.fonts.ready.then(() => ScrollTrigger.refresh());
})();
