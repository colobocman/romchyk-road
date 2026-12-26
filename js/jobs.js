// Другі роботи на фініші: домалюй предмет, порівняй за розміром, знайди тінь, картки-пари, мелодія, коробки, малюк до мами.
// Доповнює missions.js: будує речі, а де правила інші — свої move/update/hint.
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const missions = root.missions || require('./missions.js'), core = root.core || require('./core.js');
  const T = missions.tools, FLOOR = missions.FLOOR, COLORS = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#ab47bc'];

  Object.assign(missions.LIST, {
    paint: { type: 'trace', icon: '🖍️', title: 'А тепер ти!' },
    sizes: { type: 'drag', icon: '🎃', title: 'Від більшого до меншого!' },
    shadow: { type: 'drag', icon: '🔦', title: 'Знайди пару!' },
    moms: { type: 'drag', icon: '🐣', title: 'Відвези малюка до мами!' },
    cards: { type: 'cards', icon: '🃏', title: 'Знайди пару!' },
    bells: { type: 'bells', icon: '🔔', title: 'Слухай і повтори!' },
    boxes: { type: 'boxes', icon: '📦', title: 'Хто там у коробці?' }
  });
  Object.assign(missions.FRAME, { paint: [400, 880], sizes: [330, 1000], shadow: [330, 1000], moms: [330, 1000], cards: [350, 990], bells: [330, 1000], boxes: [330, 1000] });

  // Яка машина має другу роботу. Чергуємо: одне коло — своя, наступне — друга; сусідні машини не збігаються.
  const SECOND = missions.SECOND = { car: 'paint', tractor: 'sizes', police: 'shadow', truck: 'bells', firetruck: 'moms', bus: 'cards', moto: 'paint', van: 'boxes', scooter: 'paint' };
  // ease — на скільки кіл легше; малюнки й будівлі важчими не бувають, тож ідуть далі.
  missions.forLevel = function (car, n, ease) {
    const i = n % 9, round = Math.floor(n / 9), id = (round + i) % 2 ? SECOND[car] : car;
    const half = Math.floor(Math.max(0, round - (id === 'paint' || id === 'truck' ? 0 : ease || 0)) / 2);
    return missions.create(id, i + 9 * half);
  };

  // --- предмети, які домальовує дитина: штрихи в квадраті 0..1 ---
  function oval(cx, cy, rx, ry, from) {
    const out = [];
    for (let i = 0; i <= 28; i++) { const a = (from === undefined ? -90 : from) * Math.PI / 180 + i / 28 * Math.PI * 2; out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
    return out;
  }
  function starLine() {
    const out = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.23 : 0.5; out.push([0.5 + r * Math.cos(a), 0.52 + r * Math.sin(a)]); }
    return out;
  }
  // fill — колір замкненого штриха; live — як предмет оживає; face — де оченята.
  const THINGS = missions.THINGS = [
    { word: 'КУЛЯ', live: 'fly', face: [0.5, 0.32], fill: ['#ff5c8a'], strokes: [oval(0.5, 0.36, 0.33, 0.36, 90), [[0.5, 0.72], [0.42, 0.82], [0.56, 0.9], [0.5, 1]]] },
    { word: 'ДІМ', live: 'hop', fill: ['#ffe082', '#e53935', '#8d5a2e'], strokes: [[[0.15, 0.45], [0.15, 1], [0.85, 1], [0.85, 0.45], [0.15, 0.45]], [[0.02, 0.45], [0.5, 0.02], [0.98, 0.45], [0.02, 0.45]], [[0.4, 1], [0.4, 0.66], [0.6, 0.66], [0.6, 1]]] },
    { word: 'РИБА', live: 'swim', face: [0.22, 0.42], fill: ['#ff9f43', '#ff7043'], strokes: [oval(0.42, 0.5, 0.41, 0.28, 0), [[0.8, 0.5], [1, 0.24], [1, 0.76], [0.8, 0.5]]] },
    { word: 'СОНЦЕ', live: 'spin', face: [0.5, 0.45], fill: ['#ffd93b'], strokes: [oval(0.5, 0.5, 0.27, 0.27), [[0.5, 0.17], [0.5, 0]], [[0.83, 0.5], [1, 0.5]], [[0.5, 0.83], [0.5, 1]], [[0.17, 0.5], [0, 0.5]]] },
    { word: 'ЧОВЕН', live: 'sail', fill: ['#8d5a2e', null, '#e53935'], strokes: [[[0.05, 0.7], [0.95, 0.7], [0.75, 0.96], [0.25, 0.96], [0.05, 0.7]], [[0.46, 0.7], [0.46, 0.04]], [[0.52, 0.08], [0.9, 0.6], [0.52, 0.6], [0.52, 0.08]]] },
    { word: 'ЗІРКА', live: 'spin', face: [0.5, 0.48], fill: ['#ffd000'], strokes: [starLine()] },
    { word: 'РАКЕТА', live: 'fly', fill: ['#eceff1', '#e53935', '#e53935', '#4fc3f7'], strokes: [[[0.5, 0], [0.72, 0.3], [0.72, 0.8], [0.28, 0.8], [0.28, 0.3], [0.5, 0]], [[0.28, 0.5], [0.06, 0.9], [0.28, 0.8]], [[0.72, 0.5], [0.94, 0.9], [0.72, 0.8]], oval(0.5, 0.42, 0.11, 0.11)] }
  ];
  const BOX = [500, 118, 300]; // лівий верхній кут і сторона квадрата в сцені

  const ANIMALS = ['🐱', '🐶', '🐰', '🐻', '🐼', '🐵', '🦊', '🐸', '🐷', '🐮'];
  const SHADES = ['🐘', '🦒', '🐇', '🐓', '🐢', '🦆', '🐈', '🐎', '🦔', '🐬'];
  const WORDS = [['КІТ', '🐱'], ['ЛЕВ', '🦁'], ['КИТ', '🐳'], ['ДІМ', '🏠'], ['СИР', '🧀'], ['ЖУК', '🐞']];

  const SHELF = 368; // полиця, на якій стоять речі за розміром
  const BUILD = missions.EXTRA;
  BUILD.paint = function (m, items, rng, round) {
    const order = { 0: 0, 6: 1, 8: 2 }[m.n % 9] || 0, thing = m.thing = THINGS[(round * 3 + order) % THINGS.length];
    thing.strokes.forEach(function (s) {
      const pts = core.resample(s.map(function (p) { return [BOX[0] + p[0] * BOX[2], BOX[1] + p[1] * BOX[2]]; }), 14);
      items.push({ x: pts[0][0], y: pts[0][1], pts: pts, at: 0 });
    });
    items[items.length - 1].word = thing.word[0] + thing.word.slice(1).toLowerCase() + '!';
    m.wait = 1.6;
  };
  BUILD.sizes = function (m, items, rng, round) {
    const k = Math.min(5, 3 + round), pic = ['🎃', '🍉', '🍎', '🧸'][round % 4], step = 480 / (k - 1);
    const places = T.shuffled(Array.from({ length: k }, function (_, i) { return 410 + i * (490 / (k - 1)); }), rng);
    const sizes = { 3: [142, 94, 54], 4: [142, 104, 72, 44], 5: [136, 106, 79, 56, 36] }[k]; // різниця помітна одразу
    m.icon = pic;
    for (let i = 0; i < k; i++) {
      const size = sizes[i];
      m.homes.push({ x: 430 + i * step, y: SHELF - size / 2, key: i, size: size });
      items.push({ x: places[i], y: 492, key: i, pic: pic, size: size });
    }
    m.wait = 6; m.first = 0.8;
  };
  BUILD.shadow = function (m, items, rng, round) {
    const who = T.shuffled(SHADES, rng).slice(0, Math.min(5, 4 + round)), k = who.length, order = T.shuffled(who.map(function (_, i) { return i; }), rng);
    who.forEach(function (p, i) {
      m.homes.push({ x: 410 + i * (520 / (k - 1)), y: 330, key: i, pic: p });
      items.push({ x: 380 + order[i] * (560 / (k - 1)), y: 508, key: i, pic: p });
    });
    m.wait = 6; m.first = 2;
  };
  BUILD.moms = function (m, items, rng, round) {
    m.windows = [[640, 185], [770, 185], [900, 185], [640, 325], [770, 325], [900, 325]];
    const k = Math.min(5, 4 + round), who = T.shuffled(ANIMALS, rng).slice(0, k), at = T.shuffled(m.windows, rng), order = T.shuffled(who.map(function (_, i) { return i; }), rng);
    who.forEach(function (p, i) {
      m.homes.push({ x: 380 + order[i] * (550 / (k - 1)), y: 500, key: i, pic: p });
      items.push({ x: at[i][0], y: at[i][1], key: i, pic: p });
    });
    m.wait = 5; m.first = 2;
  };
  BUILD.cards = function (m, items, rng, round) {
    const pairs = round ? 4 : 3, mode = round % 3, cols = pairs; // однакові; число й крапки; слово й малюнок
    const faces = mode === 1 ? T.shuffled([2, 3, 4, 5, 6], rng).slice(0, pairs).map(function (v) { return [String(v), v]; })
      : mode === 2 ? T.shuffled(WORDS, rng).slice(0, pairs) : T.shuffled(ANIMALS, rng).slice(0, pairs).map(function (p) { return [p, p]; });
    const all = [];
    faces.forEach(function (f, i) { all.push({ key: i, face: f[0] }, { key: i, face: f[1] }); });
    T.shuffled(all, rng).forEach(function (c, i) { items.push({ x: 670 + (i % cols - (cols - 1) / 2) * 138, y: 200 + Math.floor(i / cols) * 160, key: c.key, face: c.face, up: 0 }); });
    m.total = pairs; m.peek = 1.6 + pairs * 0.5; m.shut = 0; m.wait = 8;
  };
  BUILD.bells = function (m, items, rng, round) {
    const k = round ? 5 : 4;
    for (let i = 0; i < k; i++) items.push({ x: 420 + i * (500 / (k - 1)), y: 300, color: COLORS[i], ring: 0 });
    m.songs = [2, 3, round > 1 ? 5 : 4].map(function (len) {
      const s = [];
      while (s.length < len) { const v = Math.floor(rng() * k); if (v !== s[s.length - 1]) s.push(v); }
      return s;
    });
    m.total = m.songs.length; m.play = 0; m.clock = -1.8; m.step = 0; m.wait = 5;
  };
  BUILD.boxes = function (m, items, rng, round) {
    const k = round ? 4 : 3, who = T.shuffled(ANIMALS, rng), counts = [];
    while (counts.length < k) counts.push(1 + Math.floor(rng() * (k > 3 ? 2 : 3)));
    const sum = m.sum = counts.reduce(function (a, b) { return a + b; });
    counts.forEach(function (c, i) { items.push({ x: 420 + i * (500 / (k - 1)), y: 330, pic: who[i], count: c }); });
    const from = Math.max(1, Math.min(8, sum - Math.floor(rng() * 3)));
    m.answers = [0, 1, 2].map(function (i) { return { v: from + i, x: 520 + i * 160, y: 505, off: false }; });
    m.total = k + 1; m.wait = 5;
  };

  // --- правила, де «перетягни» чи «потри» не підходять ---
  const near = function (list, x, y, r) {
    let best = null;
    list.forEach(function (q) { const d = Math.hypot(q.x - x, q.y - y); if (d < r) { r = d; best = q; } });
    return best;
  };
  const clock = function (m, dt) {
    m.idle += dt;
    m.items.forEach(function (it) { it.t += dt; it.shake = Math.max(0, (it.shake || 0) - dt); });
    return !m.done;
  };
  const WIRE = {
    trace: function (m, finish) { // точки йдуть по черзі, тож помилитись неможливо
      const now = function () { return m.items.filter(function (q) { return !q.done; })[0]; };
      const go = function (x, y, r) {
        const it = now();
        let lit = 0;
        while (it && it.at < it.pts.length && Math.hypot(it.pts[it.at][0] - x, it.pts[it.at][1] - y) < r) { it.at++; if (++lit > 5) break; }
        if (!lit) return null;
        m.idle = 0; m.lit = (m.lit || 0) + lit;
        return it.at >= it.pts.length ? finish(it) : { type: 'step', x: x, y: y };
      };
      m.move = function (x, y, pad) { m.finger = [x, y]; return m.done || m.clock < 0 ? null : go(x, y, 40 + pad / 2); };
      m.up = function () { m.finger = null; return null; };
      m.clock = -2.2; // спершу предмет малює себе сам
      m.update = function (dt) {
        if (!clock(m, dt)) return null;
        if (m.clock < 0) { m.clock += dt; m.idle = 0; return null; }
        return m.idle > 25 ? finish(now()) : null;
      };
      m.hint = function () {
        const it = now();
        return it && m.clock >= 0 ? [it.pts[it.at], it.pts[Math.min(it.pts.length - 1, it.at + 9)]] : null;
      };
    },
    cards: function (m, finish) {
      const open = function () { return m.items.filter(function (q) { return q.open && !q.done; }); };
      const close = function () { open().forEach(function (q) { q.open = false; }); m.shut = 0; };
      const flip = function (it) {
        if (m.shut) close();
        it.open = true; m.idle = 0;
        const two = open();
        if (two.length < 2) return { type: 'step', x: it.x, y: it.y };
        if (two[0].key !== two[1].key) { m.shut = 1.3; return { type: 'step', x: it.x, y: it.y }; }
        two[0].done = two[1].done = true; two[0].t = 0;
        return finish(it);
      };
      m.move = function (x, y, pad, first) {
        m.finger = [x, y];
        if (!first || m.done || m.peek > 0) return null;
        const it = near(m.items.filter(function (q) { return !q.done && (!q.open || m.shut); }), x, y, 76 + Math.min(20, pad));
        return it ? flip(it) : null;
      };
      m.up = function () { m.finger = null; return null; };
      const pick = function () {
        const one = m.shut ? null : open()[0];
        return m.items.filter(function (q) { return !q.done && q !== one && (!one || q.key === one.key); })[0];
      };
      m.update = function (dt) {
        const live = clock(m, dt);
        if (m.peek > 0) { m.peek -= dt; m.idle = 0; }
        m.items.forEach(function (q) { const to = m.peek > 0 || q.open || q.done ? 1 : 0; q.up += Math.max(-dt * 5, Math.min(dt * 5, to - q.up)); });
        if (!live) return null;
        if (m.shut && (m.shut -= dt) <= 0) close();
        return m.idle > 25 ? flip(pick()) : null;
      };
      m.hint = function () { const it = pick(); return it && !m.done && m.peek <= 0 ? [[it.x, it.y], [it.x, it.y]] : null; };
    },
    bells: function (m, finish) { // гра дзвонить — дитина повторює; збилась — чує мелодію ще раз
      const song = function () { return m.songs[m.count]; };
      const ring = function (i) { const b = m.items[i]; b.ring = 0.5; return { type: 'bell', i: i, x: b.x, y: b.y }; };
      const again = function (wait) { m.play = 0; m.step = 0; m.clock = -wait; };
      const hit = function (i) {
        m.idle = 0;
        const e = ring(i);
        if (song()[m.step] !== i) { m.items[i].shake = 0.5; e.miss = true; again(1.3); return e; }
        if (++m.step < song().length) return e;
        const done = finish(m.items[i]);
        m.items[i].done = false; done.bell = i;
        if (!m.done) again(1.6);
        return done;
      };
      m.move = function (x, y, pad, first) {
        m.finger = [x, y];
        if (!first || m.done || m.play < song().length) return null;
        const b = near(m.items, x, y, 70 + pad);
        return b ? hit(m.items.indexOf(b)) : null;
      };
      m.up = function () { m.finger = null; return null; };
      m.update = function (dt) {
        const live = clock(m, dt);
        m.items.forEach(function (b) { b.ring = Math.max(0, b.ring - dt); });
        if (!live) return null;
        if (m.play < song().length) {
          m.clock += dt; m.idle = 0;
          if (m.clock < 0) return null;
          m.clock = -0.75;
          return ring(song()[m.play++]);
        }
        return m.idle > 15 ? hit(song()[m.step]) : null;
      };
      m.hint = function () { if (m.done || m.play < song().length) return null; const b = m.items[song()[m.step]]; return [[b.x, b.y], [b.x, b.y]]; };
    },
    boxes: function (m, finish) { // відкрити всі коробки, тоді порахувати всіх гостей
      const shut = function () { return m.items.filter(function (q) { return !q.done; })[0]; };
      const good = m.answers.filter(function (a) { return a.v === m.sum; })[0];
      const answer = function (a) {
        m.idle = 0;
        if (a !== good) { a.off = true; m.wrong = true; return { type: 'back', x: a.x, y: a.y, say: a.v }; }
        good.hit = true;
        const e = finish(good);
        e.count = m.sum;
        return e;
      };
      m.move = function (x, y, pad, first) {
        m.finger = [x, y];
        if (!first || m.done) return null;
        if (shut()) {
          const it = near(m.items.filter(function (q) { return !q.done; }), x, y, 84 + Math.min(30, pad));
          if (!it) return null;
          const e = finish(it); e.ask = !shut(); return e;
        }
        const a = near(m.answers.filter(function (q) { return !q.off; }), x, y, 66 + Math.min(20, pad));
        return a ? answer(a) : null;
      };
      m.up = function () { m.finger = null; return null; };
      m.update = function (dt) {
        if (!clock(m, dt) || m.idle < 25) return null;
        const it = shut();
        if (!it) return answer(good);
        const e = finish(it); e.ask = !shut(); return e;
      };
      m.hint = function () { const it = shut() || good; return m.done ? null : [[it.x, it.y], [it.x, it.y]]; };
    }
  };
  missions.WIRE = WIRE;

  // --- малюнки ---
  const pic = T.pic, box = T.box, DRAW = T.DRAW;
  function line(k, pts, color, width, dash) { k.poly(pts); k.pen(color, width, dash); }
  function eyes(k, x, y, s) {
    const c = k.ctx;
    [-1, 1].forEach(function (d) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x + d * 17 * s, y, 13 * s, 0, 7); c.fill();
      c.fillStyle = '#222'; c.beginPath(); c.arc(x + d * 17 * s + 2, y + 2, 6.5 * s, 0, 7); c.fill();
    });
    c.beginPath(); c.arc(x, y + 14 * s, 14 * s, 0.3, 2.84); k.pen('#222', 4);
  }
  DRAW.paint = function (m, k) {
    const c = k.ctx, g = m.thing, B = BOX, live = m.done, mid = [B[0] + B[2] / 2, B[1] + B[2] / 2];
    k.car(210, FLOOR, 1.9);
    const age = live ? Math.max(0, m.items[m.items.length - 1].t - 0.5) : 0;
    if (!live || age < 0.4) { // аркуш на мольберті
      c.globalAlpha = live ? 1 - age * 2.5 : 1;
      line(k, [[B[0] + 40, 440], [B[0] + 10, FLOOR + 30]], '#8d5a2e', 12); line(k, [[B[0] + B[2] - 40, 440], [B[0] + B[2] - 10, FLOOR + 30]], '#8d5a2e', 12);
      box(k, B[0] - 36, B[1] - 30, B[2] + 72, B[2] + 60, 22, '#fffdf2'); k.pen('#ffb703', 7);
      c.globalAlpha = 1;
    }
    c.save();
    c.translate(mid[0], mid[1]);
    if (live) {
      const s = Math.sin(k.t * 3), up = Math.min(1, age / 2);
      if (g.live === 'fly') c.translate(s * 12, -up * 20 + Math.sin(k.t * 2) * 14);
      if (g.live === 'swim') { c.translate(Math.sin(k.t * 1.5) * 90 * up, s * 10); c.scale(Math.cos(k.t * 1.5) > 0 ? -1 : 1, 1); c.rotate(Math.sin(k.t * 9) * 0.05); }
      if (g.live === 'sail') { c.translate(Math.sin(k.t) * 60 * up, 0); c.rotate(s * 0.08); }
      if (g.live === 'spin') { const z = 1 + s * 0.06; c.scale(z, z); c.rotate(Math.sin(k.t * 1.4) * 0.2); }
      if (g.live === 'hop') { c.translate(0, -Math.abs(s) * 26); c.scale(1 + Math.sin(k.t * 6) * 0.03, 1); }
    }
    c.translate(-mid[0], -mid[1]);
    if (live && g.word === 'РАКЕТА') pic(k, '🔥', mid[0], B[1] + B[2] * 0.92 + Math.sin(k.t * 15) * 6, 80);
    const demo = m.clock < 0 ? (m.clock + 2.2) / 1.9 * m.items.length : 0;
    m.items.forEach(function (it, i) {
      if (it.done) { if (g.fill[i]) { k.poly(it.pts); c.fillStyle = g.fill[i]; c.fill(); } line(k, it.pts, g.fill[i] || g.word === 'СОНЦЕ' ? 'rgba(60,40,20,.75)' : '#8d5a2e', 9); return; }
      line(k, it.pts, '#dfe3ea', 34);
      line(k, it.pts, '#aab4c4', 4, [10, 12]);
      const show = m.clock < 0 ? Math.max(0, Math.min(1, demo - i)) * it.pts.length : it.at;
      if (show > 1) line(k, it.pts.slice(0, show), m.clock < 0 ? '#ffb703' : 'hsl(' + (i * 80 + k.t * 40) % 360 + ',85%,56%)', 26);
    });
    if (live && g.face) eyes(k, B[0] + g.face[0] * B[2], B[1] + g.face[1] * B[2], 1.1);
    if (live && g.word === 'ДІМ') { box(k, B[0] + 70, B[1] + 160, 50, 44, 6, '#9be0ff'); box(k, B[0] + 182, B[1] + 160, 50, 44, 6, '#9be0ff'); }
    if (live && g.word === 'СОНЦЕ') for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; line(k, [[mid[0] + Math.cos(a) * 105, mid[1] + Math.sin(a) * 105], [mid[0] + Math.cos(a) * 140, mid[1] + Math.sin(a) * 140]], 'rgba(60,40,20,.75)', 9); }
    if (live && g.word === 'ЧОВЕН') pic(k, '🐶', B[0] + 80, B[1] + 185, 62);
    c.restore();
    if (live && g.live === 'sail') { c.beginPath(); for (let x = 420; x <= 880; x += 10) c.lineTo(x, B[1] + 285 + Math.sin(x * 0.05 + k.t * 3) * 6); k.pen('#4fb3e8', 16); }
    if (live) k.text(g.word, 700, 66, 66, '#fff', '#e63946');
    const it = m.items.filter(function (q) { return !q.done; })[0];
    if (it && m.clock >= 0) {
      const p = it.pts[Math.min(it.at, it.pts.length - 1)];
      c.beginPath(); c.arc(p[0], p[1], 19 + Math.sin(k.t * 7) * 4, 0, 7); c.fillStyle = '#43a047'; c.fill(); k.pen('#fff', 5);
      if (m.finger) pic(k, '🖍️', m.finger[0] + 24, m.finger[1] - 24, 62);
    }
  };
  DRAW.sizes = function (m, k) {
    k.car(170, FLOOR, 1.8);
    box(k, 345, SHELF, 645, 20, 8, '#8d5a2e'); box(k, 372, SHELF + 18, 16, FLOOR - SHELF - 16, 4, '#7a4a26'); box(k, 947, SHELF + 18, 16, FLOOR - SHELF - 16, 4, '#7a4a26');
    m.homes.forEach(function (h, i) {
      if (h.full) { pic(k, m.icon, h.x, h.y - Math.abs(Math.sin(k.t * 5 + i)) * 8, h.size); return; }
      k.ctx.beginPath(); k.ctx.arc(h.x, h.y, h.size * 0.5, 0, 7); k.ctx.fillStyle = 'rgba(255,255,255,.55)'; k.ctx.fill(); k.pen('#546e7a', 5, [12, 9]);
    });
    m.items.forEach(function (it) { if (!it.done) pic(k, it.pic, it.x, it.y, it === m.held ? it.size : it.size * 0.86); });
  };
  const dark = {}; // тіні малюємо один раз
  function shade(k, p) {
    if (dark[p]) return dark[p];
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = c.height = 320;
    g.font = '240px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p, 160, 170);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#26315f'; g.fillRect(0, 0, 320, 320);
    return (dark[p] = c);
  }
  DRAW.shadow = function (m, k) {
    k.car(150, FLOOR, 1.7);
    box(k, 340, 238, 650, 190, 26, '#fff8d6'); k.pen('#ffe082', 8);
    m.homes.forEach(function (h, i) {
      if (h.full) pic(k, h.pic, h.x, h.y + 6 - Math.abs(Math.sin(k.t * 6 + i)) * 12, 108);
      else k.ctx.drawImage(shade(k, h.pic), h.x - 72, h.y - 70, 144, 144);
    });
    m.items.forEach(function (it) { if (!it.done) pic(k, it.pic, it.x, it.y, it === m.held ? 108 : 84); });
  };
  DRAW.moms = function (m, k) {
    const c = k.ctx;
    box(k, 575, 120, 390, 350, 10, '#f3c98b');
    c.beginPath(); c.moveTo(550, 124); c.lineTo(770, 34); c.lineTo(990, 124); c.closePath(); c.fillStyle = '#b5493b'; c.fill();
    box(k, 735, 395, 70, 75, 8, '#7b4a2b');
    m.windows.forEach(function (w) { box(k, w[0] - 46, w[1] - 48, 92, 96, 8, '#fff'); box(k, w[0] - 38, w[1] - 40, 76, 80, 5, '#9be0ff'); });
    k.car(205, FLOOR, 1.9);
    m.homes.forEach(function (h, i) {
      const y = h.y - (h.full ? Math.abs(Math.sin(k.t * 7 + i)) * 16 : 0);
      pic(k, h.pic, h.x, y, 100);
      if (h.full) { pic(k, h.pic, h.x + 46, y + 22, 50); pic(k, '❤️', h.x - 6, y - 70, 38); }
    });
    m.items.forEach(function (it, i) { if (!it.done) pic(k, it.pic, it.x + (it === m.held ? 0 : Math.sin(k.t * 4 + i) * 4), it.y, it === m.held ? 70 : 58); });
  };
  DRAW.cards = function (m, k) {
    const c = k.ctx;
    k.car(175, FLOOR, 1.8);
    m.items.forEach(function (it, i) {
      const w = Math.abs(Math.cos(it.up * Math.PI)), face = it.up > 0.5, hop = it.done ? Math.abs(Math.sin(k.t * 5 + i)) * 6 : 0;
      c.save(); c.translate(it.x, it.y - hop); c.scale(Math.max(0.05, w), 1);
      box(k, -60, -72, 120, 144, 18, face ? '#fffdf2' : '#1e88e5'); k.pen(it.done ? '#43a047' : '#fff', 7);
      if (!face) k.text('?', 0, 4, 84, '#fff');
      else if (typeof it.face === 'number') for (let d = 0; d < it.face; d++) { c.beginPath(); c.arc((d % 2 ? 24 : -24) + (it.face % 2 && d === it.face - 1 ? 24 : 0), (Math.floor(d / 2) - (Math.ceil(it.face / 2) - 1) / 2) * 40, 14, 0, 7); c.fillStyle = '#e53935'; c.fill(); }
      else if (/^[\dА-ЯІЇЄҐ]+$/.test(it.face)) k.text(it.face, 0, 4, it.face.length > 1 ? 46 : 92, '#1d3557');
      else pic(k, it.face, 0, 4, 82);
      c.restore();
    });
  };
  DRAW.bells = function (m, k) {
    const c = k.ctx, listen = !m.done && m.play < m.songs[m.count].length;
    k.car(170, FLOOR, 1.35);
    line(k, [[350, 205], [985, 205]], '#8d5a2e', 16); line(k, [[352, 205], [340, FLOOR]], '#8d5a2e', 14); line(k, [[984, 205], [994, FLOOR]], '#8d5a2e', 14);
    m.items.forEach(function (b, i) {
      const on = b.ring > 0 || m.done, z = on ? 1.16 : 1;
      c.save(); c.translate(b.x, 205); c.rotate(on ? Math.sin(k.t * 26) * 0.16 : b.shake ? Math.sin(k.t * 45) * 0.08 : 0);
      line(k, [[0, 0], [0, 45]], '#607d8b', 6);
      c.translate(0, 95); c.scale(z, z);
      c.globalAlpha = listen && !on ? 0.75 : 1;
      c.beginPath(); c.arc(0, 48, 13, 0, 7); c.fillStyle = '#ffb300'; c.fill();
      c.beginPath(); c.moveTo(-54, 44); c.quadraticCurveTo(-38, 26, -36, -8); c.quadraticCurveTo(-32, -54, 0, -56); c.quadraticCurveTo(32, -54, 36, -8); c.quadraticCurveTo(38, 26, 54, 44); c.closePath();
      c.fillStyle = b.color; c.fill(); k.pen(on ? '#fff' : 'rgba(0,0,0,.25)', on ? 8 : 4);
      c.restore();
      if (on) pic(k, '🎵', b.x + 48, 190 - (0.5 - b.ring) * 60, 40);
    });
    c.globalAlpha = 1;
    pic(k, m.done ? '🎶' : listen ? '👂' : '👆', 670, 425, 66); // слухай — або твоя черга
    if (!m.done && !listen) m.songs[m.count].forEach(function (_, i) { c.beginPath(); c.arc(670 + (i - (m.songs[m.count].length - 1) / 2) * 34, 492, 11, 0, 7); c.fillStyle = i < m.step ? '#43a047' : '#fff'; c.fill(); k.pen('#546e7a', 3); });
  };
  DRAW.boxes = function (m, k) {
    k.car(165, FLOOR, 1.7);
    const all = m.items.every(function (q) { return q.done; });
    m.items.forEach(function (it, i) {
      const e = it.done ? Math.min(1, it.t / 0.4) : 0, jig = it.done ? 0 : Math.sin(k.t * 6 + i * 2) * 2.5;
      if (it.done) for (let g = 0; g < it.count; g++) pic(k, it.pic, it.x + (g - (it.count - 1) / 2) * 54, 372 - e * 100 - Math.abs(Math.sin(k.t * 4 + g + i)) * 10 - (it.count > 2 && g === 1 ? 34 : 0), 62);
      box(k, it.x - 58 + jig, 330, 116, 100, 8, '#d7a86e'); k.pen('#9c6b3c', 5);
      box(k, it.x - 12 + jig, 330, 24, 100, 0, 'rgba(255,255,255,.5)');
      if (!it.done) { box(k, it.x - 66 + jig, 308, 132, 30, 8, '#c08a4e'); k.pen('#9c6b3c', 5); k.text('?', it.x + jig, 384, 60, '#7a4a26'); } else { line(k, [[it.x - 58, 332], [it.x - 92, 304]], '#9c6b3c', 12); line(k, [[it.x + 58, 332], [it.x + 92, 304]], '#9c6b3c', 12); }
    });
    box(k, 340, 430, 650, 18, 8, '#b0bec5');
    if (!all) return;
    m.answers.forEach(function (a) {
      if (a.off || (m.done && !a.hit)) return;
      const r = 42 + (m.done ? 8 : 0);
      k.ctx.beginPath(); k.ctx.arc(a.x, a.y, r, 0, 7); k.ctx.fillStyle = a.hit ? '#43a047' : '#1e88e5'; k.ctx.fill(); k.pen('#fff', 6);
      k.text(String(a.v), a.x, a.y + 3, 52, '#fff');
    });
  };

  if (node) module.exports = missions;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
