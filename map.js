/* The map itself: tiles, markers, labels, route, and touch / mouse / keyboard movement.
   World units are in-game metres, x east, y north. At zoom 0 one CSS pixel is 32 m. */
(function () {
  'use strict';
  var RAW = 'https://raw.githubusercontent.com/rolux/';
  var ZERO = 16384, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* tiles that exist for each zoom of the road map: [x0, y0, x1, y1] */
  var DAY = [[0, 0, 2, 3], [1, 1, 5, 6], [2, 2, 10, 12], [4, 4, 20, 25], [8, 8, 41, 51], [17, 17, 83, 103], [34, 34, 167, 206]];
  var LAYERS = {
    road: { sea: '#4ebdd6', px: 256, range: function (z) { return DAY[z]; },
      url: function (z, x, y) { return RAW + 'gtadb.org/main/maps/tiles/6/day/' + z + '/' + z + ',' + y + ',' + x + '.jpg'; } },
    sat: { sea: '#11314a', px: 1024,
      range: function (z) { var s = 32768 / Math.pow(2, z); return [Math.floor((ZERO - 10240) / s), Math.floor((ZERO - 10240) / s), Math.floor((ZERO + 4095) / s), Math.floor((ZERO + 9215) / s)]; },
      url: function (z, x, y) {
        var s = 32768 / Math.pow(2, z), cx = (x + .5) * s - ZERO, cy = ZERO - (y + .5) * s;
        return 'https://api.gtadb.org/staticmap?v=1&gta=6&center=' + cx + ',' + cy + '&zoom=' + z + '&size=1024x1024&maptype=satellite&key=leonida-map';
      } }
  };

  /* the tiles are a night-ish print of the map; this brings them to the game's daytime colours (fitted on in-game screenshots) */
  function daylight(img) {
    var c = document.createElement('canvas'); c.width = img.width; c.height = img.height; var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
    try { var d = x.getImageData(0, 0, c.width, c.height), a = d.data; for (var i = 0; i < a.length; i += 4) { var r = a[i], g = a[i + 1], b = a[i + 2]; a[i] = 1.11 * r - .36 * g + .145 * b + 51.6; a[i + 1] = .02 * r + .545 * g + .08 * b + 95.8; a[i + 2] = .14 * r - .775 * g + 1.165 * b + 113.8; } x.putImageData(d, 0, 0); } catch (e) { return img; }
    return c;
  }

  window.LeonidaMap = function (cv, on) {
    var g = cv.getContext('2d', { alpha: false }), W = 0, H = 0, D = 1;
    var cam = { x: -3400, y: 300, z: .3 }, layer = 'road', tiles = new Map(), stamp = 0, raf = 0, moving = null;
    var points = [], labels = [], route = null, chosen = null, shown = [], groups = null, groupZ = null, icons = {}, self = {};
    self.pad = { l: 0, r: 0, t: 0, b: 0 };

    function ppm(z) { return Math.pow(2, z === undefined ? cam.z : z) / 32; }
    function mid() { return [self.pad.l + (W - self.pad.l - self.pad.r) / 2, self.pad.t + (H - self.pad.t - self.pad.b) / 2]; }
    function toScreen(x, y) { var k = ppm(), m = mid(); return [m[0] + (x - cam.x) * k, m[1] - (y - cam.y) * k]; }
    function toWorld(px, py) { var k = ppm(), m = mid(); return [cam.x + (px - m[0]) / k, cam.y - (py - m[1]) / k]; }
    function minZ() { return Math.log2(Math.min((W - self.pad.l) / 440, (H - self.pad.b) / 600)); }
    function clamp() {
      cam.z = Math.max(Math.min(minZ(), 1), Math.min(7.6, cam.z));
      cam.x = Math.max(-10200, Math.min(4000, cam.x)); cam.y = Math.max(-9200, Math.min(9200, cam.y));
    }
    function redraw() { if (!raf) raf = requestAnimationFrame(frame); }
    self.redraw = redraw;

    /* ---- tiles ---- */
    function tile(name, z, x, y, load) {
      var key = name + z + '/' + x + '/' + y, t = tiles.get(key);
      if (!t && load) {
        t = { img: new Image(), ok: false }; t.img.crossOrigin = 'anonymous'; t.img.decoding = 'async';
        t.img.onload = function () { if (name === 'road') t.img = daylight(t.img); t.ok = true; redraw(); };
        t.img.onerror = function () { t.bad = true; if (!(t.tries > 1)) setTimeout(function () { if (tiles.get(key) === t) { tiles.delete(key); redraw(); } }, 15000); };
        t.img.src = LAYERS[name].url(z, x, y); tiles.set(key, t);
      }
      if (t) t.used = stamp;
      return t && t.ok ? t : null;
    }
    function drawTiles() {
      var L = LAYERS[layer], k = ppm(), m = mid(), big = L.px / 256;
      g.fillStyle = L.sea; g.fillRect(0, 0, W, H);
      /* sharp enough for the screen, without asking for more tiles than it can show */
      var want = Math.max(0, Math.min(6, Math.ceil(cam.z + Math.log2(Math.min(D, 2)) - .45)));
      var ox = m[0] - (cam.x + ZERO) * k, oy = m[1] - (ZERO - cam.y) * k, zs = want > 2 ? [Math.max(0, want - 3), want] : [want];
      zs.forEach(function (z) {
        var s = 256 * big * 32 / Math.pow(2, z) * k, R = L.range(z), last = z === want;
        var x0 = Math.max(R[0], Math.floor(-ox / s)), x1 = Math.min(R[2], Math.floor((W - ox) / s)), y0 = Math.max(R[1], Math.floor(-oy / s)), y1 = Math.min(R[3], Math.floor((H - oy) / s));
        for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
          var t = tile(layer, z, x, y, true), dx = Math.floor(ox + x * s), dy = Math.floor(oy + y * s), dw = Math.floor(ox + (x + 1) * s) - dx, dh = Math.floor(oy + (y + 1) * s) - dy;
          if (t) { g.drawImage(t.img, dx, dy, dw, dh); continue; }
          if (!last) continue;
          for (var up = 1; up <= z; up++) { /* until it arrives, show the closest coarser tile */
            var f = 1 << up, a = tile(layer, z - up, x >> up, y >> up, false);
            if (a) { var c = L.px / f; g.drawImage(a.img, (x % f) * c, (y % f) * c, c, c, dx, dy, dw, dh); break; }
          }
        }
      });
      if (tiles.size > 420) Array.from(tiles).filter(function (e) { return e[1].used < stamp - 60; }).slice(0, 120).forEach(function (e) { tiles.delete(e[0]); });
    }

    /* ---- labels ---- */
    function drawLabels() {
      var used = shown.map(function (s) { return s.mini ? null : [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]; }).filter(Boolean), size = { ocean: 18, county: 15, municipality: 21, 'major natural': 17, 'major water': 16 };
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      labels.forEach(function (l) {
        if (cam.z < l.min || cam.z > l.max) return;
        var p = toScreen(l.x, l.y); if (p[0] < -80 || p[1] < -20 || p[0] > W + 80 || p[1] > H + 20) return;
        var water = /ocean|water/.test(l.kind), s = size[l.kind] || 16;
        g.font = (water ? 'italic 600 ' : '700 ') + s + 'px "Barlow Condensed", "Segoe UI", sans-serif';
        var w = g.measureText(l.name).width / 2 + 4, b = null, at = p[1];
        /* step aside for markers and other labels, or wait for a closer zoom */
        [0, 24, -24, 42, -42].some(function (d) { var c = [p[0] - w, at + d - s * .7, p[0] + w, at + d + s * .7]; if (used.some(function (u) { return c[0] < u[2] && c[2] > u[0] && c[1] < u[3] && c[3] > u[1]; })) return false; b = c; p[1] = at + d; return true; });
        if (!b) return;
        used.push(b); g.lineWidth = 3.5; g.strokeStyle = water ? 'rgba(14,60,82,.55)' : 'rgba(16,32,42,.78)'; g.fillStyle = '#fff';
        g.strokeText(l.name, p[0], p[1]); g.fillText(l.name, p[0], p[1]);
      });
    }

    /* ---- markers: the game's pins, thinning out to small squares where it gets crowded ---- */
    var PW = 35, PH = 40, minis = {}, run = null, me = null;
    function mini(color) {
      var c = minis[color]; if (c) return c; c = minis[color] = document.createElement('canvas'); c.width = c.height = 36; var x = c.getContext('2d');
      x.scale(3, 3); x.beginPath(); if (x.roundRect) x.roundRect(1, 1, 10, 10, 3); else x.rect(1, 1, 10, 10); x.fillStyle = color; x.fill(); x.lineWidth = 1.7; x.strokeStyle = '#0b0d14'; x.stroke(); return c;
    }
    function spread() {
      var z = Math.round(cam.z * 3) / 3; if (groups && groupZ === z) return groups;
      groupZ = z; groups = { pins: [], minis: [] };
      var k = ppm(z), full = (z < 2 ? 54 : z < 4.5 ? 46 : 37) / k, tiny = 9 / k, A = new Map(), B = new Map();
      function free(M, p, s) { var cx = Math.floor(p.x / s), cy = Math.floor(p.y / s); for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { var l = M.get((cx + i) * 100003 + cy + j); if (l) for (var q = 0; q < l.length; q++) if (Math.abs(l[q].x - p.x) < s && Math.abs(l[q].y - p.y) < s) return false; } var key = cx * 100003 + cy; if (M.has(key)) M.get(key).push(p); else M.set(key, [p]); return true; }
      points.forEach(function (p) { if (z >= 6.3 || (!p.found && free(A, p, full))) groups.pins.push(p); else if (free(B, p, tiny)) groups.minis.push(p); });
      groups.pins.sort(function (a, b) { return b.y - a.y; });
      return groups;
    }
    function pin(p, x, y, s) {
      var c = PINS.canvas(p.cat, redraw), w = PW * s, h = PH * s; g.globalAlpha = p.found && p !== chosen ? .6 : 1;
      if (c) g.drawImage(c, x - w / 2, y - h, w, h); else g.drawImage(mini(p.color), x - 6, y - 6, 12, 12);
      g.globalAlpha = 1; if (p.found) tick(x + w * .4, y - h * .92, 7 * s);
    }
    function tick(x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#25c49a'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#0b0d14'; g.stroke(); g.beginPath(); g.moveTo(x - r * .45, y); g.lineTo(x - r * .1, y + r * .38); g.lineTo(x + r * .48, y - r * .38); g.lineWidth = 1.9; g.lineCap = 'round'; g.stroke(); }
    function out(s) { return s[0] < -24 || s[1] < -8 || s[0] > W + 24 || s[1] > H + 46; }
    function drawPoints() {
      shown = []; if (run) { drawStops(); } else {
        var G = spread();
        G.minis.forEach(function (p) { var s = toScreen(p.x, p.y); if (out(s) || p === chosen) return; g.globalAlpha = p.found ? .55 : 1; g.drawImage(mini(p.color), s[0] - 6, s[1] - 6, 12, 12); g.globalAlpha = 1; shown.push({ x: s[0], y: s[1], r: 7, p: p, mini: true }); });
        G.pins.forEach(function (p) { var s = toScreen(p.x, p.y); if (out(s) || p === chosen) return; pin(p, s[0], s[1], 1); shown.push({ x: s[0], y: s[1] - 23, r: 17, p: p }); });
      }
      if (me) player(); drawNow();
      if (chosen) {
        var c = toScreen(chosen.x, chosen.y);
        g.beginPath(); g.ellipse(c[0], c[1], 15, 7, 0, 0, 7); g.fillStyle = 'rgba(11,13,20,.35)'; g.fill(); pin(chosen, c[0], c[1], 1.5); shown.push({ x: c[0], y: c[1] - 34, r: 26, p: chosen });
      }
    }
    /* the player, drawn like the game: white arrow on black inside a broken ring */
    function player() {
      var s = toScreen(me.x, me.y); if (s[0] < -40 || s[1] < -40 || s[0] > W + 40 || s[1] > H + 40) return;
      [[5.5, '#0b0d14'], [3, '#fff']].forEach(function (q) { g.lineWidth = q[0]; g.strokeStyle = q[1]; g.lineCap = 'butt'; for (var i = 0; i < 4; i++) { g.beginPath(); g.arc(s[0], s[1], 25, i * Math.PI / 2 + .32, (i + 1) * Math.PI / 2 - .32); g.stroke(); } });
      g.beginPath(); g.arc(s[0], s[1], 13, 0, 7); g.fillStyle = '#2b2c33'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#0b0d14'; g.stroke();
      g.beginPath(); g.moveTo(s[0], s[1] - 8); g.lineTo(s[0] + 6.5, s[1] + 6.5); g.lineTo(s[0], s[1] + 3); g.lineTo(s[0] - 6.5, s[1] + 6.5); g.closePath(); g.fillStyle = '#fff'; g.fill();
    }

    /* ---- a planned route with numbered stops ---- */
    function lines(legs, step) { var P = new Path2D(), D2 = new Path2D(); legs.forEach(function (l) { var T = l.off ? D2 : P, q = l.p[0], end = l.p.length - 1; function gap(a, b) { return l.far && Math.hypot(a[0] - b[0], a[1] - b[1]) > 120; } T.moveTo(q[0], -q[1]); for (var i = 1; i < l.p.length; i++) { if ((i === 1 || i === end) && gap(l.p[i - 1], l.p[i])) { var u = l.p[i - 1], v = l.p[i]; if (i === end) T.lineTo(u[0], -u[1]); D2.moveTo(u[0], -u[1]); D2.lineTo(v[0], -v[1]); T.moveTo(v[0], -v[1]); q = v; continue; } var a = l.p[i]; if (i < l.p.length - 1 && Math.abs(a[0] - q[0]) + Math.abs(a[1] - q[1]) < step) continue; T.lineTo(a[0], -a[1]); q = a; } }); return [P, D2]; }
    function drawRun() {
      if (!run) return; var k = ppm(), m = mid(), fine = cam.z > 3 ? 'near' : 'far';
      if (!run[fine]) { var st = fine === 'near' ? 0 : 60, a = run.i; run[fine] = [lines(run.legs.slice(0, Math.max(0, a)), st), lines(run.legs.slice(a + 1), st), lines(run.legs.slice(a, a + 1), st)]; }
      g.save(); g.translate(m[0] - cam.x * k, m[1] + cam.y * k); g.scale(k, k); g.lineJoin = g.lineCap = 'round';
      run[fine].forEach(function (set, i) { [[i === 2 ? 11 : 7, '#0b0d14'], [i === 2 ? 7 : 4, i === 0 ? '#8d93a8' : i === 1 ? '#ff7fb5' : '#ff2f86']].forEach(function (q) { g.lineWidth = q[0] / k; g.strokeStyle = q[1]; g.globalAlpha = i === 0 ? .55 : 1; g.setLineDash([]); g.stroke(set[0]); g.setLineDash([12 / k, 11 / k]); g.stroke(set[1]); }); });
      g.restore();
    }
    function drawStops() {
      var taken = [], order = run.stops.map(function (_, i) { return i; }).filter(function (i) { return i !== run.i; }).sort(function (a, b) { var c = function (i) { return i < run.i ? i + 1e4 : i; }; return c(a) - c(b); }), late = [];
      order.forEach(function (i) { var p = run.stops[i], s = toScreen(p.x, p.y); if (out(s)) return; if (taken.some(function (t) { return Math.abs(t[0] - s[0]) < 25 && Math.abs(t[1] - s[1]) < 25; })) { late.push([p, s, i]); return; } taken.push(s); late.unshift([p, s, i, 1]); });
      var now = run.stops[run.i]; if (now) { var ns = toScreen(now.x, now.y); taken.push(ns); }
      late.reverse().forEach(function (l) {
        var p = l[0], s = l[1], done = p.found || l[2] < run.i; if (!l[3]) { g.beginPath(); g.arc(s[0], s[1], 4, 0, 7); g.fillStyle = done ? '#8d93a8' : '#ff7fb5'; g.fill(); g.lineWidth = 1.6; g.strokeStyle = '#0b0d14'; g.stroke(); shown.push({ x: s[0], y: s[1], r: 6, p: p, mini: true }); return; }
        g.beginPath(); g.arc(s[0], s[1], 12.5, 0, 7); g.fillStyle = done ? '#8d93a8' : '#0b0d14'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = done ? '#0b0d14' : '#fff'; g.stroke();
        if (p.found) tick(s[0], s[1], 9); else { g.fillStyle = done ? '#0b0d14' : '#fff'; g.font = '700 14px "Barlow Condensed", "Segoe UI", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(l[2] + 1, s[0], s[1] + 1); } shown.push({ x: s[0], y: s[1], r: 13, p: p });
      });
    }
    function drawNow() { /* the stop you are heading for: its own pin, big, with its number */
      var p = run && run.stops[run.i]; if (!p || p === chosen) return; var s = toScreen(p.x, p.y); if (out(s)) return; pin(p, s[0], s[1], 1.45);
      g.beginPath(); g.arc(s[0] - 22, s[1] - 54, 11, 0, 7); g.fillStyle = '#ff2f86'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = '#fff'; g.font = '700 14px "Barlow Condensed", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(run.i + 1, s[0] - 22, s[1] - 53);
      shown.push({ x: s[0], y: s[1] - 32, r: 25, p: p });
    }
    function drawRoute() {
      if (!route) return;
      g.lineCap = g.lineJoin = 'round'; [[11, '#0b0d14'], [7, '#ff2f86']].forEach(function (q) { g.beginPath(); route.forEach(function (p, i) { var s = toScreen(p[0], p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.lineWidth = q[0]; g.strokeStyle = q[1]; g.stroke(); });
    }

    function frame(now) {
      raf = 0; stamp++;
      if (moving) moving(now);
      g.setTransform(D, 0, 0, D, 0, 0);
      drawTiles(); drawRun(); drawRoute(); drawPoints(); drawLabels();
      if (moving) redraw();
    }

    /* ---- movement ---- */
    self.fly = function (x, y, z, done) {
      z = z === undefined ? cam.z : z;
      if (still) { cam.x = x; cam.y = y; cam.z = z; clamp(); redraw(); settle(); if (done) done(); return; }
      var a = { x: cam.x, y: cam.y, z: cam.z }, far = Math.hypot(x - a.x, y - a.y) * ppm(Math.min(a.z, z)) / Math.max(W, H), dip = Math.min(2.5, Math.max(0, Math.log2(far || 1))), ms = 420 + Math.min(700, far * 160), t0 = 0;
      moving = function (now) {
        t0 = t0 || now; var t = Math.min(1, (now - t0) / ms), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        cam.z = a.z + (z - a.z) * e - dip * Math.sin(Math.PI * e); cam.x = a.x + (x - a.x) * e; cam.y = a.y + (y - a.y) * e; clamp();
        if (t === 1) { moving = null; settle(); if (done) done(); }
      };
      redraw();
    };
    self.fit = function (pts) {
      var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys);
      var w = Math.max(120, W - self.pad.l - self.pad.r - 100), h = Math.max(120, H - self.pad.t - self.pad.b - 100);
      self.fly((x0 + x1) / 2, (y0 + y1) / 2, Math.min(5.5, Math.log2(32 * Math.min(w / Math.max(60, x1 - x0), h / Math.max(60, y1 - y0)))));
    };
    function zoomAt(px, py, z) { var a = toWorld(px, py); cam.z = z; clamp(); var b = toWorld(px, py); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; clamp(); redraw(); }
    self.zoom = function (d) { self.fly(cam.x, cam.y, Math.max(minZ(), Math.min(7.6, cam.z + d))); };
    var settleT; function settle() { clearTimeout(settleT); settleT = setTimeout(function () { on.move(cam); }, 200); }

    function hit(px, py, pad) {
      for (var i = shown.length - 1; i >= 0; i--) if (Math.hypot(shown[i].x - px, shown[i].y - py) < shown[i].r + pad) return shown[i];
      return null;
    }
    var fingers = new Map(), start = null, trail = [], pinch = null, lastTap = 0;
    function pair() { var f = Array.from(fingers.values()); return { x: (f[0][0] + f[1][0]) / 2, y: (f[0][1] + f[1][1]) / 2, d: Math.hypot(f[0][0] - f[1][0], f[0][1] - f[1][1]) }; }
    cv.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); moving = null; on.hover(null);
      if (fingers.size === 1) { start = [e.clientX, e.clientY]; trail = [[e.clientX, e.clientY, e.timeStamp]]; }
      if (fingers.size === 2) { pinch = pair(); pinch.z = cam.z; start = null; }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!fingers.has(e.pointerId)) { if (e.pointerType === 'mouse') { var h = hit(e.clientX, e.clientY, 2); cv.classList.toggle('hit', !!h); on.hover(h && h.p ? h : null); } return; }
      var was = fingers.get(e.pointerId), k = ppm(); fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size === 2 && pinch) {
        var q = pair(), z = pinch.z + Math.log2(q.d / pinch.d); cam.x -= (q.x - pinch.x) / k; cam.y += (q.y - pinch.y) / k; pinch.x = q.x; pinch.y = q.y; zoomAt(q.x, q.y, z); return;
      }
      if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6) return;
      if (start) { was = start; start = null; cv.classList.add('drag'); }
      cam.x -= (e.clientX - was[0]) / k; cam.y += (e.clientY - was[1]) / k; clamp(); redraw();
      trail.push([e.clientX, e.clientY, e.timeStamp]); if (trail.length > 6) trail.shift();
    });
    function up(e) {
      if (!fingers.delete(e.pointerId)) return;
      cv.classList.remove('drag'); if (fingers.size) { pinch = null; trail = []; return; }
      if (pinch) { pinch = null; settle(); return; }
      if (start && e.type === 'pointerup') {
        var touch = e.pointerType !== 'mouse', h = hit(e.clientX, e.clientY, touch ? 10 : 2), w = toWorld(e.clientX, e.clientY);
        if (!h && e.timeStamp - lastTap < 300) { lastTap = 0; self.fly((cam.x + w[0]) / 2, (cam.y + w[1]) / 2, cam.z + 1); return; }
        lastTap = e.timeStamp;
        if (cv.classList.contains('pick')) h = null;
        /* a small square in a crowd: go closer so it can be told apart */
        if (h && h.mini && cam.z < 5.5 && shown.filter(function (s) { return Math.hypot(s.x - h.x, s.y - h.y) < 26; }).length > 1) { self.fly(h.p.x, h.p.y, Math.min(6.4, cam.z + 1.6)); return; }
        on.tap(h && h.p, h && h.p ? [h.p.x, h.p.y] : w); return;
      }
      var a = trail[0], b = trail[trail.length - 1];
      if (a && b && b[2] > a[2] && e.timeStamp - b[2] < 60 && !still) {
        var vx = (b[0] - a[0]) / (b[2] - a[2]), vy = (b[1] - a[1]) / (b[2] - a[2]), t = 0;
        if (Math.hypot(vx, vy) > .15) moving = function (now) {
          var dt = t ? Math.min(40, now - t) : 16; t = now; var k = ppm(); cam.x -= vx * dt / k; cam.y += vy * dt / k; clamp();
          var f = Math.exp(-dt / 260); vx *= f; vy *= f; if (Math.hypot(vx, vy) < .02) { moving = null; settle(); }
        };
        redraw();
      }
      settle();
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', function () { on.hover(null); });
    cv.addEventListener('wheel', function (e) { e.preventDefault(); moving = null; on.hover(null); zoomAt(e.clientX, e.clientY, cam.z - Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .012 : .0035)); settle(); }, { passive: false });
    cv.addEventListener('keydown', function (e) {
      var s = 120 / ppm(), d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
      if (d) { e.preventDefault(); self.fly(cam.x + d[0], cam.y + d[1]); }
      if (e.key === '+' || e.key === '=') self.zoom(1); if (e.key === '-') self.zoom(-1);
    });

    self.points = function (p) { points = p; groups = null; redraw(); };
    self.run = function (r) { run = r; redraw(); };
    self.me = function (p) { me = p; redraw(); };
    self.labels = function (l) { labels = l; redraw(); };
    self.choose = function (p) { chosen = p; redraw(); };
    self.route = function (r) { route = r; redraw(); };
    self.layer = function (n) { layer = n; redraw(); };
    self.go = function (x, y, z) { cam.x = x; cam.y = y; cam.z = z; clamp(); redraw(); };
    self.cam = cam; self.toScreen = toScreen; self.minZ = minZ;
    self.resize = function () { W = innerWidth; H = innerHeight; D = Math.min(3, devicePixelRatio || 1); cv.width = Math.round(W * D); cv.height = Math.round(H * D); clamp(); redraw(); };
    addEventListener('resize', self.resize); self.resize();
    return self;
  };
})();
