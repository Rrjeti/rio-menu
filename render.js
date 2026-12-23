/* Turns restaurant.json + menu.json into HTML. Used by tools/prerender.js at deploy time,
   and in the browser when the menu comes from a Google Sheet. No restaurant names in here. */
(function (root) {
  "use strict";

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const isEmpty = (v) => v == null || /^(todo)?$/i.test(String(v).trim());
  const slugify = (s) => String(s).toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const money = (p, cur) => (isEmpty(p) ? "—" : String(p).trim()) + " " + cur;
  const catId = (c) => "kat-" + (c.id || slugify(c.name));
  const ingredients = (d) => (isEmpty(d.description) ? [] : d.description.split(",").map((x) => x.trim()).filter(Boolean));

  const icons = {
    save: '<svg class="i-save" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4.2L6 20V5a1 1 0 0 1 1-1z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    list: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
  };

  const priceHTML = (d, cur) => (d.sizes?.length
    ? d.sizes.map((s) => `<span class="price"><i>${esc(s.label)}</i>${esc(money(s.price, cur))}</span>`).join("")
    : `<span class="price">${esc(money(d.price, cur))}</span>`);

  // small = list size; the full photo is only fetched when someone opens it
  function photoHTML(d, small, lazy) {
    if (isEmpty(d.image)) return "";
    const webp = small ? d.small || d.webp : d.webp;
    const img = `<img src="${esc(d.image)}" alt="${esc(d.name)}" width="320" height="320" decoding="async"${lazy ? ' loading="lazy"' : ""}>`;
    return webp ? `<picture><source srcset="${esc(webp)}" type="image/webp">${img}</picture>` : img;
  }

  const logoHTML = (l, alt, eager) => `<picture><source srcset="${esc(l.webp)}" type="image/webp"><img src="${esc(l.src)}" alt="${esc(alt)}" width="${l.width}" height="${l.height}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}></picture>`;

  const renderIndex = (menu) => menu.categories.map((c) => `<li><a href="#${catId(c)}">${esc(c.name)}</a></li>`).join("");
  const renderTabs = (menu) => menu.categories.map((c, i) => `<a href="#${catId(c)}"${i ? "" : ' aria-current="true"'}>${esc(c.name)}</a>`).join("");

  function renderSections(menu) {
    const cur = menu.currency || "€";
    return menu.categories.map((c) => {
      const id = catId(c);
      const rows = c.dishes.map((d) => {
        const slug = slugify(d.name), has = !isEmpty(d.image) && !c.compact;
        return `<li class="dish${has ? " dish--photo" : ""}" data-dish="${slug}">` +
          `<div class="dish__text">${d.tag ? `<p class="dish__tag">${esc(d.tag)}</p>` : ""}<h3>${esc(d.name)}</h3>` +
          (isEmpty(d.description) ? "" : `<p>${esc(d.description)}</p>`) + "</div>" +
          (has ? `<button class="dish__photo" type="button" data-photo="${slug}" aria-label="Shiko foton: ${esc(d.name)}">${photoHTML(d, true, true)}</button>` : "") +
          `<div class="dish__price">${priceHTML(d, cur)}</div>` +
          (c.compact ? "" : `<button class="save" type="button" data-save="${slug}" aria-pressed="false" aria-label="Ruaj: ${esc(d.name)}">${icons.save}</button>`) + "</li>";
      }).join("");
      return `<section class="section${c.compact ? " section--compact" : ""}" id="${id}" aria-labelledby="${id}-t"><header><h2 id="${id}-t">${esc(c.name)}</h2>` +
        (c.note ? `<p>${esc(c.note)}</p>` : "") + `</header><ul class="dishes">${rows}</ul></section>`;
    }).join("");
  }

  function renderHero(r) {
    const p = r.heroPhoto;
    return `<h1 class="hero__logo">${logoHTML(r.logo.dark, `${r.name}, ${r.address.city}`, true)}</h1>` +
      `<p class="hero__tagline">${esc(r.tagline)}</p><p class="hero__since">${esc(r.since)}</p>` +
      (p ? `<div class="hero__photo" aria-hidden="true"><picture><source srcset="${esc(p)}.webp" type="image/webp"><img src="${esc(p)}.png" alt="" width="800" height="800" fetchpriority="high"></picture></div>` : "");
  }

  function renderInfo(r, menu) {
    const i = menu.info || {}, tel = (p) => "tel:" + p.replace(/[^\d+]/g, "");
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    return `<h2 id="info-title">Na vizitoni</h2><dl>` +
      row("Adresa", `${esc(r.address.street)}, ${esc(r.address.city)}`) +
      (isEmpty(i.hours) ? "" : row("Orari", esc(i.hours))) +
      (i.phones?.length ? row("Telefoni", i.phones.map((p) => `<a href="${tel(p)}">${esc(p)}</a>`).join("")) : "") +
      (isEmpty(i.delivery) ? "" : row("Dërgesa", esc(i.delivery).replace(/^Dërgesa f/, "F"))) + "</dl>" +
      `<div class="info__actions">` + (i.phones?.length ? `<a class="pill" href="${tel(i.phones[0])}">Na telefononi</a>` : "") +
      (isEmpty(i.mapsUrl) ? "" : `<a class="pill pill--line" href="${esc(i.mapsUrl)}" target="_blank" rel="noopener">Hap në Google Maps</a>`) + "</div>" +
      (isEmpty(i.mapEmbedUrl) ? "" : `<iframe title="${esc(r.name)} në hartë" src="${esc(i.mapEmbedUrl)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe>`);
  }

  function renderFooter(r) {
    const m = r.madeBy;
    return logoHTML(r.logo.light, r.shortName) + (m ? `<p>Menu digjitale nga <a href="${esc(m.url)}" target="_blank" rel="noopener">${esc(m.name)}</a></p>` +
      `<p>${esc(m.question)}</p><a class="pill pill--light" href="${esc(m.contactUrl)}" target="_blank" rel="noopener">Na kontaktoni</a>` : "");
  }

  function jsonLD(r, menu) {
    const i = menu.info || {}, s = r.seo;
    const offer = (p, name) => ({ "@type": "Offer", ...(name && { name }), price: String(p).replace(",", "."), priceCurrency: "EUR" });
    return {
      "@context": "https://schema.org", "@type": "Restaurant", "@id": r.url + "#restaurant",
      name: r.name, url: r.url, image: r.url + s.shareImage, logo: r.url + r.logo.dark.src, slogan: r.tagline,
      telephone: i.phones?.[0],
      address: { "@type": "PostalAddress", streetAddress: r.address.street, addressLocality: r.address.city, addressCountry: r.address.country },
      hasMap: i.mapsUrl || undefined, servesCuisine: s.cuisine, priceRange: "€",
      openingHoursSpecification: [{ "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: s.opens, closes: s.closes }],
      hasMenu: { "@type": "Menu", url: r.url, inLanguage: "sq", hasMenuSection: menu.categories.map((c) => ({
        "@type": "MenuSection", name: c.name, hasMenuItem: c.dishes.map((d) => ({
          "@type": "MenuItem", name: d.name,
          ...(!isEmpty(d.description) && { description: d.description }),
          ...(d.sizes ? { offers: d.sizes.filter((x) => !isEmpty(x.price)).map((x) => offer(x.price, x.label)) } : !isEmpty(d.price) && { offers: offer(d.price) }),
          ...(!isEmpty(d.image) && { image: r.url + d.image })
        })) })) }
    };
  }

  function renderHead(r, menu) {
    const s = r.seo, m = (n, c) => `<meta name="${n}" content="${esc(c)}">`, og = (n, c) => `<meta property="og:${n}" content="${esc(c)}">`;
    return [
      `<title>${esc(s.title)}</title>`, m("description", s.description), m("author", r.madeBy?.name || r.name),
      m("theme-color", r.themeColor), m("geo.placename", s.geo), `<link rel="canonical" href="${esc(r.url)}">`,
      og("type", "restaurant.restaurant"), og("site_name", r.name), og("title", s.title), og("description", s.shareText), og("url", r.url),
      og("image", r.url + s.shareImage), og("image:width", 1200), og("image:height", 630), og("image:alt", `${r.name}, ${r.address.city}`), og("locale", "sq_AL"),
      m("twitter:card", "summary_large_image"),
      r.heroPhoto ? `<link rel="preload" href="${esc(r.heroPhoto)}.webp" as="image" type="image/webp">` : "",
      `<script type="application/ld+json">${JSON.stringify(jsonLD(r, menu)).replace(/</g, "\\u003c")}</script>`
    ].filter(Boolean).join("\n  ");
  }

  const api = { esc, isEmpty, slugify, money, catId, ingredients, icons, priceHTML, photoHTML, renderHead, renderHero, renderIndex, renderTabs, renderSections, renderInfo, renderFooter };
  if (typeof module === "object" && module.exports) module.exports = api; else root.MenuRender = api;
})(this);
