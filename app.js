/* Restaurant & Pizzeria Rio — digital menu · Rrjeti Agency (https://rrjetiagency.com)
   The render functions at the top are shared with tools/prerender.js (Node), which bakes the
   menu into index.html for instant first paint and SEO. The browser part below adds interactivity. */
(function () {
  "use strict";

  /* ---------------- CONFIG ---------------- */
  var CONFIG = {
    // Optional: published Google Sheet CSV link (File → Share → Publish to web → CSV).
    // Leave empty to use menu.json only. If the sheet fails to load, the built-in menu is used.
    SHEET_CSV_URL: ""
  };

  /* ---------------- Shared helpers (browser + Node) ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function isEmpty(v) { return v == null || String(v).trim() === "" || /^todo$/i.test(String(v).trim()); }
  function slugify(s) {
    return String(s).toLowerCase()
      .replace(/ë/g, "e").replace(/ç/g, "c")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function money(p, cur) {
    if (isEmpty(p)) return "— " + cur;
    var s = String(p).trim();
    return /€/.test(s) ? s : s + " " + cur;
  }
  function catId(cat) { return "kat-" + (cat.id || slugify(cat.name)); }

  function priceHTML(d, cur) {
    if (d.sizes && d.sizes.length) {
      return d.sizes.map(function (s) {
        return '<span class="price__size"><span class="price__label">' + esc(s.label) + "</span>" + esc(money(s.price, cur)) + "</span>";
      }).join("");
    }
    return esc(money(d.price, cur));
  }
  function plateHTML(d, lazy) {
    if (isEmpty(d.image)) return "";
    var img = '<img src="' + esc(d.image) + '" alt="' + esc(d.name) + '" width="300" height="300" decoding="async"' + (lazy ? ' loading="lazy"' : "") + ">";
    return d.webp ? '<picture><source srcset="' + esc(d.webp) + '" type="image/webp">' + img + "</picture>" : img;
  }

  function renderTabs(menu) {
    return menu.categories.map(function (cat, i) {
      return '<a class="cat" href="#' + catId(cat) + '"' + (i === 0 ? ' aria-current="true"' : "") + ">" + esc(cat.name) + "</a>";
    }).join("") + '<span class="cats__indicator" aria-hidden="true"></span>';
  }

  function renderSections(menu) {
    var cur = menu.currency || "€", idx = 0;
    return menu.categories.map(function (cat) {
      var id = catId(cat);
      var html = '<section class="section' + (cat.compact ? " section--compact" : "") + '" id="' + id + '" aria-labelledby="' + id + '-t">' +
        '<h2 class="section__title script reveal" id="' + id + '-t">' + esc(cat.name) + "</h2>" +
        (cat.note ? '<p class="section__note label reveal">' + esc(cat.note) + "</p>" : "") +
        '<ul class="dishes">';
      cat.dishes.forEach(function (d) {
        var desc = isEmpty(d.description) ? "" : d.description;
        if (cat.compact) {
          html += '<li class="row reveal"><span class="row__name">' + esc(d.name) + '</span><span class="row__dots" aria-hidden="true"></span><span class="price">' + priceHTML(d, cur) + "</span></li>";
          idx++;
          return;
        }
        var hasImg = !isEmpty(d.image);
        html += '<li class="reveal"><button class="card' + (hasImg ? "" : " card--text") + '" type="button" data-dish="' + (idx++) + '" aria-haspopup="dialog">' +
          (hasImg ? '<span class="plate">' + plateHTML(d, true) + "</span>" : "") +
          '<span class="card__body">' +
            (d.tag ? '<span class="card__tag label">' + esc(d.tag) + "</span>" : "") +
            '<span class="card__name">' + esc(d.name) + "</span>" +
            (desc ? '<span class="card__desc">' + esc(desc) + "</span>" : "") +
            '<span class="card__price price">' + priceHTML(d, cur) + "</span>" +
          "</span></button></li>";
      });
      return html + "</ul></section>";
    }).join("");
  }

  function jsonLD(menu, site) {
    var info = menu.info || {};
    var offer = function (p) { return { "@type": "Offer", price: String(p).replace(",", "."), priceCurrency: "EUR" }; };
    return {
      "@context": "https://schema.org",
      "@type": "Restaurant",
      "@id": site + "#restaurant",
      name: "Restaurant & Pizzeria Rio",
      url: site,
      image: site + "img/og-image.jpg",
      logo: site + "img/logo/rio-logo-maroon.png",
      slogan: "Ku shija takon ambientin",
      telephone: (info.phones && info.phones[0]) || "+383 49 505 303",
      address: { "@type": "PostalAddress", streetAddress: "Rruga Beteja e Koshares", addressLocality: "Pejë", addressCountry: "XK" },
      hasMap: info.mapsUrl || undefined,
      servesCuisine: ["Pizza", "Italian"],
      priceRange: "€",
      openingHoursSpecification: [{
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "07:00", closes: "23:00"
      }],
      hasMenu: {
        "@type": "Menu",
        url: site,
        inLanguage: "sq",
        hasMenuSection: menu.categories.map(function (cat) {
          return {
            "@type": "MenuSection",
            name: cat.name,
            hasMenuItem: cat.dishes.map(function (d) {
              var item = { "@type": "MenuItem", name: d.name };
              if (!isEmpty(d.description)) item.description = d.description;
              if (d.sizes) item.offers = d.sizes.filter(function (s) { return !isEmpty(s.price); }).map(function (s) { var o = offer(s.price); o.name = s.label; return o; });
              else if (!isEmpty(d.price)) item.offers = offer(d.price);
              if (!isEmpty(d.image)) item.image = site + d.image;
              return item;
            })
          };
        })
      }
    };
  }

  var api = { renderTabs: renderTabs, renderSections: renderSections, jsonLD: jsonLD, slugify: slugify };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }

  /* ================= Browser ================= */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var state = { menu: null, flat: [] };

  /* ---------- Data ---------- */
  function embedded() {
    var el = document.getElementById("menu-data");
    if (!el) return null;
    try { return JSON.parse(el.textContent); } catch (e) { return null; }
  }
  function fetchJSON() {
    return fetch("menu.json", { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error("menu.json " + r.status);
      return r.json();
    });
  }
  function parseCSV(text) {
    var rows = [], row = [], field = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
        else field += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += c;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return x.trim() !== ""; }); });
  }
  // Sheet columns: category, name, description, price, price_l, image
  // (price_l filled → shown as M / L sizes, like the pizzas)
  function sheetToMenu(text, base) {
    var rows = parseCSV(text);
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (n) { return head.indexOf(n); };
    if (col("category") < 0 || col("name") < 0) throw new Error("sheet headers missing");
    var cats = [], byName = {};
    var baseCats = {};
    (base && base.categories || []).forEach(function (c) { baseCats[c.name] = c; });
    rows.slice(1).forEach(function (r) {
      var get = function (n) { var i = col(n); return i < 0 ? "" : (r[i] || "").trim(); };
      var cn = get("category"), name = get("name");
      if (!cn || !name) return;
      if (!byName[cn]) {
        var b = baseCats[cn] || {};
        byName[cn] = { id: b.id || slugify(cn), name: cn, note: b.note, compact: b.compact, dishes: [] };
        cats.push(byName[cn]);
      }
      var d = { name: name, description: get("description") };
      if (get("price_l")) d.sizes = [{ label: "M", price: get("price") }, { label: "L", price: get("price_l") }];
      else d.price = get("price");
      if (get("image")) d.image = get("image");
      byName[cn].dishes.push(d);
    });
    if (!cats.length) throw new Error("empty sheet");
    return { currency: "€", info: base && base.info, categories: cats };
  }
  // Keep photo paths detected at build time when fresher data (sheet / menu.json) lacks them.
  function carryImages(fresh, base) {
    if (!base) return fresh;
    var map = {};
    base.categories.forEach(function (c) { c.dishes.forEach(function (d) { if (d.image) map[slugify(d.name)] = d; }); });
    fresh.categories.forEach(function (c) { c.dishes.forEach(function (d) {
      var b = map[slugify(d.name)];
      if (b && isEmpty(d.image)) { d.image = b.image; if (b.webp) d.webp = b.webp; }
    }); });
    return fresh;
  }

  /* ---------- Render + hydrate ---------- */
  function flatten(menu) {
    state.flat = [];
    menu.categories.forEach(function (c) { c.dishes.forEach(function (d) { state.flat.push({ d: d, c: c }); }); });
  }
  function render(menu, already) {
    state.menu = menu;
    flatten(menu);
    if (!already) {
      $("#cat-track").innerHTML = renderTabs(menu);
      $("#menu").innerHTML = renderSections(menu);
    }
    hydrate();
  }
  function hydrate() {
    document.querySelectorAll(".plate img").forEach(function (img) {
      if (img.complete && img.naturalWidth) img.classList.add("is-loaded");
      else {
        img.addEventListener("load", function () { img.classList.add("is-loaded"); }, { once: true });
        img.addEventListener("error", function () { var p = img.closest("picture") || img; p.remove(); }, { once: true });
      }
    });
    setupTabs();
    setupReveal();
  }

  /* ---------- Reveal-on-scroll ---------- */
  var io = null;
  function setupReveal() {
    var els = document.querySelectorAll(".reveal:not(.is-in)");
    if (reduceMotion || !("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("is-in"); }); return; }
    if (io) io.disconnect();
    var batch = 0, timer = null;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.transitionDelay = Math.min(batch++ * 55, 330) + "ms";
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      });
      clearTimeout(timer); timer = setTimeout(function () { batch = 0; }, 120);
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
    els.forEach(function (e) { io.observe(e); });
  }

  /* ---------- Category tabs ---------- */
  var tabsBound = false;
  function setupTabs() {
    var track = $("#cat-track");
    var tabs = Array.prototype.slice.call(track.querySelectorAll(".cat"));
    var bar = track.querySelector(".cats__indicator");
    var sections = tabs.map(function (t) { return document.getElementById(t.getAttribute("href").slice(1)); });
    var lock = 0, ticking = false, current = -1;

    function place(i, smooth) {
      var t = tabs[i]; if (!t) return;
      bar.style.width = (t.offsetWidth - 24) + "px";
      bar.style.transform = "translateX(" + (t.offsetLeft + 12) + "px)";
      track.scrollTo({ left: t.offsetLeft - (track.clientWidth - t.offsetWidth) / 2, behavior: smooth && !reduceMotion ? "smooth" : "auto" });
    }
    function setActive(i, smooth) {
      if (i === current) return;
      current = i;
      tabs.forEach(function (t, j) { if (j === i) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
      place(i, smooth);
    }
    function onScroll() {
      ticking = false;
      if (Date.now() < lock) return;
      var line = $(".cats").offsetHeight + 32, active = 0;
      sections.forEach(function (s, i) { if (s && s.getBoundingClientRect().top <= line) active = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) active = sections.length - 1;
      setActive(active, true);
    }
    state.onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
    if (!tabsBound) {
      tabsBound = true;
      window.addEventListener("scroll", function () { state.onScroll(); }, { passive: true });
      window.addEventListener("resize", function () { state.onScroll(); current = -1; state.onScroll(); });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function (e) {
        e.preventDefault();
        lock = Date.now() + 800;
        setActive(i, true);
        var y = sections[i].getBoundingClientRect().top + window.scrollY - $(".cats").offsetHeight + 1;
        window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
        history.replaceState(null, "", "#" + sections[i].id);
      });
    });
    requestAnimationFrame(function () { bar.classList.add("is-ready"); current = -1; onScroll(); if (current < 0) setActive(0, false); });
  }

  /* ---------- Bottom sheet ---------- */
  var sheet = $("#sheet");
  var native = typeof sheet.showModal === "function";
  var viaHistory = false, closing = false;

  function openDish(entry) {
    var d = entry.d, cat = entry.c;
    var cur = state.menu.currency || "€";
    var plate = $("#sheet-plate");
    plate.innerHTML = plateHTML(d, false);
    plate.hidden = isEmpty(d.image);
    var img = plate.querySelector("img");
    if (img) { img.onload = function () { img.classList.add("is-loaded"); }; if (img.complete && img.naturalWidth) img.classList.add("is-loaded"); }
    $("#sheet-cat").textContent = cat.name + (cat.note ? " · " + cat.note : "");
    $("#sheet-name").textContent = d.name;
    $("#sheet-desc").textContent = isEmpty(d.description) ? "" : d.description;
    $("#sheet-price").innerHTML = '<span class="price">' + priceHTML(d, cur) + "</span>";
    sheet.classList.remove("is-closing");
    if (native) sheet.showModal(); else sheet.setAttribute("open", "");
    history.pushState({ sheet: true }, ""); // phone back gesture closes the sheet
    viaHistory = true;
  }
  function closeSheet(fromPop) {
    if (!sheet.open || closing) return;
    var done = function () {
      closing = false;
      sheet.classList.remove("is-closing");
      if (native) sheet.close(); else sheet.removeAttribute("open");
    };
    if (reduceMotion) done(); else { closing = true; sheet.classList.add("is-closing"); setTimeout(done, 200); }
    if (viaHistory && !fromPop) history.back();
    viaHistory = false;
  }
  document.addEventListener("click", function (e) {
    var card = e.target.closest && e.target.closest(".card");
    if (card && state.flat[+card.dataset.dish]) openDish(state.flat[+card.dataset.dish]);
  });
  sheet.addEventListener("click", function (e) {
    if (e.target === sheet || e.target.closest("[data-close]")) closeSheet(false);
  });
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); closeSheet(false); });
  window.addEventListener("popstate", function () { closeSheet(true); });

  /* ---------- Info from data ---------- */
  function applyInfo(info) {
    if (!info) return;
    if (!isEmpty(info.hours)) $("#hours").textContent = info.hours;
    if (info.phones && info.phones.length) {
      $("#phones").innerHTML = info.phones.map(function (p) { return '<a href="tel:' + esc(p.replace(/[^\d+]/g, "")) + '">' + esc(p) + "</a>"; }).join("<br>");
    }
    if (isEmpty(info.delivery)) $("#delivery-row").hidden = true; else $("#delivery").textContent = info.delivery;
    if (!isEmpty(info.mapsUrl)) $("#maps-link").href = info.mapsUrl;
    if (!isEmpty(info.mapEmbedUrl) && $("#map").getAttribute("src") !== info.mapEmbedUrl) $("#map").src = info.mapEmbedUrl;
  }

  /* ---------- Boot ---------- */
  var base = embedded();
  if (base) { render(base, true); }

  var fresh = CONFIG.SHEET_CSV_URL
    ? fetch(CONFIG.SHEET_CSV_URL, { cache: "no-cache" })
        .then(function (r) { if (!r.ok) throw new Error("sheet " + r.status); return r.text(); })
        .then(function (t) { return sheetToMenu(t, base); })
        .catch(function (e) { console.warn("Google Sheet unavailable:", e); return base || fetchJSON(); })
    : (base ? Promise.resolve(null) : fetchJSON());

  fresh.then(function (m) {
    if (!m) return;
    m = carryImages(m, base);
    if (!m.info && base) m.info = base.info;
    if (!base || JSON.stringify(m.categories) !== JSON.stringify(base.categories)) render(m, false);
    applyInfo(m.info);
  }).catch(function (e) {
    console.error(e);
    if (!base) $("#menu").innerHTML = '<p class="menu__loading label">Menuja nuk u ngarkua. Ju lutemi rifreskoni faqen.</p>';
  });
})();
