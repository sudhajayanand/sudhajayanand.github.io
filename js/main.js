/* Sudha Jayanand — folders, tabs, pockets, puzzle. Vanilla JS, no libraries. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); };
  var onFirstOpen = {};                            // folder id -> run once, the first time it opens

  /* ---------- generic ARIA tablist: arrows / Home / End move and activate ---------- */
  function tablist(list, onSelect) {
    var tabs = $$('[role="tab"]', list);
    tabs.forEach(function (t, i) {
      t.addEventListener("keydown", function (e) {
        var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (n === undefined) return;
        e.preventDefault();
        var next = tabs[(n + tabs.length) % tabs.length];
        next.focus(); onSelect(next, true);
      });
      t.addEventListener("click", function (e) { e.preventDefault(); onSelect(t, true); });
    });
    return tabs;
  }
  function mark(tabs, active) {
    tabs.forEach(function (t) {
      var on = t === active;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    var row = active.parentNode;                   // on narrow screens the tab row scrolls: keep the active tab in view
    if (row.scrollWidth > row.clientWidth) {
      var l = active.offsetLeft - row.offsetLeft, r = l + active.offsetWidth;
      if (l < row.scrollLeft || r > row.scrollLeft + row.clientWidth) row.scrollLeft = l - 8;
    }
  }

  /* ---------- sub-tabs inside experience + publications ---------- */
  var subs = {};                                   // panel id -> select function
  $$(".subtabs").forEach(function (list) {
    var tabs, select = function (tab, user) {
      mark(tabs, tab);
      tabs.forEach(function (t) { $("#" + t.getAttribute("aria-controls")).classList.toggle("active", t === tab); });
      if (user) root.classList.add("swap");
    };
    tabs = tablist(list, select);
    tabs.forEach(function (t) { subs[t.getAttribute("aria-controls")] = function () { select(t); }; });
    select(tabs[0]); list.classList.add("ready");
  });

  /* ---------- folders ---------- */
  var mainTabs = tablist($(".tabs"), function (tab) { open(tab.getAttribute("aria-controls"), true); });
  var ids = mainTabs.map(function (t) { return t.getAttribute("aria-controls"); });

  function open(id, push, target) {
    if (ids.indexOf(id) < 0) return;
    if (root.getAttribute("data-open") !== id && push !== undefined) root.classList.add("swap");
    root.setAttribute("data-open", id);
    if (onFirstOpen[id]) { onFirstOpen[id](); delete onFirstOpen[id]; }
    mark(mainTabs, $("#tab-" + id));
    if (push && location.hash !== "#" + id) history.pushState(null, "", "#" + id);
    if (target) {                                  // e.g. #pub-jcr or #education: open its sub-tab, then scroll to it
      var sp = target.closest(".subpanel");
      if (sp && subs[sp.id]) subs[sp.id]();
      requestAnimationFrame(function () { target.scrollIntoView({ block: "start" }); });
    }
  }
  function fromHash(push) {
    var h = decodeURIComponent(location.hash.slice(1));
    var el = h && doc.getElementById(h), folder = el && el.closest(".folder");
    if (!folder) return open("about", push);
    open(folder.id, push, el === folder ? null : el);
  }
  fromHash();
  window.addEventListener("popstate", function () { fromHash(false); });
  window.addEventListener("hashchange", function () { fromHash(false); });
  // in-page links to other folders (e.g. "Substack" in the contact links, the logo)
  doc.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute("role") === "tab" || a.classList.contains("skip")) return;
    var h = a.getAttribute("href").slice(1), el = h && doc.getElementById(h);
    var folder = el && el.closest(".folder");
    if (!folder) return;
    e.preventDefault();
    history.pushState(null, "", "#" + h);
    open(folder.id, false, el === folder ? null : el);
    if (el === folder) $(".cabinet").scrollIntoView({ block: "start" });
  });

  /* ---------- research pockets: click to open the detail panel ---------- */
  $$(".pocket").forEach(function (p) {
    var btn = $(".pocket-btn", p), close = $(".pocket-close", p);
    var set = function (on) {
      p.classList.toggle("open", on); btn.setAttribute("aria-expanded", String(on));
    };
    btn.addEventListener("click", function () {
      var on = !p.classList.contains("open");
      $$(".pocket.open").forEach(function (o) { if (o !== p) { o.classList.remove("open"); $(".pocket-btn", o).setAttribute("aria-expanded", "false"); } });
      set(on);
      if (on) p.scrollIntoView({ block: "nearest" });
    });
    close.addEventListener("click", function () { set(false); btn.focus(); });
    p.addEventListener("keydown", function (e) { if (e.key === "Escape" && p.classList.contains("open")) { set(false); btn.focus(); } });
  });

  /* ---------- the missing puzzle piece ---------- */
  var pz = $(".puzzle");
  if (pz) {
    var ask = $(".pz-ask", pz), piece = $(".pz-loose", pz);
    var nudge = function (on) { if (!pz.classList.contains("solved")) pz.classList.toggle("nudge", on); };
    var solve = function () {
      pz.classList.remove("nudge"); pz.classList.add("solved");
      ask.setAttribute("aria-expanded", "true");
    };
    [ask, piece].forEach(function (el) {
      el.addEventListener("mouseenter", function () { nudge(true); });
      el.addEventListener("mouseleave", function () { nudge(false); });
      el.addEventListener("click", solve);
    });
    ask.addEventListener("focus", function () { nudge(true); });
    ask.addEventListener("blur", function () { nudge(false); });
  }

  /* ---------- hero tiles: use images/hero-N.jpg when it exists, else keep the colour tile ---------- */
  $$(".tile[data-src]").forEach(function (t) {
    var img = new Image();
    img.onload = function () { t.style.backgroundImage = "url('" + t.getAttribute("data-src") + "')"; t.classList.add("has-img"); };
    img.src = t.getAttribute("data-src");
  });

  /* ---------- Substack embed with fallback card ---------- */
  var sub = $(".substack");
  if (sub) {
    var handle = (sub.getAttribute("data-substack") || "").trim();
    var holder = $(".substack-embed", sub), card = $(".substack-card", sub);
    if (/^[a-z0-9-]+$/i.test(handle)) {            // the "[MY-SUBSTACK-NAME]" placeholder fails this, so only the card shows
      var load = function () {
        var f = doc.createElement("iframe"), ok = false;
        f.src = "https://" + handle + ".substack.com/embed";
        f.title = "Sudha Jayanand's Substack"; f.loading = "lazy";
        f.addEventListener("load", function () { ok = true; card.hidden = true; });
        holder.appendChild(f); holder.hidden = false;
        setTimeout(function () { if (!ok) { holder.hidden = true; holder.textContent = ""; card.hidden = false; } }, 9000);
      };
      if (root.getAttribute("data-open") === "writing") load(); else onFirstOpen.writing = load;
    }
  }
})();
