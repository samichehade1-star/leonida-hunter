/* Data, search, lists, places, trophies, routes and "find me". */
(function () {
  'use strict';
  var RAW = 'https://raw.githubusercontent.com/rolux/', API = 'https://api.gtadb.org/', KEY = '&key=leonida-map';
  var $ = function (s) { return document.querySelector(s); }, phone = matchMedia('(max-width: 760px)');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function plural(n, w) { return n.toLocaleString() + ' ' + w + (n === 1 ? '' : 's'); }

  /* group: [name, colour, [[id, label, icon, shop types / place groups, landmark tags]]] */
  var GROUPS = [
    ['Sights', '#0f7a70', [['sight', 'Landmarks', 'landmark', 'waink', 'landmark'], ['curio', 'Curiosities and sculptures', 'generic', '', 'curiosity curiosities sculpture'], ['nature', 'Parks and nature', 'flowers', '', 'park statepark natural naturalfeature'], ['inside', 'Buildings you can enter', 'residential', '', 'enterable'], ['race', 'Races', 'racing', 'racing', 'racetrack'], ['golf', 'Golf', 'golf', '', 'golf']]],
    ['Weapons and safety', '#b3322c', [['guns', 'Gun shops', 'guns', 'ammunation', ''], ['range', 'Shooting ranges', 'gunrange', 'shootingrange', ''], ['police', 'Police', 'police', '', 'police'], ['hospital', 'Hospitals', 'hospital', '', 'hospital']]],
    ['Vehicles', '#2563b8', [['gas', 'Gas stations', 'gas', 'gasstation', ''], ['charge', 'Vehicle chargers', 'charger', 'vehiclechargepoint', ''], ['mod', 'Mod shops and repair', 'modshop', 'modshop bikemodshop autorepairgarage', ''], ['spray', "Pay 'n' Spray", 'paynspray', 'payandspray', ''], ['wash', 'Car washes', 'carwash', 'carwash', ''], ['impound', 'Impounds', 'impound', 'impound', ''], ['rental', 'Rentals', 'garage', 'rental_vehicles', '']]],
    ['Money and property', '#4a7422', [['atm', 'ATMs', 'atm', 'atm', ''], ['bank', 'Banks', 'bank', 'bank', ''], ['pawn', 'Pawn shops', 'pawn', 'pawn pawnweapon jewelrypawn electronicspawn', ''], ['loan', 'Loans', 'loans', 'loan', ''], ['property', 'Property and garages', 'garage', 'realestate', 'safehouse']]],
    ['Shops', '#7a43b0', [['clothes', 'Clothes', 'casual', 'clothing clothesformal clothessports clothesthrift', ''], ['shoes', 'Shoes', 'shoes', 'shoe', ''], ['jewels', 'Jewellery', 'jewels', 'jewelry', ''], ['conv', 'Convenience', 'convenience', 'convenience bargainstore', ''], ['tech', 'Electronics', 'electronics', 'electronics', ''], ['liquor', 'Liquor', 'liquor', 'liquor', ''], ['gifts', 'Souvenirs', 'souvenirs', 'souvenir', ''], ['other', 'Other shops', 'retail', '0x3f50f40f', '']]],
    ['Food and nightlife', '#b0540c', [['food', 'Cafes and restaurants', 'food', 'deli counter', ''], ['fast', 'Fast food and drive-thru', 'fastfood', 'fastfood drivethru fastfooddrivethru', ''], ['street', 'Street food and juice', 'streetfood', 'kiosk foodtruck juicebar', ''], ['bar', 'Bars', 'bar', 'bar bartankard', ''], ['club', 'Clubs', 'nightclub', 'nightclub stripclub', '']]],
    ['Personal care', '#a83279', [['hair', 'Hair', 'hair', 'barber', ''], ['tattoo', 'Tattoos', 'tattoos', 'tattoo', ''], ['gym', 'Gyms', 'gym', 'gym', '']]],
    ['Getting around', '#4b5b6b', [['bus', 'Bus stops', 'bus', 'bus_stop', ''], ['train', 'Train stations', 'train', 'train_station', ''], ['marina', 'Marinas', 'marina', '', 'marina'], ['airport', 'Airports', 'airport', '', 'airport'], ['hotel', 'Hotels', 'hotel', '', 'hotel']]]
  ];
  /* things to find come first; finds.js holds them */
  var FINDS = window.LEONIDA_FINDS, TROPHIES = window.LEONIDA_TROPHIES;
  var HUNT = ['Collectibles', 'Collectible cards', 'Unique weapons and vehicles', 'Secrets and easter eggs', 'Loot and robberies', 'Missions and events', 'Stunts and activities', 'WAiNK scans'].map(function (h, i) {
    return [h, '', FINDS.cats.filter(function (c) { return c[3] === i; }).map(function (c) { return [c[0], c[1], c[2], '', '']; }), true];
  });
  GROUPS = HUNT.concat(GROUPS);
  /* one white symbol per group for the side bar, like the filters on the game's map */
  var RAIL = ['<circle cx="10" cy="9.500" r="7.500"/><path d="m15 15 6.500 6.500" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>', '<path d="m3 6 9-3 5 15-9 3z"/><path d="M15 4h6v15h-2.500z"/>', '<path d="M1.500 6H22v6h-8l-1.200 3.500H10L8.500 21H3l2-9H1.500z"/>', '<path fill-rule="evenodd" d="M1 12c5.500-9 16.500-9 22 0-5.500 9-16.500 9-22 0zm11 4.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9z"/>', '<path fill-rule="evenodd" d="M8 1.500h8L14.500 6c4 2 6.500 6.500 6.500 10.500 0 4-3 6-9 6s-9-2-9-6C3 12.500 5.500 8 9.500 6zM11 9v1.500c-3 .5-3 4.500 0 5v1.500l-2-.7v2l2 .5V20h2v-1.200c3-.6 3-4.600 0-5.200v-1.700l1.800.6v-2l-1.800-.4V9z"/>', '<path d="M5 2h2.500v20H5zM9 3.500c4-2 7 2 11 0v9c-4 2-7-2-11 0z"/>', '<path d="M1.500 20.500h21V5C18 6 14.500 18.500 1.500 18.500z"/>', '<path fill-rule="evenodd" d="M2 6h5l2-3h6l2 3h5v14H2zm10 11a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9z"/>', '<path d="M2 4c4-1 7 0 9 2v15c-2-2-5-3-9-2zM22 4c-4-1-7 0-9 2v15c2-2 5-3 9-2z"/>', '<path d="M12 1.500 21 5v7c0 5-4 8.500-9 10.500C7 20.500 3 17 3 12V5z"/>', '<path fill-rule="evenodd" d="M2 12.500 5 6h14l3 6.500V19h-3v2h-3v-2H8v2H5v-2H2zm4.500 2.500a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zm11 0a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z"/>', '<path d="M12 1.500 22 7v2.500H2V7zM4 11h3v7H4zM10.500 11h3v7h-3zM17 11h3v7h-3zM2 19.500h20v3H2z"/>', '<path d="M8 3 1.500 7 4 11.500 7 10v11h10V10l3 1.500L22.500 7 16 3c-1 3-7 3-8 0z"/>', '<path d="M4 2v7a3 3 0 0 0 2 3v10h3V12a3 3 0 0 0 2-3V2H9.500v6h-1V2h-2v6h-1V2zM20 2c-4 1-5 5-5 11h2.500v9H20z"/>', '<path d="M1 9.500h2v5H1zM4 6.500h3.500v11H4zM16.500 6.500H20v11h-3.500zM21 9.500h2v5h-2zM7.500 10.500h9v3h-9z"/>', '<path fill-rule="evenodd" d="M4 3h16v16h-1.500v2.500h-3V19h-7v2.500h-3V19H4zm2 3v6h12V6zm1.500 10.500a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600zm9 0a1.300 1.300 0 1 0 0-2.600 1.300 1.300 0 0 0 0 2.600z"/>'];
  var cats = {}, byType = {}, byTag = {};
  GROUPS.forEach(function (gr) { gr[2].forEach(function (c) {
    var o = cats[c[0]] = { id: c[0], name: c[1], icon: c[2], color: PINS.color(c[0]), hunt: !!gr[3], list: [] };
    c[3].split(' ').forEach(function (t) { if (t) byType[t] = o; }); c[4].split(' ').forEach(function (t) { if (t) byTag[t] = o; });
  }); });
  var plain = { id: 'place', name: 'Building', icon: 'generic', color: PINS.color('place') }, town = { id: 'town', name: 'Area', icon: 'generic', color: PINS.color('town') }, goal = { id: 'me', name: 'Trophy location', icon: 'generic', color: PINS.color('me') };
  var CARDS = HUNT[1][2].map(function (c) { return c[0]; });

  /* ---- remembered on this device ---- */
  var mem = { on: null, group: 0, saved: {}, found: {}, earned: {}, hide: false, me: null, spoil: false, run: null, tab: 'map' }, STORE = 'leonida-hunter';
  try {
    var old = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (!old) { var v1 = JSON.parse(localStorage.getItem('leonida') || '{}'); old = { found: v1.found || {}, saved: v1.saved || {} }; } /* bring over what was marked in Leonida Map */
    Object.assign(mem, old);
  } catch (e) {}
  if (!mem.on) mem.on = ['flamingo', 'treasure', 'watch', 'under', 'uweapon', 'uvehicle', 'egg', 'stunt', 'bridge', 'gang', 'smash', 'home'].concat(CARDS);
  function keep() { try { localStorage.setItem(STORE, JSON.stringify(mem)); } catch (e) {} }
  var on = new Set(mem.on.filter(function (c) { return cats[c]; }));

  var all = [], byId = {}, towns = [], marks = [], tab = 'map', openCat = null, chosen = null, picking = null, special = null;
  var map = LeonidaMap($('#map'), { tap: tap, hover: hover, move: remember });
  function remember() { var c = map.cam; try { history.replaceState(null, '', '#' + [Math.round(c.x), Math.round(c.y), c.z.toFixed(1)].concat(chosen ? [encodeURIComponent(chosen.id)] : []).join(',')); } catch (e) {} }

  /* ---- load ---- */
  function get(u) { return fetch(u).then(function (r) { if (!r.ok) throw Error(r.status); return r.json(); }); }
  function load() {
    refresh(); draw();
    Promise.all([get(RAW + 'gtageolib/main/data/places.json'), get(RAW + 'gtadb.org/main/map/data/6/landmarks.json'), get(RAW + 'gtadb.org/main/leonida/data/place_labels.json')]).then(function (d) { build(d[0], d[1], d[2]); }).catch(function (e) { console.warn('shops and labels unavailable', e); openLink(); });
  }
  function openLink() { if (linked && byId[linked] && !stack.length) show(byId[linked], true); linked = null; }
  function near(a, b, m) { return Math.abs(a.x - b.x) < m && Math.abs(a.y - b.y) < m; }
  function norm(s) { return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 65521; return h; }
  function add(p) { all.push(p); byId[p.id] = p; p.icon = p.cat.icon; p.color = p.cat.color; p.rank = hash(p.id); p.key = norm(p.name + ' ' + p.addr + (p.tips ? ' ' + p.cat.name + ' ' + p.tips.join(' ') : '')); p.found = !!mem.found[p.id]; if (p.cat.list) p.cat.list.push(p); }
  FINDS.items.forEach(function (r) {
    var c = cats[FINDS.cats[r[0]][0]]; add({ id: r[7], cat: c, x: r[1], y: r[2], name: r[3], addr: '', tips: r[4], pics: r[5].map(shot), both: !!r[6] });
  });
  function shot(s) { return (s[0] === 'g' ? 'https://tiles.gta6.gg/media/gtavi/' : 'https://gta6.fbritoferreira.com/screenshots/') + s.slice(2); }

  function build(P, L, T) {
    marks = Object.keys(L).filter(function (k) { return L[k][1].length; }).map(function (k) {
      var v = L[k], i = v[0].indexOf(', '), n = i < 0 ? v[0] : v[0].slice(0, i);
      var guess = /\?$/.test(n) && n !== '?' || v[6].indexOf('unconfirmed') >= 0; if (n !== '?') n = n.replace(/\s*\?+$/, '');
      return { id: k, guess: guess, name: n, addr: i < 0 ? '' : v[0].slice(i + 2), x: v[1][0], y: v[1][1], pic: v[2].length ? v[8][1] : 0, real: v[3], realPic: v[5].length ? v[8][2] : 0, tags: v[6].map(function (t) { return t.replace(/^#/, ''); }) };
    });
    var grid = {}; marks.forEach(function (m) { var k = Math.floor(m.x / 100) + ',' + Math.floor(m.y / 100); (grid[k] = grid[k] || []).push(m); });
    function around(p, dist) { var r = [], a = Math.floor(p.x / 100), b = Math.floor(p.y / 100); for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) r = r.concat(grid[(a + i) + ',' + (b + j)] || []); return r.filter(function (m) { return near(m, p, dist); }).sort(function (m, n) { return Math.hypot(m.x - p.x, m.y - p.y) - Math.hypot(n.x - p.x, n.y - p.y); }); }

    P.places.forEach(function (r) {
      if (r[4] !== null && P.types[r[4]] === 'waink') return;
      var type = r[4] === null ? P.groups[r[3]] : P.types[r[4]], cat = byType[type] || cats.other, name = r[5] === null ? '' : P.strings[r[5]];
      var p = { x: r[0], y: r[1], cat: cat, name: name || cat.name.replace(/s$/, ''), addr: '' };
      /* several doors or platforms of one place become one marker */
      var gap = cat.id === 'train' ? 250 : cat.id === 'atm' ? 6 : name ? 45 : 12;
      if (cat.list.some(function (q) { return q.name === p.name && near(p, q, gap); })) return;
      var first = norm(p.name).split(' ')[0], m = around(p, 60).filter(function (m) { return norm(m.name).split(' ')[0] === first; })[0];
      if (m && name) { m.used = true; p.pic = m.pic; p.real = m.real; p.realPic = m.realPic; p.mark = m.id; p.addr = m.addr; }
      else { var n = around(p, 90).filter(function (m) { return m.addr; })[0]; if (n) p.addr = n.addr.split(', ').slice(-2).join(', '); }
      p.id = cat.id + '_' + Math.round(p.x) + '_' + Math.round(p.y); add(p);
    });
    marks.forEach(function (m) {
      if (m.name === '?' || m.used) return;
      var cat = null; if (!m.tags.some(function (t) { return t === 'demolished' || t.indexOf('not-on-the-map') > 0; })) m.tags.forEach(function (t) { if (!cat || cat.id === 'inside') cat = byTag[t] || cat; });
      if (cat && cat.list.some(function (q) { return near(q, m, 60) && norm(q.name) === norm(m.name); })) return;
      m.cat = cat || plain; m.mark = m.id; add(m);
    });
    Object.keys(cats).forEach(function (c) { cats[c].list.sort(function (a, b) { return a.name.localeCompare(b.name, undefined, { numeric: true }); }); });

    towns = T.labels.map(function (l) { return { id: 'area_' + norm(l.name).replace(/ /g, '-'), name: l.name, kind: l.kind, x: l.point[0], y: l.point[1], min: l.minZoom, area: l.boxArea, cat: town, icon: 'generic', color: town.color, addr: '', key: norm(l.name) }; });
    var rank = { municipality: 0, 'major natural': 1, ocean: 2, county: 3, locality: 4, district: 5, area: 6 };
    map.labels(towns.map(function (t) {
      var big = t.kind === 'municipality' || t.kind === 'major natural';
      return { name: t.name, kind: t.kind, x: t.x, y: t.y, min: t.kind === 'county' ? 1.6 : big ? Math.min(t.min, 2.4) - .8 : t.kind === 'ocean' ? -2 : t.min + .5, max: t.kind === 'county' ? 3 : big ? 5.2 : 9, r: rank[t.kind] === undefined ? 7 : rank[t.kind], a: t.area };
    }).sort(function (a, b) { return a.r - b.r || b.a - a.a; }));

    $('#q').placeholder = 'Search ' + (Math.floor(all.length / 100) * 100).toLocaleString() + '+ places';
    refresh(); draw();
    openLink();
  }
  function refresh() {
    var pts = [];
    if (special) pts = special.slice();
    else if (tab === 'mine') pts = all.filter(function (p) { return mem.saved[p.id] || p.found; });
    else on.forEach(function (c) { cats[c].list.forEach(function (p) { if (!(mem.hide && p.found)) pts.push(p); }); });
    pts.sort(function (a, b) { return a.rank - b.rank; }); map.points(pts);
  }

  /* ---- lists ---- */
  var ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5"/></svg>', BACK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5"/></svg>';
  var CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h12v2h4v3c0 3-2 5-5 5.500-.8 1.700-2 2.800-3.500 3.300V19H17v3H7v-3h3.500v-3.200C9 15.300 7.800 14.200 7 12.500 4 12 2 10 2 7V4h4zm0 4H4v1c0 1.500.8 2.600 2 3zm12 4c1.200-.4 2-1.500 2-3V6h-2z"/></svg>';
  function row(p, extra) { return '<button type="button" class="row' + (p.found ? ' found' : '') + '" data-id="' + esc(p.id) + '">' + PINS.html(p.cat) + '<span class="txt"><b>' + esc(p.name) + '</b><small>' + esc(extra || p.tips && p.tips[0] || p.addr || p.cat.name) + '</small></span></button>'; }
  function rows(list, max, extra) { return '<div class="rows">' + list.slice(0, max).map(function (p) { return row(p, extra && extra(p)); }).join('') + (list.length > max ? '<p class="note">Showing the first ' + max + ' of ' + list.length.toLocaleString() + '. Search to narrow it down.</p>' : '') + '</div>'; }
  var TOWNS = ['Vice City', 'Vice Beach', 'Port Gellhorn', 'Ambrosia', 'Leonida Keys', 'Grassrivers', 'Mount Kalaga National Park', 'Key Lento', 'Waning Sands', 'Hamlet', 'Capri', 'Watson Bay'];
  function got(list) { return list.filter(function (p) { return p.found; }).length; }
  function bar(n, of) { return '<div class="bar" role="img" aria-label="' + n + ' of ' + of + '"><i style="width:' + Math.min(100, n / of * 100).toFixed(1) + '%"></i></div>'; }

  function search(q) {
    var w = norm(q).split(' ');
    return towns.concat(all).map(function (p) {
      if (!w.every(function (x) { return p.key.indexOf(x) >= 0; })) return null;
      var n = norm(p.name), s = n === w.join(' ') ? 0 : n.indexOf(w[0]) === 0 ? 1 : (' ' + n).indexOf(' ' + w[0]) >= 0 ? 2 : 4;
      return { p: p, s: s + (p.cat === town ? -.5 : p.cat === plain ? .5 : 0) + (p.guess ? 3 : 0) };
    }).filter(Boolean).sort(function (a, b) { return a.s - b.s || a.p.name.length - b.p.name.length; }).map(function (r) { return r.p; });
  }
  function draw(top) {
    var el = $('#list'), q = $('#q').value.trim(), h = '', y = el.scrollTop, rail = $('#rail');
    rail.hidden = tab !== 'map' || !!q || !!openCat;
    if (q) {
      var hits = search(q), kinds = Object.keys(cats).filter(function (c) { return cats[c].list.length && norm(cats[c].name).indexOf(norm(q)) >= 0; });
      h = kinds.map(function (c) { return '<div class="group">' + catRow(cats[c]) + '</div>'; }).join('') + (hits.length ? rows(hits, 60) : kinds.length ? '' : '<p class="note">No places match “' + esc(q) + '”. Try a shorter word or a town name.</p>');
    } else if (tab === 'trophies') h = trophyList();
    else if (tab === 'mine') {
      var found = all.filter(function (p) { return p.found; }), saved = all.filter(function (p) { return mem.saved[p.id]; });
      h = '<div class="progress"><b>' + found.length.toLocaleString() + '</b> found, ' + saved.length.toLocaleString() + ' saved<label class="check"><input type="checkbox" id="hide"' + (mem.hide ? ' checked' : '') + '> Hide found places on the map</label></div>';
      h += saved.length ? '<h2 class="part">Saved</h2>' + rows(saved, 200) : '';
      h += found.length ? '<h2 class="part">Found</h2>' + rows(found, 200) : '';
      if (!saved.length && !found.length) h += '<p class="note">Nothing here yet. Open any place on the map and choose Save or Got it, and it will appear in this list.</p>';
    } else if (openCat) {
      var c = cats[openCat], n = got(c.list), left = c.list.filter(function (p) { return !p.found; }).concat(c.list.filter(function (p) { return p.found; }));
      h = '<button type="button" class="back" data-back>' + BACK + 'All categories</button><h2 class="list-title">' + PINS.html(c) + c.name + '</h2><div class="pad">' + (c.hunt ? '<p class="sub">' + n + ' of ' + c.list.length + ' found</p>' + bar(n, c.list.length) : '<p class="sub">' + plural(c.list.length, 'place') + '</p>') + (c.list.length - n > 1 && c.list.length < 500 ? '<button type="button" class="btn main wide" data-route="' + c.id + '">Plan the best route</button>' : '') + '</div>' + rows(left, 400);
    } else {
      var gi = Math.min(mem.group, GROUPS.length - 1), gr = GROUPS[gi], ids = gr[2].map(function (c) { return c[0]; }).filter(function (c) { return cats[c].list.length; }), any = ids.some(function (c) { return on.has(c); }), sum = 0, g = 0;
      ids.forEach(function (c) { sum += cats[c].list.length; g += got(cats[c].list); });
      rail.innerHTML = GROUPS.map(function (gr, i) { return '<button type="button" data-g="' + i + '" class="' + (gr[2].some(function (c) { return on.has(c[0]); }) ? 'lit' : '') + '" aria-pressed="' + (i === gi) + '" aria-label="' + gr[0] + '" title="' + gr[0] + '"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + RAIL[i] + '</svg></button>'; }).join('');
      h = '<header class="ghead"><div><h2>' + gr[0] + '</h2><p class="sub">' + (gr[3] ? g.toLocaleString() + ' of ' + sum.toLocaleString() + ' found' : plural(sum, 'place')) + '</p></div>' + (ids.length ? '<button type="button" class="quiet" data-group="' + gi + '">' + (any ? 'Hide all' : 'Show all') + '</button>' : '') + '</header>' + (ids.length ? '<div class="group">' + ids.map(function (c) { return catRow(cats[c]); }).join('') + '</div>' : '<p class="note">Shops and services need an internet connection the first time.</p>');
      if (towns.length) h += '<h2 class="part">Jump to</h2><div class="towns">' + TOWNS.map(function (t) { return '<button type="button" data-town="' + t + '">' + t.replace(' National Park', '') + '</button>'; }).join('') + '</div>';
    }
    el.innerHTML = h; el.scrollTop = top ? 0 : y;
  }
  function catRow(c) { return '<div class="cat"><button type="button" class="on" data-cat="' + c.id + '" aria-pressed="' + on.has(c.id) + '">' + PINS.html(c) + '<span class="name">' + c.name + '</span><span class="num">' + (c.hunt ? got(c.list) + '/' : '') + c.list.length + '</span></button><button type="button" class="open" data-open="' + c.id + '" aria-label="List ' + c.name + '">' + ARROW + '</button></div>'; }

  $('#rail').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var x = this.scrollLeft, y = this.scrollTop; mem.group = +b.dataset.g; keep(); draw(true); this.scrollLeft = x; this.scrollTop = y; this.children[mem.group].focus({ preventScroll: true }); });
  $('#list').addEventListener('click', function (e) {
    var b = e.target.closest('button'), d = b && b.dataset; if (!b) return;
    if (d.id) { var p = byId[d.id] || towns.find(function (t) { return t.id === d.id; }); if (p.cat === town) goTown(p); else show(p); return; }
    if (d.trophy) { trophy(d.trophy); return; }
    if ('spoil' in d) { mem.spoil = !mem.spoil; keep(); draw(); return; }
    if (d.town) { goTown(towns.find(function (t) { return t.name === d.town; })); return; }
    if (d.route) { planner({ title: cats[d.route].name, c: [d.route], m: AIR[d.route] ? 'air' : 'road' }); return; }
    if ('back' in d) { openCat = null; draw(true); return; }
    if (d.open) { openCat = d.open; $('#q').value = ''; setTab('map'); on.add(d.open); }
    if (d.cat) { if (on.has(d.cat)) on.delete(d.cat); else on.add(d.cat); }
    if (d.group) { var ids = GROUPS[d.group][2].map(function (c) { return c[0]; }), any = ids.some(function (c) { return on.has(c); }); ids.forEach(function (c) { if (any) on.delete(c); else on.add(c); }); }
    mem.on = Array.from(on); keep(); refresh(); draw(!!d.open);
    var again = d.cat ? '[data-cat="' + d.cat + '"]' : d.group ? '[data-group]' : '[data-back]', f = $('#list ' + again); if (f) f.focus({ preventScroll: true });
  });
  var AIR = { bridge: 1, knife: 1, base: 1, para: 1, heli: 1, under: 1, treasure: 1, wreck: 1 };
  $('#list').addEventListener('change', function (e) { if (e.target.id === 'hide') { mem.hide = e.target.checked; keep(); refresh(); } });
  $('#q').addEventListener('input', function () { draw(true); });
  $('#q').addEventListener('focus', function () { sheet(0); });
  $('#q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { var f = $('#list .row'); if (f) { e.preventDefault(); this.blur(); f.click(); } } });
  function setTab(t) { tab = t; document.querySelectorAll('[data-tab]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === t); }); }
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { setTab(b.dataset.tab); openCat = null; $('#q').value = ''; refresh(); draw(true); if (at === 2) sheet(1); }; });
  function goTown(t) { sheet(2); map.fly(t.x, t.y, Math.max(1, Math.min(5, 15.2 - Math.log2(Math.sqrt(t.area)) + (phone.matches ? -.9 : 0)))); }

  /* ---- pages in the panel. Each entry draws itself; Back returns to the one before. ---- */
  var stack = [], pane = $('#detail');
  function open(page) { stack.push(page); render(true); }
  function render(top) {
    var pg = stack[stack.length - 1]; $('#browse').hidden = !!pg; pane.hidden = !pg; if (!pg) { chosen = null; map.choose(null); draw(); remember(); return; }
    var y = pane.scrollTop; if (pg.kind !== 'place') { chosen = null; map.choose(null); }
    pane.innerHTML = '<button type="button" class="back" data-do="close">' + BACK + (pg.backText || 'Back') + '</button>' + pg.html(); pane.scrollTop = top ? 0 : y;
    pane.querySelectorAll('img.shot').forEach(function (i) { i.onerror = function () { (i.closest('.pic') || i).remove(); }; }); if (pg.shown) pg.shown(top);
  }
  function close() { var pg = stack.pop(); if (pg && pg.gone) pg.gone(); picks(null); map.route(null); render(false); if (!stack.length) sheet(1); }
  function clearPages() { while (stack.length) { var pg = stack.pop(); if (pg.gone) pg.gone(); } picks(null); map.route(null); }
  pane.addEventListener('click', function (e) {
    var b = e.target.closest('button'), pg = stack[stack.length - 1]; if (!b || !pg) return; var d = b.dataset;
    if (d.do === 'close') { close(); return; } if (d.id) { show(byId[d.id]); return; } if (d.do && pg.acts[d.do]) pg.acts[d.do](b, d);
  });
  pane.addEventListener('change', function (e) { var pg = stack[stack.length - 1]; if (pg && pg.change) pg.change(e.target); });

  /* ---- one place ---- */
  function photo(m, kind, v) { return RAW + 'gtadb.org/main/map/photos/6/' + m + ',' + kind + '.jpg?v=' + v; }
  /* tips read as sentences; "Gang: X; Security: High" style details become a small table */
  function howto(p) {
    if (!p.tips) return ''; var facts = [], text = p.tips.map(function (t) {
      return t.replace(/(?:^|;\s*)(Set|Gang|Security|Take value|Unlocked|Challenge|Reward|Boss|Time): ([^;]+)/g, function (m, k, v) { facts.push([k, v.trim()]); return ''; }).replace(/^[;\s]+/, '').trim();
    }).filter(Boolean);
    return (text.length ? '<div class="how"><h2>' + (HUNT[5][2].some(function (c) { return c[0] === p.cat.id; }) ? 'What happens here' : 'How to get it') + '</h2>' + text.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' : facts.length || p.pics.length ? '' : '<p class="how none">No tip or photo from players yet. The marker shows the spot.</p>') +
      (facts.length ? '<dl class="facts">' + facts.map(function (f) { return '<dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd>'; }).join('') + '</dl>' : '') +
      '<p class="trust">' + (p.both ? 'Location matches in two player-made maps' : 'Location from one player-made map') + '</p>';
  }
  function pics(p) { return (p.pics || []).map(function (u, i) { return '<a class="pic' + (i ? '' : ' hero') + '" href="' + esc(u) + '" target="_blank" rel="noopener"><img class="shot" alt="' + (i ? 'Another view of' : 'Where to find') + ' ' + esc(p.name) + '" src="' + esc(u) + '"></a>'; }).join('') + (p.pic ? '<img class="shot hero" alt="' + esc(p.name) + ' in the game" src="' + photo(p.mark, 'ig', p.pic) + '">' : ''); }
  function mark(p, yes) { p.found = yes; if (yes) mem.found[p.id] = 1; else delete mem.found[p.id]; keep(); refresh(); }
  function away(p, from) { var d = Math.hypot(p.x - from.x, p.y - from.y), a = (Math.atan2(p.x - from.x, p.y - from.y) / Math.PI * 4 + 8.5) % 8 | 0; return dist(d) + ' ' + ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][a]; }
  function dist(m) { return m < 950 ? Math.max(10, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(m < 9950 ? 1 : 0) + ' km'; }
  function time(s) { var m = Math.max(1, Math.round(s / 60)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : ''); }
  function show(p, quick) {
    if (!p) return; var pg = { kind: 'place', place: p, html: function () {
      return '<div class="info"><h1>' + esc(p.name) + '</h1><p class="kind">' + PINS.html(p.cat) + p.cat.name + (p.guess ? ' (not confirmed yet)' : '') + (mem.me ? '<span class="far">' + away(p, mem.me) + ' of you</span>' : '') + '</p>' + howto(p) + '<p class="addr">' + esc(p.addr) + '</p>' +
        '<div class="acts"><button type="button" class="btn main" data-do="found" aria-pressed="' + p.found + '">' + (p.found ? 'Got it ✓' : 'Got it') + '</button><button type="button" class="btn" data-do="way">Directions</button>' + (p.tips ? '<button type="button" class="btn" data-do="next">Next nearest</button>' : '') + '<button type="button" class="btn" data-do="save" aria-pressed="' + !!mem.saved[p.id] + '">' + (mem.saved[p.id] ? 'Saved' : 'Save') + '</button><button type="button" class="btn" data-do="link">Copy link</button></div>' + pics(p) +
        (p.real ? '<div class="irl"><h2>The real place</h2><p>' + esc(p.real) + '</p>' + (p.realPic ? '<img class="shot" loading="lazy" alt="The real place this is based on" src="' + photo(p.mark, 'rl', p.realPic) + '">' : '') + '</div>' : '') + '</div>';
    }, acts: {
      found: function () { mark(p, !p.found); render(false); },
      save: function () { if (mem.saved[p.id]) delete mem.saved[p.id]; else mem.saved[p.id] = 1; keep(); refresh(); render(false); },
      next: function (b) { var best = null, bd = 1e9; p.cat.list.forEach(function (q) { var d = Math.hypot(q.x - p.x, q.y - p.y); if (q !== p && !q.found && !seen[q.id] && d < bd) { bd = d; best = q; } }); seen[p.id] = 1; if (best) show(best); else { seen = {}; b.textContent = 'No more nearby'; } },
      way: function () { if (mem.me) directions(mem.me, p); else picks('Tap where you are starting from', function (w) { directions({ x: w[0], y: w[1] }, p); }); },
      link: function (b) { var u = location.href.split('#')[0] + '#' + [Math.round(p.x), Math.round(p.y), '5.0', encodeURIComponent(p.id)].join(','); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { b.textContent = 'Link copied'; }, function () { b.textContent = 'Copy failed'; }); setTimeout(function () { b.textContent = 'Copy link'; }, 1800); }
    }, shown: function (top) {
      chosen = p; map.choose(p); if (!top) return; if (at === 2) sheet(1); map.fly(p.x, p.y, Math.max(5, map.cam.z)); if (p.addr || p.cat === goal) return;
      get(API + 'geocode?v=1&gta=6&location=' + p.x + ',' + p.y + KEY).then(function (d) { var f = d.results && d.results[0] && d.results[0].formatted_address; if (!f) return; p.addr = f.replace(/, USA$/, '').replace(/^\w+\+\w+, /, ''); if (p.addr.indexOf(p.name + ', ') === 0) p.addr = p.addr.slice(p.name.length + 2); if (chosen === p && pane.querySelector('.addr')) pane.querySelector('.addr').textContent = p.addr; }).catch(function () {});
    } };
    if (stack.length && stack[stack.length - 1].kind === 'place') { stack.pop(); map.route(null); banner(''); } else seen = {};
    open(pg); if (!quick) pane.querySelector('.back').focus({ preventScroll: true });
  }
  var seen = {};

  /* ---- background worker ---- */
  var worker = null, jobs = {}, jobNo = 0;
  function ask(m, step, give) { return new Promise(function (ok, no) { if (!worker) { worker = new Worker('worker.js'); worker.onmessage = function (e) { var d = e.data, j = jobs[d.id]; if (!j) return; if (d.step) { if (j.step) j.step(d.step); return; } delete jobs[d.id]; if (d.error) j.no(Error(d.error)); else j.ok(d.done); }; worker.onerror = function () { Object.keys(jobs).forEach(function (k) { jobs[k].no(Error('worker')); }); jobs = {}; worker = null; }; } m.id = ++jobNo; jobs[m.id] = { ok: ok, no: no, step: step }; worker.postMessage(m, give || []); }); }

  /* ---- directions and picking a spot ---- */
  function banner(text, action, fn) { var b = $('#banner'); b.hidden = !text; if (text) { b.innerHTML = '<span>' + esc(text) + '</span>' + (action ? '<button type="button">' + action + '</button>' : ''); if (action) b.lastChild.onclick = fn; } }
  function picks(text, fn) { picking = fn || null; $('#map').classList.toggle('pick', !!fn); if (fn) { sheet(2); banner(text, 'Cancel', function () { picks(null); sheet(1); }); } else banner(''); }
  function directions(from, p) {
    banner('Finding the way…'); ask({ job: { stops: [{ id: p.id, x: p.x, y: p.y }], start: { x: from.x, y: from.y }, mode: 'road', ms: 1 } }).then(function (r) {
      if (chosen !== p) { banner(''); return; } var l = r.legs[0]; map.route(l.p); map.fit(l.p); sheet(2); banner(dist(l.m) + (l.off ? ' in a straight line. No road goes all the way' : ', about ' + time(r.seconds) + ' by road'), 'Clear', function () { map.route(null); banner(''); });
    }).catch(function () { banner('Directions could not load. Check your connection.', 'Close', function () { banner(''); }); });
  }

  /* ---- trophies ---- */
  var KINDS = [['map', 'We can guide you'], ['free', 'Do these as you play'], ['story', 'Story']];
  TROPHIES.forEach(function (t) { (t.plans || []).forEach(function (pl, i) { (pl.at || []).forEach(function (a, j) { var p = { id: 'spot_' + t.id + i + j, cat: goal, x: a[0], y: a[1], name: a[2], addr: '', tips: t.tips, pics: [], own: true }; p.icon = goal.icon; p.color = goal.color; p.rank = 0; p.found = !!mem.found[p.id]; byId[p.id] = p; }); }); });
  function planStops(pl, tid, i) {
    var out = []; (pl.c || []).forEach(function (c) { out = out.concat(cats[c] ? cats[c].list : []); }); (pl.at || []).forEach(function (a, j) { out.push(byId['spot_' + tid + i + j]); });
    (pl.find || []).forEach(function (f) { cats[f[0]].list.forEach(function (p) { if (p.name.indexOf(f[1]) === 0) out.push(p); }); }); return out;
  }
  function sum(list) { return list.reduce(function (a, c) { return a.concat(cats[c].list); }, []); }
  function setsDone() { return CARDS.filter(function (c) { return cats[c].list.every(function (p) { return p.found; }); }).length; }
  function done(t) { return t.sets ? setsDone() : t.count ? got(sum(t.count)) : null; }
  function trophyList() {
    var n = TROPHIES.filter(function (t) { return mem.earned[t.id]; }).length, h = '<div class="platinum"><span class="cup platinum-c">' + CUP + '</span><div><b>' + n + ' of ' + TROPHIES.length + '</b><small>trophies earned</small>' + bar(n, TROPHIES.length) + '</div></div>';
    KINDS.forEach(function (k) {
      var l = TROPHIES.filter(function (t) { return t.kind === k[0]; }), left = l.filter(function (t) { return !mem.earned[t.id]; }).concat(l.filter(function (t) { return mem.earned[t.id]; }));
      h += '<h2 class="part">' + k[1] + '<span class="num">' + (l.length - l.filter(function (t) { return !mem.earned[t.id]; }).length) + '/' + l.length + '</span></h2>';
      if (k[0] === 'story' && !mem.spoil) { h += '<div class="pad"><p class="sub">These come from finishing the story, so they are hidden to avoid spoilers.</p><button type="button" class="btn wide" data-spoil>Show story trophies</button></div>'; return; }
      h += '<div class="rows">' + left.map(function (t) { var d = done(t); return '<button type="button" class="row trophy' + (mem.earned[t.id] ? ' found' : '') + '" data-trophy="' + t.id + '"><span class="cup ' + t.tier + '-c">' + CUP + '</span><span class="txt"><b>' + esc(t.name) + '</b><small>' + esc(t.need) + '</small></span>' + (mem.earned[t.id] ? '<span class="num">Earned</span>' : t.goal && d ? '<span class="num">' + Math.min(d, t.goal) + '/' + t.goal + '</span>' : '') + '</button>'; }).join('') + '</div>';
      if (k[0] === 'story') h += '<div class="pad"><button type="button" class="btn wide" data-spoil>Hide story trophies</button></div>';
    });
    return h;
  }
  function trophy(id) {
    var t = TROPHIES.find(function (t) { return t.id === id; });
    open({ kind: 'trophy', backText: 'Trophies', html: function () {
      var d = done(t), h = '<div class="info"><div class="tro"><span class="cup big ' + t.tier + '-c">' + CUP + '</span><div><h1>' + esc(t.name) + '</h1><p class="tier">' + t.tier[0].toUpperCase() + t.tier.slice(1) + '</p></div></div><p class="need">' + esc(t.need) + '</p>';
      if (t.goal && d !== null) h += '<p class="sub">' + d.toLocaleString() + ' of ' + t.goal + (t.sets ? ' sets finished' : ' marked as got it') + '</p>' + bar(d, t.goal);
      if (t.sets) h += '<h2 class="h">Pick a set</h2><div class="plans">' + CARDS.slice().sort(function (a, b) { return cats[a].list.length - got(cats[a].list) - cats[b].list.length + got(cats[b].list); }).map(function (c) { var l = cats[c].list, g = got(l); return '<button type="button" class="plan" data-do="set" data-c="' + c + '"><span><b>' + cats[c].name + '</b><small>' + (g === l.length ? 'Complete' : plural(l.length - g, 'card') + ' left' + (g ? ', ' + g + ' found' : '')) + '</small></span>' + ARROW + '</button>'; }).join('') + '</div>';
      if (t.plans) h += '<h2 class="h">' + (t.plans.length > 1 ? 'Pick a route' : 'Your route') + '</h2><div class="plans">' + t.plans.map(function (pl, i) { var l = planStops(pl, t.id, i), g = got(l); return '<button type="button" class="plan" data-do="plan" data-i="' + i + '"' + (l.length ? '' : ' disabled') + '><span><b>' + pl.t + '</b><small>' + (!l.length ? 'Needs a connection to load' : l.length === 1 ? 'Show the way' : pl.one ? 'One stop per gang' : plural(l.length, 'place') + (pl.n && pl.n < l.length ? ', ' + pl.n + ' needed' : '') + (g ? ', ' + g + ' done' : '')) + '</small></span>' + ARROW + '</button>'; }).join('') + '</div>';
      if (t.tips) h += '<h2 class="h">How to get it</h2><ul class="tips">' + t.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
      return h + '<button type="button" class="btn wide" data-do="earn" aria-pressed="' + !!mem.earned[t.id] + '">' + (mem.earned[t.id] ? 'Earned ✓' : 'I earned this trophy') + '</button></div>';
    }, acts: {
      earn: function () { if (mem.earned[t.id]) delete mem.earned[t.id]; else mem.earned[t.id] = 1; keep(); render(false); },
      set: function (b, d) { planner({ title: cats[d.c].name, c: [d.c], m: 'road', trophy: t.id }); },
      plan: function (b, d) { var pl = t.plans[d.i], l = planStops(pl, t.id, +d.i); if (l.length === 1) { show(l[0]); return; } planner({ title: pl.t, list: l, n: pl.n, m: pl.m, note: pl.note, one: pl.one, find: pl.find, trophy: t.id }); }
    } });
  }

  /* ---- planning a route ---- */
  function planner(o) {
    var list = (o.list || sum(o.c)), left = list.filter(function (p) { return !p.found; }), have = list.length - left.length, need = o.n && o.n < list.length ? Math.max(0, o.n - have) : 0, set = { from: mem.me ? 'me' : 'best', mode: o.m || 'road', few: !!need }, busy = '', spot = null;
    var g = {}; if (o.one === 'gang') { left = left.filter(function (p) { var m = (p.tips || []).join(' ').match(/Gang: ([^;.]+)/); if (!m || /Independent|Other/.test(m[1])) return false; g[p.id] = m[1].trim(); return true; }); var had = {}; list.forEach(function (p) { var m = (p.tips || []).join(' ').match(/Gang: ([^;.]+)/); if (m && p.found) had[m[1].trim()] = 1; }); left = left.filter(function (p) { return !had[g[p.id]]; }); }
    if (o.find) o.find.forEach(function (f) { var a = left.filter(function (p) { return p.cat.id === f[0] && p.name.indexOf(f[1]) === 0; }); if (a.length > 1) a.forEach(function (p) { g[p.id] = f[1]; }); });
    var stops = o.one ? new Set(Object.keys(g).map(function (k) { return g[k]; })).size : left.length;
    function radio(name, val, label, small) { return '<label class="opt"><input type="radio" name="' + name + '" value="' + val + '"' + (String(set[name]) === val ? ' checked' : '') + '><span>' + label + (small ? '<small>' + small + '</small>' : '') + '</span></label>'; }
    open({ kind: 'plan', html: function () {
      if (!stops) return '<div class="info"><h1>' + esc(o.title) + '</h1><p class="need">You have marked all of these as got. Nothing left to plan.</p></div>';
      return '<div class="info"><h1>' + esc(o.title) + '</h1><p class="need">' + (o.one ? 'One stop for each of ' + stops + ' gangs.' : plural(stops, 'stop') + (have ? ' left. ' + have + ' already done.' : '.')) + (o.note ? ' ' + esc(o.note) : '') + '</p>' +
        (need && need < stops ? '<fieldset><legend>How many</legend>' + radio('few', 'true', 'The easiest ' + need, 'Leaves out the ones furthest out of the way') + radio('few', 'false', 'All ' + stops) + '</fieldset>' : '') +
        '<fieldset><legend>Start from</legend>' + (mem.me ? radio('from', 'me', 'Where I am') : '') + radio('from', 'best', 'Wherever makes the shortest route') + radio('from', 'pick', 'A spot I tap on the map', spot ? 'Spot chosen' : '') + '</fieldset>' +
        '<fieldset><legend>Travel</legend>' + radio('mode', 'road', 'By road', 'Follows real streets and one-way roads') + radio('mode', 'air', 'By air or boat', 'Straight lines between stops') + '</fieldset>' +
        '<button type="button" class="btn main wide" data-do="go"' + (busy ? ' disabled' : '') + '>' + (busy || 'Draw my route') + '</button>' + (mem.me ? '' : '<p class="sub">Tip: use Find me first and the route can start where you are.</p>') + '</div>';
    }, change: function (el) { set[el.name] = el.name === 'few' ? el.value === 'true' : el.value; if (el.value === 'pick') picks('Tap where you want to start', function (w) { spot = { x: w[0], y: w[1] }; map.me(mem.me); sheet(1); render(false); }); },
    acts: { go: function () {
      if (set.from === 'pick' && !spot) { picks('Tap where you want to start', function (w) { spot = { x: w[0], y: w[1] }; sheet(1); render(false); }); return; }
      var page = this, here = stack[stack.length - 1]; busy = 'Reading the roads…'; render(false);
      var start = set.from === 'me' ? mem.me : set.from === 'pick' ? spot : null;
      ask({ job: { stops: left.map(function (p) { return { id: p.id, x: p.x, y: p.y, g: g[p.id] }; }), start: start && { x: start.x, y: start.y }, need: need && set.few ? need : 0, mode: set.mode, ms: 1500 } }, function (s) { busy = { roads: 'Measuring the roads…', order: 'Working out the best order…', draw: 'Drawing it…' }[s] || busy; if (stack[stack.length - 1] === here) render(false); })
        .then(function (r) { busy = ''; if (stack[stack.length - 1] !== here) return; startRun({ title: o.title, trophy: o.trophy, ids: r.order, legs: r.legs, metres: r.metres, seconds: r.seconds, mode: set.mode, started: !!start, i: 0 }); })
        .catch(function (e) { console.error(e); busy = ''; if (stack[stack.length - 1] === here) { render(false); banner('The route could not be planned. Check your connection and try again.', 'Close', function () { banner(''); }); } });
    } } });
    special = left; refresh(); stack[stack.length - 1].gone = function () { special = null; refresh(); }; if (left.length) map.fit(left.map(function (p) { return [p.x, p.y]; }));
  }

  /* ---- following a route ---- */
  function runStops() { return mem.run.ids.map(function (id) { return byId[id]; }).filter(Boolean); }
  function legTo(i) { var r = mem.run; return r.legs[r.started ? i : i - 1]; }
  function paintRun() { var r = mem.run; $('#go').hidden = !r; map.run(r ? { stops: runStops(), i: r.i, legs: r.started ? r.legs : [{ p: [[0, 0], [0, 0]], m: 0 }].concat(r.legs) } : null); if (r) $('#go').innerHTML = '<b>' + Math.min(r.i + 1, r.ids.length) + '/' + r.ids.length + '</b><span>' + esc(r.title) + '</span>'; }
  function startRun(r) { mem.run = r; keep(); clearPages(); special = null; refresh(); paintRun(); runPage(); whole(); }
  function whole() { var pts = []; mem.run.legs.forEach(function (l) { pts = pts.concat(l.p); }); if (!pts.length) pts = runStops().map(function (p) { return [p.x, p.y]; }); map.fit(pts); }
  function runPage() {
    clearPages(); var listed = false, r = mem.run;
    function move(n) { r.i = Math.max(0, Math.min(r.ids.length, n)); keep(); paintRun(); render(true); look(); }
    function look() { var p = byId[r.ids[r.i]]; if (!p) return; var l = legTo(r.i); if (l && l.m > 40) map.fit(l.p); else map.fly(p.x, p.y, 5); }
    open({ kind: 'run', backText: 'Close, keep my place', html: function () {
      var n = r.ids.length, p = byId[r.ids[r.i]], l = p && legTo(r.i), h = '<div class="info"><p class="over">' + esc(r.title) + '</p>';
      if (!p) { var t = TROPHIES.find(function (t) { return t.id === r.trophy; }); return h + '<h1>Route finished</h1><p class="need">You went through all ' + n + ' stops.' + (t ? ' This route was for the trophy ' + esc(t.name) + '.' : '') + '</p><div class="acts">' + (t ? '<button type="button" class="btn main" data-do="trophy">Open the trophy</button>' : '') + '<button type="button" class="btn" data-do="end">End route</button></div></div>'; }
      h += '<div class="stop"><b>Stop ' + (r.i + 1) + '</b> of ' + n + '<span>' + dist(r.metres) + ' in all' + (r.mode === 'road' ? ', about ' + time(r.seconds) + ' of travel' : '') + '</span></div>' + bar(r.i, n);
      h += '<h1>' + esc(p.name) + '</h1><p class="kind">' + PINS.html(p.cat) + p.cat.name + (l ? '<span class="far">' + dist(l.m) + (r.mode === 'road' ? l.off ? ' off road or by boat' : l.far ? ', partly off road or by boat' : ' by road' : '') + '</span>' : '') + '</p>' + (p.own ? '' : howto(p));
      h += '<div class="acts run"><button type="button" class="btn main" data-do="got">Got it, next</button><button type="button" class="btn" data-do="skip">Skip</button><button type="button" class="btn" data-do="prev"' + (r.i ? '' : ' disabled') + '>Previous</button><button type="button" class="btn" data-do="whole">Whole route</button></div>' + pics(p);
      h += '<button type="button" class="btn wide" data-do="list" aria-expanded="' + listed + '">' + (listed ? 'Hide' : 'Show') + ' all stops</button>' + (listed ? '<ol class="stops">' + r.ids.map(function (id, i) { var q = byId[id]; return q ? '<li><button type="button" data-do="jump" data-i="' + i + '" class="' + (q.found ? 'found' : '') + '"' + (i === r.i ? ' aria-current="step"' : '') + '><b>' + (i + 1) + '</b><span>' + esc(q.name) + '</span></button></li>' : ''; }).join('') + '</ol>' : '');
      return h + '<button type="button" class="btn wide" data-do="end">End route</button><p class="trust">The order is our best estimate of the shortest trip. Travel time leaves out the time to grab each item.</p></div>';
    }, acts: {
      got: function () { mark(byId[r.ids[r.i]], true); move(r.i + 1); }, skip: function () { move(r.i + 1); }, prev: function () { move(r.i - 1); }, whole: function () { whole(); sheet(phone.matches ? 2 : 1); }, list: function () { listed = !listed; render(false); }, jump: function (b, d) { move(+d.i); },
      end: function () { mem.run = null; keep(); clearPages(); paintRun(); render(); sheet(1); }, trophy: function () { mem.run = null; keep(); clearPages(); paintRun(); setTab('trophies'); trophy(r.trophy); }
    } });
    sheet(1);
  }
  $('#go').onclick = function () { runPage(); var p = byId[mem.run.ids[mem.run.i]]; if (p) map.fly(p.x, p.y, Math.max(4, map.cam.z)); };

  /* ---- around me ---- */
  var AROUND = [['best', 'Worth getting', ['flamingo', 'doubloon', 'treasure', 'watch', 'under', 'read', 'stylemag', 'tatmag', 'swap', 'playlist', 'calm', 'uweapon', 'uvehicle', 'stunt', 'bridge', 'knife', 'base', 'drone', 'racing', 'gang', 'smash', 'bigbank', 'lab', 'wland', 'wsculpt', 'wcurio', 'wflush', 'wpee', 'bret', 'home'].concat(CARDS)], ['cards', 'Cards', CARDS], ['cash', 'Cash and loot', ['loot', 'package', 'safe', 'towatm', 'smash', 'scoopc', 'bigbank', 'payday', 'bank', 'doubloon']], ['stunts', 'Stunts', ['stunt', 'bridge', 'knife', 'base']], ['shops', 'Shops and help', ['guns', 'spray', 'clothes', 'hospital', 'mod', 'fence', 'home', 'food', 'gas']]], aroundKind = 'best';
  function around() {
    clearPages(); var list = [];
    function pick() { var a = AROUND.find(function (a) { return a[0] === aroundKind; }); list = sum(a[2]).filter(function (p) { return !p.found; }).map(function (p) { return [Math.hypot(p.x - mem.me.x, p.y - mem.me.y), p]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 25).map(function (x) { return x[1]; }); special = list; refresh(); }
    function frame() { map.fit(list.slice(0, 12).map(function (p) { return [p.x, p.y]; }).concat([[mem.me.x, mem.me.y]])); }
    open({ kind: 'around', html: function () { pick(); return '<div class="info"><h1>Around you</h1><div class="chips">' + AROUND.map(function (a) { return '<button type="button" data-do="kind" data-k="' + a[0] + '" aria-pressed="' + (a[0] === aroundKind) + '">' + a[1] + '</button>'; }).join('') + '</div><button type="button" class="btn main wide" data-do="loop"' + (list.length ? '' : ' disabled') + '>Route through the closest 10</button></div>' + rows(list, 25, function (p) { return away(p, mem.me) + ' · ' + p.cat.name; }) + '<div class="pad"><button type="button" class="btn wide" data-do="move">I have moved</button></div>'; },
      acts: { kind: function (b, d) { aroundKind = d.k; render(true); frame(); }, loop: function () { planner({ title: 'Around you', list: list.slice(0, 10), m: 'road' }); }, move: function () { locate(); } }, gone: function () { special = null; refresh(); }, shown: function () { map.me(mem.me); } });
    sheet(1); frame();
  }
  function setMe(x, y) { mem.me = { x: x, y: y }; keep(); map.me(mem.me); $('#here').hidden = false; around(); }
  $('#here').onclick = function () { around(); };

  /* ---- find me from a picture ---- */
  var loc = $('#loc'), stage = $('#stage'), shotUrl = null;
  function locate() { say('start'); loc.showModal(); }
  function say(s, x) {
    var h = { start: '<h2>Find me</h2><p>Open the map in the game and take a picture of the screen. The app compares it with the whole map to see where you are.</p><ul class="tips"><li>Use the big pause menu map, not the small round one.</li><li>Zoom so you can see streets or coastline.</li><li>Hold the phone straight and fill the picture with the screen.</li></ul>',
      work: '<h2>Looking for you…</h2><p>Comparing your picture with the map. This can take up to half a minute on a phone.</p>',
      tap: '<h2>Found the area</h2><p>' + (x === 'maybe' ? 'This is a closer call than usual, so check the result. ' : '') + 'Now tap your arrow in the picture.</p>',
      no: '<h2>Not found this time</h2><p>' + (x || 'The picture did not match the map clearly enough, so I will not guess.') + '</p><ul class="tips"><li>Zoom the game map out one or two steps so more roads and water show.</li><li>Avoid reflections on the TV and get closer.</li><li>Building floor plans and normal gameplay cannot be matched.</li></ul>' }[s];
    $('#loctext').innerHTML = h; stage.hidden = s === 'start' || s === 'no'; stage.className = s; $('#locacts').hidden = s === 'work' || s === 'tap'; $('#mid').hidden = s !== 'tap'; $('#locshot').textContent = s === 'no' ? 'Take another picture' : 'Take a picture';
  }
  function readPhoto(f) {
    if (!f || !/^image\//.test(f.type || 'image/')) return; if (shotUrl) URL.revokeObjectURL(shotUrl); shotUrl = URL.createObjectURL(f);
    var im = $('#shot'), token = readPhoto.t = {}; im.onerror = function () { say('no', 'That file could not be opened as a picture.'); };
    im.onload = function () {
      var w = 1200, h = Math.round(w * im.naturalHeight / im.naturalWidth); if (h > 1700) { w = Math.round(w * 1700 / h); h = 1700; } var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
      var a = x.getImageData(0, 0, w, h).data, red = new Float32Array(w * h); for (var i = 0; i < red.length; i++) red[i] = a[i * 4] / 255; readPhoto.w = w; readPhoto.h = h; say('work');
      ask({ photo: red, w: w, h: h }, null, [red.buffer]).then(function (r) { if (token !== readPhoto.t || !loc.open) return; if (r.ok) say('tap', r.n < 16 ? 'maybe' : ''); else say('no'); }).catch(function () { if (token === readPhoto.t) say('no', 'The matching data could not load. Check your connection and try again.'); });
    };
    im.src = shotUrl;
  }
  function place(fx, fy) { ask({ at: [fx * readPhoto.w, fy * readPhoto.h] }).then(function (p) { if (!p || !isFinite(p[0]) || Math.abs(p[0]) > 12000 || Math.abs(p[1]) > 12000) { say('no', 'That spot falls outside the map. Try again with another picture.'); return; } loc.close(); setMe(Math.round(p[0]), Math.round(p[1])); }); }
  $('#find').onclick = locate; $('#cam').onchange = $('#pic').onchange = function () { readPhoto(this.files[0]); this.value = ''; };
  $('#locshot').onclick = function () { $('#cam').click(); }; $('#locpick').onclick = function () { $('#pic').click(); };
  $('#loctap').onclick = function () { loc.close(); clearPages(); render(); picks('Tap where you are', function (w) { setMe(Math.round(w[0]), Math.round(w[1])); }); };
  $('#shot').onclick = function (e) { if (stage.className !== 'tap') return; var b = this.getBoundingClientRect(); place((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); }; $('#mid').onclick = function () { place(.5, .5); };
  $('#locx').onclick = function () { loc.close(); }; loc.addEventListener('close', function () { readPhoto.t = null; });
  addEventListener('paste', function (e) { var f = Array.from(e.clipboardData && e.clipboardData.files || [])[0]; if (f) { if (!loc.open) loc.showModal(); readPhoto(f); } });
  loc.addEventListener('dragover', function (e) { e.preventDefault(); }); loc.addEventListener('drop', function (e) { e.preventDefault(); readPhoto(e.dataTransfer.files[0]); });

  /* ---- map events ---- */
  function tap(p, w) {
    if (picking) { var f = picking; picks(null); f(w); return; }
    if (p && mem.run) { var i = mem.run.ids.indexOf(p.id), top = stack[stack.length - 1]; if (i >= 0) { if (!top || top.kind !== 'run') runPage(); stack[stack.length - 1].acts.jump(null, { i: i }); return; } }
    if (p) show(p, true); else if (phone.matches) sheet(2);
  }
  function hover(h) { var t = $('#tip'); t.hidden = !h; if (h) { t.textContent = h.p.name; t.style.left = h.x + 'px'; t.style.top = h.y - h.r - 9 + 'px'; } }
  $('#in').onclick = function () { map.zoom(1); }; $('#out').onclick = function () { map.zoom(-1); };
  var sat = false; $('#layer').onclick = function () { sat = !sat; this.setAttribute('aria-pressed', sat); this.textContent = sat ? 'Game map' : 'Satellite'; map.layer(sat ? 'sat' : 'road'); };
  $('#about').onclick = function () { $('#info').showModal(); };
  addEventListener('keydown', function (e) {
    if ($('#info').open || loc.open) return;
    if (e.key === '/' && !/INPUT/.test(document.activeElement.tagName)) { e.preventDefault(); clearPages(); render(); $('#q').focus(); }
    if (e.key === 'Escape') { if (picking) { picks(null); sheet(1); } else if (stack.length) close(); }
  });

  /* ---- phone sheet: 0 full, 1 half, 2 peek ---- */
  var at = 1, box = $('#panel');
  function stop(i) { var h = box.offsetHeight; return [0, Math.max(0, h - innerHeight * .46), h - 104][i]; }
  function sheet(i) {
    at = i; if (i === 2 && phone.matches) pane.scrollTop = 0; var wide = !phone.matches;
    if (!wide) box.style.setProperty('--sheet', stop(i) + 'px');
    map.pad = wide ? { l: 416, r: 0, t: 0, b: 0 } : { l: 0, r: 0, t: 0, b: i === 2 ? 104 : innerHeight * .46 };
    map.redraw();
  }
  (function () {
    var y0 = null, base = 0, moved = 0, v = 0, ly = 0, lt = 0;
    function down(e) { if (!phone.matches || e.target.tagName === 'INPUT' || e.target.closest('[role=tab]')) return; y0 = ly = e.clientY; lt = e.timeStamp; base = stop(at); moved = v = 0; }
    addEventListener('pointermove', function (e) {
      if (y0 === null) return; moved = e.clientY - y0; if (Math.abs(moved) < 5) return;
      v = (e.clientY - ly) / Math.max(1, e.timeStamp - lt); ly = e.clientY; lt = e.timeStamp; box.classList.add('moving');
      box.style.setProperty('--sheet', Math.max(0, Math.min(stop(2), base + moved)) + 'px');
    });
    function end() {
      if (y0 === null) return; y0 = null; box.classList.remove('moving'); if (Math.abs(moved) < 5) return;
      var t = base + moved + v * 220, best = 0; [0, 1, 2].forEach(function (i) { if (Math.abs(stop(i) - t) < Math.abs(stop(best) - t)) best = i; }); sheet(best);
    }
    addEventListener('pointerup', end); addEventListener('pointercancel', end);
    $('#grab').addEventListener('pointerdown', down); $('.top').addEventListener('pointerdown', down);
    $('#grab').onclick = function () { if (Math.abs(moved) < 5) sheet(at === 0 ? 2 : at - 1); };
  })();
  addEventListener('resize', function () { sheet(at); });

  /* ---- start ---- */
  var linked = null, h = location.hash.slice(1).split(',');
  sheet(1); if (mem.me) { map.me(mem.me); $('#here').hidden = false; }
  if (h.length > 2 && h.slice(0, 3).every(function (n) { return isFinite(n) && n !== ''; })) { map.go(+h[0], +h[1], +h[2]); if (h[3]) { try { linked = decodeURIComponent(h[3]); } catch (e) {} } }
  else map.go(-900, 500, 2.4);
  load(); if (mem.run) paintRun();
  if (document.fonts) document.fonts.load('700 16px "Barlow Condensed"').then(function () { map.redraw(); });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
