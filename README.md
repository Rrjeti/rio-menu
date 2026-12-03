# Rio — digital menu

Mobile-first QR menu for **Restaurant & Pizzeria Rio** (Rruga Beteja e Koshares, Pejë), live at
**https://rio.rrjetiagency.com**. Built by [Rrjeti Agency](https://rrjetiagency.com).

Static site: `index.html` + `styles.css` + `app.js` + `menu.json`. No framework, no build step.

```
index.html  styles.css  app.js  menu.json  CNAME
img/dishes/   dish photos (transparent PNG, optional .webp)
img/logo/     rio-logo-white.svg|png  (+ maroon version)
img/          favicon.svg, favicon-32.png, apple-touch-icon.png, og-image.jpg
fonts/        Signature.woff2 (or .woff/.otf/.ttf)
qr/           rio-menu-qr.svg, rio-menu-qr.png, table-sticker.pdf
tools/        make-qr.py, build-assets.js, sheet-template.csv
```

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly won't work because the browser blocks `fetch("menu.json")` from `file://`.

## Updating the menu

Everything lives in `menu.json`:

```json
{
  "currency": "€",
  "info": { "hours": "08:00 – 24:00", "orderUrl": "https://…", "mapsUrl": "" },
  "categories": [
    { "id": "pica", "name": "Pica", "dishes": [
      { "name": "Pica me biftek", "description": "…", "price": "6.50",
        "image": "img/dishes/pica-me-biftek.png", "tag": "E preferuara e stafit" }
    ]}
  ]
}
```

- **Price**: a string, shown exactly as written with " €" after it. `"TODO"` or an empty value shows "— €".
- **description** / **tag**: optional. Leave description empty or `"TODO"` to hide it.
- **info.hours**: the "Orari" row only appears once this is filled. **info.orderUrl**: the "Porosit Online" button only appears once this is set. **info.mapsUrl**: leave it empty to use a Google Maps search for the address, or paste the restaurant's own Maps share link.
- Categories and dishes appear in the order they are written. The category bar is built automatically.

Commit and push. GitHub Pages updates in about a minute.

## Adding dish photos

1. Export a top-down shot with the background removed as **transparent PNG**, square, about 800×800 px, with the food filling about 90% of the frame.
2. Name it after the dish slug: lowercase, `ë→e`, `ç→c`, spaces to hyphens. *Pica me biftek* becomes `img/dishes/pica-me-biftek.png`.
3. If `image` is missing in `menu.json`, the page looks for `img/dishes/<slug>.png` automatically. If no photo exists, the cream placeholder plate shows.
4. **WebP (recommended)**: put `pica-me-biftek.webp` next to the PNG (e.g. `cwebp -q 82 -alpha_q 90 in.png -o out.webp`) and set `USE_WEBP: true` at the top of `app.js`. If a `.webp` is missing, the PNG is used instead.

## Logo and fonts

- Put `rio-logo-white.svg` (or `.png`) in `img/logo/`. The hero picks it up automatically. Until then the hero shows only the hairline ellipse. "Rio" is never typeset as a substitute.
- Put the Signature font in `fonts/` as `Signature.woff2` (or `.woff` / `.otf` / `.ttf`). Until then the script falls back to *Mrs Saint Delafield*.
- After adding either one, rebuild the share and print assets (this regenerates the favicons, the OG image and the sticker with the real logo and font):

```bash
node tools/build-assets.js
```

## Optional: edit prices from a Google Sheet

1. Create a Google Sheet with the header row `category,name,description,price,image,tag` (see `tools/sheet-template.csv`; import it with File → Import). One row per dish. Rows with the same `category` are grouped, in order.
2. **File → Share → Publish to web**, choose the sheet tab and **Comma-separated values (.csv)**, then click Publish and copy the link.
3. Paste the link into `SHEET_CSV_URL` at the top of `app.js`, then commit and push.
4. Rio can now edit the sheet. Changes appear within about 5 minutes (Google's publish cache). If the sheet ever fails to load, the page falls back to `menu.json`, so keep that file reasonably current.

Hours and the order link always come from `menu.json` (`info`).

## Hosting on GitHub Pages and DNS

1. The code lives at `github.com/Rrjeti/rio-menu` (must be **public** for Pages on a free plan). Go to **Settings → Pages**, choose **Source: Deploy from a branch**, then select **main / (root)**.
2. The `CNAME` file already contains `rio.rrjetiagency.com`. In **Settings → Pages → Custom domain**, enter `rio.rrjetiagency.com` and save.
3. At the DNS provider for `rrjetiagency.com`, add:

   | Type  | Name / Host | Value / Target                   | TTL  |
   |-------|-------------|----------------------------------|------|
   | CNAME | `rio`       | `rrjeti.github.io` | 3600 (or Auto) |

   The repo lives in the `Rrjeti` GitHub org (`github.com/Rrjeti/rio-menu`), so the target is `rrjeti.github.io`, with no repo name and no `https://`. If the DNS is on Cloudflare, set the record to **DNS only** (grey cloud) until HTTPS is issued.
4. **HTTPS**: wait for the DNS check in Settings → Pages to turn green (minutes, sometimes up to 24 h). GitHub then issues a Let's Encrypt certificate automatically. When the **Enforce HTTPS** checkbox becomes clickable, tick it.
5. Optional but recommended: verify `rrjetiagency.com` under your GitHub account (**Settings → Pages → Verified domains**). This adds a TXT record so no one else can claim the subdomain.

## QR code and table sticker

- `qr/rio-menu-qr.svg` and `qr/rio-menu-qr.png` (2419 px, 600 dpi) encode `https://rio.rrjetiagency.com` with error correction level **H**, maroon `#330104` on cream `#FBFAE2`, and a 4-module quiet zone. `tools/make-qr.py` regenerates them and **decodes them in code** to confirm they scan.
- `qr/table-sticker.pdf` is 80 × 80 mm with vector text and QR. `table-sticker-preview.png` is for quick viewing. It has no bleed. If the printer asks for 3 mm bleed, ask them to extend the background, or change `80mm` to `86mm` in `tools/build-assets.js` and add 3 mm padding.
- Print the QR at **3 cm or larger** and test it with a couple of phones before a full print run.
