// Bakes menu.json into index.html (category tabs, dish cards, embedded data, schema.org JSON-LD).
// The page then shows the full menu instantly, without waiting for JavaScript, and search engines
// can read every dish and price. It also auto-detects dish photos in img/dishes/<slug>.png|.webp.
//
//   node tools/prerender.js
//
// Runs automatically on every deploy (.github/workflows/pages.yml). Safe to run repeatedly.
const fs = require("fs");
const path = require("path");
const R = require("../app.js");

const SITE = "https://rio.rrjetiagency.com/";
const root = path.join(__dirname, "..");
const file = (p) => path.join(root, p);

const menu = JSON.parse(fs.readFileSync(file("menu.json"), "utf8"));

// Photos: if a dish has no "image", look for img/dishes/<slug>.(png|jpg|webp)
let photos = 0;
for (const cat of menu.categories) {
  if (cat.compact) continue;
  for (const d of cat.dishes) {
    const slug = R.slugify(d.name);
    if (!d.image) {
      const found = ["png", "jpg", "jpeg", "webp"].map((e) => `img/dishes/${slug}.${e}`).find((p) => fs.existsSync(file(p)));
      if (found) d.image = found;
    }
    if (d.image && !d.webp && !/\.webp$/i.test(d.image)) {
      const w = d.image.replace(/\.(png|jpe?g)$/i, ".webp");
      if (fs.existsSync(file(w))) d.webp = w;
    }
    if (d.image) photos++;
  }
}

const safeJSON = (o, pretty) => JSON.stringify(o, null, pretty ? 2 : 0).replace(/</g, "\\u003c");
const blocks = {
  TABS: R.renderTabs(menu),
  SECTIONS: R.renderSections(menu),
  DATA: `<script id="menu-data" type="application/json">${safeJSON(menu)}</script>`,
  JSONLD: `<script type="application/ld+json">${safeJSON(R.jsonLD(menu, SITE))}</script>`,
};

let html = fs.readFileSync(file("index.html"), "utf8");
for (const [k, v] of Object.entries(blocks)) {
  const re = new RegExp(`<!--MENU:${k}-->[\\s\\S]*?<!--/MENU:${k}-->`);
  if (!re.test(html)) throw new Error(`marker MENU:${k} missing in index.html`);
  html = html.replace(re, () => `<!--MENU:${k}-->${v}<!--/MENU:${k}-->`);
}
fs.writeFileSync(file("index.html"), html);

// Keep the sitemap's lastmod current
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(file("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>
`);

const n = menu.categories.reduce((a, c) => a + c.dishes.length, 0);
console.log(`Prerendered ${menu.categories.length} categories, ${n} dishes, ${photos} with photos.`);
