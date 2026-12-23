/* Reads the menu from a published Google Sheet (CSV). Loaded only when restaurant.json has a sheetCsvUrl.
   Columns: category, name, description, price, price_l, image. price_l filled → shown as M / L. */
(() => {
  "use strict";
  const { slugify } = window.MenuRender;

  function parseCSV(text) {
    const rows = []; let row = [], field = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c !== '"') field += c; else if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else if (c === '"') q = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
      else field += c;
    }
    if (field || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }

  window.loadSheet = async (url, base) => {
    const res = await fetch(url, { cache: "no-cache" });
    if (!res.ok) throw new Error("sheet " + res.status);
    const [head, ...rows] = parseCSV(await res.text());
    const col = Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), i]));
    if (!("category" in col) || !("name" in col)) throw new Error("sheet headers missing");
    const known = new Map(base.categories.map((c) => [c.name, c]));
    const photos = new Map(base.categories.flatMap((c) => c.dishes).filter((d) => d.image).map((d) => [slugify(d.name), d]));
    const cats = new Map();
    for (const r of rows) {
      const get = (n) => (r[col[n]] || "").trim();
      const cn = get("category"), name = get("name");
      if (!cn || !name) continue;
      if (!cats.has(cn)) { const b = known.get(cn) || {}; cats.set(cn, { id: b.id || slugify(cn), name: cn, note: b.note, compact: b.compact, dishes: [] }); }
      const p = photos.get(slugify(name)) || {};
      const d = { name, description: get("description"), image: get("image") || p.image, webp: get("image") ? "" : p.webp, small: get("image") ? "" : p.small };
      if (get("price_l")) d.sizes = [{ label: "M", price: get("price") }, { label: "L", price: get("price_l") }];
      else d.price = get("price");
      cats.get(cn).dishes.push(d);
    }
    if (!cats.size) throw new Error("empty sheet");
    return { ...base, categories: [...cats.values()] };
  };
})();
