// Interactive training curves for the robot page.
// Reads the JSON in <script id="curve-data">, draws each <div data-curve="stage1|stage2">.
// Hover / tap / arrow keys: a crosshair and a readout of every visible line at that point.
// Legend buttons: show or hide a line. Colors come from the page's CSS variables.
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var dataEl = document.getElementById("curve-data");
  if (!dataEl) return;
  var DATA = JSON.parse(dataEl.textContent);
  var YMIN = -100, YMAX = 1000;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, s, anchor, cls) {
    var t = el("text", { x: x, y: y, "text-anchor": anchor || "start", "class": cls || "ax" }, parent);
    t.textContent = s;
    return t;
  }
  function fmtSteps(s) { return s >= 1e6 ? (s / 1e6).toFixed(2) + "M" : Math.round(s / 1e3) + "k"; }

  // panels: [{title, x0, x1 (data range), pd: [{from, to, value, kept, label}], series: [...]}]
  function draw(host, panels, opts) {
    var W = 640, H = opts.H, L = 54, R = 12, T = opts.T, B = 38, gap = 26;
    var hidden = {};
    var pw = (W - L - R - gap * (panels.length - 1)) / panels.length;
    var svg = el("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": opts.aria, tabindex: "0",
                          style: "width:100%;height:auto;display:block;touch-action:pan-y" });
    host.appendChild(svg);
    var tip = document.createElement("div");
    tip.className = "curve-tip";
    tip.hidden = true;
    host.appendChild(tip);
    var Y = function (v) { return T + (H - T - B) * (YMAX - v) / (YMAX - YMIN); };

    // legend (buttons toggle lines)
    var legend = document.createElement("div");
    legend.className = "curve-legend";
    host.insertBefore(legend, svg);
    var names = [];
    panels.forEach(function (p) { p.series.forEach(function (s) { if (names.indexOf(s.name) < 0) names.push(s.name); }); });
    var clsOf = {};
    panels.forEach(function (p) { p.series.forEach(function (s) { clsOf[s.name] = s.cls; }); });
    names.concat([opts.pdName]).forEach(function (n) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-pressed", "true");
      var sw = document.createElement("i");
      sw.className = "sw " + (n === opts.pdName ? "pd" : clsOf[n]);
      b.appendChild(sw);
      b.appendChild(document.createTextNode(n));
      b.addEventListener("click", function () {
        hidden[n] = !hidden[n];
        b.setAttribute("aria-pressed", hidden[n] ? "false" : "true");
        render();
      });
      legend.appendChild(b);
    });

    var layer = el("g", {}, svg), cursor = el("g", {}, svg);
    var geo = [];
    function render() {
      layer.innerHTML = "";
      geo = [];
      text(layer, 14, (T + H - B) / 2, "return per episode (max ≈ 1000)", "middle", "ax").setAttribute(
        "transform", "rotate(-90 14 " + (T + H - B) / 2 + ")");
      panels.forEach(function (p, i) {
        var x0 = L + i * (pw + gap);
        var X = function (s) { return x0 + pw * (s - p.x0) / (p.x1 - p.x0); };
        geo.push({ p: p, x0: x0, X: X });
        [0, 500, 1000].forEach(function (v) {
          el("line", { x1: x0, x2: x0 + pw, y1: Y(v), y2: Y(v), "class": "grid" }, layer);
          if (i === 0) text(layer, L - 6, Y(v) + 4, String(v), "end");
        });
        if (p.title) text(layer, x0 + pw / 2, T - 8, p.title, "middle");
        (p.bands || []).forEach(function (b, k) {
          if (k > 0) el("line", { x1: X(b.from), x2: X(b.from), y1: T, y2: H - B, "class": "grid" }, layer);
          text(layer, (X(b.from) + X(b.to)) / 2, Y(-60), b.label, "middle");
        });
        if (!hidden[opts.pdName]) p.pd.forEach(function (d) {
          el("line", { x1: X(d.from), x2: X(d.to), y1: Y(d.value), y2: Y(d.value), "class": "pd" }, layer);
        });
        for (var m = 0; m <= p.x1 / 1e6 + 1e-9; m++)
          text(layer, X(m * 1e6), H - B + 16, m + "M", "middle");
        p.series.forEach(function (s) {
          if (hidden[s.name]) return;
          el("polyline", { points: s.pts.map(function (q) { return X(q[0]).toFixed(1) + "," + Y(q[1]).toFixed(1); }).join(" "),
                           "class": s.cls }, layer);
        });
      });
      text(layer, (L + W - R) / 2, H - 4, opts.xLabel, "middle");
    }
    render();

    function show(px) {
      cursor.innerHTML = "";
      var g = null;
      geo.forEach(function (q) { if (px >= q.x0 - gap / 2 && px <= q.x0 + pw + gap / 2) g = q; });
      if (!g) { tip.hidden = true; return; }
      var p = g.p;
      var s = p.x0 + (Math.min(Math.max(px, g.x0), g.x0 + pw) - g.x0) / pw * (p.x1 - p.x0);
      el("line", { x1: g.X(s), x2: g.X(s), y1: T, y2: H - B, "class": "cursor" }, cursor);
      var lines = ["<b>" + (p.title ? p.title + " · " : "") + fmtSteps(s) + " steps</b>"];
      p.series.forEach(function (ser) {
        if (hidden[ser.name]) return;
        var best = null;
        ser.pts.forEach(function (q) { if (!best || Math.abs(q[0] - s) < Math.abs(best[0] - s)) best = q; });
        if (!best || Math.abs(best[0] - s) > (p.x1 - p.x0) * 0.06) return;
        el("circle", { cx: g.X(best[0]), cy: Y(best[1]), r: 4, "class": "dot " + ser.cls }, cursor);
        lines.push('<span class="sw ' + ser.cls + '"></span>' + ser.name + ": <b>" + best[1].toFixed(0) +
                   "</b> · kept " + best[2] + "/10 · " + best[3].toFixed(2) + " cm");
      });
      if (!hidden[opts.pdName]) p.pd.forEach(function (d) {
        if (s >= d.from && s <= d.to) lines.push('<span class="sw pd"></span>' + opts.pdName + ": <b>" + d.value.toFixed(0) +
                                                 "</b> · kept " + d.kept + "/10");
      });
      tip.innerHTML = lines.join("<br>");
      tip.hidden = false;
      var r = svg.getBoundingClientRect(), hr = host.getBoundingClientRect();
      var xPix = (g.X(s) / W) * r.width + (r.left - hr.left);
      var left = xPix + 14;
      if (left + tip.offsetWidth > hr.width) left = Math.max(0, xPix - 14 - tip.offsetWidth);
      tip.style.left = left + "px";
      tip.style.top = (r.top - hr.top + 8) + "px";
    }
    var lastPx = null;
    function fromEvent(e) {
      var r = svg.getBoundingClientRect();
      lastPx = (e.clientX - r.left) / r.width * W;
      show(lastPx);
    }
    svg.addEventListener("pointermove", fromEvent);
    svg.addEventListener("pointerdown", fromEvent);
    svg.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { cursor.innerHTML = ""; tip.hidden = true; } });
    svg.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      if (lastPx === null) lastPx = L;
      lastPx = Math.min(W - R, Math.max(L, lastPx + (e.key === "ArrowRight" ? 1 : -1) * pw / 40));
      show(lastPx);
    });
    svg.addEventListener("blur", function () { cursor.innerHTML = ""; tip.hidden = true; });
  }

  document.querySelectorAll("[data-curve]").forEach(function (host) {
    host.innerHTML = "";
    if (host.dataset.curve === "stage1") {
      var d = DATA.stage1;
      var end = d.levels[d.levels.length - 1].end;
      draw(host, [{
        x0: 0, x1: Math.ceil(end / 1e6) * 1e6,
        bands: d.levels.map(function (l) { return { from: l.start, to: l.end, label: "level " + l.level }; }),
        pd: d.levels.map(function (l) { return { from: l.start, to: l.end, value: l.pd, kept: l.pd_kept }; }),
        series: d.series
      }], { H: 250, T: 16, aria: "Stage 1 training curve: PPO return per episode against training steps, with the PD controller per level",
            xLabel: "training steps (10 ms each)", pdName: "PD (hand-written)" });
    } else {
      var ps = DATA.stage2.panels.map(function (p) {
        var x1 = 0;
        p.series.forEach(function (s) { s.pts.forEach(function (q) { x1 = Math.max(x1, q[0]); }); });
        x1 = Math.ceil(x1 / 1e6) * 1e6;
        return { title: p.title, x0: 0, x1: x1, pd: [{ from: 0, to: x1, value: p.pd, kept: p.pd_kept }], series: p.series };
      });
      draw(host, ps, { H: 260, T: 30, aria: "Stage 2 training curves on level 3 and level 4: residual RL and two from-scratch methods, with the hand-written controller",
                       xLabel: "simulation steps on that level (10 ms each)", pdName: "hand-written controller" });
    }
  });
})();
