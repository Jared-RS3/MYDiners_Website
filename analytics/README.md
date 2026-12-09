# MY Diners analytics

The site sends its analytics through Google Tag Manager container `GTM-NPH9FXG5` to the GA4 property `G-0VPDM2NKMT`. All the tracking code is in [js/analytics.js](../js/analytics.js). Each page loads it from its `<head>`.

## How it works

- **The tag loads on arrival.** Consent Mode defaults are queued before GTM loads, so installation checks can detect it without answering the cookie question. Analytics cookies stay denied unless a saved Yes exists. Before Yes or after No, Google can send limited cookieless signals; the site's custom events are held in memory until Yes or dropped on No.
- **Consent Mode v2.** `analytics_storage` is denied by default and granted on Yes. `ad_storage`, `ad_user_data` and `ad_personalization` are always denied.
- **The choice** is stored in `localStorage["mydiners:consent"]` (`granted` / `denied`). "Cookie settings" in every footer asks again. Switching to No deletes the `_ga` cookies, denies analytics storage and stops the site's custom events. Google's limited cookieless signals can continue.
- **No personal details.** Nothing typed into the booking sheet ever leaves the page: name, surname, email, note, comment, and the `wa.me ?text=` link that carries the booking. The booking funnel sends only the options picked. Menu search words are sent, unless they look like an email or phone number.
- **Test visits don't count.** Nothing loads on localhost or Netlify preview URLs, so events print to the console instead. Add `?gtm_debug=x` to force-load it (GTM Preview does this).

### Where the ID comes from

`.env` holds `google_analytics_id=GTM-NPH9FXG5`. `.env` is git-ignored. `npm run build` copies the site to `dist/`, then runs [scripts/inject-env.mjs](../scripts/inject-env.mjs), which writes the ID into `dist/js/analytics.js`. The source file keeps the placeholder `__GTM_ID__`.

The ID is used exactly as configured; no measurement ID is substituted for a container ID. `google_analytics` / `GOOGLE_ANALYTICS` are also accepted environment names. The Google Analytics destination is configured inside the selected GTM container.

**Netlify never sees `.env`.** Add the same variable there. A missing or invalid ID now fails the build instead of silently publishing without analytics:
Netlify → Site configuration → Environment variables → `google_analytics_id` = `GTM-NPH9FXG5`, then redeploy. The build log prints `analytics: GTM-NPH9FXG5 -> dist/js/analytics.js`.

`netlify.toml` explicitly runs `npm run build` and publishes `dist/`.

### Testing tag detection

The tag must load on a fresh visit **before** a cookie choice. Blocking the tag until Yes was causing installation tests to report "tag not detected". Loading it with denied storage follows [Google's advanced Consent Mode](https://support.google.com/tagmanager/answer/14009635); denied storage can still send cookieless signals, so this behaviour is also disclosed in the cookie policy.

1. Open the production URL in [Google Tag Assistant](https://tagassistant.google.com/).
2. Before interacting, check that `GTM-NPH9FXG5` is detected and analytics storage is denied. No `_ga` cookies should be created.
3. Click **Yes** and verify analytics storage becomes granted. Use the footer's **Cookie settings** to switch to No, verify cookies are removed and storage is denied, then switch back to Yes. The tag must load only once per page. Page views go to `G-0VPDM2NKMT`. Google documents verification [here](https://support.google.com/analytics/answer/15756111).
4. Check the home page, `/claremont/`, `/rosebank/` and `/policies.html`. On a local build, use `?gtm_debug=x`; ordinary localhost visits deliberately do not load Google.

Verify a fresh visit and a saved No as well as Yes: tag detection must work in all three cases, while analytics cookies require Yes. The GTM ID remains the exact value supplied by the environment.

## One-time setup in Google (required)

### 1. GTM: send the site's events to GA4

The container already has a Google tag for `G-0VPDM2NKMT`, which sends page views. Custom events need one more tag.

1. Tag Manager → Admin → **Import container** → choose [gtm-container.json](gtm-container.json).
2. Workspace: Default. Option: **Merge → Rename conflicting**.
3. Click **Submit → Publish**.

The import adds:
- the tag **MD - GA4 - MY Diners events**, which sends every event with all its parameters;
- the trigger **MD - MY Diners site events**, which matches any snake_case event name, so GTM's own `gtm.*` events never match;
- one data-layer variable per parameter.

If the import is ever refused, build the tag by hand:
- Tag type **Google Analytics: GA4 Event**.
- Measurement ID `G-0VPDM2NKMT`, event name `{{Event}}`.
- Trigger: Custom Event, regex `^[a-z][a-z0-9_]*$`.
- Each parameter `x` reads the data-layer variable `md.x`, and the page ones read `md_page.x`.

### 2. GA4: privacy settings (do these before going live)

GA4 Admin → Data streams → the web stream:

- **Enhanced measurement → ⚙ → turn off "Outbound clicks".** GA4's own outbound-click event records the full link URL. For the WhatsApp booking link, that URL contains the guest's name, email and booking, and the page can't strip it. The site already sends its own clean `whatsapp_click` and `outbound_click` events.
- **Redact data:** turn on **Email**, and under **Query parameters** add `text`. This is a second safety net for any `wa.me?text=` URL.

GA4 Admin → Data collection and modification:

- **Data collection → User-provided data collection: off.** It's on now, with automatic detection of emails, phone numbers and addresses (checked in the live container on 9 Dec 2026). It is meant for ads, and it scrapes forms like the booking sheet. The privacy policy says GA never gets those details.
- **Data collection → Google signals:** off.
- **Data retention:** 14 months or less. The privacy policy promises this.

Until those settings are changed, the page protects the booking sheet itself. Clicks and the submit inside the sheet stop at the form, so Google's document-level listeners never read it or the WhatsApp link. See the end of `watchSheet()` in analytics.js. The settings are still the real fix, because they cover every page.

### 3. GA4: make the reports useful

- **Key events** (Admin → Events, or Admin → Key events → New): `booking_submit`, `feedback_submit`, `phone_click`, `whatsapp_click`, `directions_click`. An event appears in the list about a day after it's first received.
- **Custom definitions** (Admin → Custom definitions). GA4 reports only show parameters that are registered.
  - Event-scoped dimensions: `branch`, `cta_location`, `booking_mode`, `field_name`, `field_value`, `error_fields`, `guests_choice`, `occasion`, `booking_time`, `booking_channel`, `send_from`, `stage`, `last_field`, `menu_tab`, `item_name`, `dish`, `question`, `search_term`, `section_name`, `journey`, `page_type`, `page_branch`, `entry_link`, `returning_guest`, `phone_line`, `map_app`, `social_network`, `delivery_app`, `review_action`, `link_text`.
  - Custom metrics: `party_size`, `days_ahead`, `seconds_open`, `fields_done`, `active_seconds`, `lcp_ms`, `inp_ms`, `cls`.
- **Funnel exploration** (Explore → Funnel): `booking_open` → `booking_start` → `booking_preview` (phones only) → `booking_submit`. Break it down by `branch` or `cta_location`.

### 4. Tag the links you hand out

- Instagram bio: `https://my-diners.co.za/?utm_source=instagram&utm_medium=bio#book`
- Table QR codes: `https://my-diners.co.za/?utm_source=qr&utm_medium=table#feedback`
- Google Business Profiles: `https://my-diners.co.za/claremont/?utm_source=google&utm_medium=organic&utm_campaign=gbp` (and the same for `/rosebank/`)

## Events

Every event also carries `page_type` (`home`, `branch`, `policies`), `page_branch`, `returning_guest` (has booked before on this browser) and `entry_link` (`book` / `feedback` when the visit came in on `#book` / `#feedback`). GA4's own page views, engagement, traffic sources, location, device and browser work as usual.

### Booking and feedback funnel

| Event | When | Parameters |
| --- | --- | --- |
| `booking_open` | The sheet opens | `booking_mode` (book / feedback), `branch` (preselected), `cta_location` (floating_button, nav, hero, menu, occasions, visit, footer, link…) |
| `booking_cta_click` | A branch page's "Book a table" (goes to `/#book`) | `booking_mode`, `branch`, `cta_location`, `link_text` |
| `booking_start` | First choice made | `booking_mode`, `first_field` |
| `booking_field` | Each choice | `field_name`, `field_value`. Values are sent for branch, day (as days ahead), time, guests, party, occasion, star ratings and opt-in. Name, surname, email, notes and comment send their name only. |
| `booking_mode_switch` | Book ↔ Feedback tab | `booking_mode` |
| `booking_error` | Send pressed with something missing | `error_fields` (e.g. `branch,time,name`) |
| `booking_preview` | Phone: "Preview message" | the same details as `booking_submit` |
| `booking_edit` | Phone: "← Edit details" | |
| `booking_submit` | Booking sent to WhatsApp (the conversion) | `branch`, `days_ahead`, `booking_time`, `guests_choice`, `party_size`, `occasion`, `has_email`, `email_optin`, `has_note`, `booking_channel`, `send_from` (form / preview_link), `device_layout`, `seconds_open` |
| `feedback_submit` | Feedback sent | `branch`, `rating_food`, `rating_service`, `has_comment`, `device_layout`, `seconds_open` |
| `booking_abandon` | Sheet closed without sending, or the page left with it open | `booking_mode`, `branch`, `stage` (form / preview), `last_field`, `fields_done`, `seconds_open` |

### Contact and outbound taps

All of these carry `cta_location`, `link_text` and `branch` (worked out from the number, the link or the card it sits in).

| Event | Extra parameters |
| --- | --- |
| `phone_click` | `phone_line` (bookings / takeaway) |
| `whatsapp_click`, `email_click` | (never the URL) |
| `directions_click` | `map_app` (google / waze / apple) |
| `review_click` | `review_action` (write / read) |
| `social_click` | `social_network`, `social_account` |
| `delivery_click` | `delivery_app` (uber_eats / mr_d) |
| `menu_download` | `file_name` |
| `outbound_click` | `link_domain`, `link_url` (origin + path only) |
| `nav_click` | `target_section` or `link_url` |

### Content

| Event | Parameters |
| --- | --- |
| `menu_tab_view` | `menu_tab` |
| `menu_item_click` | `item_name`, `menu_tab` |
| `search` | `search_term`, `results_count` (menu search, after a 1.2 s pause) |
| `special_view` | `dish`: the specials dish brought to the front |
| `faq_open` | `question` |
| `ui_click` / `ui_select` | `cta_location`, `link_text` / `field_name`, `field_value`, for any other button or choice |
| `section_view` | `section_name`, `section_index`, `seconds_since_load` (once per section) |
| `scroll_depth` | `percent` (25, 50, 75, 90, 100) |

### The visit and the page

| Event | When | Parameters |
| --- | --- | --- |
| `page_summary` | Leaving, or switching apps, once per page | `journey` (e.g. `hero>about>specials>menu>footer`), `sections_seen`, `max_scroll`, `top_section`, `top_section_seconds`, `active_seconds` |
| `page_performance` | Same moment | `lcp_ms`, `cls`, `inp_ms`, `fcp_ms`, `ttfb_ms`, `connection` |
| `js_error` | A script error (5 per page at most) | `error_message`, `error_source` |

## Changing the site

- The booking sheet is **watched, not wired**. js/analytics.js reads `#sheet[open]`, `.is-bad`, `.is-preview`, `#sheetWa`, `#sheetDone` and the form's field names from [js/main.js](../js/main.js). If those are renamed there, rename them in analytics.js too.
- A new parameter needs a line in the GTM tag (or re-import the file). [gtm-container.json](gtm-container.json) lists every parameter analytics.js sends.
- **Check it:** run `npm run dev` and open the console. Every event prints as `[analytics] name {…}`.
