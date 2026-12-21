/* Sudha Jayanand — site behaviour. Vanilla JS, no libraries. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RM = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // run non-essential work after first paint so the page appears immediately
  var later = function (fn) {
    var go = function () { (window.requestIdleCallback || setTimeout)(fn, { timeout: 1500 }); };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go, { once: true });
  };

  /* ---------- 1. pixel name (5x7 bitmap font) + decode ---------- */
  var FONT = {
    A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E",
    E: "1F10101E10101F", F: "1F10101E101010", G: "0E11101711110F", H: "1111111F111111",
    I: "0E04040404040E", J: "0702020202120C", K: "11121418141211", L: "1010101010101F",
    M: "111B1515111111", N: "11111915131111", O: "0E11111111110E", P: "1E11111E101010",
    Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404",
    U: "1111111111110E", V: "11111111110A04", W: "1111111515150A", X: "11110A040A1111",
    Y: "1111110A040404", Z: "1F01020408101F", "0": "0E11131519110E", "1": "040C040404040E",
    "7": "1F010204080808", "#": "0A0A1F0A1F0A0A", "?": "0E110102040004", "/": "01010204081010"
  };
  var POOL = Object.keys(FONT);
  var LINES = ["SUDHA", "JAYANAND"];

  function glyphPath(ch, ox, oy) {
    var hex = FONT[ch], d = "";
    for (var row = 0; row < 7; row++) {
      var bits = parseInt(hex.substr(row * 2, 2), 16), run = -1;
      for (var col = 0; col <= 5; col++) {
        var on = col < 5 && (bits >> (4 - col)) & 1;
        if (on && run < 0) run = col;
        if (!on && run >= 0) { d += "M" + (ox + run) + " " + (oy + row) + "h" + (col - run) + "v1h-" + (col - run) + "z"; run = -1; }
      }
    }
    return d;
  }
  function namePath(pick) {
    var d = "", k = 0;
    LINES.forEach(function (line, li) {
      for (var i = 0; i < line.length; i++, k++) d += glyphPath(pick(line[i], k), i * 6, li * 9);
    });
    return d;
  }
  var pix = $(".pixname path");
  if (pix) {
    var total = LINES.join("").length, settle = [], start = performance.now(), last = 0;
    for (var s = 0; s < total; s++) settle[s] = 250 + s * 75 + Math.random() * 160;
    var finalD = namePath(function (c) { return c; });
    pix.setAttribute("d", finalD);
    // safety net: if frames are throttled (background tab), still land on the real name
    if (!RM) setTimeout(function () { start = -1e9; pix.setAttribute("d", finalD); }, settle[total - 1] + 600);
    if (!RM) (function frame(now) {
      var t = now - start;
      if (now - last > 45) {
        last = now;
        pix.setAttribute("d", namePath(function (c, k) {
          return t >= settle[k] ? c : POOL[(Math.random() * POOL.length) | 0];
        }));
      }
      if (t < settle[total - 1] + 50) requestAnimationFrame(frame); else pix.setAttribute("d", finalD);
    })(start);
  }

  /* ---------- 2. tagline cycler ---------- */
  var tagEl = $(".tagline-text");
  if (tagEl) {
    var TAGS = ["cognitive scientist", "AI safety researcher", "verification frameworks", "behavioural science"];
    var ti = 0;
    tagEl.textContent = TAGS[0];
    if (RM) setInterval(function () { ti = (ti + 1) % TAGS.length; tagEl.textContent = TAGS[ti]; }, 3000);
    else {
      var txt = TAGS[0], deleting = false;
      tagEl.textContent = txt;
      (function tick() {
        var target = TAGS[ti];
        if (!deleting && txt === target) { deleting = true; return setTimeout(tick, 1800); }
        if (deleting && txt === "") { deleting = false; ti = (ti + 1) % TAGS.length; return setTimeout(tick, 250); }
        txt = deleting ? txt.slice(0, -1) : target.slice(0, txt.length + 1);
        tagEl.textContent = txt;
        setTimeout(tick, deleting ? 28 : 60);
      })();
    }
  }

  /* ---------- 3. portrait: 1-bit Floyd–Steinberg dither in cobalt on paper ---------- */
  var fig = $(".photo");
  if (fig) {
    var img = $("img", fig), cv = $(".photo-dither", fig);
    var W = 120, H = 150;
    cv.width = W; cv.height = H;
    var ctx = cv.getContext("2d");
    var ditherCanvas = function () {
      var data = ctx.getImageData(0, 0, W, H), px = data.data, lum = new Float32Array(W * H), i, x, y;
      for (i = 0; i < W * H; i++) {
        var l = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
        lum[i] = Math.min(1, Math.max(0, (l - 0.5) * 1.25 + 0.55));           // a little contrast
      }
      for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
        i = y * W + x;
        var nv = lum[i] < 0.5 ? 0 : 1, err = lum[i] - nv;
        lum[i] = nv;
        if (x + 1 < W) lum[i + 1] += err * 7 / 16;
        if (y + 1 < H) {
          if (x > 0) lum[i + W - 1] += err * 3 / 16;
          lum[i + W] += err * 5 / 16;
          if (x + 1 < W) lum[i + W + 1] += err / 16;
        }
      }
      for (i = 0; i < W * H; i++) {           // paper #f2efe6 / cobalt #1b3a8c
        var on = lum[i] > 0.5;
        px[i * 4] = on ? 242 : 27; px[i * 4 + 1] = on ? 239 : 58; px[i * 4 + 2] = on ? 230 : 140; px[i * 4 + 3] = 255;
      }
      ctx.putImageData(data, 0, 0);
      fig.classList.add("ready");
    };
    var fromPhoto = function () {
      fig.classList.add("has-img");
      var r = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      var w = img.naturalWidth * r, h = img.naturalHeight * r;
      ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      try { ditherCanvas(); } catch (e) { /* canvas blocked (e.g. opened as a local file): show the plain photo */ }
    };
    var placeholder = function () {        // no photo yet: dither a lit "SJ" bust instead
      fig.classList.add("nophoto");
      var g = ctx.createRadialGradient(W * 0.5, H * 0.38, 4, W * 0.5, H * 0.45, W * 0.9);
      g.addColorStop(0, "#fff"); g.addColorStop(1, "#555");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#222";
      ctx.beginPath(); ctx.ellipse(W / 2, H * 0.42, 26, 32, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(W / 2, H * 1.02, 52, 40, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "#eee"; ctx.font = "bold 22px Georgia, serif"; ctx.textAlign = "center";
      ctx.fillText("SJ", W / 2, H * 0.47);
      ditherCanvas();
    };
    later(function () {
      if (img.complete) { if (img.naturalWidth) fromPhoto(); else placeholder(); }
      else { img.addEventListener("load", fromPhoto); img.addEventListener("error", placeholder); }
    });
  }

  /* ---------- 4. constellation behind About ---------- */
  var panel = $(".bio-panel"), cc = $(".constellation");
  if (panel && cc && cc.getContext) {
    var c2 = cc.getContext("2d"), nodes = [], mouse = null, running = false, raf = 0, cw = 0, ch = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), LINK = 110;
    var size = function (w, h) {
      if (w === cw && h === ch) return;
      cw = w; ch = h;
      cc.width = cw * dpr; cc.height = ch * dpr; c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.max(16, Math.min(60, Math.round(cw * ch / 14000)));
      nodes = [];
      for (var i = 0; i < n; i++) nodes.push({ x: Math.random() * cw, y: Math.random() * ch, vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3 });
      if (!running) draw();
    };
    var draw = function () {
      c2.clearRect(0, 0, cw, ch);
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK) {
            c2.strokeStyle = "rgba(191,239,255," + (0.32 * (1 - d / LINK)).toFixed(3) + ")";
            c2.lineWidth = 1; c2.beginPath(); c2.moveTo(a.x, a.y); c2.lineTo(b.x, b.y); c2.stroke();
          }
        }
        var near = mouse && Math.hypot(a.x - mouse.x, a.y - mouse.y) < 140;
        if (near) {
          c2.strokeStyle = "rgba(191,239,255,0.45)"; c2.beginPath(); c2.moveTo(a.x, a.y); c2.lineTo(mouse.x, mouse.y); c2.stroke();
        }
        c2.fillStyle = near ? "rgba(191,239,255,1)" : "rgba(191,239,255,0.6)";
        c2.fillRect(a.x - (near ? 2 : 1.2), a.y - (near ? 2 : 1.2), near ? 4 : 2.4, near ? 4 : 2.4);
      }
    };
    var flip = false;
    var step = function () {
      flip = !flip;                       // ~30 fps is plenty for a slow drift
      if (flip) { if (running) raf = requestAnimationFrame(step); return; }
      for (var i = 0; i < nodes.length; i++) {
        var p = nodes[i];
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > cw) p.vx *= -1;
        if (p.y < 0 || p.y > ch) p.vy *= -1;
      }
      draw();
      if (running) raf = requestAnimationFrame(step);
    };
    var setRunning = function (on) {
      if (RM) return;
      if (on && !running) { running = true; raf = requestAnimationFrame(step); }
      if (!on) { running = false; cancelAnimationFrame(raf); }
    };
    // ResizeObserver reports the size after layout, so nothing is measured synchronously
    later(function () {
    if ("ResizeObserver" in window) new ResizeObserver(function () { size(panel.clientWidth, panel.clientHeight); }).observe(panel);
    else size(panel.clientWidth, panel.clientHeight);
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { setRunning(e[0].isIntersecting && !document.hidden); }).observe(panel);
    else setRunning(true);
    });
    var onScreen = false;
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { onScreen = e[0].isIntersecting; }).observe(panel);
    document.addEventListener("visibilitychange", function () { setRunning(!document.hidden && onScreen); });
    panel.addEventListener("pointermove", function (e) {
      var r = panel.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (RM) draw();
    });
    panel.addEventListener("pointerleave", function () { mouse = null; if (RM) draw(); });
  }

  /* ---------- 5. experience: retro windows ---------- */
  var desk = $(".desktop");
  if (desk) {
    var wins = $$(".win", desk), taskbar = $(".taskbar", desk), restore = $(".restore", desk), zTop = 1;
    var canDrag = function () { return !RM && window.matchMedia("(min-width: 768px) and (pointer: fine)").matches; };
    var updateTaskbar = function () {
      var closed = wins.filter(function (w) { return w.hidden; }).length;
      taskbar.hidden = closed === 0;
      taskbar.firstChild.textContent = "closed windows: " + closed;
    };
    var btn = function (label, text, cls) {
      var b = document.createElement("button");
      b.type = "button"; b.className = cls; b.setAttribute("aria-label", label); b.innerHTML = '<span aria-hidden="true">' + text + "</span>";
      return b;
    };
    wins.forEach(function (w, n) {
      var bar = $(".win-bar", w), body = $(".win-body", w), title = $(".win-title", w).textContent.trim();
      var pos = { x: 0, y: 0 };
      body.id = "win-body-" + n;
      var ctrls = document.createElement("div"); ctrls.className = "win-ctrls";
      var mv = btn("Move window: " + title + " (use arrow keys)", "⠿", "win-move");
      var mn = btn("Minimise " + title, "_", "win-min");
      var cl = btn("Close " + title, "×", "win-close");
      mn.setAttribute("aria-expanded", "true"); mn.setAttribute("aria-controls", body.id);
      ctrls.appendChild(mv); ctrls.appendChild(mn); ctrls.appendChild(cl); bar.appendChild(ctrls);
      mn.addEventListener("click", function () {
        var min = w.classList.toggle("min"); mn.setAttribute("aria-expanded", String(!min));
      });
      cl.addEventListener("click", function () { w.hidden = true; updateTaskbar(); restore.focus(); });

      var apply = function () { w.style.transform = pos.x || pos.y ? "translate(" + pos.x + "px," + pos.y + "px)" : ""; };
      var clampMove = function (dx, dy, wr, dr) {
        return {
          x: Math.min(Math.max(dx, dr.left - wr.left + pos.x), dr.right - wr.right + pos.x),
          y: Math.min(Math.max(dy, dr.top - wr.top + pos.y), dr.bottom - wr.bottom + pos.y)
        };
      };
      mv.addEventListener("keydown", function (e) {
        var k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
        if (!k || !canDrag()) return;
        e.preventDefault();
        var p = clampMove(pos.x + k[0], pos.y + k[1], w.getBoundingClientRect(), desk.getBoundingClientRect());
        pos = p; w.style.zIndex = ++zTop; apply();
      });
      bar.addEventListener("pointerdown", function (e) {
        if (!canDrag() || e.button !== 0 || e.target.closest("button")) return;
        var sx = e.clientX, sy = e.clientY, ox = pos.x, oy = pos.y;
        var wr = w.getBoundingClientRect(), dr = desk.getBoundingClientRect();
        w.style.zIndex = ++zTop; w.classList.add("dragging"); bar.setPointerCapture(e.pointerId);
        var move = function (ev) {
          pos = { x: ox, y: oy };   // clamp relative to where the drag started
          pos = clampMove(ox + ev.clientX - sx, oy + ev.clientY - sy, wr, dr);
          apply();
        };
        var up = function () {
          w.classList.remove("dragging");
          bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", up);
        };
        bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", up);
      });
    });
    restore.addEventListener("click", function () {
      var first = wins.filter(function (w) { return w.hidden; })[0];
      wins.forEach(function (w) { w.hidden = false; });
      updateTaskbar();
      if (first) $(".win-close", first).focus();
    });
    var markDrag = function () { desk.classList.toggle("draggable", canDrag()); };
    markDrag(); window.addEventListener("resize", markDrag);
  }

  /* ---------- 6. terminal easter egg ---------- */
  var term = $(".term");
  if (term) {
    var out = $(".term-out", term), input = $("#term-in"), form = $(".term-form", term), lastFocus = null, hist = [], hi = 0;
    var clean = function (s) { return s.replace(/\s+/g, " ").trim(); };
    var print = function (text, cls) {
      var line = document.createElement("div");
      if (cls) line.className = cls;
      if (typeof text === "string") line.textContent = text; else line.appendChild(text);
      out.appendChild(line); out.scrollTop = out.scrollHeight;
    };
    var link = function (label, href) {
      var a = document.createElement("a"); a.href = href; a.textContent = label;
      if (/^http/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
      return a;
    };
    var CMDS = {
      help: function () { print("commands: help · about · research · publications · cv · contact · whoami · clear · exit\n(psst: try sudo hire sudha)"); },
      about: function () { $$(".bio p").forEach(function (p) { print(clean(p.textContent)); }); },
      research: function () {
        $$(".card").forEach(function (c) { print($(".card-tags span", c).textContent + "  " + clean($(".card-title", c).textContent)); });
      },
      publications: function () {
        $$("#publications .pub-item .pub-title").forEach(function (t, i) { print("[" + (i + 1) + "] " + clean(t.textContent)); });
      },
      cv: function () { print("opening cv.pdf …"); window.open("cv.pdf", "_blank", "noopener"); },
      contact: function () {
        [["email (ENS)    sudharsana.jayanand@ens.psl.eu", "mailto:sudharsana.jayanand@ens.psl.eu"],
         ["email          sudha.jjayanand@gmail.com", "mailto:sudha.jjayanand@gmail.com"],
         ["linkedin       /in/sudhajjayanand", "https://www.linkedin.com/in/sudhajjayanand"],
         ["github         /sudhajayanand", "https://github.com/sudhajayanand"]].forEach(function (c) { print(link(c[0], c[1])); });
      },
      whoami: function () { print("you: guest.\nme: Sudha Jayanand — cognitive scientist working on AI safety & governance (ENS – PSL, Paris)."); },
      clear: function () { out.textContent = ""; },
      exit: function () { close(); }
    };
    var run = function (raw) {
      var cmd = clean(raw).toLowerCase();
      print("guest@sjj:~$ " + raw, "cmd");
      if (!cmd) return;
      if (cmd === "sudo hire sudha") {
        print("[sudo] password for guest: ********\naccess granted. excellent judgement.\nhiring sudha … ██████████ 100%\nnext step → run 'contact', or email sudharsana.jayanand@ens.psl.eu");
      } else if (/^sudo\b/.test(cmd)) print("guest is not in the sudoers file. this incident will be reported.\n(hint: sudo hire sudha)");
      else if (CMDS[cmd]) CMDS[cmd]();
      else print("command not found: " + cmd + " — type 'help'");
    };
    var open = function () {
      lastFocus = document.activeElement; term.hidden = false; document.body.style.overflow = "hidden";
      if (!out.childNodes.length) print("SJJ-DOS v2.0 — (c) 2026 Sudha Jayanand\ntype 'help' for commands, Esc to leave.\n");
      input.focus();
    };
    var close = function () {
      term.hidden = true; document.body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    };
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var v = input.value; input.value = "";
      if (v.trim()) { hist.push(v); hi = hist.length; }
      run(v);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowUp" && hi > 0) { e.preventDefault(); input.value = hist[--hi]; }
      if (e.key === "ArrowDown") { e.preventDefault(); hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; }
    });
    $(".term-close", term).addEventListener("click", close);
    $$("[data-terminal]").forEach(function (b) { b.addEventListener("click", open); });
    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
      if (!term.hidden) {
        if (e.key === "Escape" || (e.key === "`" && !input.value)) { e.preventDefault(); close(); }
        else if (e.key === "Tab") {           // keep focus inside the dialog
          var f = [$(".term-close", term), input], i = f.indexOf(document.activeElement);
          e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        }
      } else if (e.key === "`" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); open(); }
    });
  }

  /* ---------- 7. scroll progress + active menu item ---------- */
  var bar = $(".progress span"), ticking = false;
  var onScroll = function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var max = document.documentElement.scrollHeight - innerHeight;
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
      ticking = false;
    });
  };
  if (bar) { addEventListener("scroll", onScroll, { passive: true }); onScroll(); }
  if ("IntersectionObserver" in window) {
    var links = $$(".menubar nav a");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + en.target.id;
          a.classList.toggle("active", on);
          if (on) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    $$("main > section").forEach(function (s) { io.observe(s); });
  }

  /* ---------- 8. Substack embed with fallback card ---------- */
  var sub = $(".substack");
  if (sub) {
    var handle = (sub.getAttribute("data-substack") || "").trim(), holder = $(".substack-embed", sub), card = $(".substack-card", sub);
    var valid = /^[a-z0-9-]+$/i.test(handle);       // placeholder "[MY-SUBSTACK-NAME]" fails this
    var load = function () {
      if (!navigator.onLine) return;
      var f = document.createElement("iframe"), ok = false;
      f.src = "https://" + handle + ".substack.com/embed"; f.title = "Sudha Jayanand's Substack"; f.loading = "lazy";
      f.addEventListener("load", function () { ok = true; card.hidden = true; });
      holder.appendChild(f); holder.hidden = false;
      setTimeout(function () { if (!ok) { holder.hidden = true; holder.textContent = ""; card.hidden = false; } }, 9000);
    };
    if (valid) {
      if ("IntersectionObserver" in window) {
        var so = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { so.disconnect(); load(); } }, { rootMargin: "400px" });
        so.observe(sub);
      } else load();
    }
  }
})();
