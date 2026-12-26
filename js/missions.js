// Місія на фініші: у кожної машини своя робота. Тут правила й малюнки, стани гри — у main.js.
(function (root) {
  'use strict';
  const missions = { EXTRA: {} }; // EXTRA — другі роботи з jobs.js

  // rub — тримай або води пальцем; tap — торкнись; drag — перетягни на місце.
  // say — фраза для голосу; поки запису немає, гра мовчить і показує рукою.
  const LIST = missions.LIST = {
    car: { type: 'rub', icon: '🧽', title: 'Помий машинку!' },
    tractor: { type: 'tap', icon: '🥕', title: 'Збери врожай!' },
    police: { type: 'rub', icon: '🔦', title: 'Знайди хаскі ліхтариком!' },
    truck: { type: 'drag', icon: '🏠', title: 'Збудуй!' },
    firetruck: { type: 'rub', icon: '🔥', title: 'Погаси вогонь!' },
    bus: { type: 'tap', icon: '🧒', title: 'Забери пасажирів!' },
    moto: { type: 'drag', icon: '🦴', title: 'Нагодуй звірят!' },
    van: { type: 'drag', icon: '📦', title: 'Розвези посилки!' },
    scooter: { type: 'rub', icon: '🌷', title: 'Полий квіти!' }
  };
  const CROPS = ['🥕', '🍎', '🌽', '🍓', '🥔'], FLOWERS = ['🌷', '🌻', '🌹', '🌼', '🌺', '🌸'];
  const COLORS = ['#e53935', '#1e88e5', '#fdd835', '#43a047'];
  const FOOD = [['husky0', '🦴'], ['husky1', '🥩'], ['🐱', '🐟'], ['🐰', '🥕'], ['🐵', '🍌']];
  // Частини будівлі: форма, центр, розмір, колір.
  const HOUSE = [['square', 690, 385, 190, 170, '#ffb74d'], ['triangle', 690, 245, 240, 110, '#e53935'], ['circle', 742, 360, 56, 56, '#81d4fa'], ['rect', 652, 415, 52, 104, '#8d5a2e']];
  const ROCKET = [['rect', 690, 330, 110, 240, '#eceff1'], ['triangle', 690, 160, 112, 100, '#e53935'], ['circle', 690, 285, 62, 62, '#4fc3f7'], ['square', 690, 415, 60, 60, '#ffb300']];
  const CASTLE = [['square', 700, 385, 150, 170, '#b0bec5'], ['rect', 605, 355, 64, 230, '#90a4ae'], ['rect', 795, 355, 64, 230, '#90a4ae'], ['triangle', 605, 200, 90, 84, '#8e24aa'], ['triangle', 795, 200, 90, 84, '#8e24aa'], ['circle', 700, 355, 60, 60, '#ffd54f']];
  const TRAIN = [['rect', 690, 380, 300, 90, '#e53935'], ['square', 790, 285, 100, 100, '#1e88e5'], ['rect', 610, 290, 44, 90, '#fdd835'], ['circle', 600, 440, 76, 76, '#455a64'], ['circle', 780, 440, 76, 76, '#455a64']];
  const SHIP = [['rect', 690, 420, 300, 70, '#6d4c41'], ['rect', 690, 290, 18, 190, '#8d6e63'], ['triangle', 760, 280, 110, 150, '#e53935'], ['triangle', 625, 300, 90, 110, '#fdd835'], ['circle', 620, 420, 40, 40, '#81d4fa'], ['circle', 760, 420, 40, 40, '#81d4fa']];
  const ROBOT = [['square', 690, 330, 130, 130, '#90a4ae'], ['square', 690, 215, 84, 84, '#4fc3f7'], ['rect', 595, 325, 44, 110, '#ffb300'], ['rect', 785, 325, 44, 110, '#ffb300'], ['rect', 655, 435, 46, 70, '#546e7a'], ['rect', 725, 435, 46, 70, '#546e7a'], ['circle', 690, 330, 56, 56, '#e53935']];
  const PLANS = [CASTLE, TRAIN, SHIP, ROBOT, HOUSE, ROCKET];
  const LETTERS = 'ОАМТНРСІКЛПЕВИДУ'.split('');
  const FLOOR = missions.FLOOR = 470;

  function rngOf(seed) { let s = (seed + 3) * 48271 % 2147483647; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // Робота на фініші завжди потребує подумати: приклади до десяти, порядок чисел, великі й малі літери, зайве.
  // round — котрий раз ця машина вже виходить на місію: щоразу трохи більше роботи.
  // order — числа за зростанням: працює лише найменше з решти.
  function numbers(k, round, rng) { // різні числа до десяти, перемішані: спершу поспіль, далі з пропусками
    const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], from = Math.floor(rng() * (10 - k + 1));
    return shuffled(round ? shuffled(all, rng).slice(0, k) : all.slice(from, from + k), rng);
  }
  missions.create = function (id, n) {
    const rng = rngOf(n), round = Math.floor(n / 9), def = LIST[id], items = [];
    const m = { id: id, n: n, type: def.type, icon: def.icon, title: def.title, items: items, count: 0, total: 0, idle: 0, held: null, finger: null, done: false, homes: [] };
    const spots = function (list, k) { return shuffled(list, rng).slice(0, k); };
    if (id === 'car') {
      spots([[380, 370], [470, 330], [560, 280], [640, 340], [470, 400], [560, 400], [700, 390]], 7)
        .forEach(function (p) { items.push({ x: p[0], y: p[1], need: 1, r: 48 + rng() * 14 }); });
    } else if (id === 'firetruck') {
      m.windows = [[640, 185], [770, 185], [640, 335], [770, 335], [900, 185], [900, 335]];
      const k = Math.min(6, 4 + round), nums = numbers(k, round, rng);
      m.order = true;
      spots(m.windows, k).forEach(function (p, i) { items.push({ x: p[0], y: p[1], need: 1.1, num: nums[i] }); });
    } else if (id === 'scooter') {
      const k = Math.min(6, 5 + round), nums = numbers(k, round + 1, rng);
      m.order = true;
      for (let i = 0; i < k; i++) items.push({ x: 370 + i * (560 / (k - 1)), y: FLOOR - 40 - (i % 2) * 40, need: 0.8, num: nums[i], pic: FLOWERS[(i + n) % FLOWERS.length] });
    } else if (id === 'police') {
      spots([[420, 380], [560, 400], [700, 370], [850, 395]], 4).forEach(function (p, i) { items.push({ x: p[0], y: p[1], need: 0.55, breed: i, pic: ['', '', '🐱', '🐰'][i] }); });
      m.beam = Math.max(78, 100 - round * 5);
      m.others = [[490, 230, '🦉'], [640, 280, '🦇'], [780, 220, '🦉']].map(function (p) { return { x: p[0], y: p[1], pic: p[2] }; });
    } else if (id === 'tractor') {
      m.crop = CROPS[round % CROPS.length];
      const other = CROPS[(round + 2) % CROPS.length], all = round ? 6 : 4, row = all / 2, good = round ? 3 + (n % 2) : 2;
      const kinds = shuffled(Array.from({ length: all }, function (_, i) { return i >= good; }), rng); // true — зайве, не збираємо
      const goal = m.goal = round % 3 === 2 ? 0 : Math.min(10, 6 + round + Math.floor(rng() * 2)); // збираємо все, що дорівнює цьому числу
      m.sign = true;
      m.icon = m.crop;
      const used = {};
      for (let i = 0; i < all; i++) {
        let sum = '', v = goal, a = 0;
        if (goal) {
          let guard = 0;
          do {
            v = kinds[i] ? goal + (goal > 7 ? [-1, -2, -3] : [1, -1, 2, -2, 3])[Math.floor(rng() * (goal > 7 ? 3 : 5))] : goal;
            a = Math.max(1, v - 9) + Math.floor(rng() * (Math.min(9, v - 1) - Math.max(1, v - 9) + 1));
            sum = a + '+' + (v - a);
          } while (used[sum] && guard++ < 40);
          used[sum] = 1;
        }
        items.push({ x: 420 + (i % row) * (460 / (row - 1)) + (i >= row ? 30 : 0), y: i >= row ? 305 : 435, wrong: kinds[i], sum: sum, pic: goal || !kinds[i] ? m.crop : other });
      }
      m.total = good;
    } else if (id === 'bus') {
      const k = 3 + (n / 9 * 5 | 0) % 4, all = 7;
      for (let i = 0; i < all; i++) items.push({ x: 490 + i * (450 / (all - 1)), y: FLOOR - 70, shirt: COLORS[i % 4] });
      m.total = k;
      const a = round % 2 ? Math.min(10, k + 1 + Math.floor(rng() * 4)) : 1 + Math.floor(rng() * (k - 1)); // замість числа — приклад
      m.sum = round % 2 ? a + '−' + (a - k) : a + '+' + (k - a);
    } else if (id === 'truck') {
      m.plan = PLANS[round % PLANS.length];
      const c = m.plan.length, places = shuffled(m.plan.map(function (_, i) { return [c > 4 ? 62 + i * 92 : 90 + i * 125, 505]; }), rng);
      m.plan.forEach(function (q, i) {
        m.homes.push({ x: q[1], y: q[2], key: i });
        items.push({ x: places[i][0], y: places[i][1], key: i, shape: q });
      });
    } else if (id === 'van') {
      // На будиночку — відповідь чи велика літера, на посилці — приклад чи маленька.
      const k = 4, mode = round % 3, order = shuffled([0, 1, 2, 3], rng);
      const homes = mode === 1 ? shuffled('АБВГДЕРІ'.split(''), rng).slice(0, k) : shuffled([3, 4, 5, 6, 7, 8], rng).slice(0, k);
      const parcels = homes.map(function (h) {
        if (mode === 1) return h.toLowerCase();
        const b = 1 + Math.floor(rng() * 2);
        return mode ? (h + b) + '−' + b : (h - b) + '+' + b;
      });
      for (let i = 0; i < k; i++) {
        m.homes.push({ x: 440 + i * 153, y: 330, key: order[i], sign: String(homes[order[i]]) });
        items.push({ x: 380 + i * 145, y: 505, key: i, sign: parcels[i], say: String(homes[i]) });
      }
    } else if (id === 'moto') {
      const who = shuffled([0, 1].concat(shuffled([2, 3, 4], rng).slice(0, round ? 3 : 2)), rng);
      who.forEach(function (w, i) { m.homes.push({ x: 430 + i * (430 / (who.length - 1)), y: 380, key: w, who: FOOD[w][0] }); });
      shuffled(who, rng).forEach(function (w, i) { items.push({ x: 380 + i * 140, y: 512, key: w, pic: FOOD[w][1] }); });
    }
    if (missions.EXTRA[id]) missions.EXTRA[id](m, items, rng, round);
    items.forEach(function (it) { it.hx = it.x; it.hy = it.y; it.left = it.need || 0; it.done = false; it.t = 0; });
    m.total = m.total || items.length;
    const turn = m.turn = function (it) { return !m.order || !items.some(function (q) { return !q.done && q.num < it.num; }); };

    function finish(it) {
      it.done = true; it.t = 0;
      m.count++; m.idle = 0;
      if (m.count >= m.total) m.done = true;
      return { type: 'one', x: it.x, y: it.y, n: m.count, item: it };
    }
    const home = function (it) { return m.homes.filter(function (h) { return h.key === it.key; })[0]; };
    function place(it) { const h = home(it), e = finish(it); it.x = h.x; it.y = h.y; h.full = true; if (m.held === it) m.held = null; e.x = h.x; e.y = h.y; return e; }

    function at(x, y, r) {
      let best = null, bd = r;
      items.forEach(function (it) {
        const d = Math.hypot(it.x - x, it.y - y);
        if (!it.done && d < bd) { bd = d; best = it; }
      });
      return best;
    }
    // pad — додаткова відстань у світі, щоб на малому екрані влучав палець.
    m.move = function (x, y, pad, first) {
      m.finger = [x, y];
      if (m.done) return null;
      if (m.type === 'tap') {
        const it = at(x, y, 58 + pad);
        if (it && it.wrong) return first ? { type: 'back', x: x, y: y } : null; // зайве не рахуємо за сусіднє
        return it ? finish(it) : null;
      }
      if (m.type === 'drag') {
        if (first) m.held = at(x, y, 70 + pad);
        if (m.held) { m.held.x = x; m.held.y = y; m.idle = 0; }
      }
      return null;
    };
    m.up = function (pad) {
      const it = m.held, f = m.finger;
      m.last = null;
      m.finger = null; m.held = null;
      if (!it || m.done || !f) return null;
      let h = home(it);
      if (it.shape) { // дві однакові вежі чи два колеса — годиться будь-яке вільне місце
        const same = m.homes.filter(function (q) { const a = m.plan[q.key]; return !q.full && a[0] === it.shape[0] && a[3] === it.shape[3] && a[4] === it.shape[4]; });
        const near = same.sort(function (p, q) { return Math.hypot(p.x - f[0], p.y - f[1]) - Math.hypot(q.x - f[0], q.y - f[1]); })[0];
        if (near !== h) {
          const other = items.filter(function (q) { return q.key === near.key; })[0], key = it.key;
          it.key = near.key; other.key = key; h = near;
        }
      }
      // На малому екрані запас влучання ширший за відстань між сусідами: рахуємо найближчого.
      const mine = !!it.shape || !m.homes.some(function (q) { return q !== h && !q.full && Math.hypot(q.x - f[0], q.y - f[1]) < Math.hypot(h.x - f[0], h.y - f[1]); });
      if (mine && Math.hypot(h.x - f[0], h.y - f[1]) < 95 + pad) return place(it);
      it.back = true; // не туди — річ сама повертається, без жодного «ні»
      return { type: 'back', x: f[0], y: f[1] };
    };
    m.update = function (dt, pad) {
      let e = null;
      m.idle += dt;
      items.forEach(function (it) {
        it.t += dt;
        it.shake = Math.max(0, (it.shake || 0) - dt); it.blink = Math.max(0, (it.blink || 0) - dt);
        if (it.back && it !== m.held) {
          const k = Math.min(1, dt * 9);
          it.x += (it.hx - it.x) * k; it.y += (it.hy - it.y) * k;
          if (Math.hypot(it.hx - it.x, it.hy - it.y) < 2) it.back = false;
        }
      });
      if (m.done) return null;
      if (m.type === 'rub' && m.finger) {
        const it = at(m.finger[0], m.finger[1], 72 + pad);
        if (it && turn(it)) { it.left -= dt; m.idle = 0; if (it.left <= 0) e = finish(it); }
        // Затримався на не найменшому: річ хитається, а найменша блимає.
        m.dwell = it && !turn(it) ? (m.over === it ? m.dwell : 0) + dt : 0; m.over = it;
        if (m.dwell > 0.35 && m.last !== it) {
          m.last = it; it.shake = 0.5; m.waits = (m.waits || 0) + 1;
          items.forEach(function (q) { if (!q.done && turn(q)) q.blink = 1.6; });
          return { type: 'wait', x: it.x, y: it.y };
        }
      }
      if (!e && m.idle > (m.order ? 20 : 25)) { // задумався надовго — гра показує одну відповідь сама
        const it = items.filter(function (q) { return !q.done && !q.wrong && turn(q); })[0];
        e = m.type === 'drag' ? place(it) : finish(it);
      }
      return e;
    };
    // Куди показати рукою: звідки й куди.
    m.hint = function () {
      const it = items.filter(function (q) { return !q.done && !q.wrong && turn(q); })[0];
      if (!it || m.done) return null;
      const h = m.type === 'drag' ? home(it) : it;
      return [[it.x, it.y], [h.x, h.y]];
    };
    if (missions.WIRE && missions.WIRE[m.type]) missions.WIRE[m.type](m, finish);
    return m;
  };

  // Що треба бачити на вузькому екрані (від і до), доки триває робота. Немає в переліку — уся сцена.
  missions.FRAME = { car: [230, 880], firetruck: [420, 1000], scooter: [310, 1000], tractor: [330, 1000], bus: [420, 1000], van: [320, 1000], moto: [330, 1000] };

  // --- малюнки ---
  // k: { ctx, art, t, theme, car(x, y, scale), text, pen, poly, view }
  function pic(k, s, x, y, size) {
    k.ctx.font = size + 'px system-ui'; k.ctx.textAlign = 'center'; k.ctx.textBaseline = 'middle'; k.ctx.fillStyle = '#000';
    k.ctx.fillText(s, x, y);
  }
  function box(k, x, y, w, h, r, color) { k.ctx.fillStyle = color; k.art.rr(x, y, w, h, r); k.ctx.fill(); }
  function shape(k, q, x, y, ghost) {
    const c = k.ctx, w = q[3], h = q[4];
    c.beginPath();
    if (q[0] === 'circle') c.arc(x, y, w / 2, 0, 7);
    else if (q[0] === 'triangle') { c.moveTo(x, y - h / 2); c.lineTo(x + w / 2, y + h / 2); c.lineTo(x - w / 2, y + h / 2); c.closePath(); }
    else c.rect(x - w / 2, y - h / 2, w, h);
    c.fillStyle = ghost ? 'rgba(255,255,255,.55)' : q[5];
    c.fill();
    if (ghost) k.pen('#546e7a', 5, [12, 9]); else k.pen('rgba(0,0,0,.35)', 5);
  }
  function kid(k, x, y, shirt, i, s) {
    const c = k.ctx;
    c.save(); c.translate(x, y); c.scale(s, s);
    box(k, -20, 34, 16, 34, 6, '#455a64'); box(k, 4, 34, 16, 34, 6, '#455a64');
    box(k, -27, -8, 54, 50, 18, shirt);
    c.fillStyle = '#ffd8b5'; c.beginPath(); c.arc(0, -32, 27, 0, 7); c.fill();
    c.fillStyle = ['#5d4037', '#fbc02d', '#3e2723', '#d2691e'][i % 4]; c.beginPath(); c.arc(0, -38, 27, 3.2, 6.22); c.fill();
    c.fillStyle = '#263238'; c.beginPath(); c.arc(-9, -30, 3.5, 0, 7); c.arc(9, -30, 3.5, 0, 7); c.fill();
    c.beginPath(); c.arc(0, -24, 9, 0.3, 2.84); k.pen('#a4502c', 3);
    c.restore();
  }
  function stream(k, x0, y0, x1, y1) {
    const c = k.ctx, mx = (x0 + x1) / 2, my = Math.min(y0, y1) - 70;
    [['#4fc3f7', 20], ['#b3e5fc', 10]].forEach(function (q) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); k.pen(q[0], q[1]); });
    for (let i = 0; i < 7; i++) { c.fillStyle = '#e1f5fe'; c.beginPath(); c.arc(x1 + Math.sin(k.t * 23 + i * 2) * 34, y1 + Math.cos(k.t * 19 + i * 3) * 26, 6, 0, 7); c.fill(); }
  }
  // Зібране летить у машину й там зникає.
  function fly(it, tx, ty) { const e = Math.min(1, it.t / 0.5); return e >= 1 ? null : [it.hx + (tx - it.hx) * e, it.hy + (ty - it.hy) * e - Math.sin(e * Math.PI) * 120, 1 - e * 0.5]; }

  // Табличка з числом біля вогню чи квітки.
  function tag(k, x, y, num, on, it) {
    x += it.shake ? Math.sin(k.t * 45) * 9 : 0;
    const r = 41 + (it.blink ? Math.abs(Math.sin(k.t * 7)) * 12 : 0);
    if (it.blink) on = true;
    k.ctx.beginPath(); k.ctx.arc(x, y, r, 0, 7); k.ctx.fillStyle = on ? '#43a047' : '#fff'; k.ctx.fill(); k.pen(on ? '#fff' : '#ff8f00', 4);
    k.text(String(num), x, y + 3, 50, on ? '#fff' : '#263238');
  }

  const DRAW = {
    car: function (m, k) {
      k.car(540, FLOOR, 3.3);
      m.items.forEach(function (it) {
        if (it.done) { if (it.t < 1.6) pic(k, '✨', it.x, it.y - it.t * 24, 54); return; }
        const s = it.r * (0.45 + 0.55 * it.left / it.need);
        k.ctx.fillStyle = '#7b5230';
        k.ctx.beginPath();
        for (let a = 0; a < 6.3; a += 0.35) k.ctx.lineTo(it.x + Math.cos(a) * s * (0.85 + 0.2 * Math.sin(a * 3 + it.x)), it.y + Math.sin(a) * s * (0.8 + 0.2 * Math.cos(a * 4 + it.y)));
        k.ctx.closePath(); k.ctx.fill();
        k.ctx.fillStyle = '#5d3a1e'; k.ctx.beginPath(); k.ctx.arc(it.x - s * 0.2, it.y, s * 0.28, 0, 7); k.ctx.fill();
      });
      if (m.finger) {
        for (let i = 0; i < 9; i++) {
          k.ctx.beginPath(); k.ctx.arc(m.finger[0] + Math.sin(k.t * 5 + i * 1.7) * 52, m.finger[1] + Math.cos(k.t * 4 + i * 2.3) * 40, 9 + i % 4 * 4, 0, 7);
          k.ctx.fillStyle = 'rgba(255,255,255,.75)'; k.ctx.fill(); k.pen('rgba(120,190,230,.8)', 2);
        }
        pic(k, '🧽', m.finger[0], m.finger[1], 82);
      }
    },
    firetruck: function (m, k) {
      const c = k.ctx;
      box(k, 575, 130, 390, 340, 10, '#f3c98b');
      c.beginPath(); c.moveTo(550, 134); c.lineTo(770, 40); c.lineTo(990, 134); c.closePath(); c.fillStyle = '#b5493b'; c.fill();
      box(k, 735, 385, 70, 85, 8, '#7b4a2b');
      m.windows.forEach(function (w) {
        const it = m.items.filter(function (q) { return q.x === w[0] && q.y === w[1]; })[0], safe = !it || it.done;
        box(k, w[0] - 40, w[1] - 42, 80, 84, 8, '#fff'); box(k, w[0] - 32, w[1] - 34, 64, 68, 5, safe ? '#9be0ff' : '#5d2a1a');
        if (safe) { if (it) pic(k, '😺', w[0], w[1] + 4, 46); return; }
        const s = 0.45 + 0.55 * it.left / it.need;
        pic(k, '🔥', w[0] + Math.sin(k.t * 11 + w[0]) * 3, w[1] - 6 - 12 * s, 92 * s * (1 + Math.sin(k.t * 13 + w[1]) * 0.07));
        tag(k, w[0], w[1] + 24, it.num, it.left < it.need, it);
      });
      k.car(205, FLOOR, 2);
      if (m.finger && !m.done) stream(k, 330, 320, m.finger[0], m.finger[1]);
    },
    scooter: function (m, k) {
      box(k, 320, FLOOR - 42, 660, 70, 22, '#8d5a2e');
      m.items.forEach(function (it) {
        const g = it.done ? 1 : 1 - it.left / it.need, h = 62 + g * 95;
        k.ctx.beginPath(); k.ctx.moveTo(it.x, FLOOR - 22); k.ctx.lineTo(it.x + Math.sin(k.t * 2 + it.x) * 5 * g, FLOOR - 22 - h); k.pen('#43a047', 9);
        const top = FLOOR - 22 - h;
        if (it.done) pic(k, it.pic, it.x + Math.sin(k.t * 2 + it.x) * 5, top, 118 * (1 + Math.max(0, 0.4 - it.t)));
        else { pic(k, '🌱', it.x, top, 84 + g * 20); tag(k, it.x, FLOOR - 8, it.num, g > 0, it); }
      });
      k.car(170, FLOOR, 2.3);
      if (m.finger) {
        for (let i = 0; i < 12; i++) { const d = (k.t * 1.6 + i / 12) % 1; k.ctx.fillStyle = '#4fc3f7'; k.ctx.beginPath(); k.ctx.arc(m.finger[0] - 34 + (i * 29 % 68), m.finger[1] + 10 + d * 110, 6, 0, 7); k.ctx.fill(); }
        pic(k, '☁️', m.finger[0], m.finger[1] - 14, 104);
      }
    },
    police: function (m, k) {
      const c = k.ctx, L = -k.view.ox, T = -k.view.oy;
      m.items.concat([{ x: 330 }, { x: 960 }]).forEach(function (it) { pic(k, '🌳', it.x + 66, 372, 150); });
      const dog = function (it, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); if (it.pic) pic(k, it.pic, 0, -34, 84); else k.art.husky(0, 0, k.t, it.breed, true); c.restore(); };
      m.others.forEach(function (o) { pic(k, o.pic, o.x, o.y, 62); });
      m.items.forEach(function (it) { if (!it.done) dog(it, it.x, FLOOR, 1.15); });
      if (!m.done) { // темрява з одним променем
        const f = m.finger || [330 + Math.sin(k.t) * 30, 390], r = m.beam + Math.sin(k.t * 3) * 4;
        c.beginPath(); c.rect(L, T, k.view.w, k.view.h); c.moveTo(f[0] + r, f[1]); c.arc(f[0], f[1], r, 0, Math.PI * 2, true);
        c.fillStyle = 'rgba(9,14,44,.93)'; c.fill('evenodd');
        c.beginPath(); c.moveTo(232, 400); c.lineTo(f[0] - r * 0.2, f[1] - r * 0.98); c.lineTo(f[0] - r * 0.2, f[1] + r * 0.98); c.closePath(); c.fillStyle = 'rgba(255,240,150,.16)'; c.fill();
        c.beginPath(); c.arc(f[0], f[1], r, 0, 7); c.fillStyle = 'rgba(255,245,170,.18)'; c.fill(); k.pen('#ffe082', 5);
      }
      k.car(140, FLOOR, 1.8);
      m.items.forEach(function (it, i) { if (it.done) dog(it, m.done ? 420 + i * (m.items.length > 2 ? 145 : 170) : 75 + i * 130, (m.done ? FLOOR : 545) - Math.abs(Math.sin(k.t * 7 + i)) * 24, m.done ? 1.5 : 0.75); });
    },
    tractor: function (m, k) {
      box(k, 340, FLOOR - 16, 640, 36, 14, '#7a4a26'); box(k, 370, FLOOR - 132, 610, 30, 14, '#7a4a26');
      m.items.forEach(function (it, i) { if (it.done) return;
        pic(k, it.pic, it.x, it.y + Math.sin(k.t * 3 + i) * 4, 88);
        if (it.sum) { box(k, it.x - 60, it.y + 6, 120, 50, 14, '#fff'); k.pen('#43a047', 3); k.text(it.sum, it.x, it.y + 32, 42, '#1b5e20'); }
      });
      const side = Math.max(0, 20 - k.view.ox - 96); // табличка завжди в кадрі
      if (m.sign) { k.ctx.save(); k.ctx.translate(side, 0); box(k, 96, 128, 190, 118, 24, '#fff'); k.pen('#43a047', 8); if (m.goal) { pic(k, m.crop, 140, 188, 64); k.text('=' + m.goal, 224, 190, 58, '#1b5e20'); } else { pic(k, '🔎', 148, 188, 60); pic(k, m.crop, 230, 188, 84); } k.ctx.restore(); } // що саме збираємо
      k.car(185, FLOOR, 2);
      box(k, 60, 505, 250, 46, 10, '#8d5a2e');
      m.items.filter(function (it) { return it.done && !fly(it, 185, 490); }).forEach(function (it, i) { pic(k, m.crop, 82 + i % 10 * 23, 502, 44); });
      m.items.forEach(function (it) { const f = it.done && fly(it, 185, 490); if (f) pic(k, m.crop, f[0], f[1], 88 * f[2]); });
    },
    bus: function (m, k) {
      box(k, 400, FLOOR - 4, 590, 22, 8, '#cfd8dc');
      k.car(200, FLOOR, 1.9);
      m.items.forEach(function (it, i) {
        if (!it.done) { kid(k, it.x, it.y - Math.abs(Math.sin(k.t * 3 + i)) * 7, it.shirt, i, 1); return; }
        const f = fly(it, 220, 370); if (f) kid(k, f[0], f[1], it.shirt, i, f[2]);
      });
      k.ctx.save(); k.ctx.translate(Math.max(0, 20 - k.view.ox - 96), 0); // табличка завжди в кадрі
      box(k, 96, 128, 208, 118, 24, '#fff'); k.pen('#1e88e5', 8); // скільки місць
      k.text(m.sum || String(m.total), m.sum ? 164 : 146, 190, m.sum ? (m.sum.length > 3 ? 36 : 44) : 84, '#1e88e5');
      if (m.sum && !m.done && m.idle < 9) { pic(k, '🤔', 262, 188, 50); k.ctx.restore(); return; } // крапки-підказка з'являться згодом
      for (let i = 0; i < m.total; i++) { k.ctx.beginPath(); k.ctx.arc((m.sum ? 236 : 212) + i % 3 * (m.sum ? 23 : 32), m.total > 3 ? 172 + Math.floor(i / 3) * 34 : 188, m.sum ? 9 : 12, 0, 7); k.ctx.fillStyle = i < m.count ? '#43a047' : '#cfd8dc'; k.ctx.fill(); }
      k.ctx.restore();
    },
    truck: function (m, k) {
      box(k, 500, FLOOR, 480, 18, 8, '#b0bec5');
      m.plan.forEach(function (q, i) { if (!m.homes[i].full) shape(k, q, q[1], q[2], true); });
      m.plan.forEach(function (q, i) { if (m.homes[i].full) shape(k, q, q[1], q[2]); });
      k.car(230, FLOOR, 1.5);
      if (m.done && m.plan === ROCKET) pic(k, '🔥', 690, 490 + Math.sin(k.t * 14) * 6, 90);
      m.items.forEach(function (it) {
        if (it.done) return;
        const s = it === m.held ? 1 : Math.min(1, 84 / it.shape[3], 84 / it.shape[4]);
        k.ctx.save(); k.ctx.translate(it.x, it.y); k.ctx.scale(s, s); shape(k, it.shape, 0, 0); k.ctx.restore();
      });
    },
    van: function (m, k) {
      m.homes.forEach(function (h) {
        const c = k.ctx, col = h.sign ? '#8d6e63' : COLORS[h.key];
        box(k, h.x - 62, 270, 124, 200 - 2, 8, '#fff3e0');
        c.beginPath(); c.moveTo(h.x - 80, 274); c.lineTo(h.x, 196); c.lineTo(h.x + 80, 274); c.closePath(); c.fillStyle = col; c.fill(); k.pen('rgba(0,0,0,.2)', 3);
        box(k, h.x - 26, 380, 52, 88, 6, col); box(k, h.x - 38, 300, 76, 50, 6, '#9be0ff');
        if (h.full) pic(k, '😊', h.x, 326, 44);
        else if (h.sign) k.text(h.sign, h.x, 328, 46, '#c1121f', '#fff');
      });
      k.car(170, FLOOR, 1.8);
      m.items.forEach(function (it) {
        const y = it.done ? 440 : it.y, x = it.done ? it.x + 46 : it.x, s = it === m.held ? 54 : it.done ? 26 : 46;
        box(k, x - s, y - s, s * 2, s * 2, 8, it.sign ? '#d7a86e' : COLORS[it.key]); k.pen('rgba(0,0,0,.3)', 4);
        if (it.sign) { k.text(it.sign, x, y + 3, s * (it.sign.length > 3 ? 0.78 : it.sign.length > 1 ? 0.95 : 1.45), '#c1121f', '#fff'); return; }
        k.ctx.fillStyle = 'rgba(255,255,255,.85)'; k.ctx.fillRect(x - s * 0.18, y - s, s * 0.36, s * 2); k.ctx.fillRect(x - s, y - s * 0.18, s * 2, s * 0.36);
      });
    },
    moto: function (m, k) {
      m.homes.forEach(function (h, i) {
        const c = k.ctx, y = FLOOR - (h.full ? Math.abs(Math.sin(k.t * 7 + i)) * 26 : 0);
        if (h.who.indexOf('husky') === 0) { c.save(); c.translate(h.x, y); { const q = m.homes.length > 4 ? 0.85 : 1.35; c.scale(q, q); } k.art.husky(0, 0, k.t, Number(h.who[5]), true); c.restore(); }
        else pic(k, h.who, h.x, y - 62, m.homes.length > 4 ? 104 : 122);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(h.x + 40, 262, 46, 0, 7); c.fill(); c.beginPath(); c.arc(h.x + 18, 318, 9, 0, 7); c.fill();
        pic(k, h.full ? '❤️' : FOOD[h.key][1], h.x + 40, 264, 54);
      });
      k.car(150, FLOOR, 1.9);
      m.items.forEach(function (it) { if (!it.done) pic(k, it.pic, it.x, it.y, it === m.held ? 96 : 78); });
    }
  };
  missions.draw = function (m, k) {
    box(k, -k.view.ox - 20, FLOOR, k.view.w + 40, 900, 0, k.theme.soil);
    box(k, -k.view.ox - 20, FLOOR - 4, k.view.w + 40, 20, 0, k.theme.top);
    DRAW[m.id](m, k);
  };

  missions.tools = { pic: pic, box: box, shuffled: shuffled, DRAW: DRAW };
  root.missions = missions;
  if (typeof module !== 'undefined' && module.exports) module.exports = missions;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
