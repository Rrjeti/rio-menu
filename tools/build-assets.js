// Builds the share/print assets with the pre-installed Playwright Chromium:
//   img/og-image.jpg (1200×630), img/favicon-32.png, img/apple-touch-icon.png,
//   qr/table-sticker.pdf (80×80 mm, vector) and qr/table-sticker-preview.png
// Re-run after changing the logo:  node tools/build-assets.js
// (run `python3 tools/make-qr.py` first if the QR changed)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const root = path.join(__dirname, "..");
const p = (...a) => path.join(root, ...a);
const mime = { svg: "image/svg+xml", png: "image/png", webp: "image/webp", woff2: "font/woff2", woff: "font/woff", otf: "font/otf", ttf: "font/ttf" };
const dataURI = (f) => `data:${mime[path.extname(f).slice(1)]};base64,${fs.readFileSync(f).toString("base64")}`;
const firstExisting = (list) => list.map((f) => p(f)).find((f) => fs.existsSync(f));

const logoWhite = firstExisting(["img/logo/rio-logo-white.svg", "img/logo/rio-logo-white-full.png", "img/logo/rio-logo-white.png"]);
const scriptFont = p("fonts/mrs-saint-delafield.woff2");
const sansFont = p("fonts/montserrat-latin.woff2");
const markWhite = firstExisting(["img/logo/rio-mark-white.png"]);
const qrSvg = fs.readFileSync(p("qr/rio-menu-qr.svg"), "utf8");

const base = `
<style>
@font-face{font-family:"Mrs Saint Delafield";src:url(${dataURI(scriptFont)});}
@font-face{font-family:"Montserrat";font-weight:100 900;src:url(${dataURI(sansFont)});}
:root{--maroon:#330104;--night:#0F0502;--edge:#170001;--cream:#FBFAE2;--ember:#A75319}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:var(--maroon);color:var(--cream);font-family:Montserrat,sans-serif;-webkit-font-smoothing:antialiased}
.script{font-family:"Mrs Saint Delafield",cursive;font-weight:400;line-height:1}
.label{font-weight:600;text-transform:uppercase}
.logo-slot{display:flex;align-items:center;justify-content:center}
.logo-slot img{max-width:100%;max-height:100%}
.logo-missing{border:1px dashed rgba(251,250,226,.35);border-radius:999px;color:rgba(251,250,226,.45);font-weight:600;letter-spacing:.3em;font-size:10px}
</style>`;
const logo = (cls = "") => logoWhite
  ? `<div class="logo-slot ${cls}"><img src="${dataURI(logoWhite)}" alt="Rio"></div>`
  : `<div class="logo-slot logo-missing ${cls}">LOGO</div>`;
const ellipse = `<svg viewBox="0 0 300 150" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible;color:var(--cream);opacity:.55"><ellipse cx="150" cy="75" rx="146" ry="71" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="M262 10 L264.2 17.8 L272 20 L264.2 22.2 L262 30 L259.8 22.2 L252 20 L259.8 17.8 Z" fill="currentColor"/></svg>`;

const og = `<!doctype html><html><head><meta charset="utf-8">${base}<style>
body{width:1200px;height:630px;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;
background:radial-gradient(50% 60% at 50% 45%,rgba(167,83,25,.32),transparent 70%),radial-gradient(110% 100% at 50% 40%,transparent 55%,var(--edge) 100%),linear-gradient(180deg,var(--night),var(--maroon))}
.mark{position:relative;width:440px;height:220px;display:grid;place-items:center}
.mark .logo-slot{width:270px;height:135px}
.tag{font-size:76px;margin-top:26px}
.foot{position:absolute;bottom:40px;font-size:16px;letter-spacing:4px;opacity:.85}
</style></head><body><div class="mark">${ellipse}${logo()}</div><p class="script tag">Ku shija takon ambientin</p>
<p class="label foot">Rruga Beteja e Koshares - Pejë • +383 49 505 303</p></body></html>`;

const icon = (size) => `<!doctype html><html><head><meta charset="utf-8">${base}<style>
body{width:${size}px;height:${size}px;overflow:hidden;display:grid;place-items:center;background:radial-gradient(closest-side,rgba(167,83,25,.35),transparent),var(--maroon);border-radius:0}
img{width:72%;height:72%;object-fit:contain}</style></head><body>${markWhite ? `<img src="${dataURI(markWhite)}" alt="">` : fs.readFileSync(p("img/favicon.svg"), "utf8").replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`;

// 80 × 80 mm table sticker
const sticker = `<!doctype html><html><head><meta charset="utf-8">${base}<style>
@page{size:80mm 80mm;margin:0}
body{width:80mm;height:80mm;overflow:hidden;position:relative;display:flex;flex-direction:column;align-items:center;padding:5mm 5mm 3.2mm;
background:radial-gradient(60% 55% at 50% 52%,rgba(167,83,25,.30),transparent 72%),radial-gradient(120% 110% at 50% 45%,transparent 60%,var(--edge) 100%),linear-gradient(180deg,var(--night),var(--maroon) 45%)}
.top{width:100%;height:11mm}
.qr{width:37mm;height:37mm;margin-top:2.6mm;border-radius:2.4mm;overflow:hidden;background:var(--cream)}
.qr svg{display:block;width:100%;height:100%}
.cta{font-size:11.5mm;margin-top:2.4mm}
.scan{font-size:2.2mm;letter-spacing:.9mm;margin-top:1.2mm;opacity:.9}
.credit{position:absolute;bottom:3.2mm;font-size:1.55mm;letter-spacing:.35mm;opacity:.6;font-weight:400}
.credit b{font-weight:600}
</style></head><body>
${logo("top")}
<div class="qr">${qrSvg}</div>
<p class="script cta">Shiko menunë</p>
<p class="label scan">Skano me kamerë</p>
<p class="credit">Menu digjitale nga <b>Rrjeti Agency</b></p>
</body></html>`;

(async () => {
  const browser = await chromium.launch();
  const shot = async (html, w, h, out, opts = {}) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: opts.dsf || 1 });
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: out, type: out.endsWith(".jpg") ? "jpeg" : "png", quality: out.endsWith(".jpg") ? 88 : undefined });
    await page.close();
  };
  await shot(og, 1200, 630, p("img/og-image.jpg"));
  await shot(icon(32), 32, 32, p("img/favicon-32.png"));
  await shot(icon(180), 180, 180, p("img/apple-touch-icon.png"));
  await shot(icon(192), 192, 192, p("img/icon-192.png"));
  await shot(icon(512), 512, 512, p("img/icon-512.png"));

  const page = await browser.newPage({ viewport: { width: 302, height: 302 }, deviceScaleFactor: 4 });
  await page.setContent(sticker, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: p("qr/table-sticker.pdf"), width: "80mm", height: "80mm", printBackground: true, pageRanges: "1" });
  await page.screenshot({ path: p("qr/table-sticker-preview.png") });
  await browser.close();
  console.log("Built og-image, favicons, table-sticker.pdf" + (logoWhite ? "" : "  (logo missing: placeholder slot used)"));
})();
