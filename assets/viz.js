/* Animated explainers. Each widget lives in a shadow root, so its text never shifts highlight offsets in the article. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var CSS = [
    ":host{display:block;margin:30px 0 34px}",
    ".card{border:1px solid var(--line);border-radius:20px;background:var(--card);padding:18px 18px 16px;font-family:'Instrument Sans',system-ui,sans-serif;color:var(--ink);font-size:14px;line-height:1.5;box-shadow:0 1px 0 var(--line),0 10px 30px rgba(31,29,26,.05);position:relative;overflow:hidden}",
    ".card:before{content:'';position:absolute;inset:0 0 auto 0;height:4px;background:linear-gradient(90deg,var(--accent-soft),var(--accent),var(--accent-2));background-size:200% 100%;animation:sh 6s linear infinite}",
    "@keyframes sh{to{background-position:-200% 0}}",
    ".hd{display:flex;gap:12px;align-items:flex-start;margin-bottom:12px}",
    ".tag{font-family:'Space Mono',monospace;font-size:10px;letter-spacing:.12em;text-transform:uppercase;background:var(--accent-soft);color:var(--ink);border-radius:999px;padding:3px 9px;white-space:nowrap;margin-top:6px}",
    ".t{font-family:'Instrument Serif',serif;font-size:25px;line-height:1.1}",
    ".s{font-size:13px;color:var(--ink-faint);margin-top:3px}",
    "svg{width:100%;height:auto;display:block;overflow:visible}",
    "svg text{font-family:'Instrument Sans',system-ui,sans-serif;fill:var(--ink)}",
    ".mono{font-family:'Space Mono',monospace}",
    ".ctl{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;margin-top:12px}",
    "button.b{font:inherit;font-size:13px;border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:999px;padding:6px 14px;cursor:pointer;transition:background .2s,color .2s,transform .1s}",
    "button.b:hover{border-color:var(--ink-faint)}button.b:active{transform:scale(.96)}",
    "button.b.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}",
    ".seg{display:inline-flex;gap:4px;flex-wrap:wrap}",
    "label.sl{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--ink-soft)}",
    "label.sl b{font-family:'Space Mono',monospace;font-weight:400;color:var(--ink);min-width:54px;font-size:12px}",
    "input[type=range]{accent-color:var(--accent);width:130px}",
    "select{font:inherit;font-size:13px;border:1px solid var(--line);background:var(--paper);color:var(--ink);border-radius:10px;padding:5px 8px}",
    ".kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin-top:12px}",
    ".kpi{background:var(--paper);border-radius:12px;padding:9px 11px}",
    ".kpi b{display:block;font-family:'Instrument Serif',serif;font-weight:400;font-size:24px;line-height:1.1}",
    ".kpi span{font-size:11.5px;color:var(--ink-faint)}",
    ".kpi.good{background:var(--sage)}.kpi.bad{background:var(--rose)}",
    ".cap{margin-top:12px;font-size:13.5px;color:var(--ink-soft);min-height:2.6em;transition:opacity .3s}",
    ".cap b{color:var(--ink)}",
    ".note{margin-top:8px;font-size:11.5px;color:var(--ink-faint)}",
    ".chips{display:flex;flex-wrap:wrap;gap:6px;min-height:60px;align-items:flex-start;padding:6px 0}",
    ".chip{display:inline-flex;flex-direction:column;align-items:center;border-radius:9px;padding:5px 8px 4px;font-family:'Space Mono',monospace;font-size:13px;white-space:pre;transition:transform .5s cubic-bezier(.2,1.4,.4,1),opacity .4s;transform:translateY(8px) scale(.85);opacity:0}",
    ".chip.in{transform:none;opacity:1}",
    ".chip small{font-size:9.5px;opacity:.6;margin-top:2px}",
    ".log{font-family:'Space Mono',monospace;font-size:11.5px;line-height:1.55;background:var(--paper);border-radius:12px;padding:10px 12px;height:150px;overflow-y:auto;margin-top:10px}",
    ".log div{animation:ap .35s ease both}.log .l-m{color:var(--accent)}.log .l-x{color:#B23A3A}.log .l-h{color:#7A5BB8}.log .l-ok{color:#3F7A2E}",
    "@keyframes ap{from{opacity:0;transform:translateX(-6px)}}",
    ".grow{transition:all .6s cubic-bezier(.2,.8,.2,1)}",
    ".fade{transition:opacity .5s}",
    "@media (max-width:560px){.t{font-size:21px}input[type=range]{width:110px}.kpi b{font-size:20px}}",
    "@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}"
  ].join("\n");

  /* ---------- helpers ---------- */
  function S(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) { if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); }
    if (parent) parent.appendChild(e);
    return e;
  }
  function H(tag, attrs, html, parent) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
  function fmt(n, d) { d = d == null ? 1 : d; return Number(n).toLocaleString("en-US", { maximumFractionDigits: d, minimumFractionDigits: 0 }); }
  function gb(bytes) { return bytes / 1e9; }
  function money(x) { return x >= 1e6 ? "$" + fmt(x / 1e6, 2) + "M" : x >= 1e4 ? "$" + fmt(x / 1e3, 1) + "k" : "$" + fmt(x, x < 10 ? 2 : 0); }
  function tween(dur, fn, done) {
    if (reduced || dur <= 0) { fn(1); if (done) done(); return; }
    var t0 = performance.now();
    (function step(t) {
      var p = clamp((t - t0) / dur, 0, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      fn(e); if (p < 1) requestAnimationFrame(step); else if (done) done();
    })(t0);
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function card(host, tag, title, sub) {
    var root = host.attachShadow({ mode: "open" });
    H("style", null, CSS, root);
    var c = H("div", { class: "card" }, null, root);
    H("div", { class: "hd" }, '<span class="tag">' + tag + '</span><div><div class="t">' + title + '</div><div class="s">' + sub + "</div></div>", c);
    return c;
  }
  function slider(parent, label, min, max, step, val, fmtFn, on) {
    var l = H("label", { class: "sl" }, label + ' <input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"> <b></b>', parent);
    var inp = l.querySelector("input"), out = l.querySelector("b");
    function upd() { out.textContent = fmtFn(+inp.value); on(+inp.value); }
    inp.addEventListener("input", upd);
    out.textContent = fmtFn(val);
    return { input: inp, set: function (v) { inp.value = v; upd(); }, get: function () { return +inp.value; } };
  }
  function seg(parent, items, active, on) {
    var g = H("div", { class: "seg" }, null, parent), bs = [];
    items.forEach(function (it, i) {
      var b = H("button", { class: "b" + (i === active ? " on" : ""), type: "button" }, it, g);
      b.addEventListener("click", function () { bs.forEach(function (x) { x.classList.remove("on"); }); b.classList.add("on"); on(i); });
      bs.push(b);
    });
    return { set: function (i) { bs.forEach(function (x, j) { x.classList.toggle("on", i === j); }); } };
  }
  function kpis(parent, n) { var w = H("div", { class: "kpis" }, null, parent), out = []; for (var i = 0; i < n; i++) out.push(H("div", { class: "kpi" }, "<b>-</b><span></span>", w)); return out.map(function (k) { return { set: function (v, l, cls) { k.querySelector("b").textContent = v; k.querySelector("span").textContent = l; k.className = "kpi" + (cls ? " " + cls : ""); } }; }); }
  // play/pause/step/reset controller with autoplay while visible
  function player(host, parent, steps, onStep, opts) {
    opts = opts || {};
    var i = -1, timer = null, playing = false, speed = 1, wantAuto = !reduced && opts.auto !== false;
    var row = H("div", { class: "ctl" }, null, parent);
    var pb = H("button", { class: "b on", type: "button" }, "▶ Play", row);
    var sb = H("button", { class: "b", type: "button" }, "Step →", row);
    var rb = H("button", { class: "b", type: "button" }, "↺ Reset", row);
    var sp = seg(row, ["1×", "2×"], 0, function (k) { speed = k ? 2 : 1; });
    var tick = function () {
      if (i >= steps() - 1) { if (opts.loop !== false) { i = -1; onStep(-1, true); } else { stop(); return; } }
      i++; onStep(i);
      timer = setTimeout(tick, (opts.delay ? opts.delay(i) : 1400) / speed);
    };
    function play() { if (playing) return; playing = true; pb.textContent = "❚❚ Pause"; tick(); }
    function stop() { playing = false; pb.textContent = "▶ Play"; clearTimeout(timer); }
    pb.addEventListener("click", function () { wantAuto = false; playing ? stop() : play(); });
    sb.addEventListener("click", function () { wantAuto = false; stop(); if (i >= steps() - 1) { i = -1; onStep(-1, true); } i++; onStep(i); });
    rb.addEventListener("click", function () { stop(); i = -1; onStep(-1, true); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && wantAuto) play(); else if (!e.isIntersecting && playing) { stop(); } });
      }, { threshold: .35 }).observe(host);
    }
    return { row: row, reset: function () { stop(); i = -1; onStep(-1, true); }, index: function () { return i; } };
  }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return Math.abs(h) % 100000; }
  var PAL = ["var(--sky)", "var(--peach)", "var(--sage)", "var(--lavender)", "var(--lemon)", "var(--rose)", "var(--mint)", "var(--clay)"];
  function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  function gauss(r) { var u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  /* =========================================================== */
  var W = {};

  /* ---------- 1. tokens ---------- */
  W.tokens = function (host) {
    var c = card(host, "Tokens", "Text becomes tokens before a model sees it", "Pick a sentence. Watch it split. Notice what fragments.");
    var EX = [
      { l: "Plain English", toks: ["Transform", "ers", " predict", " the", " next", " token", "."] },
      { l: "Banking jargon", toks: ["Reverse", " the", " SE", "PA", " charge", "back", " for", " IB", "AN", " DE", "89", " 370", "4"] },
      { l: "Money and dates", toks: ["Pay", " ₹", "12", ",", "450", ".", "75", " on", " ", "03", "/", "12", "/", "202", "6"] },
      { l: "Hindi", toks: ["न", "म", "स्", "ते", ",", " आप", "का", " ख", "ा", "ता"] }
    ];
    var row = H("div", { class: "ctl" }, null, c);
    var raw = H("div", { class: "mono", style: "font-size:17px;padding:10px 0 4px;min-height:34px" }, "", c);
    var chips = H("div", { class: "chips" }, null, c);
    var k = kpis(c, 3);
    H("div", { class: "note" }, "Illustrative splits. Every model family ships its own tokenizer, so real boundaries and IDs differ; paste text into a tokenizer viewer to see exact counts.", c);
    var cur = 0, timers = [];
    function show(i) {
      cur = i; timers.forEach(clearTimeout); timers = [];
      var ex = EX[i], text = ex.toks.join("");
      raw.textContent = text; chips.innerHTML = "";
      ex.toks.forEach(function (t, j) {
        var ch = H("span", { class: "chip", style: "background:" + PAL[j % PAL.length] }, t.replace(/ /g, "·") + "<small>" + hash(t + j) + "</small>", chips);
        timers.push(setTimeout(function () { ch.classList.add("in"); }, reduced ? 0 : 120 + j * 110));
      });
      var words = text.trim().split(/\s+/).length;
      k[0].set(words, "words");
      k[1].set(ex.toks.length, "tokens (illustrative)");
      k[2].set(fmt(ex.toks.length / words, 2), "tokens per word", ex.toks.length / words > 2 ? "bad" : "good");
    }
    seg(row, EX.map(function (e) { return e.l; }), 0, show);
    var replay = H("button", { class: "b", type: "button" }, "↺ Replay", row);
    replay.addEventListener("click", function () { show(cur); });
    show(0);
  };

  /* ---------- 2. embeddings ---------- */
  W.embeddings = function (host) {
    var c = card(host, "Embeddings", "Meaning as position", "A toy 2-D embedding. Click any word to see its nearest neighbours by cosine similarity.");
    var P = [
      ["refund", 150, -60, 0], ["chargeback", 175, -40, 0], ["dispute", 135, -95, 0], ["payment", 205, -75, 0], ["invoice", 185, -110, 0],
      ["dog", -150, -110, 1], ["puppy", -120, -130, 1], ["cat", -190, -75, 1], ["kitten", -160, -60, 1],
      ["GPU", 80, 140, 2], ["memory", 115, 150, 2], ["latency", 50, 158, 2], ["throughput", 130, 118, 2],
      ["man", -110, 150, 3], ["woman", -60, 170, 3], ["king", -160, 90, 3], ["queen", -110, 110, 3]
    ];
    var svg = S("svg", { viewBox: "-320 -200 640 400" }, c);
    S("rect", { x: -320, y: -200, width: 640, height: 400, rx: 16, style: "fill:var(--paper)" }, svg);
    S("line", { x1: -300, y1: 0, x2: 300, y2: 0, style: "stroke:var(--line)" }, svg);
    S("line", { x1: 0, y1: -185, x2: 0, y2: 185, style: "stroke:var(--line)" }, svg);
    var lines = S("g", null, svg), nodes = [];
    var cols = ["var(--peach)", "var(--sky)", "var(--lavender)", "var(--sage)"];
    P.forEach(function (p, i) {
      var g = S("g", { style: "cursor:pointer", transform: "translate(0,0)" }, svg);
      S("circle", { r: 7, style: "fill:" + cols[p[3]] + ";stroke:var(--ink);stroke-width:1" }, g);
      S("text", { x: 11, y: 4, "font-size": 13, text: p[0] }, g);
      g.addEventListener("click", function () { select(i); });
      nodes.push(g);
    });
    var cap = H("div", { class: "cap" }, "Words that appear in similar contexts end up pointing in similar directions.", c);
    var row = H("div", { class: "ctl" }, null, c);
    var ab = H("button", { class: "b", type: "button" }, "king − man + woman = ?", row);
    var arrows = S("g", null, svg);
    H("div", { class: "note" }, "Real embeddings have hundreds to thousands of dimensions. Same idea: similarity is the angle between vectors.", c);
    tween(1100, function (t) { nodes.forEach(function (g, i) { g.setAttribute("transform", "translate(" + P[i][1] * t + "," + P[i][2] * t + ")"); g.style.opacity = t; }); });
    function cos(a, b) { return (a[1] * b[1] + a[2] * b[2]) / (Math.hypot(a[1], a[2]) * Math.hypot(b[1], b[2])); }
    function select(i) {
      lines.innerHTML = ""; arrows.innerHTML = "";
      var a = P[i], sims = P.map(function (b, j) { return { j: j, s: cos(a, b) }; }).filter(function (x) { return x.j !== i; }).sort(function (x, y) { return y.s - x.s; }).slice(0, 3);
      sims.forEach(function (x, n) {
        var b = P[x.j], l = S("line", { x1: a[1], y1: a[2], x2: a[1], y2: a[2], style: "stroke:var(--accent);stroke-width:" + (3 - n * .7) + ";stroke-linecap:round" }, lines);
        tween(500, function (t) { l.setAttribute("x2", lerp(a[1], b[1], t)); l.setAttribute("y2", lerp(a[2], b[2], t)); });
      });
      nodes.forEach(function (g, j) { g.style.opacity = j === i || sims.some(function (x) { return x.j === j; }) ? 1 : .35; });
      cap.innerHTML = "<b>" + a[0] + "</b> → nearest: " + sims.map(function (x) { return "<b>" + P[x.j][0] + "</b> (" + x.s.toFixed(3) + ")"; }).join(", ");
    }
    ab.addEventListener("click", function () {
      lines.innerHTML = ""; arrows.innerHTML = ""; nodes.forEach(function (g) { g.style.opacity = .35; });
      var k = P[15], m = P[13], w = P[14], q = P[16];
      [15, 13, 14, 16].forEach(function (j) { nodes[j].style.opacity = 1; });
      var dx = w[1] - m[1], dy = w[2] - m[2];
      var ar = S("line", { x1: k[1], y1: k[2], x2: k[1], y2: k[2], style: "stroke:var(--accent);stroke-width:2.5;stroke-dasharray:5 4" }, arrows);
      var gh = S("circle", { cx: k[1] + dx, cy: k[2] + dy, r: 14, style: "fill:none;stroke:var(--accent);stroke-width:2;opacity:0" }, arrows);
      tween(900, function (t) { ar.setAttribute("x2", k[1] + dx * t); ar.setAttribute("y2", k[2] + dy * t); }, function () { gh.style.opacity = 1; });
      cap.innerHTML = "Take <b>king</b>, subtract the direction of <b>man</b>, add <b>woman</b>: you land next to <b>queen</b>. Directions in embedding space can carry meaning.";
    });
  };

  /* ---------- 3. attention ---------- */
  W.attention = function (host) {
    var c = card(host, "Attention", "Every token looks back at the others", "Pick a head and a token. Line thickness is the attention weight after softmax.");
    var T = ["The", "bank", "approved", "the", "loan", "because", "it", "was", "low", "risk"];
    var LINKS = { "6": { 4: 4.2, 1: 2.4, 2: .8 }, "2": { 1: 3.4, 0: .5 }, "4": { 2: 2.6, 1: 1.2 }, "5": { 2: 2.4 }, "7": { 6: 3.2, 4: 1.6 }, "8": { 4: 2.4, 7: 1.2 }, "9": { 8: 3, 4: 2.6 }, "3": { 2: 1.6 }, "1": { 0: 2 } };
    var HEADS = [
      { n: "Meaning links", f: function (i, j) { return (LINKS[i] && LINKS[i][j]) || (i === j ? .8 : 0); } },
      { n: "Previous word", f: function (i, j) { return j === i - 1 ? 4 : i === j ? 1.5 : 0; } },
      { n: "Broad / first token", f: function (i, j) { return j === 0 ? 2.6 : .6; } }
    ];
    var head = 0, q = 6, causal = true;
    var svg = S("svg", { viewBox: "0 0 720 250" }, c);
    var arcs = S("g", null, svg), xs = [], top = [], bot = [];
    T.forEach(function (t, i) {
      var x = 40 + i * 71; xs.push(x);
      var g1 = S("g", null, svg); S("rect", { x: x - 31, y: 14, width: 62, height: 28, rx: 8, style: "fill:var(--paper);stroke:var(--line)" }, g1); S("text", { x: x, y: 33, "text-anchor": "middle", "font-size": 13, text: t }, g1); top.push(g1);
      var g2 = S("g", { style: "cursor:pointer" }, svg); var r = S("rect", { x: x - 31, y: 196, width: 62, height: 28, rx: 8, style: "fill:var(--paper);stroke:var(--line)" }, g2); S("text", { x: x, y: 215, "text-anchor": "middle", "font-size": 13, text: t }, g2); bot.push(r);
      g2.addEventListener("click", function () { q = i; draw(); });
    });
    S("text", { x: 4, y: 8, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "KEYS (what can be looked at)" }, svg);
    S("text", { x: 4, y: 244, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "QUERY (click a token)" }, svg);
    var bars = H("div", { style: "display:grid;grid-template-columns:repeat(10,1fr);gap:4px;margin-top:8px;align-items:end;height:64px" }, null, c);
    var bv = T.map(function (t) { var d = H("div", { style: "display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:64px" }, '<span class="mono" style="font-size:10px;color:var(--ink-faint)"></span><i style="display:block;width:70%;border-radius:4px 4px 0 0;background:var(--accent);height:0;transition:height .5s cubic-bezier(.2,.8,.2,1)"></i>', bars); return d; });
    var row = H("div", { class: "ctl" }, null, c);
    seg(row, HEADS.map(function (h) { return h.n; }), 0, function (i) { head = i; draw(); });
    var cb = H("button", { class: "b on", type: "button" }, "Causal mask: on", row);
    cb.addEventListener("click", function () { causal = !causal; cb.classList.toggle("on", causal); cb.textContent = "Causal mask: " + (causal ? "on" : "off"); draw(); });
    var cap = H("div", { class: "cap" }, "", c);
    H("div", { class: "note" }, "Weights here are hand-set to show typical patterns real heads learn. Mechanically: score = query · key, softmax turns scores into weights that sum to 1, and the output is the weighted sum of the value vectors.", c);
    function draw() {
      arcs.innerHTML = "";
      var sc = T.map(function (_, j) { return causal && j > q ? -Infinity : HEADS[head].f(q, j); });
      var mx = Math.max.apply(null, sc.filter(isFinite)), ex = sc.map(function (s) { return isFinite(s) ? Math.exp(s - mx) : 0; }), sum = ex.reduce(function (a, b) { return a + b; }, 0), w = ex.map(function (e) { return e / sum; });
      bot.forEach(function (r, i) { r.style.fill = i === q ? "var(--accent-soft)" : "var(--paper)"; r.style.stroke = i === q ? "var(--accent)" : "var(--line)"; });
      top.forEach(function (g, j) { g.style.opacity = causal && j > q ? .25 : 1; });
      w.forEach(function (wt, j) {
        if (wt < .01) return;
        var p = S("path", { d: "M" + xs[q] + " 194 C " + xs[q] + " 120, " + xs[j] + " 120, " + xs[j] + " 44", style: "fill:none;stroke:var(--accent);stroke-linecap:round;stroke-width:" + (1 + wt * 14) + ";opacity:" + (.25 + wt * .75) }, arcs);
        var L = p.getTotalLength ? p.getTotalLength() : 200;
        if (!reduced) { p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset .7s ease"; p.style.strokeDashoffset = 0; }
      });
      bv.forEach(function (d, j) { d.querySelector("i").style.height = Math.round(w[j] * 52) + "px"; d.querySelector("span").textContent = w[j] >= .005 ? Math.round(w[j] * 100) + "%" : ""; });
      var best = w.indexOf(Math.max.apply(null, w));
      cap.innerHTML = "Head <b>" + HEADS[head].n + "</b>: when processing <b>“" + T[q] + "”</b>, most weight goes to <b>“" + T[best] + "”</b> (" + Math.round(w[best] * 100) + "%)." + (q === 6 && head === 0 ? " This is how the model works out what “it” refers to." : "");
    }
    draw();
  };

  /* ---------- 4. sampling ---------- */
  W.sampling = function (host) {
    var c = card(host, "Sampling", "From logits to the next word", "“The capital of France is…” Move the sliders and sample. The maths is real softmax.");
    var C = [[" Paris", 9], [" a", 6.2], [" the", 5.8], [" located", 5.1], [" known", 4.6], [" Lyon", 3.2], [" not", 2.9], [" beautiful", 2.5]];
    var T = 1, K = 8, P = 1, tally = C.map(function () { return 0; }), r = rng(7);
    var wrap = H("div", { style: "display:grid;gap:6px;margin:6px 0" }, null, c);
    var rows = C.map(function (cc) {
      var d = H("div", { style: "display:grid;grid-template-columns:92px 1fr 58px;gap:10px;align-items:center;transition:opacity .3s" }, '<span class="mono" style="font-size:13px">' + cc[0].replace(" ", "·") + '</span><div style="height:20px;background:var(--paper);border-radius:6px;position:relative;overflow:hidden"><i style="position:absolute;left:0;top:0;bottom:0;width:0;background:var(--accent);border-radius:6px;transition:width .45s cubic-bezier(.2,.8,.2,1)"></i><em style="position:absolute;right:6px;top:1px;font-style:normal;font-size:11px;color:var(--ink-faint)" class="mono"></em></div><span class="mono" style="font-size:12px;text-align:right"></span>', wrap);
      return d;
    });
    var row = H("div", { class: "ctl" }, null, c);
    slider(row, "Temperature", .05, 2, .05, 1, function (v) { return v.toFixed(2); }, function (v) { T = v; draw(); });
    slider(row, "Top-k", 1, 8, 1, 8, function (v) { return v; }, function (v) { K = v; draw(); });
    slider(row, "Top-p", .1, 1, .05, 1, function (v) { return v.toFixed(2); }, function (v) { P = v; draw(); });
    var row2 = H("div", { class: "ctl" }, null, c);
    var s1 = H("button", { class: "b", type: "button" }, "Sample once", row2), s50 = H("button", { class: "b", type: "button" }, "Sample 50×", row2), cl = H("button", { class: "b", type: "button" }, "Clear", row2);
    var cap = H("div", { class: "cap" }, "", c);
    var probs = [];
    function draw() {
      var z = C.map(function (x) { return x[1] / T; }), m = Math.max.apply(null, z), e = z.map(function (v) { return Math.exp(v - m); }), s = e.reduce(function (a, b) { return a + b; }, 0), p = e.map(function (v) { return v / s; });
      var order = p.map(function (v, i) { return i; }).sort(function (a, b) { return p[b] - p[a]; }), keep = {}, cum = 0;
      order.forEach(function (i, rank) { if (rank < K && (cum < P || rank === 0)) { keep[i] = 1; cum += p[i]; } });
      var ks = 0; p.forEach(function (v, i) { if (keep[i]) ks += v; });
      probs = p.map(function (v, i) { return keep[i] ? v / ks : 0; });
      var tot = tally.reduce(function (a, b) { return a + b; }, 0);
      rows.forEach(function (d, i) {
        d.style.opacity = keep[i] ? 1 : .35;
        d.querySelector("i").style.width = (probs[i] * 100) + "%";
        d.querySelector("span:last-child").textContent = keep[i] ? (probs[i] * 100).toFixed(probs[i] < .01 ? 2 : 1) + "%" : "cut";
        d.querySelector("em").textContent = tally[i] ? tally[i] + "×" : "";
      });
      cap.innerHTML = T < .2 ? "Near-zero temperature is almost <b>greedy</b>: the top token wins every time. Use this for extraction and evals." : T > 1.3 ? "High temperature <b>flattens</b> the distribution: unlikely words get real chances. Creative, and error-prone." : "Top-k keeps the k most likely tokens; top-p keeps the smallest set whose probability adds up to p. Both cut the long tail before sampling." + (tot ? " Samples so far: " + tot + "." : "");
    }
    function sample(n) { for (var t = 0; t < n; t++) { var x = r(), a = 0; for (var i = 0; i < probs.length; i++) { a += probs[i]; if (x <= a) { tally[i]++; break; } } } draw(); }
    s1.addEventListener("click", function () { sample(1); });
    s50.addEventListener("click", function () { sample(50); });
    cl.addEventListener("click", function () { tally = C.map(function () { return 0; }); draw(); });
    draw();
  };

  /* ---------- 5. prefill, decode, KV cache ---------- */
  W.kvcache = function (host) {
    var c = card(host, "KV cache", "Prefill once, then decode one token at a time", "Watch the cache fill. Toggle it off to see how much work it saves.");
    var PR = ["Summarise", " this", " refund", " dispute", " in", " one", " line", ":"], GEN = [" Customer", " charged", " twice", ";", " refund", " approved", "."];
    var N = PR.length + GEN.length, L = 4, useCache = true;
    var svg = S("svg", { viewBox: "0 0 720 330" }, c);
    var tokG = S("g", null, svg), gridG = S("g", null, svg), barG = S("g", null, svg);
    S("text", { x: 0, y: 12, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "TOKENS" }, svg);
    S("text", { x: 0, y: 92, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "KV CACHE · one key + value per token per layer" }, svg);
    S("text", { x: 0, y: 218, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "TOKENS PROCESSED PER STEP (work)" }, svg);
    var cw = 720 / N, toks = [], cells = [];
    PR.concat(GEN).forEach(function (t, i) {
      var g = S("g", { style: "opacity:.25;transition:opacity .4s" }, tokG);
      S("rect", { x: i * cw + 2, y: 22, width: cw - 4, height: 40, rx: 7, style: "fill:" + (i < PR.length ? "var(--paper)" : "var(--accent-soft)") + ";stroke:var(--line)" }, g);
      S("text", { x: i * cw + cw / 2, y: 46, "text-anchor": "middle", "font-size": 10.5, text: t.trim().slice(0, 7) }, g);
      toks.push(g);
      var col = [];
      for (var l = 0; l < L; l++) col.push(S("rect", { x: i * cw + 3, y: 102 + l * 25, width: cw - 6, height: 20, rx: 4, style: "fill:var(--accent);opacity:0;transition:opacity .35s" }, gridG));
      cells.push(col);
    });
    var cap = H("div", { class: "cap" }, "", c);
    var k = kpis(c, 3);
    var row = H("div", { class: "ctl" }, null, c);
    var tb = H("button", { class: "b on", type: "button" }, "KV cache: on", row);
    var mrow = H("div", { class: "ctl" }, null, c);
    var MODELS = [["Llama 3.1 8B", 32, 8, 128], ["Qwen2.5 32B", 64, 8, 128], ["Llama 3.3 70B", 80, 8, 128]], mi = 0, ctx = 8192;
    var mk = kpis(c, 2);
    seg(mrow, MODELS.map(function (m) { return m[0]; }), 0, function (i) { mi = i; mem(); });
    slider(mrow, "Context", 1024, 131072, 1024, 8192, function (v) { return fmt(v / 1024, 0) + "K"; }, function (v) { ctx = v; mem(); });
    function mem() {
      var m = MODELS[mi], per = 2 * m[1] * m[2] * m[3] * 2;
      mk[0].set(fmt(per / 1024, 0) + " KB", "KV cache per token (" + m[1] + " layers × " + m[2] + " KV heads × " + m[3] + " dims × K+V × 2 bytes)");
      mk[1].set(fmt(gb(per * ctx), 2) + " GB", "for one " + fmt(ctx / 1024, 0) + "K-token conversation; multiply by concurrent users");
    }
    mem();
    var steps = 1 + GEN.length;
    function work(s) { return s === 0 ? PR.length : useCache ? 1 : PR.length + s; }
    function render(s) {
      barG.innerHTML = "";
      var maxW = PR.length + GEN.length, bw = 720 / steps;
      for (var j = 0; j <= Math.max(s, -1) && j < steps; j++) {
        var w = work(j), h = w / maxW * 80;
        var r = S("rect", { x: j * bw + 6, y: 312 - 0, width: bw - 12, height: 0, rx: 4, style: "fill:" + (j === 0 ? "var(--accent-2)" : "var(--accent)") }, barG);
        (function (r, h, last) { tween(last ? 400 : 0, function (t) { r.setAttribute("y", 312 - h * t); r.setAttribute("height", h * t); }); })(r, h, j === s);
        S("text", { x: j * bw + bw / 2, y: 324 - h - 16, "text-anchor": "middle", "font-size": 10, class: "mono", text: w }, barG);
      }
      var lit = s < 0 ? 0 : PR.length + s;
      toks.forEach(function (g, i) { g.style.opacity = i < lit ? 1 : .25; });
      cells.forEach(function (col, i) { col.forEach(function (r) { r.style.opacity = useCache && i < lit ? (i < PR.length ? .55 : .9) : 0; }); });
      var total = 0; for (var q = 0; q <= s; q++) total += work(q);
      var other = 0; for (q = 0; q <= s; q++) other += (q === 0 ? PR.length : !useCache ? 1 : PR.length + q);
      k[0].set(s < 0 ? "-" : s === 0 ? "Prefill" : "Decode " + s, s === 0 ? "all prompt tokens in parallel" : "one new token per step");
      k[1].set(total, "tokens processed so far");
      k[2].set(s < 0 ? "-" : (useCache ? "saves " : "wastes ") + Math.abs(other - total), useCache ? "vs. no cache" : "vs. with cache", useCache ? "good" : "bad");
      cap.innerHTML = s < 0 ? "Press play." : s === 0 ? "<b>Prefill</b>: the whole prompt goes through the model at once. This sets <b>time to first token</b> and fills the cache with a key and value for every prompt token, in every layer." : useCache ? "<b>Decode step " + s + "</b>: only the new token is computed. Its query attends to all cached keys and values, then its own K and V are appended. This sets <b>tokens per second</b>." : "<b>No cache</b>: every step recomputes keys and values for the whole sequence so far. Work grows with every token, which is why no serving engine runs this way.";
    }
    var pl = player(host, c, function () { return steps; }, function (i, reset) { render(reset ? -1 : i); }, { delay: function (i) { return i === 0 ? 2200 : 1100; } });
    tb.addEventListener("click", function () { useCache = !useCache; tb.classList.toggle("on", useCache); tb.textContent = "KV cache: " + (useCache ? "on" : "off"); render(pl.index()); });
    render(-1);
  };

  /* ---------- 6. memory + speed calculator ---------- */
  W.memory = function (host) {
    var c = card(host, "Sizing", "Will it fit, and how fast will it run?", "Real formulas: weights + KV cache + overhead against your device's memory and bandwidth.");
    var MODELS = [["Llama 3.1 8B", 8.03, 32, 8, 128], ["Qwen2.5 14B", 14.7, 48, 8, 128], ["Qwen2.5 32B", 32.5, 64, 8, 128], ["Llama 3.3 70B", 70.6, 80, 8, 128]];
    var PREC = [["BF16", 16], ["Q8_0", 8.5], ["Q5_K_M", 5.7], ["Q4_K_M", 4.85]];
    var DEV = [["MacBook Air M3 · 16 GB", 16, 100, .75], ["MacBook Pro M4 Pro · 48 GB", 48, 273, .75], ["Mac Studio M2 Ultra · 192 GB", 192, 800, .75], ["RTX 4090 · 24 GB", 24, 1008, .95], ["L40S · 48 GB", 48, 864, .95], ["H100 SXM · 80 GB", 80, 3350, .95]];
    var st = { m: 0, p: 3, d: 1, ctx: 8192, u: 1 };
    var r1 = H("div", { class: "ctl" }, null, c), r2 = H("div", { class: "ctl" }, null, c);
    var ms = H("select", null, MODELS.map(function (m, i) { return '<option value="' + i + '">' + m[0] + "</option>"; }).join(""), r1);
    var ps = H("select", null, PREC.map(function (p, i) { return '<option value="' + i + '"' + (i === 3 ? " selected" : "") + ">" + p[0] + " (" + p[1] + " bits/weight)</option>"; }).join(""), r1);
    var ds = H("select", null, DEV.map(function (d, i) { return '<option value="' + i + '"' + (i === 1 ? " selected" : "") + ">" + d[0] + "</option>"; }).join(""), r1);
    [ms, ps, ds].forEach(function (s, i) { s.addEventListener("change", function () { st[["m", "p", "d"][i]] = +s.value; draw(); }); });
    slider(r2, "Context", 1024, 131072, 1024, 8192, function (v) { return fmt(v / 1024, 0) + "K"; }, function (v) { st.ctx = v; draw(); });
    slider(r2, "Users at once", 1, 32, 1, 1, function (v) { return v; }, function (v) { st.u = v; draw(); });
    var svg = S("svg", { viewBox: "0 0 720 110" }, c);
    var bg = S("rect", { x: 0, y: 30, width: 720, height: 42, rx: 10, style: "fill:var(--paper)" }, svg);
    var bW = S("rect", { x: 0, y: 30, width: 0, height: 42, rx: 10, style: "fill:var(--accent)" }, svg);
    var bK = S("rect", { x: 0, y: 30, width: 0, height: 42, style: "fill:var(--accent-2)" }, svg);
    var bO = S("rect", { x: 0, y: 30, width: 0, height: 42, style: "fill:var(--ink-faint);opacity:.5" }, svg);
    var cap1 = S("line", { x1: 0, y1: 18, x2: 0, y2: 84, style: "stroke:var(--ink);stroke-width:2;stroke-dasharray:4 3" }, svg);
    var capT = S("text", { x: 0, y: 12, "font-size": 11, class: "mono", text: "" }, svg);
    var lg = S("g", null, svg);
    [["weights", "var(--accent)"], ["KV cache", "var(--accent-2)"], ["overhead", "var(--ink-faint)"]].forEach(function (x, i) { S("rect", { x: i * 120, y: 94, width: 12, height: 12, rx: 3, style: "fill:" + x[1] }, lg); S("text", { x: i * 120 + 18, y: 104, "font-size": 11.5, text: x[0] }, lg); });
    var k = kpis(c, 4);
    var cap = H("div", { class: "cap" }, "", c);
    H("div", { class: "note" }, "Decode speed ≈ memory bandwidth ÷ bytes read per token (the weights), at ~70% efficiency, for one user on a dense model. Apple GPUs can use roughly 75% of unified memory by default. KV cache assumes 16-bit and grouped-query attention.", c);
    var prev = { w: 0, k: 0, o: 0, cap: 0 };
    function draw() {
      var m = MODELS[st.m], p = PREC[st.p], d = DEV[st.d];
      var wG = m[1] * 1e9 * p[1] / 8 / 1e9, kG = 2 * m[2] * m[3] * m[4] * 2 * st.ctx * st.u / 1e9, oG = wG * .1 + .5, tot = wG + kG + oG, usable = d[1] * d[3];
      var scale = 700 / Math.max(tot, usable) , nx = { w: wG * scale, k: kG * scale, o: oG * scale, cap: usable * scale };
      var px = prev; prev = nx;
      tween(500, function (t) {
        var w = lerp(px.w, nx.w, t), kk = lerp(px.k, nx.k, t), o = lerp(px.o, nx.o, t), cp = lerp(px.cap, nx.cap, t);
        bW.setAttribute("width", Math.max(0, w)); bK.setAttribute("x", w); bK.setAttribute("width", Math.max(0, kk)); bO.setAttribute("x", w + kk); bO.setAttribute("width", Math.max(0, o));
        cap1.setAttribute("x1", cp); cap1.setAttribute("x2", cp); capT.setAttribute("x", Math.min(cp, 560));
      });
      capT.textContent = "usable ≈ " + fmt(usable, 0) + " GB";
      var fits = tot <= usable, tps = d[2] * .7 / wG;
      k[0].set(fmt(wG, 1) + " GB", "weights");
      k[1].set(fmt(kG, kG < 1 ? 2 : 1) + " GB", "KV cache (" + fmt(st.ctx / 1024, 0) + "K × " + st.u + ")");
      k[2].set(fmt(tot, 1) + " GB", fits ? "fits" : "does not fit", fits ? "good" : "bad");
      k[3].set(fits ? "~" + fmt(tps, 0) + " tok/s" : "-", "single-user decode estimate");
      cap.innerHTML = fits ? "<b>" + m[0] + "</b> at <b>" + p[0] + "</b> fits on the " + d[0].split(" · ")[0] + " with " + fmt(usable - tot, 1) + " GB to spare. Try 4 users at 32K context and watch the KV cache, not the weights, eat the memory." : "<b>Doesn't fit.</b> Options: a smaller quantisation, a shorter context, fewer concurrent users, a smaller model, or bigger hardware. Each trades something different.";
    }
    draw();
  };

  /* ---------- 7. quantisation grid ---------- */
  W.quant = function (host) {
    var c = card(host, "Quantisation", "Squeezing weights into fewer bits", "32 real-shaped weights (two blocks of 16, absmax scaling). Watch them snap to the levels each bit-width allows.");
    var r = rng(42), w = []; for (var i = 0; i < 32; i++) w.push(gauss(r) * .9 + (i === 9 ? 2.6 : 0));
    var LV = [["16-bit", 16], ["8-bit", 8], ["5-bit", 5], ["4-bit", 4], ["3-bit", 3], ["2-bit", 2]], cur = 0;
    var svg = S("svg", { viewBox: "0 0 720 230" }, c);
    var lvG = S("g", null, svg), ghost = S("g", null, svg), bars = S("g", null, svg);
    S("line", { x1: 0, y1: 115, x2: 720, y2: 115, style: "stroke:var(--ink-faint)" }, svg);
    S("line", { x1: 360, y1: 8, x2: 360, y2: 222, style: "stroke:var(--line);stroke-dasharray:3 3" }, svg);
    var Y = function (v) { return 115 - v * 34; }, bw = 720 / 32, br = [];
    w.forEach(function (v, i) {
      S("rect", { x: i * bw + 3, y: Math.min(Y(v), 115), width: bw - 6, height: Math.abs(Y(v) - 115), rx: 2, style: "fill:none;stroke:var(--ink-faint);stroke-dasharray:2 2" }, ghost);
      br.push(S("rect", { x: i * bw + 5, y: Math.min(Y(v), 115), width: bw - 10, height: Math.abs(Y(v) - 115), rx: 2, style: "fill:var(--accent)" }, bars));
    });
    var row = H("div", { class: "ctl" }, null, c);
    seg(row, LV.map(function (l) { return l[0]; }), 0, function (i) { set(i); });
    var k = kpis(c, 3);
    var cap = H("div", { class: "cap" }, "", c);
    var shown = w.slice();
    function q(bits) {
      if (bits >= 16) return w.slice();
      var out = [], qmax = Math.pow(2, bits - 1) - 1;
      for (var b = 0; b < 2; b++) {
        var blk = w.slice(b * 16, b * 16 + 16), amax = Math.max.apply(null, blk.map(Math.abs)), s = amax / qmax;
        blk.forEach(function (v) { out.push(Math.round(v / s) * s); });
      }
      return out;
    }
    function set(i) {
      cur = i; var bits = LV[i][1], nq = q(bits), from = shown.slice();
      lvG.innerHTML = "";
      if (bits < 16 && bits <= 5) {
        for (var b = 0; b < 2; b++) {
          var blk = w.slice(b * 16, b * 16 + 16), amax = Math.max.apply(null, blk.map(Math.abs)), qmax = Math.pow(2, bits - 1) - 1, s = amax / qmax;
          for (var n = -qmax; n <= qmax; n++) S("line", { x1: b * 360, x2: b * 360 + 360, y1: Y(n * s), y2: Y(n * s), style: "stroke:var(--accent-soft);stroke-width:1" }, lvG);
        }
      }
      tween(700, function (t) { br.forEach(function (rc, j) { var v = lerp(from[j], nq[j], t); rc.setAttribute("y", Math.min(Y(v), 115)); rc.setAttribute("height", Math.abs(Y(v) - 115)); }); });
      shown = nq;
      var err = nq.map(function (v, j) { return v - w[j]; }), rmse = Math.sqrt(err.reduce(function (a, e) { return a + e * e; }, 0) / err.length), mx = Math.max.apply(null, err.map(Math.abs));
      k[0].set(bits + " bits", "per weight (" + fmt(16 / bits, 1) + "× smaller than 16-bit)");
      k[1].set(rmse.toFixed(3), "RMS error vs original", rmse > .25 ? "bad" : rmse < .05 ? "good" : "");
      k[2].set(mx.toFixed(3), "worst single weight");
      cap.innerHTML = bits >= 16 ? "The original 16-bit weights. Dotted outlines stay put so you can see what each step down loses." : bits >= 8 ? "At 8 bits the bars barely move: close to lossless, half the memory." : bits >= 4 ? "Each block gets " + (Math.pow(2, bits) - 1) + " levels. Notice the <b>outlier</b> in block 1 stretches the scale, so its small weights lose more precision. That's why modern schemes use small blocks and protect important weights." : "Below 4 bits most weights collapse onto a few levels. Quality usually falls off a cliff here, more so for small models.";
    }
    set(0);
  };

  /* ---------- 8. batching ---------- */
  W.batching = function (host) {
    var c = card(host, "Serving", "Static vs continuous batching", "4 GPU slots, 12 requests of different lengths. Same hardware, very different utilisation.");
    var LEN = [6, 2, 9, 3, 4, 8, 2, 5, 7, 3, 6, 4], SL = 4, mode = 1;
    function sched(m) {
      var out = [], t;
      if (m === 0) { t = 0; for (var b = 0; b < LEN.length; b += SL) { var grp = LEN.slice(b, b + SL), mx = Math.max.apply(null, grp); grp.forEach(function (l, s) { out.push({ r: b + s, s: s, a: t, e: t + l, batchEnd: t + mx }); }); t += mx; } }
      else { var free = [0, 0, 0, 0]; LEN.forEach(function (l, r) { var s = free.indexOf(Math.min.apply(null, free)); out.push({ r: r, s: s, a: free[s], e: free[s] + l }); free[s] += l; }); }
      return out;
    }
    var svg = S("svg", { viewBox: "0 0 720 200" }, c);
    var g = S("g", null, svg), cur = S("line", { x1: 60, y1: 10, x2: 60, y2: 178, style: "stroke:var(--ink);stroke-width:2" }, svg);
    var k = kpis(c, 3);
    var row = H("div", { class: "ctl" }, null, c);
    var sg = seg(row, ["Static batching", "Continuous batching"], 1, function (i) { mode = i; build(); pl.reset(); });
    var cap = H("div", { class: "cap" }, "", c);
    var S0, span, sx;
    function build() {
      g.innerHTML = ""; S0 = sched(mode);
      span = Math.max.apply(null, S0.map(function (x) { return x.batchEnd || x.e; }));
      sx = 640 / 40;
      for (var s = 0; s < SL; s++) { S("text", { x: 0, y: 36 + s * 40, "font-size": 11, class: "mono", style: "fill:var(--ink-faint)", text: "slot " + (s + 1) }, g); S("rect", { x: 60, y: 18 + s * 40, width: 640, height: 30, rx: 6, style: "fill:var(--paper)" }, g); }
      S0.forEach(function (x) {
        var rr = S("rect", { x: 60 + x.a * sx + 1, y: 20 + x.s * 40, width: 0, height: 26, rx: 5, "data-a": x.a, "data-e": x.e, style: "fill:" + PAL[x.r % PAL.length] + ";stroke:var(--ink);stroke-opacity:.15" }, g);
        S("text", { x: 60 + x.a * sx + 6, y: 37 + x.s * 40, "font-size": 10.5, class: "mono", style: "opacity:0", "data-a": x.a, text: "R" + (x.r + 1) }, g);
        if (x.batchEnd && x.batchEnd > x.e) S("rect", { x: 60 + x.e * sx, y: 20 + x.s * 40, width: (x.batchEnd - x.e) * sx, height: 26, rx: 5, "data-a": x.e, class: "idle", style: "fill:none;stroke:#B23A3A;stroke-dasharray:3 3;opacity:0" }, g);
      });
      S("text", { x: 60, y: 196, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "time →" }, g);
      var busy = LEN.reduce(function (a, b) { return a + b; }, 0), avg = S0.reduce(function (a, x) { return a + x.e; }, 0) / S0.length;
      k[0].set(span + " steps", "to finish all 12 requests", mode ? "good" : "bad");
      k[1].set(Math.round(busy / (span * SL) * 100) + "%", "GPU slot utilisation", mode ? "good" : "bad");
      k[2].set(fmt(avg, 1), "average time until a request finishes");
      cap.innerHTML = mode ? "<b>Continuous batching</b>: the moment a short request finishes, its slot takes the next one. No idle gaps until the queue runs dry; this is what vLLM and SGLang do." : "<b>Static batching</b>: a batch of 4 starts together and the whole batch waits for its longest request. Red dashed boxes are slots sitting idle.";
    }
    function render(t) {
      cur.setAttribute("x1", 60 + Math.max(0, t) * sx); cur.setAttribute("x2", 60 + Math.max(0, t) * sx);
      [].forEach.call(g.querySelectorAll("rect[data-e]"), function (r) { var a = +r.getAttribute("data-a"), e = +r.getAttribute("data-e"); r.setAttribute("width", Math.max(0, (Math.min(t, e) - a) * sx - 2)); });
      [].forEach.call(g.querySelectorAll("text[data-a]"), function (x) { x.style.opacity = t > +x.getAttribute("data-a") + .5 ? 1 : 0; });
      [].forEach.call(g.querySelectorAll(".idle"), function (x) { x.style.opacity = t >= +x.getAttribute("data-a") ? 1 : 0; });
    }
    build();
    var pl = player(host, c, function () { return span + 1; }, function (i, reset) { render(reset ? 0 : i); }, { delay: function () { return 380; } });
    render(0);
  };

  /* ---------- 9. RAG pipeline ---------- */
  W.rag = function (host) {
    var c = card(host, "RAG", "Retrieval-augmented generation, step by step", "A bank's policy documents answering a customer question. Play it, or step through.");
    var CH = [
      ["Card disputes must be raised within 120 days of the transaction date.", -150, -40, 0],
      ["Chargebacks are filed with the card network after a dispute is accepted.", -120, -70, 0],
      ["Duplicate charges are refunded automatically within 7 days.", -95, -20, 0],
      ["Branch opening hours are 9:30 to 16:30 on weekdays.", 120, 60, 1],
      ["Savings accounts earn interest credited quarterly.", 150, 20, 1],
      ["Lost cards can be blocked instantly in the mobile app.", 30, -110, 2],
      ["Disputed amounts may be credited provisionally during review.", -170, -95, 0],
      ["Fixed deposits can be broken early with a penalty.", 170, 80, 1],
      ["Card limits can be changed in settings.", 60, -80, 2]
    ];
    var Q = [-140, -55], topk = 3;
    var svg = S("svg", { viewBox: "0 0 720 300" }, c);
    var stageT = S("text", { x: 0, y: 14, "font-size": 11, class: "mono", style: "fill:var(--accent)", text: "" }, svg);
    var docs = S("g", null, svg), map = S("g", { transform: "translate(470,150)" }, svg), right = S("g", null, svg);
    S("rect", { x: -230, y: -125, width: 460, height: 260, rx: 16, style: "fill:var(--paper)" }, map);
    S("text", { x: -220, y: -108, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "VECTOR INDEX (2-D view)" }, map);
    var dots = CH.map(function (ch, i) { var d = S("circle", { cx: 0, cy: 0, r: 7, style: "fill:" + ["var(--accent)", "var(--sky)", "var(--sage)"][ch[3]] + ";opacity:0;stroke:var(--ink);stroke-opacity:.2" }, map); var t = S("text", { x: 0, y: 0, "font-size": 10, class: "mono", style: "opacity:0", text: "c" + (i + 1) }, map); return [d, t]; });
    var star = S("path", { d: "M0,-11 L3,-3 L11,-3 L4,2 L7,10 L0,5 L-7,10 L-4,2 L-11,-3 L-3,-3 Z", transform: "translate(" + Q[0] + "," + Q[1] + ") scale(0)", style: "fill:var(--ink)" }, map);
    var ring = S("circle", { cx: Q[0], cy: Q[1], r: 0, style: "fill:var(--accent-soft);opacity:.45;stroke:var(--accent);stroke-dasharray:4 3" }, map);
    map.insertBefore(ring, map.childNodes[2]);
    var docG = [];
    for (var d = 0; d < 3; d++) { var gg = S("g", { transform: "translate(" + (10 + d * 70) + ",40)", style: "opacity:0;transition:opacity .4s" }, docs); S("rect", { width: 54, height: 70, rx: 6, style: "fill:var(--card);stroke:var(--ink-faint)" }, gg); for (var ln = 0; ln < 5; ln++) S("rect", { x: 8, y: 12 + ln * 10, width: 38 - (ln % 2) * 10, height: 4, rx: 2, style: "fill:var(--line)" }, gg); docG.push(gg); }
    var chunkG = S("g", null, docs), chunks = CH.map(function (ch, i) { var r = S("rect", { x: 10 + (i % 3) * 70, y: 130 + Math.floor(i / 3) * 28, width: 58, height: 20, rx: 5, style: "fill:" + ["var(--accent-soft)", "var(--sky)", "var(--sage)"][ch[3]] + ";opacity:0;transition:opacity .3s" }, chunkG); S("text", { x: 39 + (i % 3) * 70, y: 144 + Math.floor(i / 3) * 28, "text-anchor": "middle", "font-size": 10, class: "mono", style: "opacity:0;transition:opacity .3s", text: "c" + (i + 1) }, chunkG); return r; });
    var cap = H("div", { class: "cap" }, "", c);
    var out = H("div", { class: "log", style: "height:auto;min-height:70px;font-family:'Instrument Sans';font-size:13px" }, "", c);
    var row = H("div", { class: "ctl" }, null, c);
    slider(row, "Top-k", 1, 5, 1, 3, function (v) { return v; }, function (v) { topk = v; if (pl.index() >= 3) render(pl.index()); });
    function ranked() { return CH.map(function (ch, i) { var dx = ch[1] - Q[0], dy = ch[2] - Q[1]; return { i: i, d: Math.hypot(dx, dy) }; }).sort(function (a, b) { return a.d - b.d; }); }
    var STAGES = ["1 · INGEST", "2 · CHUNK", "3 · EMBED + INDEX", "4 · EMBED THE QUESTION", "5 · RETRIEVE TOP-K", "6 · RERANK", "7 · GENERATE WITH CITATIONS"];
    function render(s) {
      stageT.textContent = s < 0 ? "" : STAGES[s];
      docG.forEach(function (g) { g.style.opacity = s >= 0 ? 1 : 0; });
      chunkG.querySelectorAll("rect,text").forEach(function (e) { e.style.opacity = s >= 1 ? 1 : 0; });
      dots.forEach(function (p, i) {
        var on = s >= 2;
        if (on && p[0].style.opacity !== "1") { (function (p, ch) { tween(700, function (t) { p[0].setAttribute("cx", ch[1] * t); p[0].setAttribute("cy", ch[2] * t); p[1].setAttribute("x", ch[1] * t + 10); p[1].setAttribute("y", ch[2] * t + 4); }); })(p, CH[i]); }
        p[0].style.opacity = on ? 1 : 0; p[1].style.opacity = on ? 1 : 0;
        if (!on) { p[0].setAttribute("cx", 0); p[0].setAttribute("cy", 0); }
      });
      star.setAttribute("transform", "translate(" + Q[0] + "," + Q[1] + ") scale(" + (s >= 3 ? 1 : 0) + ")");
      var rk = ranked(), rad = s >= 4 ? rk[topk - 1].d + 12 : 0;
      tween(500, function (t) { ring.setAttribute("r", rad * t); });
      dots.forEach(function (p, i) { var inK = rk.slice(0, topk).some(function (x) { return x.i === i; }); p[0].setAttribute("r", s >= 4 && inK ? 10 : 7); });
      var hits = rk.slice(0, topk).map(function (x) { return x.i; });
      // rerank: cross-encoder style relevance scores (hand-set for the demo)
      var REL = { 0: .94, 6: .71, 1: .62, 2: .38, 5: .21, 8: .12, 3: .03, 4: .02, 7: .02 };
      var rer = hits.slice().sort(function (a, b) { return REL[b] - REL[a]; });
      var html = "";
      if (s < 0) html = "";
      else if (s <= 2) html = s === 0 ? "Load the documents: policies, FAQs, terms." : s === 1 ? "Split into chunks small enough to be specific, big enough to make sense alone." : "Each chunk becomes a vector. Similar meanings land near each other; the index makes nearest-neighbour search fast.";
      else if (s === 3) html = "<b>Question:</b> How long does a customer have to dispute a card charge? → embedded into the same space (★).";
      else if (s === 4) html = "<b>Nearest " + topk + ":</b> " + hits.map(function (i) { return "c" + (i + 1); }).join(", ") + ". Close in meaning, not necessarily the best answer.";
      else if (s === 5) html = "<b>Reranked</b> by a cross-encoder that reads question and chunk together: " + rer.map(function (i) { return "c" + (i + 1) + " (" + REL[i].toFixed(2) + ")"; }).join(" → ");
      else html = "<b>Prompt</b> = instructions + top chunks + question. <b>Answer:</b> A customer has 120 days from the transaction date to raise a card dispute [c1]." + (rer.indexOf(6) >= 0 ? " The amount may be credited provisionally while it's reviewed [c7]." : "") + (rer.indexOf(0) < 0 ? " <span style='color:#B23A3A'>(c1 wasn't retrieved, so the answer would be wrong or a refusal. Raise top-k.)</span>" : "");
      out.innerHTML = html;
      cap.innerHTML = s < 0 ? "Press play." : "";
    }
    var pl = player(host, c, function () { return 7; }, function (i, reset) { render(reset ? -1 : i); }, { delay: function (i) { return i >= 4 ? 2600 : 1800; } });
    render(-1);
  };

  /* ---------- 10. agent loop ---------- */
  W.agentloop = function (host) {
    var c = card(host, "Agents", "The loop, the harness, the stop conditions", "A support agent handling a duplicate card charge. Switch to the failure scenario to see the guards fire.");
    var svg = S("svg", { viewBox: "0 0 720 275" }, c);
    var defs = S("defs", null, svg), mk = S("marker", { id: "ar", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
    S("path", { d: "M0,0 L10,5 L0,10 z", style: "fill:var(--ink-faint)" }, mk);
    var NODES = [["Context", 100, 128], ["Model", 330, 40], ["Tool call", 590, 62], ["Tool result", 590, 196], ["Human", 330, 175], ["Done", 480, 128]];
    var pos = {}; NODES.forEach(function (n) { pos[n[0]] = [n[1], n[2]]; });
    var EDGES = {
      "Context>Model": "M150,112 Q 210,48 268,40",
      "Model>Tool call": "M392,40 Q 480,30 532,52",
      "Tool call>Tool result": "M600,82 Q 620,129 600,176",
      "Tool result>Context": "M548,212 Q 330,300 112,148",
      "Model>Human": "M330,60 L 330,154",
      "Human>Context": "M272,172 Q 180,170 140,145",
      "Model>Done": "M370,58 Q 440,80 466,108"
    };
    var eG = S("g", null, svg), nG = S("g", null, svg), ng = {}, ep = {};
    Object.keys(EDGES).forEach(function (k) { ep[k] = S("path", { d: EDGES[k], "marker-end": "url(#ar)", style: "fill:none;stroke:var(--line);stroke-width:2;transition:stroke .3s" }, eG); });
    NODES.forEach(function (n) { var g = S("g", { transform: "translate(" + n[1] + "," + n[2] + ")" }, nG); S("rect", { x: -58, y: -19, width: 116, height: 38, rx: 19, style: "fill:var(--paper);stroke:var(--ink-faint);transition:fill .3s" }, g); S("text", { x: 0, y: 5, "text-anchor": "middle", "font-size": 13, text: n[0] }, g); ng[n[0]] = g; });
    var dot = S("circle", { r: 8, cx: pos.Context[0], cy: pos.Context[1], style: "fill:var(--accent)" }, svg);
    var ctxBar = S("g", { transform: "translate(20,262)" }, svg);
    var k = kpis(c, 4);
    var log = H("div", { class: "log" }, "", c);
    var row = H("div", { class: "ctl" }, null, c);
    var mode = 0;
    seg(row, ["Happy path", "Tool keeps failing"], 0, function (i) { mode = i; pl.reset(); });
    var HAPPY = [
      ["Context", "System prompt + user: “I was charged twice for ₹4,999.”", 420, "u"],
      ["Model", "Thinks: find the transactions first.", 0, "m"],
      ["Tool call", "search_transactions(card=*4421, days=30)", 60, "m"],
      ["Tool result", "2 charges of ₹4,999 at the same merchant, 3 minutes apart", 180, "t"],
      ["Model", "Thinks: check what policy allows.", 0, "m"],
      ["Tool call", "get_policy(\"duplicate charge\")", 40, "m"],
      ["Tool result", "Auto-refund duplicates within 7 days; amounts over ₹2,000 need approval", 140, "t"],
      ["Model", "Over ₹2,000, so this needs a human.", 0, "m"],
      ["Human", "request_approval(₹4,999) → ops analyst approves", 90, "h"],
      ["Model", "Approved, so issue it.", 0, "m"],
      ["Tool call", "create_refund(txn=…7781, amount=4999)", 50, "m"],
      ["Tool result", "refund_id R-1042, ETA 3–5 working days", 60, "t"],
      ["Done", "Final answer to customer with refund ID. Stop: task complete.", 120, "ok"]
    ];
    var FAIL = [
      ["Context", "System prompt + user: “I was charged twice for ₹4,999.”", 420, "u"],
      ["Model", "Thinks: find the transactions first.", 0, "m"],
      ["Tool call", "search_transactions(card=*4421, days=30)", 60, "m"],
      ["Tool result", "ERROR 503 core banking timeout", 60, "x"],
      ["Model", "Error compacted into context; retry with backoff.", 0, "m"],
      ["Tool call", "search_transactions(card=*4421, days=30)", 60, "m"],
      ["Tool result", "ERROR 503 core banking timeout", 60, "x"],
      ["Model", "Same error twice. Repeated-action guard fires.", 0, "x"],
      ["Human", "Escalate to a human with a summary of what was tried.", 90, "h"],
      ["Done", "Stop: guard triggered at 3 tool calls, budget intact. Customer told a human will follow up.", 80, "ok"]
    ];
    function script() { return mode ? FAIL : HAPPY; }
    var last = "Context";
    function move(to) {
      var a = pos[last], b = pos[to], pth = ep[last + ">" + to]; 
      Object.keys(ep).forEach(function (k) { ep[k].style.stroke = k === last + ">" + to ? "var(--accent)" : "var(--line)"; });
      last = to;
      if (pth && pth.getTotalLength) { var L = pth.getTotalLength(); tween(650, function (t) { var pt = pth.getPointAtLength(L * t); dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); }, function () { dot.setAttribute("cx", b[0]); dot.setAttribute("cy", b[1]); }); }
      else tween(500, function (t) { dot.setAttribute("cx", lerp(a[0], b[0], t)); dot.setAttribute("cy", lerp(a[1], b[1], t)); });
      Object.keys(ng).forEach(function (n) { ng[n].querySelector("rect").style.fill = n === to ? "var(--accent-soft)" : "var(--paper)"; });
    }
    function render(i, reset) {
      var sc = script();
      if (reset) { log.innerHTML = ""; last = "Context"; move("Context"); ctxBar.innerHTML = ""; }
      var tokens = 0, calls = 0, segs = [], billed = 0;
      for (var j = 0; j <= i; j++) { tokens += sc[j][2] + (sc[j][0] === "Model" ? 120 : 0); if (sc[j][0] === "Model") billed += tokens; if (sc[j][0] === "Tool call") calls++; segs.push(sc[j]); }
      if (i >= 0) {
        var st = sc[i]; move(st[0]);
        H("div", { class: "l-" + st[3] }, "<b>" + st[0] + ":</b> " + st[1], log);
        log.scrollTop = log.scrollHeight;
        ctxBar.innerHTML = ""; var x = 0, cols = { u: "var(--sky)", m: "var(--lavender)", t: "var(--sage)", x: "var(--rose)", h: "var(--lemon)", ok: "var(--mint)" };
        segs.forEach(function (sg) { var w = (sg[2] + (sg[0] === "Model" ? 120 : 0)) / 4000 * 680; if (w > 0) { S("rect", { x: x, y: 0, width: w, height: 8, style: "fill:" + cols[sg[3]] }, ctxBar); x += w; } });
        S("rect", { x: 0, y: 0, width: 680, height: 8, rx: 4, style: "fill:none;stroke:var(--line)" }, ctxBar);
      }
      k[0].set(i < 0 ? 0 : i + 1, "steps (limit 15)");
      k[1].set(calls + " / 6", "tool calls / budget", calls >= 6 ? "bad" : "");
      k[2].set(fmt(tokens, 0), "tokens in context (bar below the diagram)");
      k[3].set(fmt(billed, 0), "input tokens billed so far: the whole context is resent on every model call");
    }
    var pl = player(host, c, function () { return script().length; }, render, { delay: function () { return 1500; } });
    render(-1, true);
  };

  /* ---------- 11. compounding error ---------- */
  W.compound = function (host) {
    var c = card(host, "Reliability", "Why long agent runs fail", "If each step succeeds with probability p, n steps all succeed with probability pⁿ.");
    var p = .95, n = 10, ver = false, catchR = .8;
    var svg = S("svg", { viewBox: "0 0 720 230" }, c);
    S("rect", { x: 40, y: 10, width: 670, height: 190, rx: 8, style: "fill:var(--paper)" }, svg);
    [0, .25, .5, .75, 1].forEach(function (v) { S("line", { x1: 40, x2: 710, y1: 200 - v * 190, y2: 200 - v * 190, style: "stroke:var(--line)" }, svg); S("text", { x: 34, y: 204 - v * 190, "text-anchor": "end", "font-size": 10, class: "mono", text: v * 100 + "%" }, svg); });
    [1, 10, 20, 30, 40, 50].forEach(function (s) { S("text", { x: 40 + (s - 1) / 49 * 670, y: 218, "text-anchor": "middle", "font-size": 10, class: "mono", text: s }, svg); });
    S("text", { x: 712, y: 228, "text-anchor": "end", "font-size": 10, class: "mono", style: "fill:var(--ink-faint)", text: "steps →" }, svg);
    var pa = S("path", { style: "fill:none;stroke:var(--accent);stroke-width:3" }, svg), pb = S("path", { style: "fill:none;stroke:var(--accent-2);stroke-width:3;stroke-dasharray:6 4" }, svg);
    var mk = S("circle", { r: 6, style: "fill:var(--ink)" }, svg);
    var row = H("div", { class: "ctl" }, null, c);
    slider(row, "Per-step success", .8, .999, .001, .95, function (v) { return (v * 100).toFixed(1) + "%"; }, function (v) { p = v; draw(); });
    slider(row, "Steps", 1, 50, 1, 10, function (v) { return v; }, function (v) { n = v; draw(); });
    var vb = H("button", { class: "b", type: "button" }, "Add verification + retry", row);
    vb.addEventListener("click", function () { ver = !ver; vb.classList.toggle("on", ver); draw(); });
    var k = kpis(c, 3);
    var cap = H("div", { class: "cap" }, "", c);
    function curve(pp) { var d = ""; for (var s = 1; s <= 50; s++) d += (s === 1 ? "M" : "L") + (40 + (s - 1) / 49 * 670).toFixed(1) + " " + (200 - Math.pow(pp, s) * 190).toFixed(1); return d; }
    function draw() {
      var pv = p + (1 - p) * catchR * p;
      pa.setAttribute("d", curve(p)); pb.setAttribute("d", ver ? curve(pv) : "");
      var y = Math.pow(ver ? pv : p, n);
      mk.setAttribute("cx", 40 + (n - 1) / 49 * 670); mk.setAttribute("cy", 200 - y * 190);
      k[0].set((Math.pow(p, n) * 100).toFixed(1) + "%", n + " steps, no checks", Math.pow(p, n) < .7 ? "bad" : "good");
      k[1].set(ver ? (Math.pow(pv, n) * 100).toFixed(1) + "%" : "-", "with a check that catches 80% of failures and one retry", ver ? "good" : "");
      k[2].set(Math.max(0, Math.floor(Math.log(.9) / Math.log(p))), "max steps for ≥90% end-to-end success");
      cap.innerHTML = "95% per step sounds great. Over 10 steps it's <b>" + (Math.pow(.95, 10) * 100).toFixed(0) + "%</b>, over 20 it's <b>" + (Math.pow(.95, 20) * 100).toFixed(0) + "%</b>. Fixes: fewer steps, deterministic code for anything with an exact answer, verification after risky steps, and human checkpoints.";
    }
    draw();
  };

  /* ---------- 12. MCP / A2A ---------- */
  W.mcp = function (host) {
    var c = card(host, "Protocols", "MCP and A2A, message by message", "An agent app discovers tools over MCP, calls one, then hands a task to another agent over A2A.");
    var svg = S("svg", { viewBox: "0 0 720 300" }, c);
    var hostB = S("g", null, svg);
    S("rect", { x: 10, y: 30, width: 250, height: 240, rx: 16, style: "fill:var(--paper);stroke:var(--ink-faint)" }, hostB);
    S("text", { x: 24, y: 52, "font-size": 13, "font-weight": 600, text: "Host: support agent app" }, hostB);
    S("rect", { x: 24, y: 64, width: 120, height: 34, rx: 10, style: "fill:var(--accent-soft)" }, hostB); S("text", { x: 84, y: 86, "text-anchor": "middle", "font-size": 12, text: "LLM" }, hostB);
    var catT = S("text", { x: 24, y: 120, "font-size": 10.5, class: "mono", style: "fill:var(--ink-faint)", text: "TOOL CATALOGUE (empty)" }, hostB);
    var catG = S("g", null, hostB);
    var SV = [["Core banking", ["get_balance", "search_transactions"], 70], ["Policy docs", ["search_policies"], 150], ["Ticketing", ["create_ticket"], 230]];
    var cl = SV.map(function (s, i) { var y = s[2]; S("rect", { x: 200, y: y - 14, width: 50, height: 28, rx: 8, style: "fill:var(--card);stroke:var(--line)" }, hostB); S("text", { x: 225, y: y + 4, "text-anchor": "middle", "font-size": 10, class: "mono", text: "client" }, hostB);
      var g = S("g", { transform: "translate(470," + (y - 22) + ")" }, svg); S("rect", { width: 170, height: 44, rx: 12, style: "fill:var(--card);stroke:var(--ink-faint)" }, g); S("text", { x: 12, y: 18, "font-size": 12.5, "font-weight": 600, text: "MCP server: " + s[0] }, g); S("text", { x: 12, y: 34, "font-size": 10, class: "mono", style: "fill:var(--ink-faint)", text: s[1].join(", ") }, g);
      S("line", { x1: 250, y1: y, x2: 470, y2: y, style: "stroke:var(--line);stroke-width:2" }, svg);
      return y; });
    var a2a = S("g", { transform: "translate(470,262)" }, svg); S("rect", { width: 240, height: 34, rx: 12, style: "fill:var(--lavender)" }, a2a); S("text", { x: 12, y: 22, "font-size": 12.5, text: "Another agent: fraud review (A2A)" }, a2a);
    S("path", { d: "M260 262 C 360 290, 400 290, 470 279", style: "fill:none;stroke:var(--line);stroke-width:2;stroke-dasharray:5 4" }, svg);
    var msg = S("g", { style: "opacity:0" }, svg), mr = S("rect", { x: -70, y: -12, width: 140, height: 24, rx: 12, style: "fill:var(--ink)" }, msg), mt = S("text", { x: 0, y: 4, "text-anchor": "middle", "font-size": 10.5, class: "mono", style: "fill:var(--paper)", text: "" }, msg);
    var cap = H("div", { class: "cap" }, "", c);
    var STEPS = [
      [0, 1, "initialize", "Each MCP client opens a session with its server and they agree on capabilities. One client per server."],
      [0, 1, "tools/list", "The client asks what the server offers. Tool names, descriptions and JSON schemas come back."],
      [0, -1, "3 tools", "The host merges every server's tools into one catalogue the model can see. Adding a server needs no new integration code."],
      [1, 1, "tools/call", "The model decides to call search_policies. The client sends tools/call with arguments matching the schema."],
      [1, -1, "result", "The server runs the tool and returns content. The host puts it into the model's context."],
      [3, 1, "A2A task", "For fraud review, the agent delegates to a specialist agent: it reads that agent's card, sends a task, and gets status updates and a result."],
      [3, -1, "artifact", "The other agent's result comes back. MCP connects agents to tools; A2A connects agents to agents."]
    ];
    function fly(lane, dir, label, done) {
      var y = lane === 3 ? 279 : cl[lane] || cl[0], x0 = dir > 0 ? 260 : 470, x1 = dir > 0 ? 470 : 260;
      mt.textContent = label; msg.style.opacity = 1;
      tween(900, function (t) { msg.setAttribute("transform", "translate(" + lerp(x0, x1, t) + "," + (y + (lane === 3 ? Math.sin(t * Math.PI) * 14 : 0)) + ")"); }, done);
    }
    function render(i, reset) {
      if (reset || i < 0) { catG.innerHTML = ""; catT.textContent = "TOOL CATALOGUE (empty)"; msg.style.opacity = 0; cap.innerHTML = "Press play."; return; }
      var s = STEPS[i];
      if (i === 0 || i === 1) { var n = 0; (function next() { if (n > 2) return; var ln = n++; fly(ln, 1, s[2], next); })(); }
      else fly(s[0], s[1], s[2]);
      if (i === 2) { catT.textContent = "TOOL CATALOGUE"; catG.innerHTML = ""; ["get_balance", "search_transactions", "search_policies", "create_ticket"].forEach(function (t, j) { var tx = S("text", { x: 30, y: 142 + j * 18, "font-size": 11, class: "mono", style: "opacity:0", text: "• " + t }, catG); setTimeout(function () { tx.style.transition = "opacity .4s"; tx.style.opacity = 1; }, 150 * j); }); }
      cap.innerHTML = "<b>" + (i + 1) + ".</b> " + s[3];
    }
    player(host, c, function () { return STEPS.length; }, render, { delay: function () { return 2600; } });
    render(-1, true);
  };

  /* ---------- 13. LoRA ---------- */
  W.lora = function (host) {
    var c = card(host, "Fine-tuning", "LoRA: train two thin matrices, freeze the rest", "W stays frozen. Only A and B learn. Real parameter counts for Llama 3.1 8B.");
    var r = 8, all = true;
    var svg = S("svg", { viewBox: "0 0 720 240" }, c), g = S("g", null, svg);
    var row = H("div", { class: "ctl" }, null, c);
    slider(row, "Rank r", 1, 64, 1, 8, function (v) { return v; }, function (v) { r = v; draw(); });
    seg(row, ["Attention only", "All linear layers"], 1, function (i) { all = !!i; draw(); });
    var tb = H("button", { class: "b", type: "button" }, "▶ Animate training", row);
    var k = kpis(c, 4);
    var cap = H("div", { class: "cap" }, "", c);
    var N = 16, cs = 10;
    function grid(x, y, cols, rows, fill, cls) { var gg = S("g", { class: cls || "" }, g); for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) S("rect", { x: x + i * cs, y: y + j * cs, width: cs - 1.5, height: cs - 1.5, rx: 1.5, style: "fill:" + fill }, gg); return gg; }
    function draw() {
      g.innerHTML = "";
      var vr = Math.min(r, 8);
      grid(10, 30, N, N, "var(--line)");
      S("text", { x: 10 + N * cs / 2, y: 22, "text-anchor": "middle", "font-size": 13, text: "W  (frozen) 🔒" }, g);
      S("text", { x: 10 + N * cs + 22, y: 30 + N * cs / 2 + 6, "text-anchor": "middle", "font-size": 22, text: "+" }, g);
      var bx = 10 + N * cs + 44;
      grid(bx, 30, vr, N, "var(--accent)", "train");
      S("text", { x: bx + vr * cs / 2, y: 22, "text-anchor": "middle", "font-size": 13, text: "B" }, g);
      S("text", { x: bx + vr * cs + 12, y: 30 + N * cs / 2 + 5, "text-anchor": "middle", "font-size": 14, text: "×" }, g);
      var ax = bx + vr * cs + 26;
      grid(ax, 30, N, vr, "var(--accent-2)", "train");
      S("text", { x: ax + N * cs / 2, y: 22, "text-anchor": "middle", "font-size": 13, text: "A" }, g);
      S("text", { x: ax + N * cs + 22, y: 30 + N * cs / 2 + 6, "text-anchor": "middle", "font-size": 22, text: "=" }, g);
      var wx = ax + N * cs + 44;
      var wp = grid(wx, 30, N, N, "var(--line)", "merged");
      S("text", { x: wx + N * cs / 2, y: 22, "text-anchor": "middle", "font-size": 13, text: "W′ = W + (α/r)·BA" }, g);
      if (r > 8) S("text", { x: bx, y: 30 + N * cs + 18, "font-size": 10, class: "mono", style: "fill:var(--ink-faint)", text: "(r drawn capped at 8)" }, g);
      var att = 4096 + 4096 + 4096 + 1024 + 4096 + 1024 + 4096 + 4096, mlp = (4096 + 14336) * 3, per = (att + (all ? mlp : 0)) * r, tot = per * 32;
      k[0].set(fmt(tot / 1e6, 1) + "M", "trainable parameters");
      k[1].set((tot / 8.03e9 * 100).toFixed(2) + "%", "of the 8.03B base model", "good");
      k[2].set(fmt(tot * 2 / 1e6, 0) + " MB", "adapter file at 16-bit");
      k[3].set("6 vs 130 GB", "approx. memory: QLoRA vs full fine-tune with Adam");
      cap.innerHTML = "Each targeted matrix W (d_in × d_out) gets B (d_out × r) and A (r × d_in): <b>r × (d_in + d_out)</b> new parameters instead of d_in × d_out. At r = " + r + (all ? " on all 7 linear layers" : " on q, k, v, o") + " across 32 layers that's " + fmt(tot / 1e6, 1) + "M. The adapter only works on this exact base model.";
    }
    tb.addEventListener("click", function () {
      var tr = g.querySelectorAll(".train rect"), t0 = performance.now();
      (function step(t) { var e = (t - t0) / 1800; tr.forEach(function (rc, i) { rc.style.opacity = .45 + .55 * Math.abs(Math.sin(e * 6 + i * .37)); }); if (e < 1) requestAnimationFrame(step); else { tr.forEach(function (rc) { rc.style.opacity = 1; }); var m = g.querySelectorAll(".merged rect"); m.forEach(function (rc, i) { setTimeout(function () { rc.style.transition = "fill .4s"; rc.style.fill = (i * 7 % 5) ? "var(--line)" : "var(--accent-soft)"; }, i * 2); }); } })(t0);
    });
    draw();
  };

  /* ---------- 14. eval confidence ---------- */
  W.evalci = function (host) {
    var c = card(host, "Evals", "Is model B actually better than model A?", "Pass rates are estimates. The bands are 95% Wilson confidence intervals. Simulate to feel the noise.");
    var pa = .78, pb = .82, n = 100, r = rng(3);
    var svg = S("svg", { viewBox: "0 0 720 150" }, c);
    S("rect", { x: 20, y: 10, width: 680, height: 110, rx: 10, style: "fill:var(--paper)" }, svg);
    for (var v = 50; v <= 100; v += 10) { var x = 20 + (v - 50) / 50 * 680; S("line", { x1: x, x2: x, y1: 10, y2: 120, style: "stroke:var(--line)" }, svg); S("text", { x: x, y: 138, "text-anchor": "middle", "font-size": 10, class: "mono", text: v + "%" }, svg); }
    var bA = S("rect", { y: 30, height: 26, rx: 13, style: "fill:var(--accent-soft);stroke:var(--accent)" }, svg), bB = S("rect", { y: 72, height: 26, rx: 13, style: "fill:var(--accent-2);stroke:var(--ink-faint)" }, svg);
    var dA = S("circle", { cy: 43, r: 6, style: "fill:var(--accent)" }, svg), dB = S("circle", { cy: 85, r: 6, style: "fill:var(--ink)" }, svg);
    var tA = S("text", { x: 26, y: 47, "font-size": 12, text: "A" }, svg), tB = S("text", { x: 26, y: 89, "font-size": 12, text: "B" }, svg);
    var row = H("div", { class: "ctl" }, null, c);
    slider(row, "Model A", .5, .99, .01, .78, function (v) { return Math.round(v * 100) + "%"; }, function (v) { pa = v; draw(pa, pb); });
    slider(row, "Model B", .5, .99, .01, .82, function (v) { return Math.round(v * 100) + "%"; }, function (v) { pb = v; draw(pa, pb); });
    slider(row, "Eval cases", 20, 2000, 10, 100, function (v) { return v; }, function (v) { n = v; draw(pa, pb); });
    var row2 = H("div", { class: "ctl" }, null, c), sim = H("button", { class: "b", type: "button" }, "Simulate a real run", row2);
    var k = kpis(c, 3);
    var cap = H("div", { class: "cap" }, "", c);
    function wil(p, n) { var z = 1.96, d = 1 + z * z / n, c0 = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [c0 - h, c0 + h]; }
    function X(p) { return 20 + clamp((p - .5) / .5, 0, 1) * 680; }
    function draw(oa, ob, simulated) {
      var a = wil(oa, n), b = wil(ob, n);
      bA.setAttribute("x", X(a[0])); bA.setAttribute("width", Math.max(4, X(a[1]) - X(a[0])));
      bB.setAttribute("x", X(b[0])); bB.setAttribute("width", Math.max(4, X(b[1]) - X(b[0])));
      dA.setAttribute("cx", X(oa)); dB.setAttribute("cx", X(ob));
      var pp = (oa + ob) / 2, se = Math.sqrt(pp * (1 - pp) * 2 / n), z = Math.abs(ob - oa) / se, sig = z > 1.96;
      var d = Math.abs(pb - pa) || .01, need = Math.ceil(Math.pow(1.96 + .84, 2) * (pa * (1 - pa) + pb * (1 - pb)) / (d * d));
      k[0].set("±" + ((a[1] - a[0]) / 2 * 100).toFixed(1) + " pts", "uncertainty on A at n = " + n);
      k[1].set(sig ? "Yes" : "Not yet", "difference distinguishable at 95%?", sig ? "good" : "bad");
      k[2].set(fmt(need, 0), "cases needed to detect a " + (d * 100).toFixed(0) + "-pt gap 80% of the time");
      cap.innerHTML = (simulated ? "<b>Simulated run</b>: observed A = " + (oa * 100).toFixed(1) + "%, B = " + (ob * 100).toFixed(1) + "%. Run it again and the numbers move. " : "") + (sig ? "With this many cases the gap is real at 95% confidence." : "The bands overlap heavily: on this eval set you can't tell A and B apart. Either collect more cases or stop arguing about the difference.");
    }
    sim.addEventListener("click", function () { var sa = 0, sb = 0; for (var i = 0; i < n; i++) { if (r() < pa) sa++; if (r() < pb) sb++; } draw(sa / n, sb / n, true); });
    draw(pa, pb);
  };

  /* ---------- 15. break-even ---------- */
  W.breakeven = function (host) {
    var c = card(host, "Decision", "Open weights or API: the cost curve", "Monthly cost against daily volume. Every number is yours to change.");
    var st = { vol: 20000, tin: 1500, tout: 300, pin: 3, pout: 15, gpu: 2.5, thr: 2500, util: .6, ops: 4000, minG: 2 };
    var svg = S("svg", { viewBox: "0 0 720 260" }, c);
    var chart = S("g", null, svg);
    var r1 = H("div", { class: "ctl" }, null, c), r2 = H("div", { class: "ctl" }, null, c), r3 = H("div", { class: "ctl" }, null, c);
    slider(r1, "Requests/day", 2, 7, .05, Math.log10(20000), function (v) { return fmt(Math.pow(10, v), 0); }, function (v) { st.vol = Math.pow(10, v); draw(); });
    slider(r1, "Input tok", 100, 8000, 100, 1500, function (v) { return fmt(v, 0); }, function (v) { st.tin = v; draw(); });
    slider(r1, "Output tok", 50, 2000, 50, 300, function (v) { return fmt(v, 0); }, function (v) { st.tout = v; draw(); });
    var pr = H("select", null, '<option value="3,15">API: frontier ($3 / $15 per M)</option><option value="0.8,4">API: mid tier ($0.80 / $4)</option><option value="0.15,0.6">API: small hosted open model ($0.15 / $0.60)</option>', r2);
    pr.addEventListener("change", function () { var p = pr.value.split(","); st.pin = +p[0]; st.pout = +p[1]; draw(); });
    slider(r2, "GPU $/hr", .5, 8, .1, 2.5, function (v) { return "$" + v.toFixed(1); }, function (v) { st.gpu = v; draw(); });
    slider(r2, "Out tok/s per GPU", 300, 20000, 100, 2500, function (v) { return fmt(v, 0); }, function (v) { st.thr = v; draw(); });
    slider(r3, "Target utilisation", .2, .9, .05, .6, function (v) { return Math.round(v * 100) + "%"; }, function (v) { st.util = v; draw(); });
    slider(r3, "Ops $/month", 0, 30000, 500, 4000, function (v) { return money(v); }, function (v) { st.ops = v; draw(); });
    slider(r3, "Min GPUs", 1, 4, 1, 2, function (v) { return v; }, function (v) { st.minG = v; draw(); });
    var k = kpis(c, 4);
    var cap = H("div", { class: "cap" }, "", c);
    H("div", { class: "note" }, "Prices are placeholders; check current ones. Self-hosting is sized on output-token throughput at your target utilisation, with a minimum GPU count for redundancy; prefill cost, egress and re-tuning are left out, so treat the self-host line as optimistic. API side ignores caching and batch discounts, which favour the API.", c);
    function api(v) { return v * 30 * (st.tin * st.pin + st.tout * st.pout) / 1e6; }
    function gpus(v) { return Math.max(st.minG, Math.ceil(v * st.tout / (86400 * st.thr * st.util))); }
    function self(v) { return gpus(v) * st.gpu * 730 + st.ops; }
    var X = function (v) { return 60 + (Math.log10(v) - 2) / 5 * 640; }, ymin = 1, ymax = 1e8, Y = function (c0) { return 230 - (Math.log10(clamp(c0, ymin, ymax)) - 0) / 8 * 210; };
    function path(f) { var d = ""; for (var e = 2; e <= 7.0001; e += .02) { var v = Math.pow(10, e); d += (d ? "L" : "M") + X(v).toFixed(1) + " " + Y(f(v)).toFixed(1); } return d; }
    var first = true;
    function draw() {
      chart.innerHTML = "";
      S("rect", { x: 60, y: 10, width: 640, height: 220, rx: 8, style: "fill:var(--paper)" }, chart);
      [1e2, 1e3, 1e4, 1e5, 1e6, 1e7].forEach(function (v) { S("line", { x1: X(v), x2: X(v), y1: 10, y2: 230, style: "stroke:var(--line)" }, chart); S("text", { x: X(v), y: 246, "text-anchor": "middle", "font-size": 10, class: "mono", text: v >= 1e6 ? v / 1e6 + "M" : v >= 1e3 ? v / 1e3 + "k" : v }, chart); });
      [1e1, 1e3, 1e5, 1e7].forEach(function (cc) { S("text", { x: 54, y: Y(cc) + 4, "text-anchor": "end", "font-size": 10, class: "mono", text: money(cc) }, chart); S("line", { x1: 60, x2: 700, y1: Y(cc), y2: Y(cc), style: "stroke:var(--line)" }, chart); });
      var pA = S("path", { d: path(api), style: "fill:none;stroke:var(--accent);stroke-width:3" }, chart);
      var pS = S("path", { d: path(self), style: "fill:none;stroke:var(--ink);stroke-width:3;stroke-dasharray:7 4" }, chart);
      if (first && !reduced) { [pA, pS].forEach(function (p) { var L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; p.getBoundingClientRect(); p.style.transition = "stroke-dashoffset 1.4s ease"; p.style.strokeDashoffset = 0; }); setTimeout(function () { pS.style.strokeDasharray = "7 4"; pS.style.transition = ""; }, 1500); first = false; }
      S("text", { x: 700, y: Y(api(1e7)) - 8, "text-anchor": "end", "font-size": 12, style: "fill:var(--accent)", text: "API" }, chart);
      S("text", { x: 66, y: Y(self(100)) - 8, "font-size": 12, text: "self-hosted open weights" }, chart);
      var be = null; for (var e = 2; e <= 7; e += .005) { var v = Math.pow(10, e); if (api(v) >= self(v)) { be = v; break; } }
      if (be) { S("line", { x1: X(be), x2: X(be), y1: 10, y2: 230, style: "stroke:var(--accent);stroke-dasharray:3 3" }, chart); S("text", { x: X(be) + 5, y: 24, "font-size": 11, class: "mono", style: "fill:var(--accent)", text: "break-even ≈ " + fmt(be, 0) + "/day" }, chart); }
      S("circle", { cx: X(st.vol), cy: Y(api(st.vol)), r: 6, style: "fill:var(--accent)" }, chart);
      S("circle", { cx: X(st.vol), cy: Y(self(st.vol)), r: 6, style: "fill:var(--ink)" }, chart);
      var a = api(st.vol), s = self(st.vol);
      k[0].set(money(a), "API per month", a <= s ? "good" : "bad");
      k[1].set(money(s), "self-host per month (" + gpus(st.vol) + " GPUs)", s < a ? "good" : "bad");
      k[2].set(be ? fmt(be, 0) : "none in range", "requests/day where self-hosting gets cheaper");
      k[3].set("$" + (a / (st.vol * 30) * 1000).toFixed(2) + " / $" + (s / (st.vol * 30) * 1000).toFixed(2), "cost per 1,000 requests: API / self-host");
      cap.innerHTML = (a <= s ? "At " + fmt(st.vol, 0) + " requests a day the <b>API is cheaper</b>" : "At " + fmt(st.vol, 0) + " requests a day <b>self-hosting is cheaper</b>") + ". Cost is only one row of the decision: quality on your eval suite, data residency, latency and operational capacity often decide it before price does.";
    }
    draw();
  };

  /* ---------- mount ---------- */
  function mount() {
    [].forEach.call(document.querySelectorAll(".viz[data-viz]"), function (el) {
      if (el.shadowRoot) return;
      var f = W[el.getAttribute("data-viz")];
      if (f) { try { f(el); } catch (e) { console.error("viz " + el.getAttribute("data-viz"), e); } }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
  window.VIZ = W;
})();
