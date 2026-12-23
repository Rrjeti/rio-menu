// Bakes restaurant.json + menu.json into index.html, so the whole menu shows before any
// JavaScript runs and search engines can read every dish and price.
// Dish photos are picked up by name: img/dishes/<slug>.png (+ .webp, + small/<slug>.webp).
//
//   node tools/prerender.js
//
// Runs on every deploy (.github/workflows/pages.yml). Safe to run repeatedly.
const fs = require("fs");
const path = require("path");
const R = require("../render.js");

const file = (p) => path.join(__dirname, "..", p);
const read = (p) => JSON.parse(fs.readFileSync(file(p), "utf8"));
const restaurant = read("restaurant.json");
const menu = read("menu.json");

let photos = 0;
for (const cat of menu.categories) {
  if (cat.compact) continue;
  for (const d of cat.dishes) {
    const slug = R.slugify(d.name);
    if (!d.image) {
      const found = ["png", "jpg", "jpeg", "webp"].map((e) => `img/dishes/${slug}.${e}`).find((p) => fs.existsSync(file(p)));
      if (found) d.image = found;
    }
    if (!d.image) continue;
    photos++;
    const webp = d.image.replace(/\.(png|jpe?g)$/i, ".webp"), small = `img/dishes/small/${slug}.webp`;
    if (!d.webp && fs.existsSync(file(webp))) d.webp = webp;
    if (fs.existsSync(file(small))) d.small = small;
  }
}
if (restaurant.heroPhoto && !fs.existsSync(file(restaurant.heroPhoto + ".webp"))) delete restaurant.heroPhoto;

const data = JSON.stringify({ id: restaurant.id, sheetCsvUrl: restaurant.sheetCsvUrl || undefined, menu }).replace(/</g, "\\u003c");
const blocks = {
  HEAD: R.renderHead(restaurant, menu),
  HERO: R.renderHero(restaurant),
  INDEX: R.renderIndex(menu),
  TABS: R.renderTabs(menu),
  SECTIONS: R.renderSections(menu),
  INFO: R.renderInfo(restaurant, menu),
  FOOTER: R.renderFooter(restaurant),
  DATA: `<script id="menu-data" type="application/json">${data}</script>`,
};

let html = fs.readFileSync(file("index.html"), "utf8");
for (const [k, v] of Object.entries(blocks)) {
  const re = new RegExp(`<!--MENU:${k}-->[\\s\\S]*?<!--/MENU:${k}-->`);
  if (!re.test(html)) throw new Error(`marker MENU:${k} missing in index.html`);
  html = html.replace(re, () => `<!--MENU:${k}-->${v}<!--/MENU:${k}-->`);
}
fs.writeFileSync(file("index.html"), html);

fs.writeFileSync(file("sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${restaurant.url}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>
`);

const n = menu.categories.reduce((a, c) => a + c.dishes.length, 0);
console.log(`Prerendered ${menu.categories.length} categories, ${n} dishes, ${photos} with photos.`);
