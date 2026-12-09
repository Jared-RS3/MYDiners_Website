/* ================================================================
   MY Diners: analytics, and the small cookie question
   ------------------------------------------------------------------
   Google Tag Manager (the container holds the site's GA4 tag) loads
   only after a guest says Yes to "Allow cookies for site stats?".
   Before that nothing goes to Google: events wait in memory and are
   dropped on No. The answer is kept in localStorage under
   "mydiners:consent" ("granted" or "denied"). Anything with
   [data-cookie-settings] (the footers' "Cookie settings") asks again.
   policies.html#cookies describes all of this: keep the two in step.

   THE ID. The string in ID below is a placeholder. `npm run build`
   (scripts/inject-env.mjs) swaps it in dist/ for google_analytics_id
   from .env, or from the same variable on Netlify. A GTM-… container
   loads gtm.js; a G-… GA4 ID loads gtag.js. Left as the placeholder
   (npm run dev), or on localhost or a Netlify preview, nothing loads
   and each event is printed to the console instead. Add ?gtm_debug=x
   to the address to load it anyway (GTM's preview mode does this).

   EVENTS. analytics/README.md lists every event and its parameters.
   With GTM, each one is pushed as {event, md: {…params}}, and the
   container's "GA4 - MY Diners events" tag sends it to GA4
   (analytics/gtm-container.json). Page details sit in md_page.

   PRIVACY. Nothing a guest types ever leaves the page: no name,
   surname, email, note or comment, and no wa.me ?text= (it carries
   all of those). The booking funnel sends only what was picked, and
   links only by origin + path.

   THE BOOKING SHEET is watched, not wired in, so js/main.js needs no
   changes. This reads #sheet's [open], .is-bad, .is-preview, #sheetWa
   and the form's field names from there. Rename them in main.js and
   change them here too.
   ================================================================ */
(() => {
  "use strict";

  const ID = "__GTM_ID__";
  const KIND = /^GTM-[A-Z0-9]+$/.test(ID)
    ? "gtm"
    : /^G-[A-Z0-9]+$/.test(ID)
      ? "ga4"
      : "";
  const KEY = "mydiners:consent";

  /* not on this computer or a Netlify preview (deploy-preview-3--…),
     so test visits stay out of the numbers */
  const host = location.hostname;
  const local =
    !host ||
    /^(localhost|127\.|0\.0\.0\.0|10\.|192\.168\.|\[::1\])|\.local$/.test(
      host,
    ) ||
    host.includes("--");
  const forced = /[?&]gtm_debug=/.test(location.search);
  const CAN_LOAD = !!KIND && (!local || forced);
  const DEBUG = local || forced || /[?&]md_debug=/.test(location.search);

  const read = (k) => {
    try {
      return localStorage.getItem(k);
    } catch (e) {
      return null;
    }
  };
  let consent = read(KEY);
  if (consent !== "granted" && consent !== "denied") consent = null;

  /* ---- the data layer, and Consent Mode v2: everything denied until
     a Yes. Ads are never used, so those stay denied for good. ------- */
  const dl = (window.dataLayer = window.dataLayer || []);
  function gtag() {
    dl.push(arguments);
  }
  window.gtag = window.gtag || gtag;
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  gtag("set", "ads_data_redaction", true);
  gtag("set", {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  /* ---- what kind of page this is, sent with every event ----------- */
  const path = location.pathname;
  const pageBranch = (path.match(/\/(claremont|rosebank)(\/|$)/) || [])[1];
  const PAGE = clean({
    page_type: pageBranch
      ? "branch"
      : /policies/.test(path)
        ? "policies"
        : "home",
    page_branch: pageBranch,
    returning_guest: read("mydiners:guest") ? "yes" : "no",
    // the Instagram bio and the table QR codes link to #book / #feedback
    entry_link: /^#(book|feedback)$/.test(location.hash)
      ? location.hash.slice(1)
      : undefined,
  });

  /* ---- sending ------------------------------------------------------ */
  const queue = []; // events from before the answer
  let booted = false;

  function clean(o) {
    const out = {};
    Object.keys(o || {}).forEach((k) => {
      let v = o[k];
      if (v === undefined || v === null || v === "" || Number.isNaN(v))
        return;
      if (typeof v === "boolean") v = v ? "yes" : "no";
      if (typeof v === "string") v = v.replace(/\s+/g, " ").trim().slice(0, 100);
      out[k] = v;
    });
    return out;
  }

  function send(name, p) {
    if (KIND === "gtm") {
      // md is emptied first: GTM merges pushes, so one event's
      // parameters would otherwise leak into the next
      dl.push({ md: null });
      dl.push({ event: name, md: p });
    } else gtag("event", name, p);
  }

  function track(name, params) {
    const p = clean(params);
    if (DEBUG) console.debug("[analytics]", name, p);
    if (consent === "denied") return;
    if (booted) return send(name, p);
    if (consent === null && queue.length < 40) queue.push([name, p]);
  }
  window.mdTrack = track;

  function boot() {
    if (!CAN_LOAD) return;
    // A guest can change Yes -> No -> Yes without reloading the page.
    // Restore consent even if this page has already loaded the container.
    Object.keys(window.google_tag_manager || {})
      .filter((k) => /^G-/.test(k))
      .concat(KIND === "ga4" ? [ID] : [])
      .forEach((k) => {
        window["ga-disable-" + k] = false;
      });
    gtag("consent", "update", { analytics_storage: "granted" });
    if (booted) return;
    booted = true;
    if (KIND === "gtm") {
      dl.push({ md_page: PAGE });
      dl.push({ "gtm.start": Date.now(), event: "gtm.js" });
      load(`https://www.googletagmanager.com/gtm.js?id=${ID}`);
    } else {
      gtag("js", new Date());
      gtag("config", ID, PAGE);
      load(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
    }
    queue.splice(0).forEach(([n, p]) => send(n, p));
  }
  function load(src) {
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  /* No after a Yes: stop GA on this page, and remove its cookies */
  function stop() {
    queue.length = 0;
    if (!booted) return;
    gtag("consent", "update", { analytics_storage: "denied" });
    Object.keys(window.google_tag_manager || {})
      .filter((k) => /^G-/.test(k))
      .concat(KIND === "ga4" ? [ID] : [])
      .forEach((k) => {
        window["ga-disable-" + k] = true;
      });
    document.cookie.split(";").forEach((c) => {
      const name = c.split("=")[0].trim();
      if (!/^(_ga|_gid|_gat)/.test(name)) return;
      const parts = location.hostname.split(".");
      document.cookie = `${name}=; Max-Age=0; path=/`;
      for (let i = 0; i < parts.length - 1; i++)
        document.cookie = `${name}=; Max-Age=0; path=/; domain=.${parts.slice(i).join(".")}`;
    });
  }

  function choose(v) {
    consent = v;
    try {
      localStorage.setItem(KEY, v);
    } catch (e) {}
    if (v === "granted") boot();
    else stop();
    hideBanner();
  }

  if (consent === "granted") boot();

  /* ---- the cookie question: one small pill, bottom centre (a little
     bigger on a computer, so it reads as something to answer; above
     the floating Book button on a phone), Yes and No the same size -- */
  const CSS = `
.mdc{position:fixed;left:50%;bottom:20px;z-index:70;box-sizing:border-box;display:flex;align-items:center;gap:8px;max-width:calc(100% - 24px);padding:8px 8px 8px 20px;border-radius:999px;background:rgba(58,49,44,.95);color:#fbf3e3;font:500 14px/1.2 Poppins,system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.01em;box-shadow:0 14px 34px -14px rgba(0,0,0,.55);opacity:0;transform:translate(-50%,12px);transition:opacity .35s ease,transform .35s ease}
.mdc[hidden]{display:none}
.mdc.is-on{opacity:1;transform:translate(-50%,0)}
.mdc p{margin:0 6px 0 0;padding:0;font:inherit;color:inherit;white-space:nowrap}
.mdc a{color:inherit;text-decoration:underline;text-underline-offset:2px}
.mdc button{flex-shrink:0;min-width:64px;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid rgba(251,243,227,.5);background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer;transition:background-color .2s ease,border-color .2s ease}
.mdc button:hover{border-color:#fbf3e3}
.mdc button[data-v=granted]{background:#ca2f60;border-color:#ca2f60;color:#fff}
.mdc button[data-v=granted]:hover{background:#a3224b;border-color:#a3224b}
.mdc a:focus-visible,.mdc button:focus-visible{outline:2px solid #82a6ff;outline-offset:2px}
@media (max-width:1100px){.mdc{bottom:calc(76px + env(safe-area-inset-bottom,0px))}.mdc--low{bottom:calc(12px + env(safe-area-inset-bottom,0px))}}
@media (max-width:600px){.mdc{gap:6px;padding:5px 5px 5px 14px;font-size:12px}.mdc button{min-width:46px;padding:0 12px}}
@media (max-width:359px){.mdc{font-size:11px;padding-left:10px}.mdc button{padding:0 9px;min-width:40px}}
@media (min-width:768px){.mdc,.mdc.mdc--low{bottom:20px;gap:12px;padding:12px 12px 12px 24px;font-size:16px}.mdc p{margin-right:8px}.mdc button{min-width:76px;min-height:48px;padding:0 22px}}
@media (prefers-reduced-motion:reduce){.mdc{transition:none}}
@media print{.mdc{display:none}}`;
  let bar = null;

  function openBanner() {
    if (!bar) {
      const st = document.createElement("style");
      st.textContent = CSS;
      document.head.appendChild(st);
      bar = document.createElement("div");
      bar.className = "mdc";
      // no floating Book button on this page (branch pages, policies)
      if (!document.getElementById("order")) bar.classList.add("mdc--low");
      bar.setAttribute("role", "region");
      bar.setAttribute("aria-label", "Cookie choice");
      bar.innerHTML =
        '<p>Allow <a href="/policies.html#cookies">cookies</a> for site stats?</p>' +
        '<button type="button" data-v="denied">No</button>' +
        '<button type="button" data-v="granted">Yes</button>';
      bar.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-v]");
        if (b) choose(b.dataset.v);
      });
    }
    bar.hidden = false;
    if (!bar.isConnected) document.body.appendChild(bar);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => bar.classList.add("is-on")),
    );
  }
  function hideBanner() {
    if (!bar) return;
    bar.classList.remove("is-on");
    setTimeout(() => {
      if (!bar.classList.contains("is-on")) bar.hidden = true;
    }, 400);
  }
  window.mdConsent = { open: openBanner, get: () => consent };

  /* the question waits until the sign has landed and js/loader.js has
     removed #loader, so the logo gets its moment. (html.intro stays on
     for the whole visit, so it can't be the signal.) 9s at most. */
  function askLater() {
    let asked = false;
    const go = () => {
      if (asked) return;
      asked = true;
      setTimeout(openBanner, 1200);
    };
    const loader = $("#loader");
    if (!loader || !loader.parentNode) return go();
    const mo = new MutationObserver(() => {
      if (loader.isConnected) return;
      mo.disconnect();
      go();
    });
    mo.observe(loader.parentNode, { childList: true });
    setTimeout(() => {
      mo.disconnect();
      go();
    }, 9000);
  }

  /* ================================================================
     WHAT IS TRACKED
     ================================================================ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const secs = (t) => Math.round((Date.now() - t) / 1000);
  const text = (el) =>
    (el.getAttribute("aria-label") || el.textContent || el.title || "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 60);

  /* where on the page something is: nav, hero, menu, footer… */
  const RENAME = { top: "hero", contact: "footer" };
  function sectionName(s) {
    if (s.id) return RENAME[s.id] || s.id;
    const c = [...s.classList].find((x) => x !== "panel" && !/^panel--/.test(x));
    return c || s.tagName.toLowerCase();
  }
  function where(el) {
    if (el.closest("#order")) return "floating_button";
    if (el.closest("#nav, .nav")) return "nav";
    if (el.closest("#sheetDone")) return "booking_done";
    if (el.closest("#sheet")) return "booking_sheet";
    const d = el.closest("dialog");
    if (d) return d.id || "dialog";
    if (el.closest(".madeby")) return "credit";
    if (el.closest("footer")) return "footer";
    const s = el.closest("section") || el.closest("header");
    return s ? sectionName(s) : "page";
  }

  /* which branch a link is for: its number, its URL, its card */
  const BRANCHES = [
    [
      "rosebank",
      /27656269843|27797220248|27102039572|rosebank|ChIJ845oJAMNlR4RMRTPZO3nCnE/i,
    ],
    [
      "claremont",
      /27721615991|27210652028|27210652020|claremont|mydinersct|cape_town|stadium(\+|%20| )on|stegman|ChIJRcz_qvZDzB0RZuteDaIWNN8/i,
    ],
  ];
  function branchOf(el, url) {
    const own = el.closest("[data-branch]");
    if (own && own.dataset.branch) return own.dataset.branch;
    for (const [b, re] of BRANCHES) if (re.test(url)) return b;
    const box = el.closest("article, li, .card, [class*='branch']");
    if (box) {
      const t = box.textContent,
        r = /rosebank/i.test(t),
        c = /claremont|cape town/i.test(t);
      if (r !== c) return r ? "rosebank" : "claremont";
    }
    return pageBranch;
  }

  let lastCta = null; // the Book button that opened the sheet

  function onLink(a, loc) {
    let u;
    try {
      u = new URL(a.href, location.href);
    } catch (e) {
      return;
    }
    const url = a.href;
    const base = {
      cta_location: loc,
      link_text: text(a),
      branch: branchOf(a, url),
    };
    if (u.protocol === "tel:")
      return track("phone_click", {
        ...base,
        phone_line: /27210652020|27102039572/.test(url) ? "takeaway" : "bookings",
      });
    if (u.protocol === "mailto:") return track("email_click", base);
    if (/(^|\.)wa\.me$|whatsapp\.com$/.test(u.hostname))
      return track("whatsapp_click", base);
    if (/writereview/.test(url))
      return track("review_click", { ...base, review_action: "write" });
    if (
      /google\.[a-z.]+\/maps|maps\.google\.|goo\.gl\/maps|maps\.app\.goo\.gl|waze\.com|maps\.apple\.com/.test(
        url,
      )
    ) {
      if (/review/.test(loc))
        return track("review_click", { ...base, review_action: "read" });
      return track("directions_click", {
        ...base,
        map_app: /waze/.test(url) ? "waze" : /apple/.test(url) ? "apple" : "google",
      });
    }
    if (/(instagram|facebook|tiktok)\.com$|(^|\.)x\.com$/.test(u.hostname))
      return track("social_click", {
        ...base,
        social_network: u.hostname.replace(/^www\./, "").split(".")[0],
        social_account: u.pathname.split("/").filter(Boolean)[0],
      });
    if (/ubereats\.com$|mrd\.com$|mrdfood\.com$/.test(u.hostname))
      return track("delivery_click", {
        ...base,
        delivery_app: /ubereats/.test(u.hostname) ? "uber_eats" : "mr_d",
      });
    if (/\.pdf$/i.test(u.pathname))
      return track("menu_download", {
        ...base,
        file_name: u.pathname.split("/").pop(),
      });
    if (u.origin !== location.origin)
      return track("outbound_click", {
        ...base,
        link_domain: u.hostname,
        link_url: u.origin + u.pathname, // never the query
      });
    // a branch page's "Book a table" (/#book): the sheet opens on the
    // home page, where booking_open follows with cta_location "link"
    if (/^#(book|feedback)$/.test(u.hash) && u.pathname !== location.pathname)
      return track("booking_cta_click", {
        ...base,
        booking_mode: u.hash.slice(1),
      });
    if (u.pathname === location.pathname && u.hash)
      return track("nav_click", { ...base, target_section: u.hash.slice(1) });
    track("nav_click", { ...base, link_url: u.pathname + u.hash });
  }

  /* every tap, seen first (capture), before main.js can stop it */
  function onClick(e) {
    const t = e.target;
    if (!(t instanceof Element) || t.closest(".mdc")) return;
    if (t.closest("[data-cookie-settings]")) {
      e.preventDefault();
      return openBanner();
    }
    const el = t.closest(
      "a[href], button, summary, [role='tab'], .menu__list li",
    );
    if (!el) return;
    const loc = where(el);
    if (el.matches("[data-book]")) {
      lastCta = { loc, t: Date.now() };
      return; // booking_open says the rest
    }
    if (el.id === "sheetWa" || el.closest(".sheet__modes")) return; // below
    if (el.id === "sheetBack") return track("booking_edit", {});
    if (el.tagName === "A") return onLink(el, loc);
    if (loc === "booking_sheet") return; // the funnel events cover it
    if (el.matches(".menu__tabs [data-tab]"))
      return track("menu_tab_view", { menu_tab: el.dataset.tab });
    if (el.matches(".menu__list li"))
      return track("menu_item_click", {
        item_name: text($("span", el) || el),
        menu_tab: el.closest(".menu__list")?.dataset.list,
      });
    if (el.matches(".qa > summary")) {
      if (!el.parentElement.open)
        track("faq_open", { question: text(el), cta_location: loc });
      return;
    }
    if (el.matches("summary") && el.parentElement.open) return; // closing
    track("ui_click", {
      cta_location: loc,
      link_text: text(el),
      element: el.id || el.classList[0] || el.tagName.toLowerCase(),
    });
  }

  /* radios and selects outside the booking sheet (the occasions slip) */
  function onChange(e) {
    const el = e.target;
    if (!(el instanceof Element) || el.closest("#sheet, .mdc")) return;
    if (!el.matches("input[type=radio], select") || !el.name) return;
    track("ui_select", {
      field_name: el.name,
      field_value: el.value,
      cta_location: where(el),
    });
  }

  /* ---- the booking sheet: open, each choice, errors, preview, sent,
     or closed without sending ---------------------------------------- */
  function watchSheet() {
    const sheet = $("#sheet"),
      form = $("#sheetForm"),
      waLink = $("#sheetWa");
    if (!sheet || !form) return;
    const F = form.elements;
    let s = null; // this visit to the sheet

    const mode = () =>
      $('.sheet__modes [aria-selected="true"]', sheet)?.dataset.mode || "book";
    const pick = (n) => $(`input[name="${n}"]:checked`, form)?.value || "";
    const val = (n) => {
      const el = F.namedItem(n);
      return ((el && !el.disabled && el.value) || "").trim();
    };
    const daysAhead = () => {
      const v = pick("day");
      const iso = v === "other" ? val("date") : v;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
      const day = new Date(iso + "T12:00:00"),
        now = new Date();
      now.setHours(12, 0, 0, 0);
      return Math.round((day - now) / 864e5);
    };
    const partySize = () => {
      const g = pick("guests");
      if (g === "10+") return Number(val("party")) || undefined;
      return /^\d+$/.test(g) ? Number(g) : undefined;
    };
    const bad = () =>
      $$(".is-bad[data-field]", form)
        .map((f) => f.dataset.field)
        .join(",");
    const details = () =>
      mode() === "book"
        ? {
            booking_mode: "book",
            branch: pick("branch"),
            days_ahead: daysAhead(),
            booking_time: val("time"),
            guests_choice: pick("guests"),
            party_size: partySize(),
            occasion: pick("occasion"),
            has_email: !!val("email"),
            email_optin: !!(F.namedItem("optin") || {}).checked,
            has_note: !!val("notes"),
          }
        : {
            booking_mode: "feedback",
            branch: pick("branch"),
            rating_food: Number(pick("food")) || undefined,
            rating_service: Number(pick("service")) || undefined,
            has_comment: !!val("comment"),
          };

    function opened(fromLink) {
      const recent = lastCta && Date.now() - lastCta.t < 2500;
      s = { t: Date.now(), fields: new Set(), last: "", seen: "", sent: false };
      track("booking_open", {
        booking_mode: mode(),
        branch: pick("branch"),
        cta_location: recent ? lastCta.loc : fromLink ? "link" : "other",
      });
      lastCta = null;
    }
    function closed() {
      if (s && !s.sent)
        track("booking_abandon", {
          booking_mode: mode(),
          branch: pick("branch"),
          stage: sheet.classList.contains("is-preview") ? "preview" : "form",
          last_field: s.last || "none",
          fields_done: s.fields.size,
          seconds_open: secs(s.t),
        });
      s = null;
    }
    new MutationObserver(() => {
      if (sheet.open && !s) opened(false);
      else if (!sheet.open && s) closed();
    }).observe(sheet, { attributes: true, attributeFilter: ["open"] });
    if (sheet.open) opened(true); // opened from #book before this ran

    /* each choice. Typed fields give their name only, never the text. */
    const VALUE = {
      branch: (el) => el.value,
      day: () => (pick("day") === "other" ? "other" : daysAhead()),
      date: () => daysAhead(),
      time: (el) => el.value,
      guests: (el) => el.value,
      party: (el) => Number(el.value) || undefined,
      occasion: (el) => el.value,
      food: (el) => el.value,
      service: (el) => el.value,
      optin: (el) => (el.checked ? "yes" : "no"),
    };
    form.addEventListener("change", (e) => {
      const el = e.target;
      if (!s || !el.name) return;
      const v = VALUE[el.name] ? VALUE[el.name](el) : undefined;
      const key = el.name + "=" + v;
      if (key === s.seen) return;
      s.seen = key;
      if (!s.fields.size)
        track("booking_start", { booking_mode: mode(), first_field: el.name });
      s.fields.add(el.name);
      s.last = el.name;
      track("booking_field", {
        booking_mode: mode(),
        field_name: el.name,
        field_value: v,
      });
    });
    $$(".sheet__modes [data-mode]", sheet).forEach((b) =>
      b.addEventListener("click", () =>
        track("booking_mode_switch", { booking_mode: b.dataset.mode }),
      ),
    );

    function sent(via) {
      if (!s || s.sent) return;
      s.sent = true;
      const d = details();
      track(d.booking_mode === "book" ? "booking_submit" : "feedback_submit", {
        ...d,
        booking_channel: /wa\.me/.test(waLink?.href || "")
          ? "whatsapp"
          : "booking_platform",
        send_from: via,
        device_layout: matchMedia("(min-width: 960px)").matches
          ? "wide"
          : "narrow",
        seconds_open: secs(s.t),
      });
    }
    /* main.js handles submit first (it was added first): by now the
       sheet shows errors, the phone preview, or has sent */
    form.addEventListener("submit", () => {
      if (!s) return;
      const b = bad();
      if (b) return track("booking_error", { booking_mode: mode(), error_fields: b });
      if (sheet.classList.contains("is-preview"))
        return track("booking_preview", details());
      sent("form");
    });
    /* the WhatsApp link under the preview: main.js cancels it when
       something is missing */
    waLink?.addEventListener("click", (e) => {
      if (!s) return;
      if (!e.defaultPrevented) return sent("preview_link");
      const b = bad();
      if (b) track("booking_error", { booking_mode: mode(), error_fields: b });
    });
    addEventListener("pagehide", closed); // left with the sheet open

    /* Google's own listeners sit on the document: GA4's outbound-click
       and form events, and the property's "user-provided data"
       auto-detection, which reads emails and phone numbers out of
       forms. They would see this form and #sheetWa, whose URL carries
       the guest's name and email. So clicks and the submit stop here,
       at the form, after main.js and the tracking above have handled
       them (listeners on the same element all still run). Nothing on
       the page delegates clicks from inside the sheet to the document. */
    ["click", "auxclick", "mousedown", "submit"].forEach((t) =>
      form.addEventListener(t, (e) => e.stopPropagation()),
    );
  }

  /* ---- the menu's search box (GA4's own "search" event) ------------ */
  function watchSearch() {
    const box = $("#menuSearch");
    if (!box) return;
    let timer,
      last = "";
    box.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const q = box.value.trim().toLowerCase();
        // skip anything that looks like an email or a phone number
        if (q.length < 2 || q === last || /@|\d{5,}/.test(q)) return;
        last = q;
        track("search", {
          search_term: q.slice(0, 50),
          results_count: $$("#menuResults li").length,
        });
      }, 1200);
    });
  }

  /* ---- specials: the dish that lands in front after a swipe, a tap or
     an arrow key (not the carousel settling on load) ----------------- */
  function watchSpecials() {
    const car = $("#car");
    if (!car) return;
    const front = () => $('.car__item[data-pos="0"]', car)?.dataset.name;
    let touched = 0,
      last = front(),
      timer;
    const touch = (e) => {
      if (e.type !== "keydown" || /^Arrow(Left|Right)$/.test(e.key))
        touched = Date.now();
    };
    ["pointerdown", "click", "keydown"].forEach((t) =>
      document.addEventListener(t, touch, true),
    );
    new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const name = front();
        if (name && name !== last && Date.now() - touched < 4000)
          track("special_view", { dish: name });
        last = name;
      }, 500);
    }).observe(car, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-pos"],
    });
  }

  /* ---- sections seen, time in each, and how far down -------------- */
  const order = []; // the sections, in the order first seen
  const spent = new Map(); // section -> ms with it across the middle
  const inView = new Map(); // section -> since when (null while hidden)
  let maxScroll = 0;

  function watchSections() {
    if (!("IntersectionObserver" in window)) return;
    const loaded = Date.now();
    const els = $$("section, footer").filter(
      (el) => !el.parentElement.closest("section, footer, dialog"),
    );
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          const name = sectionName(en.target);
          if (en.isIntersecting) {
            inView.set(name, document.hidden ? null : Date.now());
            if (!order.includes(name)) {
              order.push(name);
              track("section_view", {
                section_name: name,
                section_index: order.length,
                seconds_since_load: secs(loaded),
              });
            }
          } else if (inView.has(name)) {
            const t = inView.get(name);
            if (t) spent.set(name, (spent.get(name) || 0) + Date.now() - t);
            inView.delete(name);
          }
        }),
      { rootMargin: "-45% 0px -45% 0px" }, // a band across the middle
    );
    els.forEach((el) => io.observe(el));

    const marks = [25, 50, 75, 90, 100];
    let raf = 0;
    addEventListener(
      "scroll",
      () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const room = document.documentElement.scrollHeight - innerHeight;
          const p = room > 0 ? Math.min(100, Math.round((scrollY / room) * 100)) : 100;
          if (p <= maxScroll) return;
          maxScroll = p;
          while (marks.length && p >= marks[0])
            track("scroll_depth", { percent: marks.shift() });
        });
      },
      { passive: true },
    );
  }

  /* ---- page speed (Core Web Vitals), where the browser reports it --- */
  const vitals = {};
  function watchVitals() {
    if (!("PerformanceObserver" in window)) return;
    const watch = (type, fn, opts) => {
      try {
        new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({
          type,
          buffered: true,
          ...opts,
        });
      } catch (e) {}
    };
    let cls = 0;
    watch("largest-contentful-paint", (e) => {
      vitals.lcp_ms = Math.round(e.startTime);
    });
    watch("layout-shift", (e) => {
      if (e.hadRecentInput) return;
      cls += e.value;
      vitals.cls = Math.round(cls * 1000) / 1000;
    });
    watch(
      "event",
      (e) => {
        if (e.interactionId && e.duration > (vitals.inp_ms || 0))
          vitals.inp_ms = Math.round(e.duration);
      },
      { durationThreshold: 40 },
    );
    watch("paint", (e) => {
      if (e.name === "first-contentful-paint")
        vitals.fcp_ms = Math.round(e.startTime);
    });
  }

  /* ---- leaving (or switching to WhatsApp): one summary of the visit */
  let summed = false;
  function summary() {
    if (summed) return;
    summed = true;
    const now = Date.now();
    inView.forEach((t, name) => {
      if (t) spent.set(name, (spent.get(name) || 0) + now - t);
      inView.set(name, null);
    });
    let top = "",
      most = 0,
      total = 0;
    spent.forEach((ms, name) => {
      total += ms;
      if (ms > most) [top, most] = [name, ms];
    });
    track("page_summary", {
      journey: order.join(">"),
      sections_seen: order.length,
      max_scroll: maxScroll,
      top_section: top,
      top_section_seconds: Math.round(most / 1000),
      active_seconds: Math.round(total / 1000),
    });
    const nav = (performance.getEntriesByType?.("navigation") || [])[0];
    track("page_performance", {
      ...vitals,
      ttfb_ms: nav ? Math.round(nav.responseStart) : undefined,
      connection: navigator.connection?.effectiveType,
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") return summary();
    inView.forEach((t, name) => inView.set(name, Date.now()));
  });
  addEventListener("pagehide", summary);

  /* ---- script errors (the first five) -------------------------------- */
  let errors = 0;
  addEventListener("error", (e) => {
    if (!e.message || /^Script error\.?$/.test(e.message) || errors++ >= 5)
      return;
    track("js_error", {
      error_message: e.message.replace(/\S+@\S+/g, "[email]"),
      error_source: `${(e.filename || "").split("/").pop()}:${e.lineno || 0}`,
    });
  });

  /* ---- start ----------------------------------------------------------- */
  document.addEventListener("click", onClick, true);
  document.addEventListener("change", onChange);
  watchVitals();
  const ready = () => {
    watchSheet();
    watchSearch();
    watchSpecials();
    watchSections();
    // no ID in this build (e.g. Netlify without google_analytics_id):
    // nothing could load, so don't ask. Locally it asks, to preview it.
    if (consent === null && (KIND || local)) askLater();
  };
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
