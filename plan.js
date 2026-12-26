/* Route planner: shortest order through many stops, on Leonida's real roads or by air. Runs in a worker (or in Node for tests). */
(function (root) {
  'use strict';
  var G = null, WALK = 2.2, MPS = .44704; /* metres per second for the last bit on foot */
  function open(ab) {
    var v = new DataView(ab), n = v.getUint32(0, true), m = v.getUint32(4, true), k = v.getUint32(8, true), p = 12, i;
    var xy = new Uint16Array(ab, p, n * 2); p += n * 4; var ends = new Uint32Array(ab, p, m * 2); p += m * 8; var info = new Uint16Array(ab, p, m * 2); p += m * 4; var geo = new Uint16Array(ab, p, k * 2);
    var X = new Float32Array(n), Y = new Float32Array(n); for (i = 0; i < n; i++) { X[i] = xy[i * 2] / 2 - 16384; Y[i] = 16384 - xy[i * 2 + 1] / 2; }
    var deg = new Uint32Array(n + 1), A = new Uint32Array(m), B = new Uint32Array(m), one = new Uint8Array(m), T = new Float32Array(m), at = new Uint32Array(m + 1);
    for (i = 0; i < m; i++) { A[i] = ends[i * 2] & 0x7fffffff; one[i] = ends[i * 2] >>> 31; B[i] = ends[i * 2 + 1]; T[i] = info[i * 2] / 2 / ((info[i * 2 + 1] >> 8 || 30) * MPS); at[i + 1] = at[i] + (info[i * 2 + 1] & 255); deg[A[i] + 1]++; deg[B[i] + 1]++; }
    for (i = 0; i < n; i++) deg[i + 1] += deg[i]; var fill = deg.slice(), adj = new Uint32Array(m * 2); for (i = 0; i < m; i++) { adj[fill[A[i]]++] = i; adj[fill[B[i]]++] = i; }
    /* biggest connected part, so a stop never snaps to an isolated scrap of road */
    var comp = new Int32Array(n).fill(-1), size = []; for (i = 0; i < n; i++) if (comp[i] < 0) { var c = size.length, q = [i], s = 0; comp[i] = c; while (q.length) { var u = q.pop(); s++; for (var j = deg[u]; j < deg[u + 1]; j++) { var e = adj[j], w = A[e] === u ? B[e] : A[e]; if (comp[w] < 0) { comp[w] = c; q.push(w); } } } size.push(s); }
    var grid = new Map(); for (i = 0; i < n; i++) if (size[comp[i]] > 60) { var key = Math.floor(X[i] / 200) * 1000 + Math.floor(Y[i] / 200); if (grid.has(key)) grid.get(key).push(i); else grid.set(key, [i]); }
    G = { n: n, X: X, Y: Y, deg: deg, adj: adj, A: A, B: B, one: one, T: T, at: at, geo: geo, info: info, grid: grid, comp: comp };
  }
  function snap(x, y) { var cx = Math.floor(x / 200), cy = Math.floor(y / 200), b = -1, bd = 1e9; for (var r = 0; r < 8 && (b < 0 || bd > (r - 1) * 200); r++) for (var i = -r; i <= r; i++) for (var j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) (G.grid.get((cx + i) * 1000 + cy + j) || []).forEach(function (n) { var d = Math.hypot(G.X[n] - x, G.Y[n] - y); if (d < bd) { bd = d; b = n; } }); return { n: b, d: bd }; }
  var dist, prev, hk, hv;
  function dijkstra(s, targets, stopAt) { /* seconds from s to every junction; one-way roads respected */
    var n = G.n; if (!dist || dist.length !== n) { dist = new Float64Array(n); prev = new Int32Array(n); hk = new Float64Array(G.T.length * 2 + 9); hv = new Uint32Array(G.T.length * 2 + 9); }
    dist.fill(Infinity); prev.fill(-1); var z = 0, left = targets; function push(k, v) { var i = z++; while (i) { var p = i - 1 >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = v; }
    dist[s] = 0; push(0, s);
    while (z) { var k = hk[0], u = hv[0], lk = hk[--z], lv = hv[z], i = 0; while (true) { var c = i * 2 + 1; if (c >= z) break; if (c + 1 < z && hk[c + 1] < hk[c]) c++; if (hk[c] >= lk) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = lk; hv[i] = lv;
      if (k > dist[u]) continue; if (stopAt === u) return; if (left && left[u]) { if (--left.count === 0) return; }
      for (var j = G.deg[u]; j < G.deg[u + 1]; j++) { var e = G.adj[j], w; if (G.A[e] === u) w = G.B[e]; else { if (G.one[e]) continue; w = G.A[e]; } var d = k + G.T[e]; if (d < dist[w]) { dist[w] = d; prev[w] = e; push(d, w); } }
    }
  }
  /* cost matrix in seconds. Across open water, or far from any road, it assumes a boat or a walk in a straight line. */
  function matrix(P, mode) {
    var n = P.length, M = new Float32Array(n * n), i, j; if (mode === 'air') { for (i = 0; i < n; i++) for (j = 0; j < n; j++) M[i * n + j] = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) / 60; return M; }
    var S = P.map(function (p) { return snap(p.x, p.y); }); P.forEach(function (p, i) { p.s = S[i]; });
    for (i = 0; i < n; i++) { var tg = {}, cnt = 0; S.forEach(function (s) { if (s.n >= 0 && !tg[s.n]) { tg[s.n] = 1; cnt++; } }); tg.count = cnt; if (S[i].n >= 0) dijkstra(S[i].n, tg);
      for (j = 0; j < n; j++) { var line = Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y), road = S[i].n < 0 || S[j].n < 0 ? Infinity : dist[S[j].n] + off(S[i].d) + off(S[j].d) + 8, direct = straightTime(line, road); M[i * n + j] = i === j ? 0 : Math.min(direct, road); } }
    return M;
  }
  /* no road between them at all means a boat; otherwise cutting across country is slow */
  function straightTime(line, road) { return line < 120 ? line / WALK : road === Infinity ? line / 12 + 90 : line / 4 + 90; }
  function off(d) { return d < 150 ? d / WALK / 1.6 : 45 + d / 4; }
  function len(M, n, t) { var s = 0; for (var i = 1; i < t.length; i++) s += M[t[i - 1] * n + t[i]]; return s; }
  /* open tour, first stop fixed when there is a starting point. Moves runs of 1-3 stops and reverses stretches until nothing helps. */
  function improve(M, n, t, fix) {
    var m = t.length, go = true, c = function (a, b) { return a === undefined || b === undefined ? 0 : M[a * n + b]; }, guard = 0;
    while (go && guard++ < 60) { go = false;
      for (var L = 1; L < 4; L++) for (var i = fix; i + L <= m; i++) {
        var a = t[i - 1], s = t[i], e = t[i + L - 1], b = t[i + L], cut = c(a, s) + c(e, b) - c(a, b); if (cut < 1e-4) continue; var bg = 1e-4, bj = -1, rv = false;
        for (var j = fix; j <= m; j++) { if (j >= i && j <= i + L) continue; var u = t[j - 1], v = t[j], add = c(u, s) + c(e, v) - c(u, v), ad2 = L > 1 ? c(u, e) + c(s, v) - c(u, v) : 1e9; if (cut - add > bg) { bg = cut - add; bj = j; rv = false; } if (cut - ad2 > bg) { var ex = 0; for (var q = i; q < i + L - 1; q++) ex += M[t[q + 1] * n + t[q]] - M[t[q] * n + t[q + 1]]; if (cut - ad2 - ex > bg) { bg = cut - ad2 - ex; bj = j; rv = true; } } }
        if (bj >= 0) { var run = t.splice(i, L); if (rv) run.reverse(); t.splice.apply(t, [bj > i ? bj - L : bj, 0].concat(run)); go = true; }
      }
      var F = new Float64Array(m), R = new Float64Array(m); for (i = 1; i < m; i++) { F[i] = F[i - 1] + M[t[i - 1] * n + t[i]]; R[i] = R[i - 1] + M[t[i] * n + t[i - 1]]; }
      out: for (i = fix; i < m - 1; i++) for (j = i + 1; j < m; j++) { var d = c(t[i - 1], t[i]) + c(t[j], t[j + 1]) - c(t[i - 1], t[j]) - c(t[i], t[j + 1]) + (F[j] - F[i]) - (R[j] - R[i]); if (d > 1e-4) { for (var x = i, y = j; x < y; x++, y--) { var w = t[x]; t[x] = t[y]; t[y] = w; } go = true; break out; } }
    }
    return t;
  }
  function tour(M, n, set, fix, ms, rnd) {
    var left = new Set(set), t = [fix ? 0 : set[0]]; left.delete(t[0]);
    while (left.size) { var u = t[t.length - 1], b = -1, bd = Infinity; left.forEach(function (v) { if (M[u * n + v] < bd) { bd = M[u * n + v]; b = v; } }); if (b < 0) b = left.values().next().value; t.push(b); left.delete(b); }
    t = improve(M, n, t, fix); var best = t.slice(), bl = len(M, n, best), end = Date.now() + ms; if (t.length < 5) return best;
    while (Date.now() < end) { /* shake a small stretch loose and tidy up again */
      var m = best.length, a = fix + Math.floor(rnd() * (m - fix - 2)), w = Math.min(m - a - 1, 50), b1 = a + 1 + Math.floor(rnd() * w), c = Math.min(m, b1 + 1 + Math.floor(rnd() * 50)), q = best.slice(0, a).concat(best.slice(b1, c), best.slice(a, b1), best.slice(c));
      q = improve(M, n, q, fix); var l = len(M, n, q); if (l < bl - 1e-3) { bl = l; best = q; }
    }
    return best;
  }
  /* job: { stops: [{id,x,y,g}], start: {x,y}|null, need: how many, mode: 'road'|'air' }. g groups alternatives: one of each group is enough. */
  function plan(job, say) {
    var i, j, k, r, s, u, v, d, o, was, inn, bc, bs, bi, bj;
    var P = (job.start ? [{ id: null, x: job.start.x, y: job.start.y }] : []).concat(job.stops.map(function (s) { return { id: s.id, x: s.x, y: s.y, g: s.g }; })), fix = job.start ? 1 : 0, n = P.length, seed = 7, rnd = function () { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }, ms = job.ms || 1200;
    if (say) say('roads'); var M = matrix(P, job.mode); if (say) say('order'); var all = P.map(function (_, i) { return i; }), set = all;
    if (P.some(function (p) { return p.g; })) { /* start with one of each, then keep swapping in a closer one */
      var by = {}; for (var i = fix; i < n; i++) (by[P[i].g || i] = by[P[i].g || i] || []).push(i); var mid = fix ? P[0] : { x: 0, y: 0 }; if (!fix) P.forEach(function (p) { mid.x += p.x / n; mid.y += p.y / n; });
      var t = tour(M, n, (fix ? [0] : []).concat(Object.keys(by).map(function (k) { return by[k].reduce(function (a, b) { return Math.hypot(P[a].x - mid.x, P[a].y - mid.y) < Math.hypot(P[b].x - mid.x, P[b].y - mid.y) ? a : b; }); })), fix, 100, rnd);
      for (var r = 0; r < 12; r++) { var was = len(M, n, t); Object.keys(by).forEach(function (k) { var at = t.findIndex(function (x) { return by[k].indexOf(x) >= 0; }), base = t.slice(); base.splice(at, 1); var bc = Infinity, bt = t; by[k].forEach(function (c) { for (var j = fix; j <= base.length; j++) { var u = base[j - 1], v = base[j], d = (u === undefined ? 0 : M[u * n + c]) + (v === undefined ? 0 : M[c * n + v]) - (u === undefined || v === undefined ? 0 : M[u * n + v]); if (d < bc) { bc = d; bt = base.slice(); bt.splice(j, 0, c); } } }); t = bt; }); t = improve(M, n, t, fix); if (len(M, n, t) > was - .5) break; }
      set = t;
    }
    var T = tour(M, n, set, fix, job.need && job.need < set.length - fix ? 300 : ms, rnd);
    if (job.need && job.need < T.length - fix) { /* only some are needed: keep dropping whichever saves the most travel */
      while (T.length - fix > job.need) { var k = Math.max(1, Math.floor((T.length - fix - job.need) / 25)); for (; k > 0; k--) { var bs = -1, bi = fix; for (i = fix; i < T.length; i++) { var u = T[i - 1], v = T[i + 1], s = (u === undefined ? 0 : M[u * n + T[i]]) + (v === undefined ? 0 : M[T[i] * n + v]) - (u === undefined || v === undefined ? 0 : M[u * n + v]); if (s > bs) { bs = s; bi = i; } } T.splice(bi, 1); } T = improve(M, n, T, fix); }
      /* then trade a kept stop for a skipped one whenever that is shorter */
      for (r = 0; r < 8; r++) { was = len(M, n, T); var inn = new Set(T); for (var o = fix; o < n; o++) if (!inn.has(o)) { bc = Infinity; var bj = 0; for (var j = fix; j <= T.length; j++) { u = T[j - 1]; v = T[j]; var d = (u === undefined ? 0 : M[u * n + o]) + (v === undefined ? 0 : M[o * n + v]) - (u === undefined || v === undefined ? 0 : M[u * n + v]); if (d < bc) { bc = d; bj = j; } } bs = -1; bi = -1; for (i = fix; i < T.length; i++) { u = T[i - 1]; v = T[i + 1]; s = (u === undefined ? 0 : M[u * n + T[i]]) + (v === undefined ? 0 : M[T[i] * n + v]) - (u === undefined || v === undefined ? 0 : M[u * n + v]); if (s > bs && i !== bj && i !== bj - 1) { bs = s; bi = i; } } if (bi >= 0 && bs > bc + .5) { inn.delete(T[bi]); inn.add(o); T.splice(bj, 0, o); T.splice(bi >= bj ? bi + 1 : bi, 1); } } T = tour(M, n, T, fix, 150, rnd); if (len(M, n, T) > was - .5) break; }
    }
    if (say) say('draw'); var legs = []; for (i = 1; i < T.length; i++) legs.push(leg(P[T[i - 1]], P[T[i]], job.mode));
    return { order: T.slice(fix).map(function (i) { return P[i].id; }), legs: legs, seconds: Math.round(len(M, n, T)), metres: Math.round(legs.reduce(function (a, l) { return a + l.m; }, 0)) };
  }
  function leg(a, b, mode) {
    var line = Math.hypot(a.x - b.x, a.y - b.y), straight = { p: [[a.x, a.y], [b.x, b.y]], m: line, off: mode !== 'air' }; if (mode === 'air' || line < 60) return straight;
    var s = a.s || snap(a.x, a.y), e = b.s || snap(b.x, b.y); if (s.n < 0 || e.n < 0) return straight; dijkstra(s.n, null, e.n); if (dist[e.n] === Infinity || dist[e.n] + off(s.d) + off(e.d) > line / 4 + 90) return straight;
    var pts = [], u = e.n; while (u !== s.n) { var g = prev[u], q = []; for (var k = G.at[g]; k < G.at[g + 1]; k++) q.push([G.geo[k * 2] / 2 - 16384, 16384 - G.geo[k * 2 + 1] / 2]); q.unshift([G.X[G.A[g]], G.Y[G.A[g]]]); if (G.B[g] === u) { q.reverse(); u = G.A[g]; } else u = G.B[g]; pts = pts.concat(pts.length ? q.slice(1) : q); }
    pts.reverse(); if (!pts.length) return straight; var m = 0; pts.unshift([a.x, a.y]); pts.push([b.x, b.y]); /* the first and last stretch run between the stop and its nearest road */ for (var i = 1; i < pts.length; i++) m += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { p: pts.map(function (p) { return [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2]; }), m: m, far: s.d > 120 || e.d > 120 };
  }
  root.PLAN = { open: open, plan: plan };
})(typeof self !== 'undefined' ? self : globalThis);
