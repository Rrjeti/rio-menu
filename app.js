/* Browser part: jumping between sections, saving dishes, comparing them.
   Without this file the menu still shows in full (it is baked into index.html). */
(() => {
  "use strict";
  const R = window.MenuRender;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const site = JSON.parse($("#menu-data").textContent);

  let cur, dishes; // dishes: slug → { d: dish, c: category }
  function index(menu) {
    cur = menu.currency || "€";
    dishes = new Map();
    menu.categories.forEach((c) => { if (!c.compact) c.dishes.forEach((d) => dishes.set(R.slugify(d.name), { d, c })); });
  }
  index(site.menu);

  /* ---------- Layers: the phone's back button closes the open sheet, not the page ---------- */
  const layers = [];
  let afterClose = null;
  function openLayer(close) { layers.push(close); history.pushState({ layer: layers.length }, ""); }
  function closeLayer(after) { if (!layers.length) return; afterClose = after || null; history.back(); }
  addEventListener("popstate", () => {
    const close = layers.pop();
    if (!close) return;
    close();
    if (afterClose) { const f = afterClose; afterClose = null; requestAnimationFrame(() => requestAnimationFrame(f)); }
  });
  function openSheet(el, html) {
    el.innerHTML = html;
    el.showModal();
    openLayer(() => el.close());
  }
  $$("dialog").forEach((el) => {
    el.addEventListener("cancel", (e) => { e.preventDefault(); closeLayer(); });
    el.addEventListener("click", (e) => { if (e.target === el || e.target.closest("[data-close]")) closeLayer(); });
  });
  const closeBtn = `<button class="iconbtn" type="button" data-close aria-label="Mbyll">${R.icons.close}</button>`;

  /* ---------- Sections: bar, list, jumping ---------- */
  const tabs = $("#tabs"), track = $(".tabs__track"), jump = $("#jump");
  let sections, active = -1, lockUntil = 0;

  function setActive(i) {
    if (i === active) return;
    active = i;
    $$("a", track).forEach((t, j) => (j === i ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current")));
    const t = track.children[i];
    track.scrollTo({ left: t.offsetLeft - (track.clientWidth - t.offsetWidth) / 2, behavior: calm.matches ? "auto" : "smooth" });
  }
  function readScroll() {
    if (Date.now() < lockUntil) return;
    const line = tabs.offsetHeight + innerHeight * 0.22;
    let i = 0;
    sections.forEach((s, j) => { if (s.getBoundingClientRect().top <= line) i = j; });
    setActive(i);
  }
  let queued = false;
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; readScroll(); }); } }, { passive: true });
  addEventListener("scrollend", () => { lockUntil = 0; readScroll(); });
  const edge = () => tabs.classList.toggle("at-end", track.scrollLeft + track.clientWidth > track.scrollWidth - 8);
  track.addEventListener("scroll", edge, { passive: true });
  addEventListener("resize", edge);

  function goTo(hash) {
    const s = $(hash), i = sections.indexOf(s);
    if (i < 0) return;
    setActive(i);
    lockUntil = Date.now() + 1200;
    scrollTo({ top: s.getBoundingClientRect().top + scrollY - tabs.offsetHeight + 1, behavior: calm.matches ? "auto" : "smooth" });
    history.replaceState(history.state, "", hash);
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#kat-"]');
    if (!a) return;
    e.preventDefault();
    const hash = a.getAttribute("href");
    if (layers.length) closeLayer(() => goTo(hash)); else goTo(hash);
  });

  const from = (c) => {
    const p = c.dishes.flatMap((d) => (d.sizes ? d.sizes.map((s) => s.price) : [d.price])).filter((x) => !R.isEmpty(x));
    const n = p.map((x) => parseFloat(String(x).replace(",", ".")));
    const min = Math.min(...n);
    return p.length ? (min === Math.max(...n) ? "" : "nga ") + R.money(p[n.indexOf(min)], cur) : "";
  };
  jump.innerHTML = R.icons.list + "Kategoritë";
  jump.hidden = false;
  jump.addEventListener("click", () => openSheet($("#cats"),
    `<div class="sheet__head">Kategoritë${closeBtn}</div><ul>` + site.menu.categories.map((c, i) =>
      `<li><a href="#${R.catId(c)}"${i === active ? ' aria-current="true"' : ""}>${R.esc(c.name)}<span>${R.esc(from(c))}</span></a></li>`).join("") + "</ul>"));
  // The first screen already lists every section, so the button waits until that list is gone.
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => jump.classList.toggle("is-away", e.isIntersecting || e.boundingClientRect.top > 0)).observe($("#index"));

  /* ---------- Saved dishes ---------- */
  const KEY = `menu:${site.id}:saved`;
  const pile = $("#pile"), tray = $("#tray"), cards = $("#cards");
  let saved = []; // newest first
  try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* private mode: keep in memory */ }
  saved = Array.isArray(saved) ? saved.filter((s) => dishes.has(s)) : [];
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* ditto */ } };

  function tileHTML(slug) {
    const { d } = dishes.get(slug);
    if (!R.isEmpty(d.image)) return `<span class="tile tile--photo">${R.photoHTML(d, true)}</span>`;
    return `<span class="tile${[...dishes.keys()].indexOf(slug) % 2 ? " tile--alt" : ""}">${R.esc(d.name)}</span>`;
  }
  function paint() {
    $$("[data-save]").forEach((b) => {
      const on = saved.includes(b.dataset.save), name = dishes.get(b.dataset.save)?.d.name || "";
      b.setAttribute("aria-pressed", on);
      b.setAttribute("aria-label", `${on ? "Hiq nga të ruajturat" : "Ruaj"}: ${name}`);
    });
    pile.hidden = !saved.length;
    pile.setAttribute("aria-label", `Pjatat e ruajtura: ${saved.length}. Hap për t'i krahasuar.`);
    pile.innerHTML = saved.slice(0, 3).reverse().map(tileHTML).join("") + `<span class="pile__n">${saved.length}</span>`;
  }
  function toggle(slug, btn) {
    const add = !saved.includes(slug);
    saved = add ? [slug, ...saved] : saved.filter((s) => s !== slug);
    store();
    paint();
    if (navigator.vibrate && add) { try { navigator.vibrate(12); } catch { /* not allowed */ } }
    if (add && btn && tray.hidden && !calm.matches) fly(slug, btn);
  }
  // The dish travels from the button to the pile, so it is clear where it went.
  function fly(slug, btn) {
    const to = $(".tile:nth-last-child(2)", pile) || pile.lastElementChild.previousElementSibling;
    const a = btn.getBoundingClientRect(), p = pile.getBoundingClientRect();
    const x = p.right - 85, y = p.bottom - 95;
    const t = document.createElement("div");
    t.innerHTML = tileHTML(slug);
    const f = t.firstElementChild;
    f.classList.add("tile--fly");
    f.style.left = x + "px"; f.style.top = y + "px";
    (btn.closest("dialog") || document.body).append(f);
    if (to) to.style.visibility = "hidden";
    f.animate([
      { transform: `translate(${a.left + a.width / 2 - x - 44}px, ${a.top + a.height / 2 - y - 44}px) scale(.3)`, opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { transform: "rotate(5deg)", opacity: 1 }
    ], { duration: 480, easing: "cubic-bezier(.3,.8,.3,1)" }).finished.catch(() => {}).then(() => { f.remove(); if (to) to.style.visibility = ""; });
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-save]");
    if (b) {
      toggle(b.dataset.save, b);
      b.closest(".card")?.classList.toggle("is-off", !saved.includes(b.dataset.save));
      return;
    }
    const p = e.target.closest("[data-photo]");
    if (p) {
      const { d } = dishes.get(p.dataset.photo);
      openSheet($("#photo"), `<div class="sheet__head"><span></span>${closeBtn}</div>${R.photoHTML(d)}<h2 id="photo-name">${R.esc(d.name)}</h2>` +
        (R.isEmpty(d.description) ? "" : `<p>${R.esc(d.description)}</p>`) +
        `<div class="sheet__row">${R.priceHTML(d, cur)}<button class="save" type="button" data-save="${p.dataset.photo}">${R.icons.save}</button></div>`);
      paint();
    }
  });

  /* ---------- Compare tray ---------- */
  function cardsHTML(list) {
    const known = list.map((s) => R.ingredients(dishes.get(s).d)).filter((x) => x.length);
    const low = (x) => x.toLowerCase();
    const same = known.length > 1 ? known.map((k) => k.map(low)).reduce((a, b) => a.filter((x) => b.includes(x))) : null;
    return list.map((slug) => {
      const { d, c } = dishes.get(slug), what = R.ingredients(d);
      return `<article class="card"><div class="card__top${R.isEmpty(d.image) ? "" : " card__top--photo"}">${R.photoHTML(d, true) || R.esc(c.name.split("-")[0])}</div>` +
        `<h3>${R.esc(d.name)}</h3><div class="card__price">${R.priceHTML(d, cur)}</div>` +
        `<ul class="card__what">` + (what.length
          ? what.map((w) => `<li${same?.length ? ` class="${same.includes(low(w)) ? "same" : "own"}"` : ""}>${R.esc(w)}</li>`).join("")
          : "<li class=\"same\">Për përbërësit, pyetni kamerierin.</li>") +
        `</ul><button class="save" type="button" data-save="${slug}">${R.icons.save}</button></article>`;
    }).join("");
  }

  // One set of animations drives everything: tapping plays it, dragging the pile scrubs it, closing plays it backwards.
  const LENGTH = 520;
  let anims = [];
  function buildAnims() {
    const p = pile.getBoundingClientRect(), px = p.right - 41, py = p.bottom - 51;
    const make = (el, frames, o = {}) => { const a = el.animate(frames, { duration: LENGTH, fill: "both", easing: "cubic-bezier(.3,.75,.25,1)", ...o }); a.pause(); return a; };
    anims = [
      make($(".tray__shade"), [{ opacity: 0 }, { opacity: 1 }]),
      make($(".tray__bg"), [{ transform: "translateY(100%)" }, { transform: "none" }]),
      make($(".tray__head"), [{ transform: `translateY(${$(".tray__bg").offsetHeight}px)` }, { transform: "none" }]),
      ...[...cards.children].slice(0, 6).map((el, i, all) => {
        const r = el.getBoundingClientRect(), w = r.width;
        el.style.zIndex = all.length - i;
        el.style.transformOrigin = `50% ${w / 2}px`;
        return make(el, [
          { transform: `translate(${px - r.left - w / 2}px, ${py - r.top - w / 2}px) rotate(${[5, -9, -21][i] ?? -21}deg) scale(${88 / w})`, clipPath: `inset(0 0 ${Math.max(0, r.height - w)}px 0 round 50px)`, opacity: i < 3 ? 1 : 0 },
          { transform: "none", clipPath: "inset(0 0 0px 0 round 24px)", opacity: 1 }
        ], { duration: LENGTH - 120, delay: Math.min(i, 3) * 40 });
      })
    ];
  }
  const settle = () => { anims.forEach((a) => a.cancel()); anims = []; [...cards.children].forEach((c) => c.removeAttribute("style")); };
  function run(dir, done) {
    if (calm.matches) { settle(); done(); return; }
    anims.forEach((a) => { a.playbackRate = dir; a.play(); });
    Promise.all(anims.map((a) => a.finished)).then(done, () => {});
  }
  function showTray() {
    cards.innerHTML = cardsHTML(saved) + (saved.length === 1 ? '<p class="card card--next">Ruani edhe një pjatë, që t\'i krahasoni krah për krah.</p>' : "");
    tray.hidden = false;
    cards.scrollLeft = 0; cards.scrollTop = 0;
    paint();
    pile.style.visibility = "hidden";
    buildAnims();
  }
  function hideTray() {
    settle();
    tray.hidden = true;
    pile.style.visibility = "";
  }
  function openTray() { // called with the tray built and somewhere between 0 and open
    run(1, () => { settle(); });
    $("#page").inert = true;
    tray.focus({ preventScroll: true });
    document.documentElement.style.overflow = "hidden";
    openLayer(() => {
      $("#page").inert = false;
      document.documentElement.style.overflow = "";
      const gone = !saved.length;
      if (gone || calm.matches) { hideTray(); paint(); (gone ? $("#menu") : pile).focus({ preventScroll: true }); return; }
      $$(".card.is-off", cards).forEach((c) => c.remove());
      cards.scrollLeft = 0;
      settle();
      buildAnims();
      anims.forEach((a) => { a.currentTime = LENGTH; });
      run(-1, () => { hideTray(); pile.focus({ preventScroll: true }); });
    });
  }
  tray.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeLayer(); });
  addEventListener("keydown", (e) => {
    if (tray.hidden || !layers.length) return;
    if (e.key === "Escape") closeLayer();
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") cards.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * 180, behavior: "smooth" });
  });
  $(".tray__head [data-close]").innerHTML = R.icons.close;
  $("#clear").addEventListener("click", () => { saved = []; store(); paint(); $$(".card", cards).forEach((c) => c.classList.add("is-off")); });

  // Pull the pile out from the edge, or tap it.
  let drag = null, dragged = false;
  pile.addEventListener("pointerdown", (e) => { if (e.button || !tray.hidden) return; drag = { x: e.clientX, y: e.clientY, t: e.timeStamp, on: false, p: 0 }; dragged = false; pile.setPointerCapture(e.pointerId); });
  pile.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = drag.x - e.clientX;
    if (!drag.on) {
      if (dx < 8 || dx < Math.abs(e.clientY - drag.y)) return;
      drag.on = dragged = true;
      showTray();
    }
    drag.p = Math.max(0, Math.min(1, dx / (Math.min(innerWidth, 600) * 0.6)));
    anims.forEach((a) => { a.currentTime = drag.p * LENGTH; });
  });
  const drop = (e) => {
    if (!drag) return;
    const { on, p, t } = drag;
    drag = null;
    if (!on) return;
    if (e.type === "pointerup" && (p > 0.3 || (p > 0.08 && e.timeStamp - t < 250))) openTray();
    else run(-1, hideTray);
  };
  pile.addEventListener("pointerup", drop);
  pile.addEventListener("pointercancel", drop);
  pile.addEventListener("click", () => { if (dragged) { dragged = false; return; } if (tray.hidden && saved.length) { showTray(); openTray(); } });

  /* ---------- Start ---------- */
  function start() {
    sections = $$(".section");
    active = -1;
    readScroll();
    edge();
    paint();
  }
  $("#tip").innerHTML = R.icons.save + "<span>Ruani pjatat që ju pëlqejnë dhe krahasojini krah për krah.</span>";
  $("#tip").hidden = saved.length > 0;
  start();

  // Optional: prices from a Google Sheet (restaurant.json → sheetCsvUrl). If it fails, the baked menu stays.
  if (site.sheetCsvUrl) {
    const s = document.createElement("script");
    s.src = "sheet.js";
    s.onload = () => window.loadSheet(site.sheetCsvUrl, site.menu).then((menu) => {
      site.menu = menu;
      index(menu);
      saved = saved.filter((x) => dishes.has(x));
      $("#sections").innerHTML = R.renderSections(menu);
      $("#index ul").innerHTML = R.renderIndex(menu);
      track.innerHTML = R.renderTabs(menu);
      start();
    }).catch((e) => console.warn("Google Sheet unavailable:", e));
    document.head.append(s);
  }
})();
