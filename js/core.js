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
  // Слова на 3–4 літери, які дитина знає. Запис зветься «Слово!» або так, як у третьому полі (порожнє — запису не буде: імен не начитуємо).
  // Перші чотири йдуть саме в цьому порядку; далі — чим далі, тим довші.
  core.WORDS = [
    ['ТАТО', '👨'], ['МАМА', '👩'], ['БАБА', '👵'], ['РОМЧИК', '👦', ''],
    ['КІТ', '🐱'], ['ДІМ', '🏠'], ['ЛЕВ', '🦁'], ['ПЕС', '🐶'], ['СИР', '🧀'], ['НІС', '👃'], ['КИТ', '🐳'], ['ЛИС', '🦊'], ['ДІД', '👴'], ['ОКО', '👁️'],
    ['СОВА', '🦉'], ['ВОДА', '💧'], ['ЗИМА', '❄️'], ['СЛОН', '🐘'], ['ВОВК', '🐺'], ['МОРЕ', '🌊', 'Море'], ['ДЖИП', '🚙', 'Джип'], ['РИБА', '🐟'], ['КОЗА', '🐐'], ['РУКА', '✋'], ['ЇЖАК', '🦔'], ['ЖУК', '🐞'], ['ЧАЙ', '🍵'], ['ЦИРК', '🎪'], ['ХЛІБ', '🍞'], ['ЛЮДИ', '👫']
  ];
  core.wordKey = function (w) { return w[2] === undefined ? w[0][0] + w[0].slice(1).toLowerCase() + '!' : w[2]; };
  // Що до чого: картинка, відповідь, що точно не підходить, запис.
  core.PAIRS = [
    ['🐰', '🥕', ['🦴', '🐟', '🔧'], 'Зайчик хоче...'], ['🐮', '🌾', ['🦴', '🐟', '⚽'], 'Корівка хоче...'], ['🐔', '🌽', ['🦴', '👟', '🔑'], 'Курочка хоче...'], ['🐷', '🥔', ['🔧', '👟', '🔑'], 'Поросятко хоче...'],
    ['🐱', '🐟', ['🥕', '🌾', '🌽'], 'Котик хоче...'], ['🐶', '🦴', ['🌾', '🥕', '🌽'], 'Песик хоче...'], ['🐵', '🍌', ['🦴', '🔧', '🐟'], 'Мавпочка хоче...'], ['🐭', '🧀', ['🦴', '⚽', '🔧'], 'Мишка хоче...'],
    ['🌧️', '☂️', ['🕶️', '🍦', '⚽']], ['🚪', '🔑', ['🥄', '🍌', '⚽']], ['🔥', '🚒', ['🚜', '🚲', '🚌']], ['🌙', '🛏️', ['⚽', '🍦', '🚲']], ['🍲', '🥄', ['🔑', '🔧', '👟']], ['🐝', '🌼', ['🦴', '🚗', '👟']],
    ['🐦', '🥚', ['🍌', '⚽', '🔑']], ['🌱', '💧', ['🔥', '🧀', '👟']], ['❄️', '🧤', ['🕶️', '🍌', '🍦']], ['🚗', '⛽', ['🍲', '🥕', '🧀']], ['🌳', '🍎', ['🐟', '🧀', '🔑']]
  ];
  const TILES = [['🍎', '🍌', '🍇'], ['🚗', '🚒', '🚜'], ['🐱', '🐶', '🐰'], ['⚽', '🏀', '🎈'], ['🌻', '🌷', '🌳'], ['🚂', '🚁', '🚀']];
  const ROWS = ['ABABAB', 'AABAAB', 'ABBABB', 'ABCABC', 'AABBAA', 'ABACAB'];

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

  // Дорога від краю до краю через задані точки: підказка, місця зірок і бульбашок.
  function way(p, q, through) {
    return smooth(resample([[p.x1 - 14, p.y]].concat(through, [[q.x0 + 14, q.y]]), 12), through.length ? 3 : 1);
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

  function shuffled(list, rng) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // --- запитання: колонки бульбашок, у кожній одна правильна ---
  // Числа здебільшого до десяти; лише кожен шостий ряд іде п'ятірками до двадцяти п'яти.
  const STEPS = core.STEPS = [1, 2, -1, -2, 1, 5];
  function near(v, count, rng) { // сусідні числа, але не те саме
    const top = v > 10 ? 30 : 10;
    return shuffled([v + 1, v - 1], rng).concat(shuffled([v + 2, v - 2, v + 3], rng)).filter(function (x) { return x >= 1 && x <= top; }).slice(0, count).map(String);
  }
  function stepCols(lap, rng) {
    const step = STEPS[lap % STEPS.length], s = Math.abs(step), len = s * 4;
    const low = s === 5 ? 5 : 1 + Math.floor(rng() * (10 - len)), first = step > 0 ? low : low + len, cols = [];
    for (let i = 0; i < 5; i++) { // два перші числа дано: з них видно правило
      const v = first + step * i;
      cols.push({ v: String(v), wrong: i > 1 ? near(v, lap > 1 ? 2 : 1, rng) : [] });
    }
    return cols;
  }
  // Приклади в межах десяти: спершу два числа, згодом три.
  function sumCols(lap, rng) {
    const between = function (a, b) { return a + Math.floor(rng() * (b - a + 1)); };
    const plan = [['plus', 'plus', 'plus'], ['plus', 'minus', 'plus'], ['minus', 'plus', 'minus'], ['plus', 'three', 'minus']][lap] || ['three', 'minus', 'three', 'gap'], cols = [], seen = {};
    while (cols.length < plan.length) {
      const kind = plan[cols.length], top = lap ? 10 : 6;
      let part, sign = ' + ', v, q;
      if (kind === 'minus') { part = [between(3, 10), between(1, 5)]; v = part[0] - part[1]; sign = ' − '; if (v < 1) continue; }
      else {
        part = kind === 'three' ? [between(1, 5), between(1, 4), between(1, 3)] : [between(1, 6), between(1, 5)];
        v = part.reduce(function (a, b) { return a + b; });
        if (v > top || v < 3) continue;
      }
      q = part.join(sign);
      let say = ['Скільки буде'].concat(part.map(function (x, i) { return i === part.length - 1 ? x + '?' : x + (sign === ' + ' ? ' плюс' : ' мінус'); }));
      if (kind === 'gap') { q = part[0] + ' + ? = ' + v; v = part[1]; say = null; }
      if (seen[v]) continue;
      seen[v] = 1;
      cols.push({ v: String(v), wrong: near(v, lap > 2 ? 2 : 1, rng), q: q, say: say, part: kind === 'gap' ? null : part, minus: sign !== ' + ', stat: 'math' });
    }
    return cols;
  }
  function pairCols(lap, rng) {
    return shuffled(core.PAIRS.slice(0, lap ? core.PAIRS.length : 8), rng).slice(0, lap > 1 ? 4 : 3).map(function (p) {
      return { v: p[1], wrong: shuffled(p[2], rng).slice(0, lap > 1 ? 2 : 1), q: p[0] + ' ❤️ ?', say: [p[3] || 'Знайди пару!'], stat: '' };
    });
  }
  // Слово написано, бульбашки з картинками: прочитай і знайди.
  function readCols(lap, rng) {
    const list = core.WORDS.filter(function (w, i) { return w[0].length < 5 && w[0] !== 'БАБА' && i < (lap ? 99 : 14); }), all = shuffled(list, rng);
    return all.slice(0, lap > 1 ? 4 : 3).map(function (w, i) {
      const rest = shuffled(all.slice(i + 1).concat(all.slice(0, i)), rng);
      return { v: w[1], wrong: rest.slice(0, lap > 1 ? 2 : 1).map(function (x) { return x[1]; }), q: w[0], after: core.wordKey(w), stat: 'word', id: w[0] };
    });
  }
  // Візерунок із картинок: що далі?
  function rowCols(lap, rng) {
    const p = ROWS[lap % ROWS.length], tiles = shuffled(TILES[Math.floor(rng() * TILES.length)], rng), given = p.slice(0, 3) === 'ABA' && p[3] === 'B' ? 3 : 4;
    return p.split('').map(function (c, i) {
      const v = tiles['ABC'.indexOf(c)];
      return { v: v, wrong: i < given ? [] : shuffled(tiles.filter(function (x) { return x !== v; }), rng).slice(0, lap > 1 ? 2 : 1), stat: '' };
    });
  }
  // Чи годиться літера в хибні: її немає в слові, і це не двійник І–И (КІТ і КИТ — обидва справжні слова).
  const alien = function (word, c) { return word.indexOf(c) < 0 && !(c === 'И' && word.indexOf('І') >= 0) && !(c === 'І' && word.indexOf('И') >= 0); };
  function wordCols(w, lap, rng) {
    const rest = core.POPULAR.concat(['Я', 'З', 'Б', 'Г', 'Ч']).filter(function (c) { return alien(w[0], c); });
    return w[0].split('').map(function (ch) { return { v: ch, wrong: shuffled(rest, rng).slice(0, lap > 2 && w[0].length < 6 ? 2 : 1), stat: 'letter' }; });
  }
  // Розставити колонки над прірвою й провести дорогу через правильні бульбашки.
  // Те, що дано від початку, видно на картці; бульбашкою лишаємо тільки останнє дане. Колонок не більш як чотири.
  function trim(lv, cols, most) {
    let k = 0;
    while (k < cols.length && !cols[k].wrong.length) k++;
    k = Math.max(k - 1, cols.length - most, 0);
    lv.lead = cols.slice(0, k).map(function (c) { return c.v; });
    return cols.slice(k);
  }
  function place(lv, cols, rng) {
    const p = lv.platforms[0], q = lv.platforms[1], step = (q.x0 - p.x1) / (cols.length + 1);
    const rows = Math.max.apply(null, cols.map(function (c) { return 1 + c.wrong.length; }));
    const gap = lv.rowGap = rows > 2 ? 80 : 98;
    lv.dotR = Math.min(50, gap * 0.56);
    lv.r = Math.min(44, gap * 0.45);
    cols.forEach(function (c, i) {
      const all = shuffled([c.v].concat(c.wrong), rng), x = p.x1 + step * (i + 1);
      const low = all.length === 1 ? 350 - rng() * 50 : 412 - rng() * 14;
      all.forEach(function (v, k) {
        const d = { x: x, y: low - gap * (all.length - 1 - k), v: v, col: i, lit: false, off: 0, q: c.q, say: c.say, part: c.part, minus: c.minus, after: c.after, stat: c.stat === undefined ? 'number' : c.stat, id: c.id || v };
        if (v === c.v) { d.open = all.length > 1; lv.dots.push(d); } else lv.decoys.push(d);
      });
    });
    // Зірка — за кожну відповідь із першого разу. На дорозі її немає.
    lv.dots.forEach(function (d) { if (d.open) { d.star = { x: -999, y: 0, got: false, ch: '', hid: true }; lv.stars.push(d.star); } });
    lv.paths = [way(p, q, lv.dots.map(function (d) { return [d.x, d.y]; }))];
  }

  // Слово складають двічі за коло; ряд чисел по черзі з візерунком.
  // Одинадцять видів: не ділиться ні на 6 світів, ні на 9 машин, тож поєднання щоразу інші. Чисел — два з одинадцяти.
  const KINDS = core.KINDS = ['storm', 'spell', 'letter', 'pairs', 'isles', 'sums', 'letter', 'spell', 'read', 'steps', 'cave'];
  const CLOUD = core.CLOUD = 42;
  core.makeLevel = function (n, letterIndex, tall, ease) { // ease — на скільки кіл завдання легші, ніж належить рівню
    const round = Math.floor(n / KINDS.length), lap = Math.max(0, round - (ease || 0)), grow = Math.min(1, Math.max(0, n - (ease || 0) * KINDS.length) / 50);
    const rng = rngOf(n), kind = n % KINDS.length === 9 && round % 2 ? 'row' : KINDS[n % KINDS.length];
    const between = function (a, b) { return a + (b - a) * rng(); };
    const soft = (ease || 0) > round; // легше від найпершого кола: менше бульбашок і хмар, коротша прірва
    const lv = { n: n, lap: lap, soft: soft, kind: kind, land: kind, theme: core.THEMES[n % core.THEMES.length], car: core.CARS[n % core.CARS.length], stars: [], dots: [], decoys: [], clouds: [], letter: null, pick: null, word: null, paths: [] };
    const banks = function (a, b, y0, y1) { lv.platforms = [{ x0: -900, x1: a, y: y0 }, { x0: b, x1: W + 900, y: y1 }]; };
    const cloud = function (x, over) { // over — пройти над хмарою, інакше під нею
      const y = over ? 392 : 288;
      lv.clouds.push({ x: x, y: y, r: CLOUD, over: over });
      return [x, over ? y - 82 : y + 88];
    };
    const mild = [[500, 330]]; // замість хмари — просто пологий місток
    const make = { steps: stepCols, sums: sumCols, pairs: pairCols, read: readCols, row: rowCols }[kind];
    if (kind === 'spell') { const w = round * 2 + (n % KINDS.length > 1 ? 1 : 0); lv.word = core.WORDS[w < core.WORDS.length ? w : 4 + (w * 7) % (core.WORDS.length - 4)]; }
    if (make || lv.word) {
      lv.ask = kind === 'sums' || kind === 'pairs' || kind === 'read'; // у кожної колонки своє запитання
      const all = lv.word ? wordCols(lv.word, lap, rng) : make(kind === 'steps' || kind === 'row' ? lap >> 1 : lap, rng).slice(0, soft && lv.ask ? 2 : 9);
      if (tall) all.forEach(function (c) { c.wrong = c.wrong.slice(0, 1); }); // вертикальний телефон: дві відповіді, зате великі
      const cols = trim(lv, all, soft ? 2 : 4), half = (cols.length + 1) * 50;
      banks(500 - half, 500 + half, 390, 390);
      place(lv, cols, rng);
      return lv;
    }
    if (kind === 'storm') {
      const count = 1 + Math.min(2, Math.floor(lap / 2) + (lap % 2)), g = soft ? 260 : count > 2 ? 500 : 340 + 70 * (count - 1) + 40 * grow;
      const a = 500 - g / 2, b = 500 + g / 2, up = rng() < 0.6;
      banks(a, b, 390, 390 - Math.round(between(0, 30)));
      const through = [];
      if (soft) through.push(mild[0]);
      else for (let i = 0; i < count; i++) through.push(cloud(a + g * (i + 1) / (count + 1), lap === 0 || (i % 2 === 0) === up));
      lv.paths = [way(lv.platforms[0], lv.platforms[1], through)];
    } else if (kind === 'cave') { // олівці стирчать знизу й згори: провести лінію між ними
      const count = soft ? 1 : Math.min(4, 2 + lap), a = 500 - 70 * (count + 1) + 25, b = 500 + 70 * (count + 1) - 25, through = [];
      banks(a, b, 390, 390);
      for (let i = 0; i < count; i++) {
        const x = a + (b - a) * (i + 1) / (count + 1), low = i % 2 === 0, y = low ? 330 - Math.round(rng() * 12) : 262 + Math.round(rng() * 10);
        lv.clouds.push({ x: x, y: y, r: 26, over: low, pole: true });
        through.push([x, low ? y - 48 : y + 92]);
      }
      lv.paths = [way(lv.platforms[0], lv.platforms[1], through)];
    } else if (kind === 'letter') {
      lv.letter = core.letterAt(letterIndex || 0);
      if (n % KINDS.length === 2) { // стрімкий підйом
        lv.land = 'hill';
        banks(300 - 40 * grow, 700 + 30 * grow, 430, 430 - Math.round((soft ? 70 : 130) + 60 * grow + between(0, 20)));
        lv.paths = [way(lv.platforms[0], lv.platforms[1], [])];
      } else {
        lv.land = 'gap';
        banks(330, 670, 390, 390 - Math.round(between(0, 40)));
        lv.paths = [way(lv.platforms[0], lv.platforms[1], soft ? mild : [cloud(500, rng() < 0.7)])];
      }
      let fit = core.WORDS.filter(function (w) { return w[0].indexOf(lv.letter) >= 0; });
      if (round < 2) { const own = fit.filter(function (w) { return core.WORDS.indexOf(w) < 4; }); if (own.length) fit = own; } // спершу лише мама, тато, баба, Ромчик
      if (fit.length) { // якої літери бракує слову — спершу вибрати, тоді написати
        const w = fit[Math.floor(rng() * fit.length)];
        const rest = core.POPULAR.filter(function (c) { return alien(w[0], c); });
        lv.pick = { word: w, at: w[0].indexOf(lv.letter), opts: shuffled([lv.letter].concat(shuffled(rest, rng).slice(0, 2)), rng) };
      }
    } else { // острови: щокола інша місцевість
      lv.land = ['island', 'peak', 'twin'][lap % 3];
      const deep = 30 + 40 * grow;
      if (lv.land === 'island') lv.platforms = [{ x0: -900, x1: 250, y: 390 }, { x0: 440, x1: 560, y: 390 - Math.round(between(-20, 50)) }, { x0: 750, x1: W + 900, y: 390 }];
      if (lv.land === 'peak') lv.platforms = [{ x0: -900, x1: 290, y: 400 }, { x0: 450, x1: 530, y: 300 - Math.round(50 * grow) }, { x0: 690, x1: W + 900, y: 400 }];
      if (lv.land === 'twin') {
        const y = function () { return 390 - Math.round(between(-30, deep)); };
        lv.platforms = [{ x0: -900, x1: 220, y: 390 }, { x0: 335, x1: 415, y: y() }, { x0: 545, x1: 625, y: y() }, { x0: 750, x1: W + 900, y: 390 }];
      }
      for (let i = 1; i < lv.platforms.length; i++) {
        const p = lv.platforms[i - 1], q = lv.platforms[i];
        lv.paths.push(way(p, q, lv.land === 'island' && !soft && (i === 1 || lap > 2) ? [cloud((p.x1 + q.x0) / 2, true)] : [[(p.x1 + q.x0) / 2, (p.y + q.y) / 2 - 14]]));
      }
    }
    const each = lv.paths.length > 1 && lv.land !== 'twin' ? 2 : 1;
    const total = lv.paths.length > 1 ? lv.paths.length * each : Math.min(5, 3 + Math.floor(n / 14));
    for (let i = 0; i < total; i++) {
      const path = lv.paths[lv.paths.length > 1 ? Math.floor(i / each) : 0];
      const k = lv.paths.length > 1 ? (i % each + 1) / (each + 1) : (i + 1) / (total + 1);
      const x = path[0][0] + (path[path.length - 1][0] - path[0][0]) * k;
      let y = at(path, x) - 40;
      lv.clouds.forEach(function (c) { if (!c.over && !c.pole && Math.abs(c.x - x) < 70) y = at(path, x) - 16; }); // під хмарою тісно
      lv.stars.push({ x: x, y: y, got: false, ch: '' });
    }
    // Одна зірка несе літеру, яку скоро обводитимемо: знайомство без завдання.
    if (kind !== 'letter') lv.stars[1].ch = core.letterAt(letterIndex || 0);
    return lv;
  };

  // Чи зачепила лінія грозову хмару: повертає хмару або null. less — наскільки пробачаємо.
  core.zapped = function (lv, pts, less) {
    for (let i = 0; i < lv.clouds.length; i++) {
      const c = lv.clouds[i], w = c.r - (less || 0) / 2;
      if (c.pole) { // олівець: від вістря вниз або від вістря вгору
        if (pts.some(function (p) { return Math.abs(p[0] - c.x) < w && (c.over ? p[1] > c.y + (less || 0) : p[1] < c.y - (less || 0)); })) return c;
        continue;
      }
      if (pts.some(function (p) { return Math.hypot(p[0] - c.x, (p[1] - c.y) * 1.15) < c.r - (less || 0); })) return c;
    }
    return null;
  };

  // Дотик до бульбашки поточної колонки: 'yes', 'no' або null.
  core.touchDot = function (lv, i, x, y) {
    const d = lv.dots[i];
    if (!d) return null;
    const bad = lv.decoys.filter(function (q) { return q.col === i && !q.off && Math.hypot(q.x - x, q.y - y) < lv.r * 0.85; })[0];
    if (bad) return { bad: bad };
    return Math.hypot(d.x - x, d.y - y) < lv.dotR ? { good: d } : null;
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
    w.startX = Math.max(base.x1 - 95, Math.min(170, base.x1 - 90));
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
          if (!s.got && !s.hid && Math.hypot(s.x - w.x(), s.y - (w.y() - 18)) < 62) { s.got = true; if (w.onStar) w.onStar(s); }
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
    const p = { level: 0, abc: 0, stars: 0, ease: 0, calm: 0 }; // abc — скільки літер обведено; ease — на скільки кіл легше; calm — легких рівнів підряд
    try {
      const d = JSON.parse(str) || {};
      Object.keys(p).forEach(function (k) { if (typeof d[k] === 'number' && d[k] >= 0 && isFinite(d[k])) p[k] = Math.floor(d[k]); });
    } catch (e) { /* зіпсоване збереження — починаємо спочатку */ }
    return p;
  };

  // Гру могли пройти далі в іншій вкладці: беремо більше з обох, щоб стара вкладка нічого не стерла.
  core.merge = function (p, str) {
    const q = core.load(str);
    Object.keys(p).forEach(function (k) { if (k !== 'ease' && k !== 'calm') p[k] = Math.max(p[k], q[k] || 0); });
    return p;
  };
  // Рівень скінчено, miss — скільки разів не вийшло. Важко — далі на коло легше; два легкі рівні підряд — повертаємось.
  // Вид рівня, світ і машина йдуть далі, хоч як складно.
  core.adapt = function (p, miss) {
    if (miss >= 3) { p.ease = Math.min(3, p.ease + 1, Math.floor(p.level / KINDS.length) + 1); p.calm = 0; }
    else if (miss > 1) p.calm = 0;
    else if (++p.calm > 1) { p.ease = Math.max(0, p.ease - 1); p.calm = 0; }
    return p.ease;
  };

  root.core = core;
  if (typeof module !== 'undefined' && module.exports) module.exports = core;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
