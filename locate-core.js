/* Turns a photo of the in-game map into a place on ours. Runs on the device; the photo is never uploaded. */
(function (root) {
  'use strict';
  root.LOCATE = {
    open: function (ab) {
      var v = new DataView(ab), N = v.getUint32(0, true), K = v.getUint32(4, true), p = 8, st = new Uint32Array(K + 1), i; for (i = 0; i <= K; i++, p += 4) st[i] = v.getUint32(p, true);
      var cent = new Uint8Array(ab.slice(p, p += K * 128)), pos = new Float32Array(N * 4); for (i = 0; i < N; i++, p += 8) { pos[i * 4] = v.getUint16(p, true) / 2; pos[i * 4 + 1] = v.getUint16(p + 2, true) / 2; pos[i * 4 + 2] = v.getUint16(p + 4, true) / 32; pos[i * 4 + 3] = v.getUint16(p + 6, true) / 65535 * 6.283185307; }
      var pk = new Uint8Array(ab, p), desc = new Uint8Array(N * 128); for (i = 0; i < N * 64; i++) { desc[i * 2] = (pk[i] & 15) << 4; desc[i * 2 + 1] = pk[i] >> 4 << 4; }
      return { pos: pos, desc: desc, cent: cent, start: st };
    },
    /* red: Float32Array 0..1 of the photo's red channel. Water is dark in red and land is light, whatever the time of day. */
    find: function (ix, red, w, h, say) {
      var best = { n: 0 };
      [1.3, 1, 1.65].some(function (t) { /* the 3D view is squashed from top to bottom: try stretching it back */
        if (say) say(); var H = Math.round(h * t), im = red; if (t !== 1) { im = new Float32Array(w * H); for (var y = 0; y < H; y++) { var f = Math.min(h - 1.001, y / t), a = f | 0, u = f - a; for (var x = 0; x < w; x++) im[y * w + x] = red[a * w + x] * (1 - u) + red[(a + 1) * w + x] * u; } }
        var q = SIFT.detect(im, w, H, { contrast: .012, max: 2600, up: w < 1100 }), M = SIFT.match(q, ix, 14, .84), r = SIFT.agree(q, ix, M, w); r.t = t; r.good = M.length; r.kp = q.n;
        if (r.n > best.n) best = r; return best.n >= 24;
      });
      if (!best.f || best.n < 10) return { ok: false, n: best.n };
      var g = best.f, T = best.t; return { ok: true, n: best.n, good: best.good, at: function (x, y) { var r = g(x, y * T); return [r[0] - 16384, 16384 - r[1]]; } };
    }
  };
})(typeof self !== 'undefined' ? self : globalThis);
