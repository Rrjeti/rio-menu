# Rio — digital menu

Mobile-first QR menu for **Restaurant & Pizzeria Rio** (Rruga Beteja e Koshares, Pejë).
Live: **https://rio.rrjetiagency.com**. Built by [Rrjeti Agency](https://rrjetiagency.com).

Plain HTML/CSS/JS, with no framework and no dependencies. On every push to `main`, a GitHub Action bakes
`restaurant.json` and `menu.json` into `index.html` (instant first paint, full SEO) and deploys to GitHub Pages.

```
restaurant.json    name, texts, address, logo files, SEO, "made by" line     ┐
menu.json          sections, dishes, prices, hours, phones                   │ the restaurant
theme.css          fonts and colours                                         │
img/  fonts/  qr/  logo, dish photos, icons, share image, table sticker      ┘
index.html  styles.css  render.js  app.js  sheet.js                          the menu itself
tools/             prerender.js, small-photos.py, build-assets.js, make-qr.py, sheet-template.csv
```

**For another restaurant:** copy the repo, replace the files marked "the restaurant", set a new `id` in
`restaurant.json` (saved dishes are stored under it), run `node tools/prerender.js`. The code needs no edits.

What guests can do: jump to any section (list on the first screen, bar on top, "Kategoritë" button),
save dishes with the bookmark, and pull or tap the pile at the right edge to see them side by side.
Ingredients that differ between the saved dishes are in bold. Saved dishes stay on the guest's phone only.

## Preview locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Updating the menu (prices, dishes, categories)

Edit `menu.json`, either on github.com with the pencil icon or locally, and commit to `main`. The site redeploys in about 1 minute.

```json
{ "name": "Pizza margarita", "description": "Sos domatesh, kaqkavall, origano",
  "sizes": [ { "label": "M", "price": "3.00" }, { "label": "L", "price": "4.00" } ] }

{ "name": "Risotto mish pule", "description": "Sallatë, oriz, perime, mish pule, salcë", "price": "4.50" }
```

- Use `price` for a single price, or `sizes` for M/L. Prices are strings, shown as written plus " €".
- `description` is the ingredients, separated by commas. Leave it empty if they aren't confirmed: the compare view then says to ask the waiter. `tag` (e.g. `"E preferuara e stafit"`) is an optional small label above the name.
- A category's `note` (e.g. `"M 28 cm · L 33 cm"`) shows under the title. `"compact": true` shows the category as a simple price list without photos or saving (used for Sosrat).
- Dishes and categories appear in the order written.
- `info` holds the hours, phones, delivery line, Google Maps link and map embed (see below).

If you edit locally, run `node tools/prerender.js` to see the change. On `main` the deploy does it for you.

## Adding dish photos

1. Export each dish as a **transparent PNG**: top-down, square, about 800×800 px, food filling about 90% of the frame.
2. Name the file after the dish name: lowercase, `ë→e`, `ç→c`, spaces to `-`.
   *Pizza me mish bifteku* becomes `img/dishes/pizza-me-mish-bifteku.png`, and *Sallatë Rio* becomes `img/dishes/sallate-rio.png`.
3. Optionally add a WebP next to it (`pizza-me-mish-bifteku.webp`, ~70% smaller): `cwebp -q 82 -alpha_q 90 in.png -o out.webp`
4. Run `python3 tools/small-photos.py` for the small list-size copy (keeps the page fast with many photos).
5. Commit. The deploy detects the photo automatically, with no `menu.json` change needed. Dishes without a photo show as text.

The big photo on the first screen is `heroPhoto` in `restaurant.json` (path without extension). Remove the line to show none.

## Map

The page embeds a Google map, in grey to match the page. For the exact pin:
Google Maps → search the restaurant → **Share → Embed a map → Copy HTML**. Take just the `src="…"` URL and paste it into `info.mapEmbedUrl` in `menu.json`.
The "Hap në Google Maps" button uses `info.mapsUrl` (currently the restaurant's share link).

## Optional: edit prices from a Google Sheet

1. Create a Sheet with the headers `category,name,description,price,price_l,image`. Import `tools/sheet-template.csv` as a starting point. Fill `price_l` only for M/L items: `price` becomes M and `price_l` becomes L.
2. **File → Share → Publish to web**, choose the tab and **Comma-separated values (.csv)**, then click Publish and copy the link.
3. Paste it into `sheetCsvUrl` in `restaurant.json` and commit.

Rio can then edit the Sheet, and changes show within about 5 minutes. If the Sheet can't be loaded, the page shows the menu built from `menu.json`.
Note: search engines and link previews read the baked `menu.json` version. Copy big changes back into `menu.json` occasionally.

## Hosting: GitHub Pages and the custom domain rio.rrjetiagency.com

**1. Turn on Pages (once).** In github.com/Rrjeti/rio-menu, go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
The next push (or **Actions → Deploy to GitHub Pages → Run workflow**) publishes the site at
`https://rrjeti.github.io/rio-menu/`.

**2. DNS.** At the DNS provider for `rrjetiagency.com`, add one record:

| Type  | Name / Host | Value / Target     | TTL  |
|-------|-------------|--------------------|------|
| CNAME | `rio`       | `rrjeti.github.io` | Auto / 3600 |

Use no repo name in the target, no `https://`, and no trailing path. On Cloudflare, set it to **DNS only** (grey cloud) at least until HTTPS is issued.

**3. Connect the domain.** Go to **Settings → Pages → Custom domain**, enter `rio.rrjetiagency.com` and click Save. Wait for the DNS check to pass (usually minutes, at most 24 h).

**4. HTTPS.** GitHub issues a free certificate automatically. When the **Enforce HTTPS** checkbox becomes clickable, tick it.

**5. Recommended.** Verify `rrjetiagency.com` for the org (**Org settings → Pages → Add a domain**, one TXT record). This stops anyone else from claiming a subdomain of it on GitHub.

After step 3, `rrjeti.github.io/rio-menu` redirects to `rio.rrjetiagency.com`. (The `CNAME` file in the repo documents the domain. With Actions deploys, the Settings field is what counts.)

**SEO after launch:** add the site to [Google Search Console](https://search.google.com/search-console) (Domain property `rrjetiagency.com`, or URL prefix `https://rio.rrjetiagency.com/`) and submit `sitemap.xml`. Put the menu link on Rio's Google Business Profile ("Menu" link) and Instagram bio; that's the biggest ranking boost for "pizzeria Pejë"-type searches.

## Logo, icons, share image, sticker

- Logo files are in `img/logo/`. After replacing them, run `node tools/build-assets.js` to rebuild the favicons, app icons, `og-image.jpg` and `qr/table-sticker.pdf`. It needs Playwright plus Chromium.
- `python3 tools/make-qr.py` regenerates the QR (error correction H, maroon on cream, 4-module quiet zone) and decodes it to verify it scans. It needs `pip install segno zxing-cpp pillow`.
- The sticker is 80 × 80 mm with no bleed. If the printer wants 3 mm bleed, ask them to extend the background. Print the QR at 3 cm or larger, and test with a few phones before a full run.
