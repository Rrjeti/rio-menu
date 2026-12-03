# TODOs for Rio menu

## Blocking: needed before launch
1. **The menu itself.** The photo/PDF was not attached, so `menu.json` holds a *sample structure only* (4 categories, 7 placeholder dishes, every price and description = TODO). Send the menu and I'll transcribe every category, dish, description and price exactly, with ë/ç checked.
2. **Rio logo**: `img/logo/rio-logo-white.svg` (or .png) and the maroon version. Then run `node tools/build-assets.js` to put it into the favicon, OG image and table sticker (they currently show a dashed "LOGO" slot or a sparkle icon).
3. **Signature font file**: `fonts/Signature.woff2` (falls back to Mrs Saint Delafield until then).
4. **GitHub username** for the DNS CNAME target (`<username>.github.io`).

## Info to fill in `menu.json` → `info`
5. **Opening hours** (`info.hours`). The row stays hidden until it's set.
6. **Online order link** (`info.orderUrl`). Does Rio have one? The "Porosit Online" button stays hidden until it's set.
7. *(optional)* Rio's exact Google Maps share link (`info.mapsUrl`). It currently opens a Maps search for "Restaurant & Pizzeria Rio, Rruga Beteja e Koshares, Pejë".

## Rrjeti
8. **Rrjeti WhatsApp number** → `RRJETI_WHATSAPP` in `app.js` (international format, no +). Until it's set, "Dëshironi një menu të tillë…" and "Na kontaktoni" link to rrjetiagency.com.

## Later
9. Dish photos → `img/dishes/<slug>.png` (+ `.webp`, then `USE_WEBP: true`).
10. *(optional)* Google Sheet CSV URL → `SHEET_CSV_URL` in `app.js` (see README).
