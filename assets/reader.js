/* Reading Room - shared script for the library and chapter pages. Works offline from file://. */
(function () {
  "use strict";
  function coverHtml(b, cls) {
    if (window.LIB[b].cover) return '<img class="' + (cls || "") + '" src="' + (window.ROOT || "") + "assets/cover-" + b + '.webp" alt="">';
    var t = window.LIB[b].short;
    return '<span class="tcover ' + (cls || "") + '" data-book="' + b + '"><b>' + t.replace(/&/g, "&amp;").replace(/</g, "&lt;") + "</b><i>companion</i></span>";
  }
  var ROOT = window.ROOT || "";
  var LIB = window.LIB;
  var PAGE = window.PAGE || null; // {book, ch}
  var WPM = 230;

  /* ---------------- storage ---------------- */
  var KEY = "reading-room:v1";
  var mem = null;
  function load() {
    if (mem) return mem;
    try { mem = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { mem = {}; }
    mem.progress = mem.progress || {}; mem.hl = mem.hl || {}; mem.secs = mem.secs || {};
    mem.settings = mem.settings || {}; mem.route = mem.route || {};
    return mem;
  }
  var saveTimer = null;
  function save(now) {
    clearTimeout(saveTimer);
    var go = function () { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };
    if (now) go(); else saveTimer = setTimeout(go, 400);
  }
  var S = load();

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function el(tag, attrs, html) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (html != null) e.innerHTML = html;
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function fmtMin(m) { m = Math.max(1, Math.round(m)); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60 ? (m % 60) + " min" : ""); }
  function fmtTime(sec) { var m = Math.round(sec / 60); return m < 60 ? m + "m" : Math.floor(m / 60) + "h " + (m % 60) + "m"; }
  function chKey(b, c) { return b + "/" + c; }
  function findCh(b, c) { var bk = LIB[b]; for (var i = 0; i < bk.chapters.length; i++) if (bk.chapters[i].id === c) return { ch: bk.chapters[i], i: i }; return null; }
  function href(b, c, hash) { return ROOT + b + "/" + c + ".html" + (hash || ""); }
  function toast(msg, ms) {
    var t = $(".toast") || document.body.appendChild(el("div", { class: "toast", role: "status" }));
    t.textContent = msg; t.classList.add("on");
    clearTimeout(t._t); t._t = setTimeout(function () { t.classList.remove("on"); }, ms || 2200);
  }
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- settings (theme, font, size, code) ---------------- */
  var set = S.settings;
  function applySettings() {
    var r = document.documentElement;
    r.setAttribute("data-theme", set.theme || "light");
    r.setAttribute("data-font", set.font || "serif");
    r.style.setProperty("--font-size", (set.size || (window.innerWidth < 640 ? 18 : 19)) + "px");
    if (PAGE) {
      var hide = set.code ? set.code[PAGE.book] : undefined;
      if (hide === undefined) hide = PAGE.book === "hollm"; // the book itself says: skip code on first read (labs show code)
      document.body.classList.toggle("hide-code", !!hide);
    }
  }
  applySettings();

  /* ---------------- search (both pages) ---------------- */
  var searchLoaded = false, searchData = null, searchFilter = "all";
  function openSearch() {
    var o = $(".search");
    if (!o) {
      o = el("div", { class: "search", role: "dialog", "aria-label": "Search both books" },
        '<div class="box"><input type="search" placeholder="Search books, companions, curriculum and dictionary..." aria-label="Search" autocomplete="off">' +
        '<div class="filters"><button data-f="all" class="on">Everything</button><button data-f="hollm">Hands-On LLMs</button><button data-f="aie">AI Engineering</button><button data-f="curr">Curriculum</button><span class="meta"></span></div>' +
        '<div class="results"><p class="empty" style="padding:14px">Type at least two letters. <span class="kbd">↑</span> <span class="kbd">↓</span> to move, <span class="kbd">Enter</span> to open, <span class="kbd">Esc</span> to close.</p></div></div>');
      document.body.appendChild(o);
      o.addEventListener("click", function (e) { if (e.target === o) closeSearch(); });
      $$(".filters button", o).forEach(function (b) {
        b.addEventListener("click", function () { searchFilter = b.dataset.f; $$(".filters button", o).forEach(function (x) { x.classList.toggle("on", x === b); }); runSearch(); });
      });
      var inp = $("input", o), t;
      inp.addEventListener("input", function () { clearTimeout(t); t = setTimeout(runSearch, 120); });
      inp.addEventListener("keydown", function (e) {
        var items = $$(".sr-item", o), i = items.indexOf($(".sr-item.sel", o));
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          if (items[i]) items[i].classList.remove("sel");
          i = e.key === "ArrowDown" ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1);
          if (items[i]) { items[i].classList.add("sel"); items[i].scrollIntoView({ block: "nearest" }); }
        } else if (e.key === "Enter" && items.length) { (items[i] || items[0]).click(); }
      });
    }
    o.classList.add("on");
    setTimeout(function () { $("input", o).focus(); $("input", o).select(); }, 30);
    if (!searchLoaded) {
      searchLoaded = true;
      var s = document.createElement("script");
      s.src = ROOT + "assets/search-index.js";
      s.onload = function () {
        searchData = window.SEARCH.map(function (r) { return { r: r, l: norm((r.h + " \n " + r.t).toLowerCase()), hl: norm(r.h.toLowerCase()) }; });
        runSearch();
      };
      document.head.appendChild(s);
    }
  }
  // British/American spelling insensitive (same length, so offsets still line up)
  function norm(x) { return x.replace(/([a-z])is(ation|ations|ing|e|ed|er|ers|es)\b/g, "$1iz$2").replace(/([a-z])yse\b/g, "$1yze"); }
  function closeSearch() { var o = $(".search"); if (o) o.classList.remove("on"); }
  function runSearch() {
    var o = $(".search"); if (!o) return;
    var q = norm($("input", o).value.trim().toLowerCase());
    var res = $(".results", o), meta = $(".meta", o);
    if (q.length < 2) { meta.textContent = ""; return; }
    if (!searchData) { res.innerHTML = '<p class="empty" style="padding:14px">Loading the index...</p>'; return; }
    var toks = q.split(/\s+/).filter(function (x) { return x.length > 1; });
    var out = [];
    for (var i = 0; i < searchData.length; i++) {
      var d = searchData[i];
      if (searchFilter !== "all" && d.r.b !== searchFilter && !(searchFilter === "curr" && d.r.b === "dict")) continue;
      var ok = true, score = 0;
      for (var j = 0; j < toks.length; j++) {
        var p = d.l.indexOf(toks[j]);
        if (p < 0) { ok = false; break; }
        var n = 0, k = p; while (k >= 0 && n < 30) { n++; k = d.l.indexOf(toks[j], k + 1); }
        score += n + (d.hl.indexOf(toks[j]) >= 0 ? 25 : 0);
      }
      if (!ok) continue;
      if (toks.length > 1 && d.l.indexOf(q) >= 0) score += 30;
      out.push({ d: d, score: score });
    }
    out.sort(function (a, b) { return b.score - a.score; });
    meta.textContent = out.length + (out.length === 1 ? " match" : " matches");
    if (!out.length) { res.innerHTML = '<p class="empty" style="padding:14px">Nothing found. Try fewer or different words.</p>'; return; }
    var reTok = new RegExp("(" + toks.map(function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/iz/g, "i[sz]"); }).join("|") + ")", "gi");
    res.innerHTML = out.slice(0, 60).map(function (x) {
      var r = x.d.r, txt = r.t, lt = norm(txt.toLowerCase());
      var p = lt.indexOf(q); if (p < 0) p = lt.indexOf(toks[0]); if (p < 0) p = 0;
      var a = Math.max(0, p - 90), snip = (a > 0 ? "… " : "") + txt.slice(a, a + 240) + (a + 240 < txt.length ? " …" : "");
      var lnk, who, sub;
      if (r.b === "curr" || r.b === "dict") { lnk = ROOT + "index.html#" + r.s; who = r.b === "curr" ? "Curriculum" : "Dictionary"; sub = r.b === "curr" ? "phase" : "term"; }
      else { var c = findCh(r.b, r.c).ch; lnk = href(r.b, r.c, r.s ? "#" + r.s : ""); who = LIB[r.b].short; sub = c.label; }
      return '<a class="sr-item" href="' + lnk + '"><div class="w"><b>' + esc(who) + "</b> · " + esc(sub) + "</div>" +
        '<div class="h">' + esc(r.h).replace(reTok, "<mark>$1</mark>") + '</div><div class="s">' + esc(snip).replace(reTok, "<mark>$1</mark>") + "</div></a>";
    }).join("");
    $$(".sr-item", res).forEach(function (a) { a.addEventListener("click", closeSearch); });
  }

  /* ---------------- time tracking ---------------- */
  var lastAct = Date.now();
  ["scroll", "keydown", "pointerdown", "pointermove", "touchstart", "wheel"].forEach(function (ev) {
    window.addEventListener(ev, function () { lastAct = Date.now(); }, { passive: true });
  });
  if (PAGE) setInterval(function () {
    if (document.visibilityState === "visible" && Date.now() - lastAct < 120000) {
      S.secs[PAGE.book] = (S.secs[PAGE.book] || 0) + 15; save();
    }
  }, 15000);

  /* ---------------- global keys ---------------- */
  document.addEventListener("keydown", function (e) {
    var tag = (e.target.tagName || "").toLowerCase();
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); return; }
    if (e.key === "Escape") { closeSearch(); closeAll(); return; }
    if (tag === "input" || tag === "textarea" || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "/") { e.preventDefault(); openSearch(); }
    if (!PAGE) return;
    var k = e.key;
    if (k === "ArrowRight" && NEXT) location.href = NEXT;
    else if (k === "ArrowLeft" && PREV) location.href = PREV;
    else if (k === "t") toggleDrawer();
    else if (k === "h") togglePanel("hlpanel");
    else if (k === ",") togglePanel("setpanel");
    else if (k === "c") setCode(!document.body.classList.contains("hide-code"));
    else if (k === "f") toggleFocus();
    else if (k === "d") { set.theme = { light: "sepia", sepia: "dark", dark: "light" }[set.theme || "light"]; applySettings(); syncSettingsUI(); save(); }
  });
  function closeAll() {
    $$(".panel.on, .pop.on, .hl-bar.on, .lightbox.on").forEach(function (x) { x.classList.remove("on"); });
    var d = $(".drawer"); if (d) { d.classList.remove("on"); $(".scrim").classList.remove("on"); }
  }

  /* =====================================================================
     LIBRARY PAGE
     ===================================================================== */
  if (!PAGE) {
    initLibrary();
    return;
  }

  /* =====================================================================
     CHAPTER PAGE
     ===================================================================== */
  var BOOK = LIB[PAGE.book];
  var here = findCh(PAGE.book, PAGE.ch), CH = here.ch, IDX = here.i;
  var PREV = IDX > 0 ? href(PAGE.book, BOOK.chapters[IDX - 1].id) : null;
  var NEXT = IDX < BOOK.chapters.length - 1 ? href(PAGE.book, BOOK.chapters[IDX + 1].id) : null;
  var KEYCH = chKey(PAGE.book, PAGE.ch);
  var P = S.progress[KEYCH] = S.progress[KEYCH] || { max: 0, pos: 0, done: false };
  S.last = { book: PAGE.book, ch: PAGE.ch, ts: Date.now() };
  save();

  var article = $("article");

  /* ---------- drawer (book TOC) ---------- */
  function buildDrawer() {
    var h = '<div class="drawer-head">' + coverHtml(PAGE.book) + '<div><div class="t">' + esc(BOOK.title) + '</div><div class="a">' + esc(BOOK.authors) + "</div></div></div><div class=\"drawer-body\">";
    h += '<a class="toc-ch" href="' + ROOT + 'index.html#reading-room"><span class="n">⌂</span><span class="tt">Reading room</span></a>';
    var part = null;
    BOOK.chapters.forEach(function (c) {
      if (c.part && (!part || part.title !== c.part.title)) { part = c.part; h += '<div class="toc-part">' + esc(c.part.label + " · " + c.part.title) + "</div>"; }
      var pr = S.progress[chKey(PAGE.book, c.id)] || {};
      h += '<a class="toc-ch' + (c.id === PAGE.ch ? " current" : "") + (pr.done ? " done" : "") + '" href="' + href(PAGE.book, c.id) + '"><span class="n">' + (pr.done ? "✓" : esc(c.chip)) + '</span><span class="tt">' + esc(c.title) + "</span>" + (c.route ? '<span class="route-dot" title="On your 8-hour route"></span>' : "") + '<span class="m">' + Math.round(c.minutes) + "m</span></a>";
      if (c.id === PAGE.ch && c.sections.length) {
        h += '<div class="toc-secs">' + c.sections.map(function (s) { return '<a class="l' + s.l + '" href="#' + s.id + '" data-sec="' + s.id + '">' + esc(s.t) + "</a>"; }).join("") + "</div>";
      }
    });
    h += "</div>";
    var d = el("nav", { class: "drawer", "aria-label": "Table of contents" }, h);
    document.body.appendChild(el("div", { class: "scrim" }));
    document.body.appendChild(d);
    $(".scrim").addEventListener("click", toggleDrawer);
    $$(".toc-secs a", d).forEach(function (a) { a.addEventListener("click", function () { if (window.innerWidth < 1100) toggleDrawer(); }); });
  }
  function toggleDrawer() {
    var d = $(".drawer"), on = !d.classList.contains("on");
    d.classList.toggle("on", on); $(".scrim").classList.toggle("on", on);
    if (on) { var c = $(".toc-secs a.active", d) || $(".toc-ch.current", d); if (c) c.scrollIntoView({ block: "center" }); }
  }
  buildDrawer();

  /* ---------- rail ---------- */
  if (CH.sections.length) {
    var rail = el("aside", { class: "rail", "aria-label": "On this page" }, '<div class="lbl">On this page</div>' +
      CH.sections.map(function (s) { return '<a class="l' + s.l + '" href="#' + s.id + '" data-sec="' + s.id + '">' + esc(s.t) + "</a>"; }).join(""));
    document.body.appendChild(rail);
  }

  /* ---------- heading anchors (text via CSS so highlight offsets stay stable) ---------- */
  $$("h2[id], h3[id]", article).forEach(function (h) {
    var a = el("a", { class: "anchor", href: "#" + h.id, "aria-label": "Link to this section" });
    a.addEventListener("click", function (e) {
      e.preventDefault(); history.replaceState(null, "", "#" + h.id);
      try { navigator.clipboard.writeText(location.href); toast("Section link copied"); } catch (err) {}
    });
    h.appendChild(a);
  });

  /* ---------- code blocks: copy + collapse ---------- */
  $$(".codeblock", article).forEach(function (cb) {
    var lines = ($("pre", cb).textContent.match(/\n/g) || []).length + 1;
    var tg = el("button", { class: "code-toggle", type: "button", "data-label": (cb.classList.contains("codeblock-output") ? "▸ Output hidden · " : "▸ Code hidden · ") + lines + " lines · tap to show" });
    tg.addEventListener("click", function () { cb.classList.add("open"); });
    cb.insertBefore(tg, cb.firstChild);
    var cp = el("button", { class: "copy", type: "button", "data-label": "Copy", "aria-label": "Copy code" });
    cp.addEventListener("click", function () {
      var txt = $("pre", cb).textContent.replace(/^\n/, "");
      try { navigator.clipboard.writeText(txt).then(function () { toast("Code copied"); }); } catch (err) { toast("Copy not available here"); }
    });
    cb.appendChild(cp);
  });
  var st = document.createElement("style");
  st.textContent = ".code-toggle::after,.copy::after{content:attr(data-label)}.anchor::after{content:'#'}";
  document.head.appendChild(st);
  function setCode(hide) {
    set.code = set.code || {}; set.code[PAGE.book] = hide; save();
    document.body.classList.toggle("hide-code", hide);
    $$(".codeblock.open", article).forEach(function (c) { c.classList.remove("open"); });
    syncSettingsUI();
    toast(hide ? "Code hidden. Tap any block to peek." : "Code visible");
  }

  /* ---------- figures: reveal + lightbox ---------- */
  var lb = el("div", { class: "lightbox", role: "dialog", "aria-label": "Figure" }, '<div class="inner"><img alt=""><div class="cap"></div><div class="hint">Tap image to zoom to full size · tap outside or Esc to close</div></div>');
  document.body.appendChild(lb);
  lb.addEventListener("click", function (e) {
    if (e.target.tagName === "IMG") { lb.classList.toggle("full"); return; }
    lb.classList.remove("on", "full");
  });
  $$("figure img", article).forEach(function (img) {
    img.addEventListener("click", function () {
      $("img", lb).src = img.src;
      var cap = img.closest("figure").querySelector("h6");
      $(".cap", lb).textContent = cap ? cap.textContent : "";
      lb.classList.remove("full"); lb.classList.add("on");
    });
  });
  if ("IntersectionObserver" in window && !reduced) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    $$("figure, .callout, .table-wrap", article).forEach(function (f) { f.classList.add("reveal"); io.observe(f); });
  }

  /* ---------- popover helper ---------- */
  var pop = el("div", { class: "pop", role: "tooltip" });
  document.body.appendChild(pop);
  function showPop(anchor, html) {
    pop.innerHTML = html; pop.classList.add("on");
    var r = anchor.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    var left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12);
    var top = r.bottom + 10; if (top + h > window.innerHeight - 10) top = r.top - h - 10;
    pop.style.left = left + window.scrollX + "px"; pop.style.top = Math.max(70, top) + window.scrollY + "px";
  }
  document.addEventListener("click", function (e) {
    if (!pop.contains(e.target) && !e.target.closest(".term, a[data-type='noteref'], mark.hl")) pop.classList.remove("on");
  });

  /* ---------- footnotes as popovers ---------- */
  $$("a[data-type='noteref']", article).forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = (a.getAttribute("href") || "").split("#")[1], fn = id && document.getElementById(id);
      if (!fn) return;
      e.preventDefault();
      var c = fn.cloneNode(true); var s = c.querySelector("sup"); if (s) s.remove();
      showPop(a, '<div class="pa">Note ' + esc(a.textContent) + "</div>" + c.innerHTML);
    });
  });

  /* ---------- dictionary terms ---------- */
  function markTerms() {
    if (!window.DICT) return;
    var used = {}, map = {}, ci = [], cs = [];
    var GENERIC = /^(model|models|token|tokens|layer|layers|prompt|prompts|training|inference|dataset|feature|features|label|labels|algorithm|parameters|neuron|vector|vectors|tensor|latency|throughput|chatbot|agent|agents|tool|tools|workflow|state|budget|metrics|logs|trace|traces|secret|pod|container|image|threshold|baseline|accuracy|precision|recall|completion|seed|sampling|bias|fairness|refusal|moat|wrapper|copilot|drift|timeout|fallback|rollback|eval|evaluation|benchmark|rubric|citation|grounding|compute|checkpoint|decoder|encoder|optimizer|epoch|gradient|loss function|dropout|softmax|attention|transformer|embedding|embeddings|fine-tuning|finetuning|hallucination|context window|generative ai|artificial intelligence|machine learning|deep learning|language model|neural network|large language model|retrieval|reranker|chunking|planning|reflection|memory|orchestration|handoff|sandbox|scratchpad|escalation|harness|budget|streaming|vocabulary|tokenizer|tokenisation|tokenization|logits|perplexity|quantisation|quantization|guardrails|red teaming|jailbreak|sycophancy|interpretability|alignment|distillation|merging an adapter|adapter|prefill|decode|regression|classification|clustering)$/i;
    DICT.forEach(function (d) {
      var akas = (d.a || "").split(/,\s*/).filter(function (a) { return /\s|-/.test(a.trim()) || /[A-Z].*[A-Z]|\d/.test(a); });
      var names = [d.t].concat(akas);
      names.forEach(function (n) {
        n = n.replace(/\s*\(.*?\)\s*/g, "").trim();
        if (!n || n.length < 3 || GENERIC.test(n)) return;
        var acr = /[A-Z].*[A-Z]/.test(n) || /\d/.test(n);
        if (!acr && n.length < 6) return;
        if (map[n.toLowerCase()]) return;
        map[n.toLowerCase()] = d;
        (acr ? cs : ci).push(n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      });
    });
    var byLen = function (a, b) { return b.length - a.length; };
    ci.sort(byLen); cs.sort(byLen);
    var reCI = ci.length ? new RegExp("(^|[^\\w-])(" + ci.join("|") + ")(?![\\w-])", "i") : null;
    var reCS = cs.length ? new RegExp("(^|[^\\w-])(" + cs.join("|") + ")(?![\\w-])") : null;
    var walker = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        if (!p || p.closest("pre, code, a, h1, h2, h3, h4, h5, h6, sup, .term, mark, .callout > h6, table, figure, div[data-type='footnotes']")) return NodeFilter.FILTER_REJECT;
        return n.data.length > 3 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
    var count = 0;
    nodes.forEach(function (node) {
      var guard = 0;
      while (node && guard++ < 6) {
        var best = null;
        [reCS, reCI].forEach(function (re) {
          if (!re) return;
          var m = re.exec(node.data);
          if (m && (!best || m.index + m[1].length < best.i)) best = { i: m.index + m[1].length, s: m[2] };
        });
        if (!best) break;
        var d = map[best.s.toLowerCase()];
        if (!d || used[d.t]) {
          // skip this occurrence; continue after it
          var rest = node.splitText(best.i + best.s.length); node = rest; continue;
        }
        used[d.t] = 1; count++;
        var mid = node.splitText(best.i), after = mid.splitText(best.s.length);
        var span = el("span", { class: "term", "data-t": d.t, tabindex: "0" });
        mid.parentNode.insertBefore(span, mid); span.appendChild(mid);
        node = after;
      }
    });
    var byT = {}; DICT.forEach(function (d) { byT[d.t] = d; });
    function showTerm(sp) {
      var d = byT[sp.dataset.t]; if (!d) return;
      showPop(sp, '<div class="pt">' + esc(d.t) + "</div>" + (d.a ? '<div class="pa">' + esc(d.a) + "</div>" : '<div class="pa">' + esc(d.c) + "</div>") + "<p>" + esc(d.d) + '</p><a class="pc" href="' + ROOT + "index.html#term-" + d.s + '">Open in the dictionary →</a>');
    }
    var hoverT;
    $$(".term", article).forEach(function (sp) {
      sp.addEventListener("click", function (e) { e.stopPropagation(); showTerm(sp); });
      sp.addEventListener("keydown", function (e) { if (e.key === "Enter") showTerm(sp); });
      if (window.matchMedia("(hover: hover)").matches) {
        sp.addEventListener("mouseenter", function () { hoverT = setTimeout(function () { showTerm(sp); }, 450); });
        sp.addEventListener("mouseleave", function () { clearTimeout(hoverT); });
      }
    });
    return count;
  }
  var LIB_META = window.LIB_META || { dictUrl: "#" };
  if (set.terms !== false) markTerms();

  /* ---------- highlights ---------- */
  var HL = S.hl[KEYCH] = S.hl[KEYCH] || [];
  function textNodes() {
    var w = document.createTreeWalker(article, NodeFilter.SHOW_TEXT, null), out = [], pos = 0;
    while (w.nextNode()) { var n = w.currentNode; out.push({ n: n, s: pos, e: pos + n.data.length }); pos += n.data.length; }
    return out;
  }
  function globalOffset(container, offset) {
    var r = document.createRange(); r.setStart(article, 0); r.setEnd(container, offset);
    return r.toString().length;
  }
  function sectionOf(node) {
    var hs = $$("h2[id], h3[id]", article), best = null;
    for (var i = 0; i < hs.length; i++) { if (hs[i].compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) best = hs[i]; else break; }
    return best ? { id: best.id, t: best.textContent } : { id: "", t: CH.title };
  }
  function wrap(h) {
    var nodes = textNodes(), full = nodes.map(function (x) { return x.n.data; }).join("");
    var s = h.s, e = h.e;
    if (full.slice(s, e) !== h.text) {
      var i = full.indexOf(h.text); if (i < 0) return false; s = i; e = i + h.text.length; h.s = s; h.e = e;
    }
    nodes.forEach(function (x) {
      if (x.e <= s || x.s >= e) return;
      var n = x.n, a = Math.max(0, s - x.s), b = Math.min(n.data.length, e - x.s);
      if (!n.data.slice(a, b).trim() && b - a < 2) return;
      if (n.parentElement && n.parentElement.closest(".code-toggle, .copy")) return;
      if (a > 0) n = n.splitText(a);
      if (b - a < n.data.length) n.splitText(b - a);
      var m = el("mark", { class: "hl hl-" + h.c, "data-id": h.id }); n.parentNode.insertBefore(m, n); m.appendChild(n);
    });
    return true;
  }
  function unwrap(id) {
    $$('mark.hl[data-id="' + id + '"]', article).forEach(function (m) { var p = m.parentNode; while (m.firstChild) p.insertBefore(m.firstChild, m); p.removeChild(m); p.normalize(); });
  }
  HL.slice().forEach(function (h) { if (!wrap(h)) {} });
  var bar = el("div", { class: "hl-bar", role: "toolbar", "aria-label": "Highlight" },
    '<button class="sw-yellow" data-c="yellow" aria-label="Yellow"></button><button class="sw-green" data-c="green" aria-label="Green"></button><button class="sw-pink" data-c="pink" aria-label="Pink"></button><button class="sw-blue" data-c="blue" aria-label="Blue"></button><button class="txt" data-c="copy">copy</button>');
  document.body.appendChild(bar);
  var pending = null;
  function checkSel() {
    var sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { bar.classList.remove("on"); pending = null; return; }
    var r = sel.getRangeAt(0);
    if (!article.contains(r.commonAncestorContainer)) { bar.classList.remove("on"); return; }
    var text = r.toString(); if (text.trim().length < 3 || text.length > 4000) { bar.classList.remove("on"); return; }
    pending = { s: globalOffset(r.startContainer, r.startOffset), e: 0, text: text, node: r.startContainer };
    pending.e = pending.s + text.length;
    var rect = r.getBoundingClientRect(); bar.classList.add("on");
    var touch = window.matchMedia("(pointer: coarse)").matches;
    var top = touch ? rect.bottom + 14 : rect.top - bar.offsetHeight - 10;
    if (top < 66) top = rect.bottom + 12;
    bar.style.top = top + window.scrollY + "px";
    bar.style.left = Math.min(Math.max(10, rect.left + rect.width / 2 - bar.offsetWidth / 2), window.innerWidth - bar.offsetWidth - 10) + window.scrollX + "px";
  }
  var selT; document.addEventListener("selectionchange", function () { clearTimeout(selT); selT = setTimeout(checkSel, 250); });
  bar.addEventListener("mousedown", function (e) { e.preventDefault(); });
  bar.addEventListener("click", function (e) {
    var c = e.target.dataset.c; if (!c || !pending) return;
    if (c === "copy") { try { navigator.clipboard.writeText(pending.text); toast("Copied"); } catch (err) {} }
    else {
      var sec = sectionOf(pending.node);
      var h = { id: Date.now().toString(36), s: pending.s, e: pending.e, text: pending.text, c: c, sec: sec.id, secT: sec.t, ts: Date.now() };
      if (wrap(h)) { HL.push(h); HL.sort(function (a, b) { return a.s - b.s; }); save(true); toast("Highlighted"); updateBadge(); }
    }
    window.getSelection().removeAllRanges(); bar.classList.remove("on"); pending = null;
  });
  article.addEventListener("click", function (e) {
    var m = e.target.closest("mark.hl"); if (!m || !window.getSelection().isCollapsed) return;
    var id = m.dataset.id, h = HL.filter(function (x) { return x.id === id; })[0]; if (!h) return;
    showPop(m, '<div class="pa">Highlight · ' + new Date(h.ts).toLocaleDateString() + '</div><div class="row"><button data-a="yellow">Yellow</button><button data-a="green">Green</button><button data-a="pink">Pink</button><button data-a="blue">Blue</button></div><div class="row"><button data-a="copy">Copy</button><button data-a="del">Remove</button></div>');
    $$("button", pop).forEach(function (b) {
      b.addEventListener("click", function () {
        var a = b.dataset.a;
        if (a === "del") { unwrap(id); HL.splice(HL.indexOf(h), 1); toast("Highlight removed"); }
        else if (a === "copy") { try { navigator.clipboard.writeText(h.text); toast("Copied"); } catch (err) {} }
        else { h.c = a; $$('mark.hl[data-id="' + id + '"]', article).forEach(function (mm) { mm.className = "hl hl-" + a; }); }
        save(true); updateBadge(); pop.classList.remove("on");
      });
    });
  });

  /* ---------- top bar + panels ---------- */
  var icons = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h10"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg>',
    aa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18 8 6l5 12M4.8 14h6.4M15 18l3-7.5 3 7.5M15.8 16h4.4"/></svg>',
    hl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m14 4 6 6-9 9H5v-6z"/><path d="M4 21h16"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/></svg>'
  };
  var top = el("header", { class: "topbar" },
    '<button class="iconbtn" data-act="toc" aria-label="Contents (t)">' + icons.menu + '</button>' +
    '<div class="crumb"><span class="b">' + esc(BOOK.short) + " · " + esc(CH.label) + '</span><span class="c">' + esc(CH.title) + "</span></div>" +
    '<button class="iconbtn" data-act="search" aria-label="Search (/)">' + icons.search + '</button>' +
    '<button class="iconbtn" data-act="hl" aria-label="Highlights (h)">' + icons.hl + '<span class="badge"></span></button>' +
    '<button class="iconbtn" data-act="set" aria-label="Reading settings (,)">' + icons.aa + '</button>' +
    '<a class="iconbtn" href="' + ROOT + 'index.html#reading-room" aria-label="Reading room">' + icons.home + "</a>");
  document.body.insertBefore(top, document.body.firstChild);
  var prog = el("div", { class: "progress", "aria-hidden": "true" }, "<i></i>");
  top.after(prog);
  top.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var a = b.dataset.act;
    if (a === "toc") toggleDrawer(); else if (a === "search") openSearch(); else if (a === "hl") togglePanel("hlpanel"); else if (a === "set") togglePanel("setpanel");
  });

  var setpanel = el("div", { class: "panel", id: "setpanel", role: "dialog", "aria-label": "Reading settings" },
    "<h3>Reading settings</h3>" +
    '<div class="lbl">Theme</div><div class="seg" data-k="theme"><button class="sw-light" data-v="light">Paper</button><button class="sw-sepia" data-v="sepia">Sepia</button><button class="sw-dark" data-v="dark">Night</button></div>' +
    '<div class="lbl">Typeface</div><div class="seg" data-k="font"><button data-v="serif" style="font-family:\'Source Serif 4\',serif">Serif</button><button data-v="sans" style="font-family:\'Instrument Sans\',sans-serif">Sans</button></div>' +
    '<div class="lbl">Text size · <span id="szv"></span></div><input type="range" min="15" max="25" step="1" id="sz" aria-label="Text size">' +
    '<div class="lbl">Code blocks</div><div class="seg" data-k="code"><button data-v="show">Show</button><button data-v="hide">Hide (first read)</button></div>' +
    '<div class="lbl">Dictionary pop-ups</div><div class="seg" data-k="terms"><button data-v="on">On</button><button data-v="off">Off</button></div>' +
    '<div class="lbl">Focus</div><button class="btn" id="focusbtn">Enter focus mode</button>' +
    '<div class="lbl">Keyboard</div><div class="keys"><span class="kbd">← →</span><span>Previous / next chapter</span><span class="kbd">/</span><span>Search both books</span><span class="kbd">t</span><span>Contents</span><span class="kbd">h</span><span>Highlights</span><span class="kbd">c</span><span>Show / hide code</span><span class="kbd">d</span><span>Cycle theme</span><span class="kbd">f</span><span>Focus mode</span><span class="kbd">Esc</span><span>Close</span></div>');
  document.body.appendChild(setpanel);
  $$(".seg", setpanel).forEach(function (sg) {
    sg.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      var k = sg.dataset.k, v = b.dataset.v;
      if (k === "code") { setCode(v === "hide"); return; }
      if (k === "terms") { set.terms = v === "on"; save(true); toast("Reload the page to apply"); syncSettingsUI(); return; }
      set[k] = v; applySettings(); syncSettingsUI(); save();
    });
  });
  $("#sz").addEventListener("input", function (e) { set.size = +e.target.value; applySettings(); syncSettingsUI(); save(); });
  $("#focusbtn").addEventListener("click", toggleFocus);
  function syncSettingsUI() {
    var vals = { theme: set.theme || "light", font: set.font || "serif", code: document.body.classList.contains("hide-code") ? "hide" : "show", terms: set.terms === false ? "off" : "on" };
    $$(".seg", setpanel).forEach(function (sg) { $$("button", sg).forEach(function (b) { b.classList.toggle("on", b.dataset.v === vals[sg.dataset.k]); }); });
    var sz = set.size || parseInt(getComputedStyle(document.documentElement).getPropertyValue("--font-size"), 10) || 19;
    $("#sz").value = sz; $("#szv").textContent = sz + "px";
  }
  syncSettingsUI();
  function toggleFocus() { document.body.classList.toggle("focus"); closeAll(); toast(document.body.classList.contains("focus") ? "Focus mode · press f to exit" : "Focus mode off"); }

  var hlpanel = el("div", { class: "panel", id: "hlpanel", role: "dialog", "aria-label": "Highlights" });
  document.body.appendChild(hlpanel);
  function renderHL() {
    var all = [];
    BOOK.chapters.forEach(function (c) { (S.hl[chKey(PAGE.book, c.id)] || []).forEach(function (h) { all.push({ h: h, c: c }); }); });
    var h = "<h3>Highlights</h3>";
    if (!all.length) h += '<p class="empty">Select any text in the book to highlight it. Highlights are saved in this browser and stay with you offline.</p>';
    else {
      h += '<div style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap"><button class="btn" id="hlexport">Export as Markdown</button></div>';
      var cur = null;
      all.forEach(function (x) {
        if (cur !== x.c.id) { cur = x.c.id; h += '<div class="lbl">' + esc(x.c.label + " · " + x.c.title) + "</div>"; }
        h += '<a class="hl-item c-' + x.h.c + '" href="' + href(PAGE.book, x.c.id, "#hl-" + x.h.id) + '">' + esc(x.h.text.length > 260 ? x.h.text.slice(0, 260) + "…" : x.h.text) + "<small>" + esc(x.h.secT || "") + "</small></a>";
      });
    }
    hlpanel.innerHTML = h;
    var ex = $("#hlexport", hlpanel);
    if (ex) ex.addEventListener("click", function () { exportHL(all); });
    $$(".hl-item", hlpanel).forEach(function (a) { a.addEventListener("click", function () { hlpanel.classList.remove("on"); setTimeout(jumpToHash, 30); }); });
  }
  function exportHL(all) {
    var md = "# " + BOOK.title + " · highlights\n\n", cur = null;
    all.forEach(function (x) {
      if (cur !== x.c.id) { cur = x.c.id; md += "\n## " + x.c.label + ": " + x.c.title + "\n\n"; }
      md += "> " + x.h.text.replace(/\n+/g, " ") + "\n\n" + (x.h.secT ? "_" + x.h.secT + "_\n\n" : "");
    });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = PAGE.book + "-highlights.md"; document.body.appendChild(a); a.click(); a.remove();
  }
  function updateBadge() {
    var n = 0; BOOK.chapters.forEach(function (c) { n += (S.hl[chKey(PAGE.book, c.id)] || []).length; });
    var b = $(".badge", top); b.textContent = n; b.classList.toggle("on", n > 0);
  }
  updateBadge();
  function togglePanel(id) {
    var p = document.getElementById(id), on = !p.classList.contains("on");
    $$(".panel").forEach(function (x) { x.classList.remove("on"); });
    if (on) { if (id === "hlpanel") renderHL(); if (id === "setpanel") syncSettingsUI(); p.classList.add("on"); }
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest(".panel, .topbar")) $$(".panel").forEach(function (x) { x.classList.remove("on"); });
  });

  /* ---------- chapter end ---------- */
  var nextC = BOOK.chapters[IDX + 1], prevC = BOOK.chapters[IDX - 1];
  var end = el("section", { class: "chapter-end" },
    '<div class="done-card' + (P.done ? " is-done" : "") + '"><div class="stamp">✓</div><h3>' + (P.done ? "Chapter finished" : "End of " + esc(CH.label.toLowerCase())) + "</h3><p>" +
    (CH.summary ? 'Before moving on, reread the <a href="#' + CH.summary + '">summary</a> and try saying it out loud from memory.' : "Nice work.") + '</p><button class="btn primary" id="donebtn">' + (P.done ? "Mark as unread" : "Mark as finished") + "</button></div>" +
    '<div class="next-grid">' + (prevC ? '<a class="nav-card" href="' + href(PAGE.book, prevC.id) + '"><div class="d">← Previous · ' + esc(prevC.label) + '</div><div class="t">' + esc(prevC.title) + "</div></a>" : "<span></span>") +
    (nextC ? '<a class="nav-card next" href="' + href(PAGE.book, nextC.id) + '"><div class="d">Next · ' + esc(nextC.label) + ' →</div><div class="t">' + esc(nextC.title) + "</div></a>" : '<a class="nav-card next" href="' + ROOT + 'index.html"><div class="d">Back to →</div><div class="t">The reading room</div></a>') + "</div>");
  article.after(end);
  $("#donebtn").addEventListener("click", function () { setDone(!P.done, true); });
  function setDone(v, manual) {
    if (P.done === v) return;
    P.done = v; save(true);
    var card = $(".done-card"); card.classList.toggle("is-done", v);
    $("h3", card).textContent = v ? "Chapter finished" : "End of " + CH.label.toLowerCase();
    $("#donebtn").textContent = v ? "Mark as unread" : "Mark as finished";
    var tc = $(".toc-ch.current"); if (tc) { tc.classList.toggle("done", v); $(".n", tc).textContent = v ? "✓" : CH.chip; }
    if (v) { confetti(); toast(manual ? "Marked as finished" : "Chapter finished. " + (nextC ? "Next: " + nextC.title : "Book complete!"), 3200); }
  }
  function confetti() {
    if (reduced) return;
    var box = el("div", { class: "confetti" }), cols = ["#F4E9B8", "#CFE0EE", "#F3D5D0", "#D8E8C8", "#DED4EC", "#F6DCC3"];
    for (var i = 0; i < 70; i++) {
      var c = document.createElement("i");
      c.style.left = Math.random() * 100 + "vw"; c.style.background = cols[i % cols.length];
      c.style.animationDuration = 1.6 + Math.random() * 1.8 + "s"; c.style.animationDelay = Math.random() * .5 + "s";
      c.style.transform = "rotate(" + Math.random() * 360 + "deg)";
      box.appendChild(c);
    }
    document.body.appendChild(box); setTimeout(function () { box.remove(); }, 4200);
  }

  /* ---------- floating pills ---------- */
  var fl = el("div", { class: "float left" }, '<span class="pill" id="left"></span>');
  var fr = el("div", { class: "float right hidden" }, '<button class="pill" id="totop" aria-label="Back to top">↑ Top</button>');
  document.body.appendChild(fl); document.body.appendChild(fr);
  $("#totop").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); });

  /* ---------- scroll: progress, scrollspy, hide bar ---------- */
  var heads = $$("h2[id], h3[id]", article), links = $$("[data-sec]"), lastY = window.scrollY, ticking = false, lastSave = 0;
  function onScroll() {
    ticking = false;
    var y = window.scrollY, H = document.documentElement.scrollHeight - window.innerHeight;
    var endTop = end.getBoundingClientRect().top + y - window.innerHeight * .6;
    var p = Math.min(1, Math.max(0, y / Math.max(1, endTop)));
    $("i", prog).style.width = (Math.min(1, y / Math.max(1, H)) * 100).toFixed(2) + "%";
    if (p > P.max) P.max = p;
    P.pos = y;
    if (Date.now() - lastSave > 1000) { lastSave = Date.now(); P.t = Date.now(); save(); }
    if (p >= 0.995 && !P.done) setDone(true, false);
    var left = CH.minutes * (1 - p);
    $("#left").textContent = p >= 0.995 ? "Done ✓" : "⏱ " + fmtMin(left) + " left · " + Math.round(p * 100) + "%";
    var act = null;
    for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top < 130) act = heads[i].id; else break; }
    links.forEach(function (a) { a.classList.toggle("active", a.dataset.sec === act); });
    var down = y > lastY + 4, up = y < lastY - 4;
    if (y < 120 || up) top.classList.remove("hidden"); else if (down && !$(".panel.on")) top.classList.add("hidden");
    fr.classList.toggle("hidden", y < 900);
    lastY = y;
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("beforeunload", function () { save(true); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") save(true); });

  /* ---------- jump to hash / resume ---------- */
  function jumpToHash() {
    var h = location.hash;
    if (h.indexOf("#hl-") === 0) {
      var m = $('mark.hl[data-id="' + h.slice(4) + '"]', article);
      if (m) { m.scrollIntoView({ block: "center" }); $$('mark.hl[data-id="' + h.slice(4) + '"]').forEach(function (x) { x.classList.add("flash"); }); return true; }
    } else if (h.length > 1) {
      var t = document.getElementById(decodeURIComponent(h.slice(1)));
      if (t) { t.scrollIntoView(); return true; }
    }
    return false;
  }
  window.addEventListener("hashchange", jumpToHash);
  window.addEventListener("load", function () {
    if (!jumpToHash() && P.pos > 600 && !P.done) {
      var pct = Math.round(P.max * 100);
      var r = el("div", { class: "float right", style: "bottom:70px" }, '<button class="pill accent" id="resume">↓ Resume where you left off · ' + pct + "%</button>");
      document.body.appendChild(r);
      $("#resume").addEventListener("click", function () { window.scrollTo({ top: P.pos, behavior: reduced ? "auto" : "smooth" }); r.remove(); });
      setTimeout(function () { if (r.parentNode) r.remove(); }, 12000);
      var y0 = window.scrollY; window.addEventListener("scroll", function k() { if (Math.abs(window.scrollY - y0) > 500) { r.remove(); window.removeEventListener("scroll", k); } }, { passive: true });
    }
    onScroll();
  });
  onScroll();

  /* =====================================================================
     CURRICULUM TRACKING (home page)
     ===================================================================== */
  function initCurriculum() {
    var C = S.curr = S.curr || { ph: {}, res: {} };
    var phases = $$("section.phase[id]");
    var allRes = $$("a.res");
    phases.forEach(function (sec) {
      var head = $(".phase-head", sec);
      var tr = el("div", { class: "phase-track" }, '<button class="phase-done" type="button"></button><span class="phase-count"></span>');
      head.appendChild(tr);
      var bar = el("div", { class: "phase-bar", "aria-hidden": "true" }, "<i></i>");
      var t = $(".phase-time", sec); if (t) t.after(bar);
      $(".phase-done", tr).addEventListener("click", function () {
        C.ph[sec.id] = !C.ph[sec.id]; save(true); render();
        if (C.ph[sec.id]) { toast("Phase done. On to the next one."); }
      });
      $$("a.res", sec).forEach(function (a) {
        var ck = el("span", { class: "res-ck", role: "checkbox", tabindex: "0", "aria-label": "Mark this resource done" }, "✓");
        a.appendChild(ck);
        var flip = function (e) { e.preventDefault(); e.stopPropagation(); C.res[a.dataset.key] = !C.res[a.dataset.key]; save(true); render(); };
        ck.addEventListener("click", flip);
        ck.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") flip(e); });
      });
      var link = $('.index a[href="#' + sec.id + '"]');
      if (link) { var tt = $(".t", link); var w = el("span", { class: "tw" }); tt.parentNode.insertBefore(w, tt); w.appendChild(tt); w.appendChild(el("span", { class: "mini" }, "<i></i>")); }
    });
    function render() {
      var phDone = 0, resDone = 0;
      phases.forEach(function (sec) {
        var rs = $$("a.res", sec), d = rs.filter(function (r) { return C.res[r.dataset.key]; }).length, done = !!C.ph[sec.id];
        if (done) phDone++;
        var b = $(".phase-done", sec); b.classList.toggle("on", done); b.textContent = done ? "Phase done ✓" : "Mark phase done";
        $(".phase-count", sec).textContent = d + " / " + rs.length + " resources";
        var pct = done ? 100 : rs.length ? d / rs.length * 100 : 0;
        var bi = $(".phase-bar i", sec); if (bi) bi.style.width = pct + "%";
        rs.forEach(function (a) { a.classList.toggle("done", !!C.res[a.dataset.key]); var ck = $(".res-ck", a); ck.setAttribute("aria-checked", !!C.res[a.dataset.key]); });
        var link = $('.index a[href="#' + sec.id + '"]');
        if (link) { link.classList.toggle("done", done); var chip = $(".chip", link); if (!chip.dataset.n) chip.dataset.n = chip.textContent; chip.textContent = done ? "✓" : chip.dataset.n; var mi = $(".mini i", link); if (mi) mi.style.width = pct + "%"; }
      });
      allRes.forEach(function (a) { if (C.res[a.dataset.key]) resDone++; });
      var sp = $("#st-ph"); if (sp) sp.innerHTML = phDone + '<small style="font-size:.5em;color:var(--ink-faint)"> / ' + phases.length + "</small>";
      var sr = $("#st-res"); if (sr) sr.innerHTML = resDone + '<small style="font-size:.5em;color:var(--ink-faint)"> / ' + allRes.length + "</small>";
    }
    render();
    // highlight the section you're in on the top nav
    var nav = $$(".topnav a.nl"), targets = nav.map(function (a) { return document.getElementById(a.getAttribute("href").slice(1)); });
    window.addEventListener("scroll", function () {
      var cur = -1; targets.forEach(function (t, i) { if (t && t.getBoundingClientRect().top < 140) cur = i; });
      nav.forEach(function (a, i) { a.classList.toggle("on", i === cur); });
    }, { passive: true });
  }

  /* =====================================================================
     LIBRARY
     ===================================================================== */
  function initLibrary() {
    var root = $("#lib");
    var totalCh = 0, doneCh = 0, hlCount = 0, secs = 0;
    Object.keys(LIB).forEach(function (b) {
      secs += S.secs[b] || 0;
      LIB[b].chapters.forEach(function (c) {
        totalCh++; var p = S.progress[chKey(b, c.id)]; if (p && p.done) doneCh++;
        hlCount += (S.hl[chKey(b, c.id)] || []).length;
      });
    });
    var route = window.ROUTE || [];
    function stepDone(st) {
      if (S.route[st.id] !== undefined) return S.route[st.id];
      if (!st.chapters || !st.chapters.length) return false;
      return st.chapters.every(function (x) { var p = S.progress[chKey(x[0], x[1])]; return p && p.done; });
    }
    var routeMin = route.reduce(function (a, s) { return a + s.minutes; }, 0);
    var routeDoneMin = route.reduce(function (a, s) { return a + (stepDone(s) ? s.minutes : 0); }, 0);

    function ring(p, size, stroke, col) {
      var r = (size - stroke) / 2, c = 2 * Math.PI * r;
      return '<svg class="ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + " " + size + '" aria-hidden="true"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width="' + stroke + '"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + c + '" stroke-dashoffset="' + c * (1 - p) + '" transform="rotate(-90 ' + size / 2 + " " + size / 2 + ')" style="transition:stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)"/><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Space Mono" font-size="' + size / 4.6 + '" fill="currentColor">' + Math.round(p * 100) + "%</text></svg>";
    }

    var hasCurr = !!document.querySelector("section.phase");
    var h = "";
    h += '<div class="stats' + (hasCurr ? " six" : "") + '">' +
      '<div class="stat"><div class="v">' + fmtTime(secs) + '</div><div class="k">time reading here</div></div>' +
      '<div class="stat"><div class="v">' + doneCh + "<small style=\"font-size:.5em;color:var(--ink-faint)\"> / " + totalCh + '</small></div><div class="k">chapters finished</div></div>' +
      '<div class="stat"><div class="v">' + Math.round(routeDoneMin / Math.max(1, routeMin) * 100) + '%</div><div class="k">of the 8-hour route</div></div>' +
      '<div class="stat"><div class="v">' + hlCount + '</div><div class="k">highlights saved</div></div>' +
      (hasCurr ? '<div class="stat"><div class="v" id="st-ph">0</div><div class="k">curriculum phases done</div></div><div class="stat"><div class="v" id="st-res">0</div><div class="k">resources done</div></div>' : "") + "</div>";

    if (S.last && LIB[S.last.book]) {
      var lc = findCh(S.last.book, S.last.ch);
      if (lc) {
        var lp = S.progress[chKey(S.last.book, S.last.ch)] || { max: 0 };
        h += '<a class="continue" data-book="' + S.last.book + '" href="' + href(S.last.book, S.last.ch) + '"><span style="color:var(--paper)">' + ring(lp.done ? 1 : lp.max || 0, 64, 6, "var(--accent-soft)") + '</span><div><div class="d">Continue · ' + esc(LIB[S.last.book].short) + " · " + esc(lc.ch.label) + '</div><div class="t">' + esc(lc.ch.title) + '</div></div><span class="go">→</span></a>';
      }
    } else {
      var first = route[0] && route[0].chapters[0];
      if (first) h += '<a class="continue" data-book="' + first[0] + '" href="' + href(first[0], first[1]) + '"><div><div class="d">Start the route · step 1</div><div class="t">' + esc(route[0].title) + '</div></div><span class="go">→</span></a>';
    }

    h += '<div class="sec-label">Your 8-hour route</div><div class="route">';
    route.forEach(function (st, i) {
      var d = stepDone(st);
      var link = st.chapters && st.chapters.length ? href(st.chapters[0][0], st.chapters[0][1]) : st.url || "#";
      var ext = !st.chapters || !st.chapters.length;
      h += '<a class="step' + (d ? " done" : "") + '" href="' + esc(link) + '"' + (st.url ? ' target="_blank" rel="noopener"' : "") + ' data-step="' + st.id + '"><span class="ck" role="checkbox" aria-checked="' + d + '" title="Tick off">' + (d ? "✓" : i + 1) + "</span><div><div class=\"st\">" +
        (st.book ? '<span class="bk" style="background:' + (st.book === "aie" ? "#E8A774" : "#8CB8DD") + '"></span>' : "") + esc(st.title) + '</div><div class="sd">' + esc(st.desc) + (ext ? (st.url ? " · opens online" : "") : "") + '</div></div><span class="tm">' + fmtMin(st.minutes) + "</span></a>";
    });
    h += '</div><div class="route-total" style="margin:-40px 0 56px"><span>Total ≈ ' + fmtMin(routeMin) + " at " + WPM + ' words a minute, figures included</span><span>' + fmtMin(Math.max(0, routeMin - routeDoneMin)) + " to go</span></div>";

    var EXB = Object.keys(LIB).filter(function (b) { return LIB[b].kind === "explainers"; })[0];
    if (EXB) {
      h += '<div class="sec-label">Animated explainers · made for you · interactive, real maths</div><div class="ex-grid" data-book="' + EXB + '">';
      LIB[EXB].chapters.forEach(function (c) {
        var p = S.progress[chKey(EXB, c.id)] || {}, pc = p.done ? 1 : p.max || 0;
        h += '<a class="ex-tile' + (p.done ? " done" : "") + '" href="' + href(EXB, c.id) + '"><span class="ex-n">' + (p.done ? "✓" : c.chip) + '</span><span class="ex-t">' + esc(c.title) + '</span><span class="ex-m">' + Math.round(c.minutes) + ' min</span><span class="ex-bar"><i style="width:' + Math.round(pc * 100) + '%"></i></span></a>';
      });
      h += "</div>";
    }
    ["book", "companion"].forEach(function (kind) {
    h += '<div class="sec-label">' + (kind === "book" ? "The shelf" : "Companions · from GitHub, offline") + '</div><div class="shelf' + (kind === "companion" ? " three" : "") + '">';
    Object.keys(LIB).filter(function (b) { return (LIB[b].kind || "book") === kind; }).forEach(function (b) {
      var bk = LIB[b], done = 0, tot = 0, mins = 0;
      bk.chapters.forEach(function (c) { tot += c.minutes; var p = S.progress[chKey(b, c.id)]; if (p) done += c.minutes * (p.done ? 1 : p.max || 0); });
      h += '<section class="book" data-book="' + b + '"><div class="book-head">' + coverHtml(b) + '<div><h2>' + esc(bk.title) + '</h2><div class="a">' + esc(bk.authors) + " · " + fmtMin(tot) + ' total</div></div><span class="pct">' + ring(done / tot, 62, 6, "var(--accent)") + '</span></div><div class="chlist">';
      bk.chapters.forEach(function (c) {
        var p = S.progress[chKey(b, c.id)] || {}, pc = p.done ? 1 : p.max || 0;
        h += '<a class="chrow' + (p.done ? " done" : "") + '" href="' + href(b, c.id) + '"><span class="n">' + (p.done ? "✓" : esc(c.chip)) + '</span><span class="tt">' + esc(c.title) + (c.route ? ' <span class="rt">route</span>' : "") + '</span><span class="bar"><i style="width:' + Math.round(pc * 100) + '%"></i></span><span class="m">' + Math.round(c.minutes) + "m</span></a>";
      });
      h += "</div></section>";
    });
    h += "</div>";
    });
    root.innerHTML = h;

    $$(".step .ck", root).forEach(function (ck) {
      ck.addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation();
        var step = ck.closest(".step"), id = step.dataset.step, st = route.filter(function (x) { return x.id === id; })[0];
        S.route[id] = !stepDone(st); save(true);
        var d = S.route[id]; step.classList.toggle("done", d); ck.textContent = d ? "✓" : route.indexOf(st) + 1; ck.setAttribute("aria-checked", d);
        if (d) toast("Step done. Keep going.");
      });
    });
    $$("[data-act='search']").forEach(function (b) { b.addEventListener("click", openSearch); });
    if (hasCurr) initCurriculum();
    var th = $("[data-act='theme']");
    if (th) th.addEventListener("click", function () { set.theme = { light: "sepia", sepia: "dark", dark: "light" }[set.theme || "light"]; applySettings(); save(); toast({ light: "Paper", sepia: "Sepia", dark: "Night" }[set.theme] + " theme"); });
  }
})();
