/* Restaurant & Pizzeria Rio — digital menu · Rrjeti Agency (https://rrjetiagency.com) */
(function () {
  "use strict";

  /* ---------------- CONFIG ---------------- */
  var CONFIG = {
    // Optional: published Google Sheet CSV link (File → Share → Publish to web → CSV).
    // Leave empty to use menu.json only. If the sheet fails to load, menu.json is used.
    SHEET_CSV_URL: "",
    // Set to true once .webp versions of the dish photos exist next to the .png files.
    USE_WEBP: false,
    // Rrjeti Agency WhatsApp number, international format without "+" or spaces, e.g. "38344123456".
    RRJETI_WHATSAPP: "", // TODO
    RRJETI_WA_TEXT: "Përshëndetje Rrjeti, dëshiroj një menu digjitale si ajo e Rio-s."
  };

  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---------------- Helpers ---------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function isTodo(v) { return v == null || String(v).trim() === "" || /^todo$/i.test(String(v).trim()); }
  function slugify(s) {
    return String(s).toLowerCase()
      .replace(/ë/g, "e").replace(/ç/g, "c")
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function formatPrice(p, cur) {
    if (isTodo(p)) return "— " + cur;
    var s = String(p).trim();
    return /€/.test(s) ? s : s + " " + cur;
  }
  var SPARK = '<svg width="9" height="9" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0l2.2 7.8L20 10l-7.8 2.2L10 20l-2.2-7.8L0 10l7.8-2.2z" fill="currentColor"/></svg>';

  /* ---------------- Data loading ---------------- */
  function loadJSON() {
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

  // Sheet columns (first row = headers): category, name, description, price, image, tag
  function sheetToMenu(text) {
    var rows = parseCSV(text);
    if (rows.length < 2) throw new Error("empty sheet");
    var head = rows[0].map(function (h) { return h.trim().toLowerCase(); });
    var col = function (n) { return head.indexOf(n); };
    if (col("category") < 0 || col("name") < 0) throw new Error("sheet headers missing");
    var cats = [], byName = {};
    rows.slice(1).forEach(function (r) {
      var get = function (n) { var i = col(n); return i < 0 ? "" : (r[i] || "").trim(); };
      var cn = get("category"), name = get("name");
      if (!cn || !name) return;
      if (!byName[cn]) { byName[cn] = { id: slugify(cn), name: cn, dishes: [] }; cats.push(byName[cn]); }
      var d = { name: name, description: get("description"), price: get("price"), image: get("image") };
      if (get("tag")) d.tag = get("tag");
      byName[cn].dishes.push(d);
    });
    return { currency: "€", categories: cats };
  }

  function loadMenu() {
    if (!CONFIG.SHEET_CSV_URL) return loadJSON();
    return fetch(CONFIG.SHEET_CSV_URL, { cache: "no-cache" })
      .then(function (r) { if (!r.ok) throw new Error("sheet " + r.status); return r.text(); })
      .then(sheetToMenu)
      .catch(function (e) { console.warn("Google Sheet unavailable, using menu.json:", e); return loadJSON(); });
  }

  /* ---------------- Images ---------------- */
  function imageSources(dish) {
    var png = dish.image && !isTodo(dish.image) ? dish.image : "img/dishes/" + slugify(dish.name) + ".png";
    var list = [];
    if (CONFIG.USE_WEBP && /\.png$/i.test(png)) list.push(png.replace(/\.png$/i, ".webp"));
    list.push(png);
    return list;
  }
  // Tries each source in order; if all fail the image is removed and the cream placeholder plate remains.
  function attachImage(img, sources) {
    var i = 0;
    img.onload = function () { img.classList.add("is-loaded"); };
    img.onerror = function () { i++; if (i < sources.length) img.src = sources[i]; else img.remove(); };
    img.src = sources[0];
  }
  function plateHTML(dish, lazy) {
    return '<img alt="' + esc(dish.name) + '" ' + (lazy ? 'loading="lazy" ' : "") + 'decoding="async" width="300" height="300">';
  }

  /* ---------------- Render ---------------- */
  var state = { menu: null, flat: [] };

  function render(menu) {
    state.menu = menu;
    var cur = menu.currency || "€";
    var main = $("#menu"), track = $("#cat-track");
    var html = "", tabs = "";
    menu.categories.forEach(function (cat, ci) {
      var id = "kat-" + (cat.id || slugify(cat.name));
      tabs += '<button class="cat" type="button" role="listitem" data-target="' + id + '"' + (ci === 0 ? ' aria-current="true"' : "") + ">" + esc(cat.name) + "</button>";
      html += '<section class="section" id="' + id + '" aria-labelledby="' + id + '-t">' +
        '<h2 class="section__title script" id="' + id + '-t">' + esc(cat.name) + "</h2><ul class=\"dishes\">";
      cat.dishes.forEach(function (d) {
        var idx = state.flat.push(d) - 1;
        var desc = isTodo(d.description) ? "" : d.description;
        html += '<li><button class="card" type="button" data-dish="' + idx + '" aria-haspopup="dialog">' +
          '<span class="plate">' + plateHTML(d, true) + "</span>" +
          '<span class="card__body">' +
            (d.tag ? '<span class="card__tag label">' + SPARK + esc(d.tag) + "</span>" : "") +
            '<span class="card__name">' + esc(d.name) + "</span>" +
            (desc ? '<span class="card__desc">' + esc(desc) + "</span>" : "") +
            '<span class="card__price price">' + esc(formatPrice(d.price, cur)) + "</span>" +
          "</span></button></li>";
      });
      html += "</ul></section>";
    });
    main.innerHTML = html;
    track.innerHTML = tabs;

    main.querySelectorAll(".card").forEach(function (btn) {
      attachImage(btn.querySelector("img"), imageSources(state.flat[+btn.dataset.dish]));
    });

    renderInfo(menu.info || {});
    setupTabs();
  }

  function renderInfo(info) {
    if (!isTodo(info.hours)) { $("#hours").textContent = info.hours; $("#hours-row").hidden = false; }
    if (!isTodo(info.orderUrl)) { var o = $("#order-link"); o.href = info.orderUrl; o.hidden = false; }
    if (!isTodo(info.mapsUrl)) $("#maps-link").href = info.mapsUrl;
  }

  /* ---------------- Category tabs ---------------- */
  function setupTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll(".cat"));
    var sections = tabs.map(function (t) { return document.getElementById(t.dataset.target); });
    var track = $("#cat-track"), lock = 0, ticking = false;

    function setActive(i) {
      tabs.forEach(function (t, j) { if (j === i) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
      var t = tabs[i];
      if (t) track.scrollTo({ left: t.offsetLeft - (track.clientWidth - t.offsetWidth) / 2, behavior: "smooth" });
    }
    function onScroll() {
      ticking = false;
      if (Date.now() < lock) return;
      var line = $(".cats").offsetHeight + 24, active = 0;
      sections.forEach(function (s, i) { if (s.getBoundingClientRect().top <= line) active = i; });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = sections.length - 1;
      if (tabs[active].getAttribute("aria-current") !== "true") setActive(active);
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        lock = Date.now() + 700;
        setActive(i);
        var y = sections[i].getBoundingClientRect().top + window.scrollY - $(".cats").offsetHeight + 1;
        var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
      });
    });
  }

  /* ---------------- Bottom sheet ---------------- */
  var sheet = $("#sheet");
  var fallbackDialog = typeof sheet.showModal !== "function";
  var openedViaHistory = false;

  function openDish(d) {
    var cur = (state.menu && state.menu.currency) || "€";
    var plate = $("#sheet-plate");
    plate.innerHTML = plateHTML(d, false);
    attachImage(plate.querySelector("img"), imageSources(d));
    $("#sheet-name").textContent = d.name;
    $("#sheet-desc").textContent = isTodo(d.description) ? "" : d.description;
    $("#sheet-price").textContent = formatPrice(d.price, cur);
    var tag = $("#sheet-tag");
    tag.hidden = !d.tag; tag.textContent = d.tag || "";

    if (fallbackDialog) sheet.setAttribute("open", ""); else sheet.showModal();
    // Push a history entry so the phone's back gesture closes the sheet instead of leaving the page.
    history.pushState({ sheet: true }, "");
    openedViaHistory = true;
  }
  function closeSheet(fromPop) {
    if (!sheet.open && !sheet.hasAttribute("open")) return;
    if (fallbackDialog) sheet.removeAttribute("open"); else sheet.close();
    if (openedViaHistory && !fromPop) { openedViaHistory = false; history.back(); }
    openedViaHistory = false;
  }

  document.addEventListener("click", function (e) {
    var card = e.target.closest && e.target.closest(".card");
    if (card) openDish(state.flat[+card.dataset.dish]);
  });
  sheet.addEventListener("click", function (e) {
    if (e.target === sheet || e.target.closest("[data-close]")) closeSheet(false); // tap outside (backdrop) or X
  });
  sheet.addEventListener("cancel", function (e) { e.preventDefault(); closeSheet(false); }); // Esc key
  window.addEventListener("popstate", function () { closeSheet(true); });

  /* ---------------- Static bits ---------------- */
  (function logo() {
    var img = $("#logo"), tried = false;
    function fail() {
      if (!tried) { tried = true; img.src = "img/logo/rio-logo-white.png"; }
      else img.parentNode.classList.add("is-missing"); // never substitute typeset text for the logo
    }
    img.addEventListener("error", fail);
    if (img.complete && img.naturalWidth === 0) fail(); // failed before this script ran
  })();

  if (CONFIG.RRJETI_WHATSAPP) {
    var wa = "https://wa.me/" + CONFIG.RRJETI_WHATSAPP + "?text=" + encodeURIComponent(CONFIG.RRJETI_WA_TEXT);
    $("#rrjeti-wa").href = wa;
    $("#maker-contact").href = wa;
  }

  loadMenu().then(render).catch(function (e) {
    console.error(e);
    $("#menu-status").textContent = "Menuja nuk u ngarkua. Ju lutemi rifreskoni faqen.";
  });
})();
