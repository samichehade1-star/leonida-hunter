/* Heavy work off the main thread: matching photos and planning routes. */
importScripts('sift.js', 'locate-core.js', 'plan.js');
var index = null, roads = null, last = null;
function file(u) { return fetch(u).then(function (r) { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }); }
onmessage = function (e) {
  var d = e.data, back = function (m) { m.id = d.id; postMessage(m); }, fail = function (x) { console.error(x); back({ error: String(x && x.message || x) }); };
  if (d.at) { back({ done: last ? last.at(d.at[0], d.at[1]) : null }); return; }
  if (d.photo) (index ? Promise.resolve() : file('match.bin').then(function (b) { index = LOCATE.open(b); })).then(function () {
    var n = 0; last = LOCATE.find(index, d.photo, d.w, d.h, function () { back({ step: ++n }); }); back({ done: { ok: last.ok, n: last.n } });
  }).catch(fail);
  if (d.job) (roads ? Promise.resolve() : file('roads.bin').then(function (b) { PLAN.open(b); roads = true; })).then(function () { back({ done: PLAN.plan(d.job, function (s) { back({ step: s }); }) }); }).catch(fail);
};
