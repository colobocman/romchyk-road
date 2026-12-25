// Правила гри без малювання: рівні, літери, фізика. Перевіряється в Node.
(function (root) {
  'use strict';
  const core = {};
  const W = core.W = 1000, H = core.H = 560, WATER = core.WATER = 500;

  // len — відстань між колесами, s — масштаб малюнка, off — зсув малюнка, щоб колеса збіглись.
  core.CARS = [
    { id: 'car', label: 'Червона гоночна', len: 60, s: 0.95 },
    { id: 'tractor', label: 'Трактор', len: 62, s: 0.95, slow: 0.85 },
    { id: 'police', label: 'Поліцейська машина', len: 62, s: 0.95 },
    { id: 'truck', label: 'Вантажівка', len: 100, s: 0.68 },
    { id: 'firetruck', label: 'Пожежна машина', len: 84, s: 0.8 },
    { id: 'bus', label: 'Автобус', len: 84, s: 0.75 },
    { id: 'moto', label: 'Мотоцикл', len: 58, s: 0.85 },
    { id: 'van', label: 'Чорний бус', len: 70, s: 0.85 },
    { id: 'scooter', label: 'Самокат', len: 46, s: 0.85 }
  ];
  core.THEMES = ['meadow', 'sunset', 'sea', 'winter', 'candy', 'night'];

  // --- літери: штрихи в квадраті 0..1, у порядку й напрямку письма ---
  function arc(cx, cy, rx, ry, a0, a1) {
    const out = [], n = 18;
    for (let i = 0; i <= n; i++) {
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      out.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    return out;
  }
  const v = function (x) { return [[x, 0], [x, 1]]; };
  core.LETTERS = {
    'А': [[[0.5, 0], [0, 1]], [[0.5, 0], [1, 1]], [[0.2, 0.62], [0.8, 0.62]]],
    'Б': [[[0.1, 0], [0.1, 1]], [[0.1, 0], [0.9, 0]], [[0.1, 0.45]].concat(arc(0.5, 0.725, 0.4, 0.275, -90, 90), [[0.1, 1]])],
    'В': [v(0.1), [[0.1, 0]].concat(arc(0.5, 0.24, 0.33, 0.24, -90, 90), [[0.1, 0.48]]), [[0.1, 0.48]].concat(arc(0.5, 0.74, 0.4, 0.26, -90, 90), [[0.1, 1]])],
    'Г': [v(0.1), [[0.1, 0], [0.9, 0]]],
    'Ґ': [[[0.1, 0.18], [0.1, 1]], [[0.1, 0.18], [0.85, 0.18], [0.85, 0]]],
    'Д': [[[0.4, 0], [0.22, 0.8]], [[0.4, 0], [0.8, 0], [0.8, 0.8]], [[0, 1], [0, 0.8], [1, 0.8], [1, 1]]],
    'Е': [v(0.1), [[0.1, 0], [0.9, 0]], [[0.1, 0.5], [0.75, 0.5]], [[0.1, 1], [0.9, 1]]],
    'Є': [arc(0.55, 0.5, 0.45, 0.5, -45, -315), [[0.1, 0.5], [0.65, 0.5]]],
    'Ж': [[[0, 0], [0.5, 0.5], [0, 1]], v(0.5), [[1, 0], [0.5, 0.5], [1, 1]]],
    'З': [arc(0.45, 0.25, 0.4, 0.25, -150, 90).concat(arc(0.45, 0.75, 0.45, 0.25, -90, 150))],
    'И': [v(0.1), [[0.1, 1], [0.9, 0]], v(0.9)],
    'І': [v(0.5)],
    'Ї': [[[0.5, 0.28], [0.5, 1]], [[0.24, 0.05], [0.3, 0.05]], [[0.7, 0.05], [0.76, 0.05]]],
    'Й': [[[0.1, 0.22], [0.1, 1]], [[0.1, 1], [0.9, 0.22]], [[0.9, 0.22], [0.9, 1]], arc(0.5, 0, 0.2, 0.13, 180, 0)],
    'К': [v(0.1), [[0.9, 0], [0.1, 0.5], [0.9, 1]]],
    'Л': [[[0.5, 0], [0, 1]], [[0.5, 0], [1, 1]]],
    'М': [[[0.05, 1], [0.05, 0]], [[0.05, 0], [0.5, 0.6], [0.95, 0]], [[0.95, 0], [0.95, 1]]],
    'Н': [v(0.1), v(0.9), [[0.1, 0.5], [0.9, 0.5]]],
    'О': [arc(0.5, 0.5, 0.45, 0.5, -90, -450)],
    'П': [v(0.1), [[0.1, 0], [0.9, 0]], v(0.9)],
    'Р': [v(0.1), [[0.1, 0]].concat(arc(0.5, 0.27, 0.38, 0.27, -90, 90), [[0.1, 0.54]])],
    'С': [arc(0.55, 0.5, 0.45, 0.5, -45, -315)],
    'Т': [v(0.5), [[0.05, 0], [0.95, 0]]],
    'У': [[[0.05, 0], [0.5, 0.58]], [[0.95, 0], [0.17, 1]]],
    'Ф': [arc(0.5, 0.42, 0.45, 0.28, -90, -450), v(0.5)],
    'Х': [[[0.05, 0], [0.95, 1]], [[0.95, 0], [0.05, 1]]],
    'Ц': [[[0.05, 0], [0.05, 0.85], [0.8, 0.85]], [[0.8, 0], [0.8, 0.85], [1, 0.85], [1, 1]]],
    'Ч': [[[0.1, 0], [0.1, 0.35], [0.25, 0.52], [0.9, 0.52]], v(0.9)],
    'Ш': [[[0.05, 0], [0.05, 1], [0.95, 1]], v(0.5), v(0.95)],
    'Щ': [[[0.02, 0], [0.02, 0.85], [0.84, 0.85]], [[0.43, 0], [0.43, 0.85]], [[0.84, 0], [0.84, 0.85], [1, 0.85], [1, 1]]],
    'Ь': [v(0.1), [[0.1, 0.46]].concat(arc(0.5, 0.73, 0.4, 0.27, -90, 90), [[0.1, 1]])],
    'Ю': [v(0.05), [[0.05, 0.5], [0.4, 0.5]], arc(0.7, 0.5, 0.3, 0.5, -180, -540)],
    'Я': [[[0.9, 0]].concat(arc(0.5, 0.27, 0.4, 0.27, -90, -270), [[0.9, 0.54]]), v(0.9), [[0.5, 0.54], [0.1, 1]]]
  };
  // Спершу 16 найуживаніших літер (від простих форм), далі рідкісні впереміш із повторенням.
  core.POPULAR = 'ОАМТНРСІКЛПЕВИДУ'.split('');
  core.RARE = 'ЯЗЬБГЧЙХЖШЮЦЄЇЩФҐ'.split('');
  core.LETTER_ORDER = core.POPULAR.concat(core.RARE);
  core.letterAt = function (i) {
    const p = core.POPULAR, r = core.RARE;
    i %= p.length + r.length * 2;
    if (i < p.length) return p[i];
    i -= p.length;
    return i % 2 ? p[(i >> 1) % p.length] : r[i >> 1];
  };
  // Слова лише з найуживаніших літер, від коротких до довгих.
  core.WORDS = [
    ['КІТ', '🐱'], ['ДІМ', '🏠'], ['СИР', '🧀'], ['ЛЕВ', '🦁'], ['ПЕС', '🐶'], ['КИТ', '🐳'], ['НІС', '👃'], ['ЛИС', '🦊'],
    ['МАМА', '👩'], ['ТАТО', '👨'], ['СОВА', '🦉'], ['СЛОН', '🐘'], ['ВОДА', '💧'], ['ВОВК', '🐺'],
    ['ЛІТАК', '✈️'], ['КАВУН', '🍉'], ['ЛИМОН', '🍋'], ['АКУЛА', '🦈'], ['РАКЕТА', '🚀'], ['КОРОВА', '🐮'], ['ДЕРЕВО', '🌳'], ['ТРАКТОР', '🚜']
  ];

  function resample(pts, step) {
    const out = [pts[0]];
    let left = step;
    for (let i = 1; i < pts.length; i++) {
      let a = pts[i - 1];
      const b = pts[i];
      let d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (d >= left) {
        const k = left / d;
        a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
        out.push(a);
        d -= left;
        left = step;
      }
      left -= d;
    }
    const last = pts[pts.length - 1], end = out[out.length - 1];
    if (Math.hypot(last[0] - end[0], last[1] - end[1]) > step * 0.3 || out.length < 2) out.push(last);
    return out;
  }
  core.resample = resample;

  // Обведення: точки запалюються по черзі, тож напрям письма виходить сам. Помилитись неможливо.
  core.createTrace = function (letter) {
    const h = 330, w = 270, x0 = W / 2 - w / 2, y0 = 70;
    const strokes = core.LETTERS[letter].map(function (s) {
      return resample(s.map(function (p) { return [x0 + p[0] * w, y0 + p[1] * h]; }), 14);
    });
    const tr = { letter: letter, strokes: strokes, si: 0, pi: 0, done: false };
    tr.next = function () { return tr.done ? null : strokes[tr.si][tr.pi]; };
    tr.touch = function (x, y) {
      let lit = 0;
      while (!tr.done) {
        const p = tr.next();
        if (Math.hypot(p[0] - x, p[1] - y) > 40) break;
        lit++;
        tr.pi++;
        if (tr.pi >= strokes[tr.si].length) {
          tr.pi = 0;
          tr.si++;
          if (tr.si >= strokes.length) tr.done = true;
          break; // новий штрих починаємо з його першої точки, а не з того самого дотику
        }
      }
      return lit;
    };
    return tr;
  };

  // --- рівні ---
  function rngOf(seed) {
    let s = (seed + 1) * 7919 % 2147483647;
    return function () { s = s * 16807 % 2147483647; return s / 2147483647; };
  }

  // Дуга від краю до краю прірви: підказка, місця зірок і камінців.
  function span(p, q, bump) {
    const out = [], x0 = p.x1 - 14, x1 = q.x0 + 14, n = 24;
    for (let i = 0; i <= n; i++) {
      const t = i / n, e = t * t * (3 - 2 * t);
      out.push([x0 + (x1 - x0) * t, p.y + (q.y - p.y) * e - bump * Math.pow(Math.sin(Math.PI * t), 1.3)]);
    }
    return out;
  }
  function at(path, x) {
    for (let i = 1; i < path.length; i++) {
      if (path[i][0] >= x) {
        const a = path[i - 1], b = path[i], k = (x - a[0]) / (b[0] - a[0]);
        return a[1] + (b[1] - a[1]) * k;
      }
    }
    return path[path.length - 1][1];
  }

  // Сім видів: не ділиться ні на 6 світів, ні на 9 машин, тож поєднання щоразу інші.
  const KINDS = ['gap', 'letter', 'dots', 'hill', 'letter', 'island', 'word'];
  core.makeLevel = function (n, letterIndex) {
    const rng = rngOf(n), hard = Math.min(1, n / 20);
    const between = function (a, b) { return a + (b - a) * rng(); };
    // Після трьох кіл: нові перешкоди через коло, далі все ширше (hard2 росте до 62-го рівня).
    const lap = Math.floor(n / KINDS.length), hard2 = Math.max(0, Math.min(1, (n - 21) / 40));
    let kind = KINDS[n % KINDS.length];
    if (lap > 2 && lap % 2) kind = { gap: 'peak', island: 'twin' }[kind] || kind;
    const lv = { n: n, kind: kind, theme: core.THEMES[n % core.THEMES.length], car: core.CARS[n % core.CARS.length], stars: [], dots: [], letter: null, word: null, decoys: [], plain: false };
    let y0 = 390, y1 = 390, a = 340, b = 640, bump = 40;
    if (kind === 'gap') { const g = 230 + 130 * hard + 90 * hard2; a = 490 - g / 2; b = 490 + g / 2; bump = n ? between(30, 85) : 30; }
    if (kind === 'dots' || kind === 'word') { a = 250; b = 740; bump = between(20, 80); y1 = 390 - Math.round(between(-20, 50)); }
    if (kind === 'letter') { a = 400; b = 640 + 80 * hard2; y1 = 390 - Math.round(between(0, 40)); bump = 25; }
    if (kind === 'hill') { a = 310 - 40 * hard2; b = 690 - 40 * rng() + 40 * hard2; y0 = 430; y1 = 430 - Math.round(110 + 80 * hard); bump = 10; }
    lv.platforms = [{ x0: -900, x1: a, y: y0 }, { x0: b, x1: W + 900, y: y1 }];
    if (kind === 'island') {
      const up = Math.round(between(-50, 60));
      lv.platforms = [{ x0: -900, x1: 270, y: 390 }, { x0: 440, x1: 560, y: 390 - up }, { x0: 740, x1: W + 900, y: 390 }];
      bump = 20;
    }
    if (kind === 'twin') { // два острови на різній висоті
      const y = function () { return 390 - Math.round(between(-30, 30 + 40 * hard2)); };
      lv.platforms = [{ x0: -900, x1: 220, y: 390 }, { x0: 335, x1: 415, y: y() }, { x0: 545, x1: 625, y: y() }, { x0: 750, x1: W + 900, y: 390 }];
      bump = 20;
    }
    if (kind === 'peak') { // висока скеля посередині: треба вгору й униз
      lv.platforms = [{ x0: -900, x1: 290, y: 400 }, { x0: 450, x1: 530, y: 310 - Math.round(60 * hard2) }, { x0: 690, x1: W + 900, y: 400 }];
      bump = 8;
    }
    lv.paths = [];
    for (let i = 1; i < lv.platforms.length; i++) lv.paths.push(span(lv.platforms[i - 1], lv.platforms[i], bump));
    if (kind === 'word') lv.word = core.WORDS[Math.floor(n / KINDS.length) % core.WORDS.length];
    if (lv.word || kind === 'dots') {
      const count = lv.word ? lv.word[0].length : lap > 2 && lap % 3 === 1 ? 5 : Math.min(lap > 6 && lap % 3 === 0 ? 10 : 8, 3 + Math.floor(n / 5));
      const mode = lv.word || lap < 3 ? 0 : [1, 2, 0][lap % 3]; // 1 — лічба назад, 2 — через один
      const first = 1 + Math.floor(rng() * Math.min(Math.floor(n / 10), 10 - count) + 0.5 * (n >= 10));
      for (let i = 0; i < count; i++) {
        const x = a + (b - a) * (i + 1) / (count + 1);
        const wave = count > 3 ? (i % 2 ? 1 : -1) * Math.min(14, 60 / count) : 0;
        lv.dots.push({ x: x, y: at(lv.paths[0], x) + wave, num: mode === 1 ? count - i : mode === 2 ? 2 + i * 2 : first + i, ch: lv.word ? lv.word[0][i] : '', lit: false });
      }
      lv.paths[0] = smooth(resample([[a - 14, y0]].concat(lv.dots.map(function (d) { return [d.x, d.y]; }), [[b + 14, y1]]), 12), 3);
      lv.dotR = Math.min(46, (b - a) / (count + 1) * 0.6);
      lv.plain = lap > 4; // наступний камінець уже не підсвічено, шукає сам
      if (lv.word && lap > 4) { // зайві літери: не заважають, але треба вибрати потрібну
        const rest = core.POPULAR.filter(function (c) { return lv.word[0].indexOf(c) < 0; });
        const extra = Math.min(3, count - 1, 1 + Math.floor((lap - 5) / 3));
        for (let i = 0; i < extra; i++) {
          const k = Math.floor((i + 0.5) * (count - 1) / extra), x = (lv.dots[k].x + lv.dots[k + 1].x) / 2;
          lv.decoys.push({ x: x, y: at(lv.paths[0], x) - 92, ch: rest.splice(Math.floor(rng() * rest.length), 1)[0] });
        }
      }
    } else {
      const each = kind === 'island' || kind === 'peak' ? 2 : 1; // зірок на кожен проміжок
      const total = lv.paths.length > 1 ? lv.paths.length * each : Math.min(5, 3 + Math.floor(n / 8));
      for (let i = 0; i < total; i++) {
        const path = lv.paths[lv.paths.length > 1 ? Math.floor(i / each) : 0];
        const k = lv.paths.length > 1 ? (i % each + 1) / (each + 1) : (i + 1) / (total + 1);
        const x = path[0][0] + (path[path.length - 1][0] - path[0][0]) * k;
        lv.stars.push({ x: x, y: at(path, x) - 44, got: false, ch: '' });
      }
      // Одна зірка несе літеру, яку скоро обводитимемо: знайомство без завдання.
      if (kind !== 'letter') lv.stars[1].ch = core.letterAt(letterIndex || 0);
    }
    if (kind === 'letter') lv.letter = core.letterAt(letterIndex || 0);
    return lv;
  };

  // --- намальована лінія ---
  function smooth(pts, times) {
    for (let k = 0; k < times; k++) {
      pts = pts.map(function (p, i) {
        if (!i || i === pts.length - 1) return p;
        return [(pts[i - 1][0] + 2 * p[0] + pts[i + 1][0]) / 4, (pts[i - 1][1] + 2 * p[1] + pts[i + 1][1]) / 4];
      });
    }
    return pts;
  }
  core.smooth = smooth;

  // Дитяча лінія майже завжди трохи промахується. Під землю не пускаємо, біля краю
  // піднімаємо до нього, а кінець, що трохи не дістав, дотягуємо.
  core.fixStroke = function (raw, platforms) {
    let pts = smooth(resample(raw, 12), 4);
    // Кінець завис біля берега чи над ним: пологий спуск з'єднує його із землею.
    // Лівий кінець лінії кріпиться до правого краю землі, правий — до лівого.
    const reach = function (p, left) {
      let best = null;
      platforms.forEach(function (f) {
        [f.x0, f.x1].forEach(function (x, i) {
          if (left !== !!i) return;
          const inland = i ? -1 : 1, past = (p[0] - x) * inland; // > 0 — уже над берегом
          const up = f.y - p[1], d = Math.hypot(past > 0 ? Math.max(0, past - 110) : past, up);
          if (d < 95 && up < 95 && (!best || d < best.d)) {
            best = { d: d, p: [Math.max(f.x0, Math.min(f.x1, x + inland * (Math.max(0, past) + Math.max(14, up)))), f.y] };
          }
        });
      });
      return best && best.p;
    };
    const ltr = pts[0][0] <= pts[pts.length - 1][0], s = reach(pts[0], ltr), e = reach(pts[pts.length - 1], !ltr);
    if (s) pts = [s].concat(pts);
    if (e) pts = pts.concat([e]);
    pts = resample(pts, 12);
    return pts.map(function (p) {
      let max = 1e9;
      platforms.forEach(function (f) {
        max = Math.min(max, f.y + Math.max(0, f.x0 - p[0], p[0] - f.x1) * 0.8);
      });
      return [p[0], Math.min(p[1], max)];
    });
  };

  // --- світ: два колеса на жорсткій тязі їдуть по відрізках ---
  const G = 1500, R = core.R = 17, SPEED = 235, STEP = 1 / 240;
  const STEEP = 2.2; // крутіші відрізки прозорі: каракулі не стають стіною

  core.createWorld = function (level) {
    const w = { level: level, strokes: [], segs: [], state: 'ready', time: 0, air: 0, grounded: false };
    const len = level.car.len, base = level.platforms[0];
    const last = level.platforms[level.platforms.length - 1];
    w.goalX = Math.max(last.x0 + 130, 850);
    w.startX = Math.min(170, base.x1 - 90);
    let rest = 0, bestX = 0, far = 0;

    function seg(a, b) {
      if (a[0] > b[0]) { const t = a; a = b; b = t; }
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (l < 0.01 || Math.abs(dy) > STEEP * dx) return;
      w.segs.push({ ax: a[0], ay: a[1], bx: b[0], by: b[1], dx: dx / l, dy: dy / l, l: l, nx: dy / l, ny: -dx / l });
    }
    function rebuild() {
      w.segs = [];
      level.platforms.forEach(function (f) { seg([f.x0, f.y], [f.x1, f.y]); });
      w.strokes.forEach(function (s) { for (let i = 1; i < s.length; i++) seg(s[i - 1], s[i]); });
    }

    w.reset = function () {
      const y = base.y - R;
      w.a = { x: w.startX - len / 2, y: y, vx: 0, vy: 0 };
      w.b = { x: w.startX + len / 2, y: y, vx: 0, vy: 0 };
      w.state = 'ready';
      rest = 0;
      bestX = w.startX;
    };
    w.addStroke = function (pts) {
      w.strokes.push(pts);
      if (w.strokes.length > 14) w.strokes.shift();
      rebuild();
    };
    w.clear = function () { w.strokes = []; rebuild(); };
    w.go = function () { if (w.state === 'ready') { w.state = 'drive'; bestX = w.a.x; rest = 0; } };
    w.x = function () { return (w.a.x + w.b.x) / 2; };
    w.y = function () { return (w.a.y + w.b.y) / 2; };
    w.angle = function () { return Math.atan2(w.b.y - w.a.y, w.b.x - w.a.x); };

    function contact(p) {
      let hit = null;
      for (let i = 0; i < w.segs.length; i++) {
        const s = w.segs[i];
        if (p.x < s.ax - R || p.x > s.bx + R) continue;
        const rx = p.x - s.ax, ry = p.y - s.ay, t = rx * s.dx + ry * s.dy;
        if (t >= 0 && t <= s.l) {
          const d = rx * s.nx + ry * s.ny;
          if (d > -4 && d < R) { p.x += s.nx * (R - d); p.y += s.ny * (R - d); hit = [s.nx, s.ny]; }
        } else {
          const cx = t < 0 ? s.ax : s.bx, cy = t < 0 ? s.ay : s.by, ex = p.x - cx, ey = p.y - cy, d = Math.hypot(ex, ey);
          if (d < R && d > 0.01 && ey < -d * 0.35) { // лише згори
            p.x += ex / d * (R - d); p.y += ey / d * (R - d);
            hit = hit || [ex / d, ey / d];
          }
        }
      }
      return hit;
    }

    function tick() {
      const h = STEP, wheels = [w.a, w.b], old = [[w.a.x, w.a.y], [w.b.x, w.b.y]], hits = [null, null];
      wheels.forEach(function (p) { p.vy += G * h; p.x += p.vx * h; p.y += p.vy * h; });
      for (let k = 0; k < 3; k++) {
        const dx = w.b.x - w.a.x, dy = w.b.y - w.a.y, d = Math.hypot(dx, dy) || 1, c = (d - len) / d / 2;
        w.a.x += dx * c; w.a.y += dy * c; w.b.x -= dx * c; w.b.y -= dy * c;
        wheels.forEach(function (p, i) { hits[i] = contact(p) || hits[i]; });
      }
      const want = w.state === 'drive' ? SPEED * (level.car.slow || 1) : 0;
      wheels.forEach(function (p, i) {
        p.vx = (p.x - old[i][0]) / h;
        p.vy = (p.y - old[i][1]) / h;
        const n = hits[i];
        if (n) {
          const tx = -n[1], ty = n[0];
          let vt = p.vx * tx + p.vy * ty;
          const vn = Math.min(40, p.vx * n[0] + p.vy * n[1]);
          vt += Math.max(-900 * h, Math.min(2600 * h, want - vt));
          p.vx = tx * vt + n[0] * vn;
          p.vy = ty * vt + n[1] * vn;
        }
        const v = Math.hypot(p.vx, p.vy);
        if (v > 900) { p.vx *= 900 / v; p.vy *= 900 / v; }
      });
      w.grounded = !!(hits[0] || hits[1]);
      if (!w.grounded) { // у повітрі машина сама вирівнюється
        const k = w.angle() * 1500 * h;
        w.b.vy -= k; w.a.vy += k;
      }
    }

    // Повертає подію: null, 'win', 'fall', 'stuck' або 'land'.
    w.update = function (dt) {
      if (w.state !== 'drive' && w.state !== 'won') return null;
      let out = null;
      far += Math.min(dt, 0.05);
      while (far >= STEP && !out) {
        far -= STEP;
        tick();
        if (w.grounded) { if (w.air > 0.3) out = 'land'; w.air = 0; } else w.air += STEP;
        if (w.state === 'won') continue;
        level.stars.forEach(function (s) {
          if (!s.got && Math.hypot(s.x - w.x(), s.y - (w.y() - 18)) < 62) { s.got = true; if (w.onStar) w.onStar(s); }
        });
        if (w.x() > w.goalX && w.y() < last.y + 5) { w.state = 'won'; return 'win'; }
        if (w.y() > WATER + 10) { w.state = 'lost'; return 'fall'; }
        if (w.x() > bestX + 6) { bestX = w.x(); rest = 0; } else rest += STEP;
        if (rest > 2.2) { w.state = 'lost'; return 'stuck'; }
      }
      return out;
    };
    rebuild();
    w.reset();
    return w;
  };

  // --- прогрес ---
  core.load = function (str) {
    const p = { level: 0, abc: 0, stars: 0 }; // abc — скільки літер обведено
    try {
      const d = JSON.parse(str) || {};
      Object.keys(p).forEach(function (k) { if (typeof d[k] === 'number' && d[k] >= 0 && isFinite(d[k])) p[k] = Math.floor(d[k]); });
    } catch (e) { /* зіпсоване збереження — починаємо спочатку */ }
    return p;
  };

  // Гру могли пройти далі в іншій вкладці: беремо більше з обох, щоб стара вкладка нічого не стерла.
  core.merge = function (p, str) {
    const q = core.load(str);
    Object.keys(p).forEach(function (k) { p[k] = Math.max(p[k], q[k] || 0); });
    return p;
  };

  root.core = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
