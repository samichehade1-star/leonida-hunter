/* Finds distinctive points in a picture and matches them to the map (SIFT, Lowe 2004). Used by locate.js and tools/build-match.js. */
(function (root) {
  'use strict';
  var S = 3, SIG = 1.6;
  function blur(a, w, h, sg) {
    var r = Math.max(1, Math.ceil(sg * 3)), k = new Float32Array(r + 1), s = 0, i, x, y, b = new Float32Array(w * h), o = new Float32Array(w * h);
    for (i = 0; i <= r; i++) { k[i] = Math.exp(-i * i / (2 * sg * sg)); s += i ? 2 * k[i] : k[i]; } for (i = 0; i <= r; i++) k[i] /= s;
    for (y = 0; y < h; y++) { var q = y * w; for (x = 0; x < w; x++) { var v = a[q + x] * k[0]; if (x >= r && x < w - r) for (i = 1; i <= r; i++) v += k[i] * (a[q + x - i] + a[q + x + i]); else for (i = 1; i <= r; i++) v += k[i] * (a[q + Math.max(0, x - i)] + a[q + Math.min(w - 1, x + i)]); b[q + x] = v; } }
    for (y = 0; y < h; y++) { q = y * w; for (x = 0; x < w; x++) o[q + x] = b[q + x] * k[0]; for (i = 1; i <= r; i++) { var u = Math.max(0, y - i) * w, d = Math.min(h - 1, y + i) * w, c = k[i]; for (x = 0; x < w; x++) o[q + x] += c * (b[u + x] + b[d + x]); } }
    return o;
  }
  function half(a, w, h) { var W = w >> 1, H = h >> 1, o = new Float32Array(W * H); for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) o[y * W + x] = a[y * 2 * w + x * 2]; return o; }
  function twice(a, w, h) { var W = w * 2, H = h * 2, o = new Float32Array(W * H); for (var y = 0; y < H; y++) { var fy = Math.min(h - 1, y / 2), y0 = fy | 0, y1 = Math.min(h - 1, y0 + 1), ty = fy - y0; for (var x = 0; x < W; x++) { var fx = Math.min(w - 1, x / 2), x0 = fx | 0, x1 = Math.min(w - 1, x0 + 1), tx = fx - x0; o[y * W + x] = (a[y0 * w + x0] * (1 - tx) + a[y0 * w + x1] * tx) * (1 - ty) + (a[y1 * w + x0] * (1 - tx) + a[y1 * w + x1] * tx) * ty; } } return o; }

  /* img: Float32Array 0..1. Returns { n, pos: [x, y, scale, angle]*n, desc: Uint8Array 128*n } strongest first */
  function detect(img, w, h, opt) {
    opt = opt || {}; var con = opt.contrast || .012, max = opt.max || 1e9, up = !!opt.up, f = up ? .5 : 1, found = [];
    var base = up ? twice(img, w, h) : img, W = up ? w * 2 : w, H = up ? h * 2 : h; base = blur(base, W, H, Math.sqrt(SIG * SIG - (up ? 1 : .25)));
    var octs = Math.max(1, Math.floor(Math.log2(Math.min(W, H))) - 4);
    for (var o = 0; o < octs; o++) {
      var G = [base], D = [], i, x, y; for (i = 1; i < S + 3; i++) { var sp = SIG * Math.pow(2, (i - 1) / S); G.push(blur(G[i - 1], W, H, sp * Math.sqrt(Math.pow(2, 2 / S) - 1))); }
      for (i = 0; i < S + 2; i++) { var d = new Float32Array(W * H), a = G[i], b = G[i + 1]; for (x = 0; x < d.length; x++) d[x] = b[x] - a[x]; D.push(d); }
      var pre = .5 * con / S, B = 8;
      for (i = 1; i <= S; i++) { var A = D[i - 1], C = D[i], E = D[i + 1];
        for (y = B; y < H - B; y++) for (x = B; x < W - B; x++) {
          var p = y * W + x, v = C[p]; if (v < pre && v > -pre) continue;
          var ok = true, sgn = v > 0 ? 1 : -1, t = v * sgn;
          for (var dy = -1; ok && dy < 2; dy++) for (var dx = -1; dx < 2; dx++) { var n = p + dy * W + dx; if (A[n] * sgn > t || E[n] * sgn > t || (n !== p && C[n] * sgn > t)) { ok = false; break; } }
          if (!ok) continue;
          var gx = (C[p + 1] - C[p - 1]) / 2, gy = (C[p + W] - C[p - W]) / 2, gs = (E[p] - A[p]) / 2, xx = C[p + 1] + C[p - 1] - 2 * v, yy = C[p + W] + C[p - W] - 2 * v, ss = E[p] + A[p] - 2 * v, xy = (C[p + W + 1] - C[p + W - 1] - C[p - W + 1] + C[p - W - 1]) / 4;
          var det = xx * yy - xy * xy, tr = xx + yy; if (det <= 0 || tr * tr * 10 > 121 * det) continue;
          var ox = -(yy * gx - xy * gy) / det, oy = -(xx * gy - xy * gx) / det, os = ss ? -gs / ss : 0; if (Math.abs(ox) > 1) ox = 0; if (Math.abs(oy) > 1) oy = 0; if (Math.abs(os) > .6) os = 0;
          var peak = Math.abs(v + .5 * (gx * ox + gy * oy + gs * os)); if (peak * S < con) continue;
          var sc = SIG * Math.pow(2, (i + os) / S), L = G[i], hist = new Float32Array(36), R = Math.round(4.5 * sc), sg = 1.5 * sc;
          for (dy = -R; dy <= R; dy++) { var Y = y + dy; if (Y < 1 || Y > H - 2) continue; for (dx = -R; dx <= R; dx++) { var X = x + dx; if (X < 1 || X > W - 2) continue; var q = Y * W + X, ax = L[q + 1] - L[q - 1], ay = L[q + W] - L[q - W]; hist[Math.floor((Math.atan2(ay, ax) / 6.283185307 + 1) * 36 + .5) % 36] += Math.sqrt(ax * ax + ay * ay) * Math.exp(-(dx * dx + dy * dy) / (2 * sg * sg)); } }
          for (var z = 0; z < 2; z++) { var hh = hist.slice(); for (n = 0; n < 36; n++) hist[n] = (hh[(n + 35) % 36] + 2 * hh[n] + hh[(n + 1) % 36]) / 4; }
          var top = Math.max.apply(0, hist);
          for (n = 0; n < 36; n++) { var l = hist[(n + 35) % 36], r = hist[(n + 1) % 36]; if (hist[n] < .8 * top || hist[n] <= l || hist[n] <= r) continue;
            var an = (n + .5 * (l - r) / (l - 2 * hist[n] + r)) / 36 * 6.283185307; found.push({ L: L, W: W, H: H, x: x + ox, y: y + oy, s: sc, a: an, m: Math.pow(2, o) * f, k: peak }); }
        }
      }
      if (o < octs - 1) { base = half(G[S], W, H); W >>= 1; H >>= 1; }
    }
    found.sort(function (a, b) { return b.k - a.k; }); if (found.length > max) found.length = max;
    var pos = new Float32Array(found.length * 4), desc = new Uint8Array(found.length * 128);
    found.forEach(function (k, i) { pos[i * 4] = k.x * k.m; pos[i * 4 + 1] = k.y * k.m; pos[i * 4 + 2] = k.s * k.m; pos[i * 4 + 3] = k.a; describe(k, desc, i * 128); });
    return { n: found.length, pos: pos, desc: desc };
  }
  var H8 = new Float32Array(6 * 6 * 8);
  function describe(k, out, at) {
    var c = Math.cos(k.a), s = Math.sin(k.a), bw = 3 * k.s, R = Math.round(bw * 3.5356), L = k.L, W = k.W, H = k.H, cx = Math.round(k.x), cy = Math.round(k.y), i; H8.fill(0);
    for (var dy = -R; dy <= R; dy++) { var Y = cy + dy; if (Y < 1 || Y > H - 2) continue; for (var dx = -R; dx <= R; dx++) {
      var X = cx + dx; if (X < 1 || X > W - 2) continue; var u = (c * dx + s * dy) / bw, v = (-s * dx + c * dy) / bw, bx = u + 2.5, by = v + 2.5; if (bx <= 0 || by <= 0 || bx >= 5 || by >= 5) continue;
      var q = Y * W + X, gx = L[q + 1] - L[q - 1], gy = L[q + W] - L[q - W], m = Math.sqrt(gx * gx + gy * gy) * Math.exp(-(u * u + v * v) / 8), a = ((Math.atan2(gy, gx) - k.a) / 6.283185307 + 2) % 1 * 8;
      var x0 = bx | 0, y0 = by | 0, a0 = a | 0, fx = bx - x0, fy = by - y0, fa = a - a0;
      for (var iy = 0; iy < 2; iy++) for (var ix = 0; ix < 2; ix++) { var t = m * (iy ? fy : 1 - fy) * (ix ? fx : 1 - fx), b = ((y0 + iy) * 6 + x0 + ix) * 8; H8[b + (a0 & 7)] += t * (1 - fa); H8[b + (a0 + 1 & 7)] += t * fa; }
    } }
    var d = new Float32Array(128), n = 0, j = 0; for (var y = 1; y < 5; y++) for (var x = 1; x < 5; x++) for (i = 0; i < 8; i++) { d[j] = H8[(y * 6 + x) * 8 + i]; n += d[j] * d[j]; j++; }
    n = Math.sqrt(n) || 1; var sum = 0; for (i = 0; i < 128; i++) { d[i] = Math.min(.2, d[i] / n); sum += d[i]; } sum = sum || 1;
    for (i = 0; i < 128; i++) out[at + i] = Math.min(255, Math.round(Math.sqrt(d[i] / sum) * 480)); /* RootSIFT */
  }
  function dist(a, i, b, j, lim) { var s = 0; for (var k = 0; k < 128; k += 8) { for (var e = 0; e < 8; e++) { var d = a[i + k + e] - b[j + k + e]; s += d * d; } if (s > lim) return s; } return s; }

  /* index: { pos, desc, cent (K*128), start (K+1) }, features sorted by cluster */
  function match(q, ix, probe, ratio) {
    var K = ix.start.length - 1, out = [], ds = new Float64Array(K);
    for (var i = 0; i < q.n; i++) {
      for (var c = 0; c < K; c++) ds[c] = dist(q.desc, i * 128, ix.cent, c * 128, 1e9);
      var ord = Array.from(ds.keys()).sort(function (a, b) { return ds[a] - ds[b]; }), b1 = 1e9, b2 = 1e9, w = -1;
      for (var p = 0; p < probe; p++) for (var j = ix.start[ord[p]]; j < ix.start[ord[p] + 1]; j++) {
        var d = dist(q.desc, i * 128, ix.desc, j * 128, b2); if (d >= b2) continue;
        if (w >= 0 && Math.abs(ix.pos[j * 4] - ix.pos[w * 4]) + Math.abs(ix.pos[j * 4 + 1] - ix.pos[w * 4 + 1]) < 6) { if (d < b1) { b1 = d; w = j; } continue; }
        if (d < b1) { b2 = b1; b1 = d; w = j; } else b2 = d;
      }
      if (w >= 0 && b1 < ratio * ratio * b2) out.push([i, w, b1 / b2]);
    }
    return out;
  }
  function solve(A, n) { for (var c = 0; c < n; c++) { var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) < 1e-12) return null; var t = A[c]; A[c] = A[p]; A[p] = t; for (r = 0; r < n; r++) if (r !== c) { var f = A[r][c] / A[c][c]; for (var k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } } return A.map(function (r, i) { return r[n] / r[i]; }); }
  /* least-squares homography between centred, scaled points */
  function homography(P) {
    var mx = 0, my = 0, ux = 0, uy = 0, sp = 0, su = 0, n = P.length; P.forEach(function (p) { mx += p[0] / n; my += p[1] / n; ux += p[2] / n; uy += p[3] / n; }); P.forEach(function (p) { sp += Math.hypot(p[0] - mx, p[1] - my) / n; su += Math.hypot(p[2] - ux, p[3] - uy) / n; }); if (!sp || !su) return null;
    var A = []; for (var i = 0; i < 8; i++) A.push(new Float64Array(9));
    P.forEach(function (p) { var x = (p[0] - mx) / sp, y = (p[1] - my) / sp, u = (p[2] - ux) / su, v = (p[3] - uy) / su; [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]].forEach(function (r) { for (var i = 0; i < 8; i++) for (var j = 0; j < 9; j++) A[i][j] += r[i] * r[j]; }); });
    var h = solve(A, 8); if (!h) return null;
    return function (x, y) { x = (x - mx) / sp; y = (y - my) / sp; var w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w * su + ux, (h[3] * x + h[4] * y + h[5]) / w * su + uy, w]; };
  }
  /* every match suggests a position, zoom and turn; the one most others agree with wins, then it is refined with perspective */
  function agree(q, ix, M, size) {
    var T = M.map(function (m) { var a = m[0] * 4, b = m[1] * 4; return [q.pos[a], q.pos[a + 1], ix.pos[b], ix.pos[b + 1], ix.pos[b + 2] / q.pos[a + 2], ix.pos[b + 3] - q.pos[a + 3]]; }), best = [];
    T.forEach(function (t) { var c = Math.cos(t[5]) * t[4], s = Math.sin(t[5]) * t[4], tol = size * .06 * t[4], inn = T.filter(function (p) { var dx = p[0] - t[0], dy = p[1] - t[1], r = p[4] / t[4]; return r < 2 && r > .5 && Math.hypot(t[2] + c * dx - s * dy - p[2], t[3] + s * dx + c * dy - p[3]) < tol; }); if (inn.length > best.length) best = inn; });
    var seen = {}, uniq = best.filter(function (p) { var k = Math.round(p[2]) + ',' + Math.round(p[3]); return seen[k] ? false : seen[k] = 1; }); if (uniq.length < 7) return { n: uniq.length };
    var sc = uniq.map(function (p) { return p[4]; }).sort(function (a, b) { return a - b; })[uniq.length >> 1], set = uniq, f = null;
    [.05, .025, .012, .008, .008].forEach(function (tol) { var g = homography(set); if (!g) return; f = g; var nx = uniq.filter(function (p) { var r = g(p[0], p[1]); return r[2] > 0 && Math.hypot(r[0] - p[2], r[1] - p[3]) < size * tol * sc; }); if (nx.length >= 6) set = nx; });
    return { n: set.length, f: f, scale: sc };
  }
  root.SIFT = { detect: detect, match: match, agree: agree, dist: dist };
})(typeof self !== 'undefined' ? self : globalThis);
