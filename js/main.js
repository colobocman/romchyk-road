(function (root) {
  'use strict';
  const core = root.core, audio = root.audio, art = root.art, missions = root.missions, below = root.below;
  if (!core || !audio || !art || !missions || !below || !root.music) { if (root.fileLost) root.fileLost(); return; }

  const KEY = 'rb2_progress', SOUND = 'rb_sound', PENCIL = 'rb2_pencil';
  // Чим малюємо дорогу. Перший олівець — «як у цьому світі».
  const PENCILS = ['', 'rainbow', 'rail', 'grass', 'candy', 'stars', 'wood', 'ice'];
  const PRAISE = ['Молодець!', 'Супер!', 'Чудово!', 'Так тримати!', 'Оце швидкість!'];
  const THEMES = {
    meadow: { sky: ['#62b6f7', '#d8f3ff'], hill: ['#a5dd84', '#7cc65a'], top: '#66bb4a', soil: '#9b6b43', sea: '#4fb3e8', line: 'wood', tune: 'mountains', decor: ['🌳', '🌻'] },
    sunset: { sky: ['#ff9e6d', '#ffe3b3'], hill: ['#d99a78', '#b9735a'], top: '#e0a94e', soil: '#8d4f3a', sea: '#7a6bb5', line: 'rainbow', tune: 'sea', decor: ['🌵', '🪨'] },
    sea: { sky: ['#38bdf0', '#d6f7ff'], hill: ['#8fd8d2', '#5fbfb8'], top: '#ffe08a', soil: '#e0b060', sea: '#1c8fd0', line: 'wood', tune: 'sea', decor: ['🌴', '🐚'] },
    winter: { sky: ['#8ec9ee', '#f2fbff'], hill: ['#dcecf7', '#bcd8ea'], top: '#ffffff', soil: '#8fb0cc', sea: '#5b9bc9', line: 'ice', tune: 'mountains', decor: ['🌲', '⛄'] },
    candy: { sky: ['#ffb3d1', '#fff0c9'], hill: ['#ffd1e3', '#f7a8c9'], top: '#8be0c0', soil: '#c98bd9', sea: '#ff8fb8', line: 'candy', tune: 'city', decor: ['🍭', '🧁'] },
    night: { sky: ['#1b2450', '#4a5aa0'], hill: ['#2d3a72', '#232d5c'], top: '#5b79c9', soil: '#2b3260', sea: '#19356e', line: 'rainbow', tune: 'city', decor: ['🌲', '🍄'] }
  };
  // Де в малюнку середина між колесами й низ колеса; тон двигуна.
  const FIT = {
    car: [1, 9], tractor: [6, 3], police: [1, 9, 'race'], truck: [-20, 7, 'fire'], firetruck: [1, 8, 'fire'],
    bus: [-3, 8, 'fire'], moto: [1, 1, 'moto'], van: [1, 7], scooter: [4, 4, 'moto']
  };

  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const $ = function (id) { return document.getElementById(id); };
  art.use(ctx);

  let store = null;
  try { store = window.localStorage; } catch (e) { /* приватний режим */ }
  const read = function (k) { try { return store.getItem(k); } catch (e) { return null; } };
  const write = function (k, val) { try { store.setItem(k, val); } catch (e) { /* без збереження */ } };

  const progress = core.load(read(KEY));
  let state = 'menu';   // menu, enter, pick, trace, draw, drive, splash, win, mission, party
  let t = 0, stateT = 0, idle = 0;
  let lv = null, world = null, trace = null, theme = THEMES.meadow;
  let raw = null, finger = null, fails = 0, gate = 0, dotI = 0, countI = 0, praised = false, chime = 0, zaps = 0, flash = null, picked = {}, waited = 0, mission = null;
  let flashLine = 0, bits = [], updateReady = false, view = { s: 1, ox: 0, oy: 0, w: 1000, h: 560 };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(w * dpr), ph = Math.round(h * dpr);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    const s = Math.min(w / cam.span, h / core.H), vw = w / s;
    const cx = vw >= core.W ? core.W / 2 : Math.max(vw / 2, Math.min(core.W - vw / 2, cam.x));
    view = { s: s, w: vw, h: h / s, ox: vw / 2 - cx, oy: (h / s - core.H) * 0.62, k: s * dpr };
  }
  // На вузькому екрані камера підходить ближче: малюємо — видно прірву, їдемо — тримається машинки, місія — уся сцена.
  const cam = { x: core.W / 2, span: core.W };
  function aim(dt) {
    let x = core.W / 2, span = core.W;
    if (lv && ['pick', 'trace', 'draw', 'drive', 'splash'].indexOf(state) >= 0) {
      const a = lv.platforms[0].x1, b = lv.platforms[lv.platforms.length - 1].x0;
      span = Math.min(core.W, 2 * Math.max(x - a + (lv.dots.length ? 140 : 195), b - x + 110));
      if (state === 'drive' && finger === null) x = world.x();
    }
    const f = state === 'mission' && missions.FRAME[mission.id];
    if (f) { x = (f[0] + f[1]) / 2; span = f[1] - f[0]; }
    const k = 1 - Math.exp(-dt * 4);
    if (Math.abs(span - cam.span) + Math.abs(x - cam.x) < 0.5) return;
    cam.x += (x - cam.x) * k; cam.span += (span - cam.span) * k;
    if (core.W * window.innerHeight > core.H * window.innerWidth) resize();
  }
  const mid = function () { return view.w / 2 - view.ox; }; // середина екрана по горизонталі
  // Картка з літерою більша за решту сцени: на вертикальному телефоні вона на всю ширину.
  function card() { return Math.max(1, Math.min(view.w * 0.92 / 384, view.h * 0.9 / 438)); }
  const CX = 500, CY = 235;
  const cardY = function () { return core.H / 2 - (view.oy - (view.h - core.H) / 2); }; // середина екрана
  function toCard(p) { const k = card(); return [CX + (p[0] - CX) / k, CY + (p[1] - cardY()) / k]; }
  const toWorld = function (e) { return [e.clientX / view.s - view.ox, e.clientY / view.s - view.oy]; };

  function setState(s) { state = s; stateT = 0; idle = 0; if (world) buttons(); }

  function spark(x, y, n, colors, up) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = 60 + Math.random() * 220;
      bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), g: 500, life: 0.6 + Math.random() * 0.7, c: colors[i % colors.length], r: 4 + Math.random() * 5 });
    }
    if (bits.length > 260) bits.splice(0, bits.length - 260);
  }
  const GOLD = ['#ffd000', '#fff3a0', '#ff9500'], PARTY = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff8fab'];

  // --- рівень ---
  function openLevel(first) {
    if (updateReady) { location.reload(); return; }
    core.merge(progress, read(KEY));
    lv = core.makeLevel(progress.level, progress.abc, window.innerHeight > window.innerWidth, progress.ease);
    theme = THEMES[lv.theme];
    world = core.createWorld(lv);
    world.onStar = function (s) {
      spark(s.x, s.y, 12, GOLD);
      audio.star(lv.stars.filter(function (q) { return q.got; }).length);
      if (s.ch) audio.speak('Це буква ' + s.ch + '!', true);
    };
    trace = lv.letter ? core.createTrace(lv.letter) : null;
    below.open(lv, ctx);
    mission = missions.forLevel(lv.car.id, lv.n, progress.ease);
    raw = null; finger = null; fails = 0; dotI = 0; bits = []; gate = 0; zaps = 0; flash = null; picked = {};
    $('next').hidden = true;
    buttons();
    audio.playMusic(theme.tune);
    audio.startEngine(engineKind());
    audio.engine(0.5);
    audio.speak(lv.car.label, first === true); // першого разу — після «Поїхали!»
    setState('enter');
  }
  function engineKind() { return lv.car.id === 'tractor' ? 'tractor' : FIT[lv.car.id][2]; }

  function afterEnter() {
    audio.engine(0);
    if (trace && !trace.done) {
      if (lv.pick) {
        setState('pick');
        sayWord(lv.pick.word);
        if (lv.pick.at) sayAny('Якої літери бракує?', 'Склади слово!'); else sayAny('Яка перша літера?');
      } else { setState('trace'); audio.speak('Це буква ' + lv.letter + '!', true); }
    } else {
      setState('draw');
      if (lv.kind === 'spell') { sayWord(lv.word); audio.speak('Склади слово!', true); }
      else if (lv.kind === 'steps') audio.speak('Яка цифра йде далі?', true);
      else if (lv.kind === 'row') sayAny('Що буде далі?', 'Далі йде...');
      else if (lv.kind === 'read') sayAny('Прочитай слово!');
      else if (lv.ask) askSum();
      else if (lv.kind === 'cave') sayAny('Проведи дорогу між олівцями!', 'Намалюй дорогу!');
      else if (!lv.letter) audio.speak('Намалюй дорогу!', true);
    }
  }
  // Перша фраза з переліку, яку вже начитано. Нема жодної — мовчимо.
  function sayAny() { const k = Array.prototype.find.call(arguments, function (x) { return x && root.voiceData && root.voiceData[x]; }); if (k) audio.speak(k, true); }
  function sayWord(w) { sayAny(core.wordKey(w)); }
  function askSum() {
    const d = lv.dots[dotI];
    if (d && d.say) d.say.forEach(function (x) { sayAny(x); });
  }
  // Вголос є лише числа до десяти; більші дитина читає сама.
  function sayValue(v) { if (/^\d+$/.test(v)) { if (Number(v) <= 10) audio.speak(v + '!'); } else if (/^[А-ЯІЇЄҐ]$/.test(v)) audio.speak(v); }

  function buttons() {
    const on = state === 'draw' && world.strokes.length > 0;
    $('go').hidden = !on;
    $('wipe').hidden = !(on && !lv.dots.length);
    $('pencil').hidden = state !== 'draw' || lv.dots.length > 0;
  }

  // Прірви, над якими ще нічого не намальовано.
  function openGaps() {
    return lv.paths.filter(function (p) {
      const x = (p[0][0] + p[p.length - 1][0]) / 2;
      return !world.strokes.some(function (s) {
        return s.some(function (q, i) { return i && Math.min(q[0], s[i - 1][0]) <= x && x <= Math.max(q[0], s[i - 1][0]); });
      });
    });
  }

  function build() {
    world.clear();
    lv.paths.forEach(function (p) { world.addStroke(p); });
  }

  function go() {
    if (state !== 'draw') return;
    if (fails >= 4) build(); // каракулі поверх готового мосту вже не заважають
    world.go();
    setState('drive');
    buttons();
    audio.speak('Руш!');
    audio.sfx('honk');
  }

  function failed(why) {
    fails++;
    setState('splash');
    audio.engine(0);
    if (why === 'fall') {
      audio.sfx('crash');
      spark(world.x(), core.WATER, 34, ['#ffffff', theme.sea, '#d8f3ff'], 260);
    }
    audio.speak(fails % 2 ? 'Ой, спробуй ще!' : 'Майже! Спробуй ще раз!');
  }

  function won() {
    setState('win');
    countI = 0; praised = false;
    audio.engine(0.3);
    audio.sfx('win');
    for (let i = 0; i < 5; i++) spark(200 + i * 150, 140, 16, PARTY);
    core.merge(progress, read(KEY));
    progress.level++;
    core.adapt(progress, fails * 2 + Math.floor(zaps / 2) + Object.keys(picked).length + lv.decoys.filter(function (d) { return d.off; }).length);
    if (root.stats) root.stats.level(lv.car.label);
    if (lv.letter) progress.abc++;
    progress.stars += lv.stars.filter(function (s) { return s.got; }).length;
    write(KEY, JSON.stringify(progress));
  }

  // --- палець ---
  function down(e) {
    audio.wake();
    if (!lv) return;
    // Великий палець просто лежить на екрані — малює той, що торкнувся пізніше.
    if (finger !== null && !(state === 'mission' ? !mission.held : !raw || raw.every(function (q) { return Math.hypot(q[0] - raw[0][0], q[1] - raw[0][1]) < 25; }))) return;
    e.preventDefault();
    finger = e.pointerId;
    idle = 0;
    const p = toWorld(e);
    if (state === 'mission') { onMission(mission.move(p[0], p[1], pad(), true)); return; }
    if ((state === 'win' || state === 'party') && stateT > 1) spark(p[0], p[1], 20, PARTY);
    if (state === 'pick') { finger = null; choose(p); return; }
    raw = [p];
    follow(p);
  }
  // На малому екрані речі дрібніші за палець — додаємо запас влучання.
  function pad() { return Math.max(0, 40 / view.s - 58); }
  function startMission() {
    raw = null;
    finger = null;
    setState('mission');
    audio.engine(0);
    audio.sfx('honk');
    audio.speak(mission.title);
    if (mission.order) sayAny('Від меншого до більшого!');
  }
  function onMission(e) {
    if (!e) return;
    if (e.type === 'back') { audio.sfx('pop'); if (e.say) sayValue(String(e.say)); return; }
    if (e.type === 'step') { // штрих тягнеться, картка відкрилась
      if (mission.type !== 'trace') audio.star(3); else { spark(e.x, e.y, 2, GOLD); if ((chime += 1) % 4 === 0) audio.star(1 + (mission.lit >> 2) % 6); }
      return;
    }
    if (e.type === 'bell') { audio.star(e.i + 1); if (!e.miss) spark(e.x, e.y + 60, 5, GOLD); return; }
    if (e.type === 'wait') { audio.sfx('pop'); if (mission.waits % 2) sayAny('Від меншого до більшого!'); return; }
    spark(e.x, e.y, 16, GOLD);
    audio.star(e.bell === undefined ? Math.min(6, e.n) : e.bell + 1);
    if (e.count) sayValue(String(e.count));
    if (e.ask) sayAny('Скільки всього?');
    if (e.item && e.item.word) sayAny(e.item.word);
    if (mission.type === 'tap' && e.n <= 10) audio.speak(e.n + '!');
    if (e.item && (e.item.num || e.item.say)) sayValue(String(e.item.num || e.item.say));
    if (!mission.done) return;
    finger = null;
    mission.finger = null;
    setState('party');
    praised = false;
    audio.sfx('win');
    for (let i = 0; i < 5; i++) spark(200 + i * 150, 140, 16, PARTY);
  }
  function move(e) {
    if (e.pointerId !== finger) return;
    if (state === 'mission') {
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (list.length ? list : [e]).forEach(function (q) {
        if (state === 'mission') { const p = toWorld(q); onMission(mission.move(p[0], p[1], pad())); }
      });
      return;
    }
    if (!raw) return;
    idle = 0;
    const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    (list.length ? list : [e]).forEach(function (q) {
      if (!raw) return; // літеру щойно дописано або камінці з'єднано
      const p = toWorld(q), a = raw[raw.length - 1], d = Math.hypot(p[0] - a[0], p[1] - a[1]);
      if (d < 7) return;
      const n = Math.ceil(d / 14); // швидкий палець не перескакує камінців
      for (let i = 1; i <= n && raw; i++) follow([a[0] + (p[0] - a[0]) * i / n, a[1] + (p[1] - a[1]) * i / n]);
      if (!raw) return;
      raw.push(p);
      chime += d;
      if (chime > 70 && (state === 'draw' || state === 'drive') && !lv.dots.length) {
        chime = 0;
        audio.star(1 + Math.abs(5 - raw.length % 10));
      }
    });
  }
  function follow(p) {
    const c = toCard(p);
    if (state === 'trace' && trace.touch(c[0], c[1])) {
      spark(p[0], p[1], 2, GOLD);
      if ((chime += 1) % 4 === 0) audio.star(1 + (trace.pi >> 2) % 6);
      if (trace.done) {
        if (root.stats) root.stats.answer('letter', lv.letter, true);
        audio.sfx('gift');
        audio.speak('Це буква ' + lv.letter + '!');
        if (lv.pick) sayWord(lv.pick.word);
        audio.speak(PRAISE[progress.level % 4], true);
        spark(500, 230, 50, PARTY);
        raw = null;
        setState('draw');
      }
    }
    if (state === 'draw' && lv.dots.length && dotI < lv.dots.length) {
      const hit = core.touchDot(lv, dotI, p[0], p[1]);
      if (hit && hit.bad) { // не та бульбашка: лускає, лінію ведемо далі від останньої правильної
        const d = lv.dots[dotI];
        hit.bad.off = 0.001;
        if (d.star) d.star.miss = true;
        audio.sfx('pop');
        spark(hit.bad.x, hit.bad.y, 14, ['#ffffff', '#b0bec5', '#78909c']);
        if (root.stats && d.stat) root.stats.answer(d.stat, d.part ? d.q + ' = ' + d.v : d.id, false);
        raw = null;
        return;
      }
      if (hit) {
        const d = hit.good;
        d.lit = true;
        dotI++;
        if (d.star && !d.star.miss) d.star.got = true;
        if (d.open && d.stat && root.stats && !(d.star && d.star.miss)) root.stats.answer(d.stat, d.part ? d.q + ' = ' + d.v : d.id, true);
        spark(d.x, d.y, 14, GOLD);
        audio.star(Math.min(6, dotI));
        if (d.after) sayAny(d.after); else sayValue(d.v);
        if (dotI === lv.dots.length) {
          world.addStroke(lv.paths[0]);
          audio.sfx('ding');
          if (lv.word) { sayWord(lv.word); if (root.stats) root.stats.word(lv.word[0]); }
          audio.speak(PRAISE[lv.n % 4], true);
          spark(500, 120, 40, PARTY);
          raw = null;
          buttons();
        } else if (lv.ask) askSum();
      }
    }
    if ((state === 'draw' || state === 'drive') && raw) {
      const c = core.zapped(lv, [p], 4);
      if (c) zap(c);
    }
  }
  // Лінія торкнулась грозової хмари: блискавка, і лінії немає. Треба обійти.
  function zap(c) {
    raw = null;
    zaps++;
    flash = { c: c, t: 0.5 };
    audio.sfx('crash');
    spark(c.x, c.y, 22, ['#fff59d', '#ffffff', '#90a4ae']);
  }
  function choose(p) {
    const c = toCard(p), k = lv.pick;
    k.opts.forEach(function (ch, i) {
      if (picked[ch] || Math.hypot(c[0] - optX(i), c[1] - 368) > 58) return;
      if (ch !== lv.letter) {
        picked[ch] = true;
        audio.sfx('pop');
        audio.speak(ch);
        if (root.stats) root.stats.answer('letter', lv.letter, false);
        return;
      }
      audio.sfx('ding');
      spark(p[0], p[1], 24, GOLD);
      raw = null;
      setState('trace');
      audio.speak('Це буква ' + lv.letter + '!');
    });
  }
  function optX(i) { return 500 + (i - 1) * 118; }
  function up(e) {
    if (e.pointerId !== finger) return;
    finger = null;
    if (state === 'mission') { onMission(mission.up(pad())); return; }
    const pts = raw;
    raw = null;
    if (!pts || e.type === 'pointercancel') return;
    let len = 0;
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (len < 25) { tap(pts[0]); return; }
    if ((state === 'draw' || state === 'drive') && !lv.dots.length) {
      const line = core.fixStroke(pts, lv.platforms), c = core.zapped(lv, line, 8);
      if (c) { zap(c); return; }
      world.addStroke(line);
      audio.sfx('pop');
      buttons();
    }
  }
  function tap(p) {
    if (Math.hypot(p[0] - world.x(), p[1] - world.y() + 25) < 90) {
      if (state === 'draw' && world.strokes.length) go(); else audio.sfx('honk');
      return;
    }
    const friend = state === 'win' || state === 'party' ? null : below.tap(p); // рибка чи кріт підстрибують
    if (friend) { audio.sfx(friend.sound); spark(friend.x, friend.y - 20, 7, friend.sound === 'bubble' ? ['#ffffff', '#bfe9ff'] : ['#c9a27a', '#8d6240']); }
    else if (state !== 'win' && state !== 'party') spark(p[0], p[1], 6, GOLD);
  }

  // --- час ---
  function update(dt) {
    t += dt; stateT += dt;
    if (finger === null) idle += dt;
    bits.forEach(function (b) { b.life -= dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    aim(dt);
    below.update(dt);
    flashLine = Math.max(0, flashLine - dt);
    if (flash && (flash.t -= dt) <= 0) flash = null;
    if (lv) lv.decoys.forEach(function (d) { if (d.off) d.off += dt * 4; });
    bits = bits.filter(function (b) { return b.life > 0; });
    if (!lv) return;
    if (trace && trace.done) gate = Math.min(1, gate + dt * 1.2);
    if (state === 'enter' && stateT > 1.1) afterEnter();
    // Не помітив кнопки або захопився малюванням — машинка рушає сама.
    waited = state === 'draw' && world.strokes.length ? waited + dt : 0;
    if (waited && finger === null && (openGaps().length ? idle > 25 : idle > 5 || (waited > 12 && idle > 0.6))) go();
    if (state === 'drive' || state === 'win') {
      const ev = world.update(dt);
      if (state === 'drive') audio.engine(world.grounded ? 0.75 : 1);
      if (ev === 'land') { audio.sfx('land'); spark(world.x(), world.y() + 15, 8, ['#ffffff', '#e8dcc0']); }
      if (ev === 'win') won();
      if (ev === 'fall' || ev === 'stuck') failed(ev);
    }
    if (state === 'splash' && stateT > 1.5) {
      world.reset();
      lv.stars.forEach(function (s) { if (!s.hid) s.got = false; });
      if (fails >= 3) { // тричі не вийшло — хаскі добудовують самі
        build();
        audio.sfx('gift');
      }
      setState('draw');
      buttons();
    }
    if (state === 'win') {
      const got = lv.stars.filter(function (s) { return s.got; }).length;
      if (countI < got && stateT > 1.4 + countI * 0.75) { countI++; audio.star(countI); audio.speak(countI + '!'); }
      if (stateT > 2 + got * 0.75) startMission();
    }
    if (state === 'mission') {
      onMission(mission.update(dt, pad()));
      if (mission.type === 'rub' && mission.finger && (chime += dt) > 0.22) { chime = 0; audio.sfx(mission.id === 'police' ? 'none' : 'cone'); }
    }
    if (state === 'party') {
      mission.update(dt, 0);
      if (!praised && stateT > 1.2) {
        praised = true;
        audio.speak(PRAISE[lv.n % PRAISE.length], true);
        audio.engine(0);
        $('next').hidden = false;
      }
      if (stateT > 14 && idle > 8) openLevel();
    }
  }

  // --- малювання ---
  function poly(pts) {
    ctx.beginPath();
    pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
  }
  function pen(color, width, dash) {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = dash ? 'butt' : 'round'; ctx.lineJoin = 'round';
    ctx.setLineDash(dash || []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Верх лінії — там, де їдуть колеса; решта товщини йде вниз.
  function road(pts, kind) {
    ctx.save();
    ctx.translate(0, 7);
    poly(pts);
    if (kind === 'rainbow') {
      ctx.translate(0, 9);
      ['#8e5bd8', '#2f8fe0', '#4cc35a', '#ffd23a', '#ff5a5f'].forEach(function (c, i) {
        ctx.save(); ctx.translate(0, -i * 4.5); poly(pts); pen(c, 7); ctx.restore();
      });
    } else if (kind === 'ice') { pen('#5fa8d8', 18); poly(pts); pen('#c9efff', 12); ctx.translate(0, -3); poly(pts); pen('#ffffff', 4); }
    else if (kind === 'rail') { ctx.translate(0, 6); pen('#8d5a2e', 24, [8, 11]); poly(pts); pen('#78909c', 10); ctx.translate(0, -2); poly(pts); pen('#eceff1', 4); }
    else if (kind === 'grass') {
      pen('#7a4a26', 20); ctx.translate(0, -3); poly(pts); pen('#4caf50', 14);
      for (let i = 3; i < pts.length; i += 6) { ctx.fillStyle = ['#ff8fab', '#ffd93b', '#ffffff'][i % 3]; ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1] + 7, 6, 0, 7); ctx.fill(); }
    } else if (kind === 'stars') {
      pen('#283593', 22);
      for (let i = 1; i < pts.length; i += 3) { art.star(pts[i][0], pts[i][1], 7 + Math.sin(t * 5 + i) * 2); ctx.fillStyle = '#ffe082'; ctx.fill(); }
    } else if (kind === 'candy') { pen('#c2185b', 18); poly(pts); pen('#ffffff', 13); poly(pts); pen('#ff5c93', 13, [15, 15]); }
    else { pen('#6d4322', 18); poly(pts); pen('#c98a4b', 13); poly(pts); pen('#8d5a2e', 13, [3, 15]); }
    ctx.restore();
  }
  function text(str, x, y, size, fill, edge) {
    ctx.font = '900 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (edge) { ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.2; ctx.strokeStyle = edge; ctx.strokeText(str, x, y); }
    ctx.fillStyle = fill;
    ctx.fillText(str, x, y);
  }

  function backdrop() {
    const L = -view.ox, T = -view.oy, wide = view.w, high = view.h;
    let g = ctx.createLinearGradient(0, T, 0, 420);
    g.addColorStop(0, theme.sky[0]); g.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(L, T, wide, high);
    const night = theme === THEMES.night;
    if (night) {
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(t + i));
        ctx.fillRect(L + (i * 137.5) % wide, T + (i * 71.3) % (260 + view.oy), 3, 3);
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = night ? '#f5edc8' : '#ffd93b'; // сонце або місяць, усміхнені
    const sx = Math.min(870, L + wide - 90);
    ctx.beginPath(); ctx.arc(sx, 95 - view.oy * 0.4, 42, 0, 7); ctx.fill();
    ctx.fillStyle = '#7a5a10';
    ctx.beginPath(); ctx.arc(sx - 14, 88 - view.oy * 0.4, 4, 0, 7); ctx.arc(sx + 14, 88 - view.oy * 0.4, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, 97 - view.oy * 0.4, 14, 0.3, 2.84); pen('#7a5a10', 3);
    ctx.fillStyle = 'rgba(255,255,255,' + (night ? 0.18 : 0.85) + ')';
    for (let i = 0; i < 4; i++) {
      const x = L + ((i * 330 + t * (7 + i * 2)) % (wide + 240)) - 120, y = 60 + (i * 67) % 130 - view.oy * (0.15 + i * 0.2);
      ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.arc(x + 32, y - 12, 32, 0, 7); ctx.arc(x + 66, y, 24, 0, 7); ctx.fill();
    }
    theme.hill.forEach(function (c, i) {
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.moveTo(L, core.H + 400);
      for (let x = L; x <= L + wide + 30; x += 30) ctx.lineTo(x, 330 + i * 60 + Math.sin(x * 0.007 + i * 2 + lv.n) * 45);
      ctx.lineTo(L + wide + 30, core.H + 400); ctx.fill();
    });
    ctx.fillStyle = theme.sea;
    ctx.fillRect(L, core.WATER, wide, high);
    ctx.beginPath();
    for (let x = L; x <= L + wide + 10; x += 10) ctx.lineTo(x, core.WATER + Math.sin(x * 0.05 + t * 2) * 4);
    pen('rgba(255,255,255,.6)', 4);
  }

  function ground() {
    for (let i = 1; i < lv.platforms.length; i++) { // порожнеча між берегами світла, щоб прірву було видно
      const a = lv.platforms[i - 1], b = lv.platforms[i], y = Math.min(a.y, b.y) - 40;
      const g = ctx.createLinearGradient(0, y, 0, core.WATER);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.45, theme === THEMES.night ? 'rgba(8,12,40,.75)' : 'rgba(255,255,255,.75)');
      ctx.fillStyle = g;
      ctx.fillRect(a.x1 - 4, y, b.x0 - a.x1 + 8, core.WATER - y - 4);
    }
    lv.platforms.forEach(function (f, i) {
      const w = f.x1 - f.x0;
      ctx.fillStyle = theme.soil;
      art.rr(f.x0, f.y + 2, w, 900, 16); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.1)';
      for (let x = f.x0 + 24; x < f.x1 - 30; x += 74) {
        if (x < -view.ox - 60 || x > view.w - view.ox + 20) continue;
        art.rr(x, f.y + 48 + (x * 7 % 41 + 41) % 41, 34, 16, 8); ctx.fill();
      }
      ctx.fillStyle = theme.top;
      art.rr(f.x0 - 5, f.y, w + 10, 22, 10); ctx.fill();
      if (w > 200) {
        ctx.font = '54px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#000';
        ctx.fillText(theme.decor[i ? 1 : 0], i ? f.x0 + 48 : 22, f.y + 6);
      }
    });
  }

  function finish() {
    const f = lv.platforms[lv.platforms.length - 1], x = world.goalX + 45, party = state === 'win';
    ctx.fillStyle = '#fff'; // за що їдемо: робота, яка чекає на фініші
    ctx.beginPath(); ctx.arc(x + 32, f.y - 178 + Math.sin(t * 3) * 5, 44, 0, 7); ctx.fill(); pen('#ffb703', 5);
    text(mission.icon, x + 32, f.y - 175 + Math.sin(t * 3) * 5, 50, '#000');
    ctx.fillStyle = '#e63946'; art.rr(x - 4, f.y - 118, 8, 118, 4); ctx.fill();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#222' : '#fff';
      ctx.fillRect(x + 4 + c * 12, f.y - 118 + r * 11 + Math.sin(t * 4 + c) * 3, 12, 11);
    }
    [0, 1].forEach(function (i) {
      ctx.save();
      ctx.translate(x - 62 - i * 62 + 150, f.y - (party ? Math.abs(Math.sin(t * 7 + i)) * 38 : 0));
      ctx.scale(-0.62, 0.62);
      art.husky(0, 0, t, i, !party);
      ctx.restore();
    });
  }

  function vehicle() {
    const c = lv.car, fit = FIT[c.id];
    let x = world.x(), y = world.y(), a = world.angle();
    if (state === 'enter') x -= 330 * Math.pow(1 - Math.min(1, stateT / 1.05), 2);
    if (state === 'splash') { // бульбашка підіймає машинку назад на старт
      const k = Math.min(1, Math.max(0, stateT - 0.35) / 1.1), e = k * k * (3 - 2 * k), sx = world.startX, sy = lv.platforms[0].y - core.R;
      x += (sx - x) * e; y += (sy - y) * e - Math.sin(k * Math.PI) * 130; a *= 1 - e;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(c.s, c.s);
    ctx.translate(0, core.R / c.s - fit[1]);
    const squash = state === 'drive' ? 1 : 1 + Math.sin(t * 9) * 0.012;
    art.cars[c.id](-fit[0], 0, squash, state === 'enter' || state === 'drive' ? x / 60 : world.x() / 60);
    ctx.restore();
    if (state === 'splash' && stateT > 0.35) {
      ctx.beginPath(); ctx.arc(x, y - 18, 78, 0, 7);
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fill(); pen('rgba(255,255,255,.9)', 4);
      ctx.beginPath(); ctx.arc(x, y - 18, 62, 3.6, 4.4); pen('#fff', 7);
    }
  }

  function gateDraw() {
    const x = world.startX + 125, y = lv.platforms[0].y;
    ctx.fillStyle = '#8d5a2e'; art.rr(x - 9, y - 150, 18, 150, 6); ctx.fill();
    ctx.fillStyle = '#fff'; art.rr(x - 32, y - 212, 64, 68, 14); ctx.fill();
    pen(trace.done ? '#43a047' : '#ff9500', 6);
    if (trace.done) text(lv.letter, x, y - 176, 48, '#2e7d32'); else text('?', x, y - 176, 46, '#ffb347');
    ctx.save();
    ctx.translate(x, y - 46);
    ctx.rotate(-gate * 1.45);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e63946'; ctx.fillRect(i * 18, -7, 18, 14); }
    ctx.restore();
  }

  function hand(x, y) { ctx.font = '64px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#000'; ctx.fillText('👆', x - 24, y + 2); }

  function letterDraw() {
    ctx.fillStyle = 'rgba(20,30,70,.35)';
    ctx.fillRect(-view.ox, -view.oy, view.w, view.h);
    const k = Math.min(1, stateT * 4);
    ctx.save();
    ctx.globalAlpha = k;
    ctx.translate(CX, cardY()); ctx.scale(card(), card()); ctx.translate(-CX, -CY);
    ctx.fillStyle = '#fffdf2'; art.rr(312, 20, 376, 430, 36); ctx.fill(); pen('#ffb703', 8);
    trace.strokes.forEach(function (s) { poly(s); pen('#dfe3ea', 46); });
    trace.strokes.forEach(function (s) { poly(s); pen('#aab4c4', 4, [10, 12]); });
    trace.strokes.forEach(function (s, i) {
      const part = i < trace.si ? s : i === trace.si ? s.slice(0, trace.pi) : [];
      if (part.length > 1) { poly(part); pen('hsl(' + (i * 70 + t * 40) % 360 + ',85%,58%)', 40); }
    });
    const p = trace.next(), s = trace.strokes[trace.si], q = s[Math.min(s.length - 1, trace.pi + 3)];
    const r = 21 + Math.sin(t * 7) * 5;
    ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fillStyle = '#43a047'; ctx.fill(); pen('#fff', 5);
    ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(9, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();
    if (idle > 1.2) {
      const rest = s.slice(trace.pi), m = rest[Math.floor((t * 14) % rest.length)];
      hand(m[0], m[1]);
    }
    ctx.restore();
  }

  // Картка: слово, якому бракує літери, й три літери на вибір.
  function pickDraw() {
    ctx.fillStyle = 'rgba(20,30,70,.35)';
    ctx.fillRect(-view.ox, -view.oy, view.w, view.h);
    ctx.save();
    ctx.globalAlpha = Math.min(1, stateT * 4);
    ctx.translate(CX, cardY()); ctx.scale(card(), card()); ctx.translate(-CX, -CY);
    ctx.fillStyle = '#fffdf2'; art.rr(312, 20, 376, 430, 36); ctx.fill(); pen('#ffb703', 8);
    const w = lv.pick.word[0], step = Math.min(58, 344 / w.length), x0 = 500 - step * (w.length - 1) / 2;
    text(lv.pick.word[1], 500, 120 + Math.sin(t * 3) * 4, 130, '#000');
    for (let i = 0; i < w.length; i++) {
      if (i !== lv.pick.at) { text(w[i], x0 + i * step, 256, step * 0.95, '#1d3557'); continue; }
      ctx.fillStyle = '#ffe9b0'; art.rr(x0 + i * step - step * 0.46, 256 - step * 0.62, step * 0.92, step * 1.2, 10); ctx.fill(); pen('#ff9500', 4, [8, 6]);
      text('?', x0 + i * step, 256, step * 0.8, '#ff9500');
    }
    lv.pick.opts.forEach(function (ch, i) {
      const good = ch === lv.letter && idle > (lv.soft ? 4 : 9), x = optX(i), r = 48 * (good ? 1.08 + Math.sin(t * 7) * 0.08 : 1);
      ctx.globalAlpha = picked[ch] ? 0.2 : 1;
      ctx.beginPath(); ctx.arc(x, 368, r, 0, 7); ctx.fillStyle = good ? '#43a047' : '#1e88e5'; ctx.fill(); pen('#fff', 6);
      text(ch, x, 371, 60, '#fff');
    });
    ctx.restore();
  }

  // Олівець: стирчить із води або звисає згори, вістрям до дороги.
  function poleDraw(c, i) {
    const on = flash && flash.c === c, w = c.r, dir = c.over ? 1 : -1, end = c.over ? core.WATER + 40 : -view.oy - 20;
    const color = on ? '#fff176' : ['#ff7043', '#ab47bc', '#26a69a', '#ec407a'][i % 4];
    ctx.save(); if (on) ctx.translate(Math.sin(t * 60) * 4, 0);
    ctx.fillStyle = color; ctx.fillRect(c.x - w, Math.min(c.y + dir * 44, end), w * 2, Math.abs(end - c.y - dir * 44));
    ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(c.x - w * 0.35, Math.min(c.y + dir * 44, end), w * 0.7, Math.abs(end - c.y - dir * 44));
    ctx.beginPath(); ctx.moveTo(c.x - w, c.y + dir * 45); ctx.lineTo(c.x, c.y); ctx.lineTo(c.x + w, c.y + dir * 45); ctx.closePath(); ctx.fillStyle = '#ffe0b2'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(c.x - w * 0.38, c.y + dir * 17); ctx.lineTo(c.x, c.y); ctx.lineTo(c.x + w * 0.38, c.y + dir * 17); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    const y = c.y + dir * 82; // усміхнене личко
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(c.x - 10, y, 7, 0, 7); ctx.arc(c.x + 10, y, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(c.x - 9, y + 1, 3.5, 0, 7); ctx.arc(c.x + 11, y + 1, 3.5, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(c.x, y + 9, 8, 0.3, 2.84); pen('#111', 3);
    ctx.restore();
  }

  function cloudsDraw() {
    lv.clouds.forEach(function (c, i) {
      if (c.pole) { poleDraw(c, i); return; }
      const x = c.x + Math.sin(t * 1.3 + i * 2) * 3, y = c.y, on = flash && flash.c === c, r = c.r / 42;
      ctx.beginPath();
      ctx.arc(x - 26 * r, y + 6 * r, 20 * r, 0, 7); ctx.arc(x - 6 * r, y - 10 * r, 27 * r, 0, 7); ctx.arc(x + 22 * r, y + 2 * r, 23 * r, 0, 7);
      ctx.fillStyle = on ? '#fff9c4' : '#455a64'; ctx.fill();
      ctx.fillRect(x - 28 * r, y + 4 * r, 52 * r, 22 * r);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 11, y, 7, 0, 7); ctx.arc(x + 9, y, 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(x - 10, y + 1, 3.5, 0, 7); ctx.arc(x + 8, y + 1, 3.5, 0, 7); ctx.fill();
      poly([[x - 19, y - 12], [x - 6, y - 7]]); pen('#111', 4); poly([[x + 17, y - 12], [x + 4, y - 7]]); pen('#111', 4);
      const z = on ? 1.7 : 0.85 + Math.max(0, Math.sin(t * 4 + i * 2)) * 0.2;
      ctx.save(); ctx.translate(x, y + 28 * r); ctx.scale(z, z);
      ctx.beginPath(); ctx.moveTo(3, 0); ctx.lineTo(-10, 17); ctx.lineTo(-1, 17); ctx.lineTo(-5, 32); ctx.lineTo(11, 11); ctx.lineTo(2, 11); ctx.closePath();
      ctx.fillStyle = '#ffd000'; ctx.fill(); pen('#e08a00', 2);
      ctx.restore();
    });
  }

  function dotsDraw() {
    if (dotI === lv.dots.length) return;
    const help = idle > (lv.soft ? 4 : 9) || fails > 0; // довго думає — правильна бульбашка підсвічується
    lv.dots.forEach(function (d, i) { if (d.lit && i) { ctx.beginPath(); ctx.moveTo(lv.dots[i - 1].x, lv.dots[i - 1].y); ctx.lineTo(d.x, d.y); pen('#ffd000', 10); } });
    lv.decoys.concat(lv.dots).forEach(function (d) {
      if (d.col < dotI && !d.lit || d.off > 1) return;
      const now = d.col === dotI, one = now && !d.lit && (d.open === false || (d.open && help));
      const r = lv.r * (1 - d.off) * (one ? 1.1 + Math.sin(t * 7) * 0.08 : now ? 1.06 : 1);
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 7);
      ctx.fillStyle = d.lit ? '#ffd000' : one ? '#43a047' : now ? '#1e88e5' : '#78909c'; ctx.fill(); pen('#fff', 5);
      // Приклади розв'язуємо по черзі: відповіді дальших колонок поки не відволікають.
      if (lv.ask && d.col > dotI) { text('?', d.x, d.y + 2, r * 1.2, 'rgba(255,255,255,.6)'); return; }
      const pic = !/^[\dА-ЯІЇЄҐ]+$/.test(d.v);
      if (pic) { ctx.beginPath(); ctx.arc(d.x, d.y, r * 0.84, 0, 7); ctx.fillStyle = d.lit ? '#fff3b0' : '#fff'; ctx.fill(); } // картинці — біле тло
      text(d.v, d.x, d.y + 2, r * (pic || d.v.length > 1 ? 1.12 : 1.35), d.lit ? '#7a4f01' : '#fff');
    });
  }

  function countDots(d, y) {
    const total = d.minus ? d.part[0] : d.part.reduce(function (a, b) { return a + b; }), left = Number(d.v), wide = total * 24 + (d.minus ? 0 : (d.part.length - 1) * 18);
    let x = mid() - wide / 2 + 12, g = 0, k = 0;
    for (let i = 0; i < total; i++) {
      const gone = d.minus && i >= left;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, 7);
      ctx.fillStyle = gone ? '#cfd8dc' : ['#e53935', '#1e88e5', '#43a047'][g]; ctx.fill();
      if (gone) { poly([[x - 9, y + 9], [x + 9, y - 9]]); pen('#37474f', 3.5); }
      x += 24;
      if (!d.minus && ++k === d.part[g]) { k = 0; g++; x += 18; }
    }
  }

  // Картка вгорі: слово з картинкою, ряд чисел або приклад.
  function askDraw() {
    const all = dotI === lv.dots.length, y = 112 + (all ? Math.sin(t * 5) * 5 : 0), n = lv.dots.length, lead = lv.lead.length;
    const plate = function (w) { ctx.fillStyle = '#fffdf2'; art.rr(mid() - w / 2, y - 52, w, 104, 28); ctx.fill(); pen(all ? '#43a047' : '#ffb703', 6); };
    if (lv.ask) {
      const d = lv.dots[Math.min(dotI, n - 1)], sum = lv.kind === 'sums', open = d.q.indexOf('?') >= 0;
      const str = !sum && all ? d.q.replace('?', d.v) : all ? (open ? d.q.replace('?', d.v) : d.q + ' = ' + d.v) : open || !sum ? d.q : d.q + ' = ?';
      // Крапки під прикладом можна порахувати: на перших рівнях одразу, далі — після помилки чи роздумів.
      const dots = d.part && !all && (lv.lap < 2 || idle > 7 || d.star.miss);
      plate(sum ? str.length * 27 + 90 : lv.kind === 'read' ? str.length * 52 + 80 : 280);
      text(str, mid(), y + (dots ? -12 : 4), dots ? 50 : lv.kind === 'read' ? 66 : 56, all ? '#2e7d32' : '#1d3557');
      if (dots) countDots(d, y + 32);
      return;
    }
    const step = lv.word ? 62 : 76, side = lv.word ? 86 : 0, x0 = mid() - ((lead + n) * step + side) / 2;
    plate((lead + n) * step + side + 32);
    if (lv.word) text(lv.word[1], x0 + 40, y + 4, 66, '#000');
    lv.lead.forEach(function (v, i) { text(v, x0 + side + step * (i + 0.5), y + 4, lv.word ? 56 : 46, '#1d3557'); });
    lv.dots.forEach(function (d, i) {
      const x = x0 + side + step * (lead + i + 0.5), seen = d.lit || d.open === false;
      if (!seen) { ctx.fillStyle = i === dotI ? '#ffe9b0' : '#eceff1'; art.rr(x - step * 0.42, y - 36, step * 0.84, 72, 12); ctx.fill(); }
      text(seen ? d.v : i === dotI ? '?' : '', x, y + 4, lv.word ? 56 : 46, d.lit ? '#e63946' : seen ? '#1d3557' : '#ff9mid()');
    });
  }

  const kit = {
    ctx: ctx, art: art, text: text, pen: pen, poly: poly,
    car: function (x, y, s) {
      const c = lv.car, fit = FIT[c.id];
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.translate(0, -fit[1]);
      art.cars[c.id](-fit[0], 0, 1 + Math.sin(t * 9) * 0.01, 0);
      ctx.restore();
    }
  };
  function missionDraw() {
    kit.t = t; kit.theme = theme; kit.view = view;
    missions.draw(mission, kit);
    if (state === 'mission') {
      const title = mission.icon + ' ' + mission.title;
      text(title, mid(), 58, Math.min(44, view.w * 1.5 / title.length), '#fff', '#1d6fb8');
      const h = mission.finger ? null : mission.hint();
      if (h && mission.idle > ((!mission.count && mission.first) || mission.wait || (mission.order || mission.id === 'van' || mission.id === 'tractor' ? 9 : mission.id === 'police' ? 7 : lv.n < 9 ? 2.5 : 5)) * (lv.soft ? 0.5 : 1)) {
        const k = Math.min(1, (t % 1.9) / 1.4);
        hand(h[0][0] + (h[1][0] - h[0][0]) * k + (mission.type === 'rub' ? Math.sin(t * 6) * 26 : 0), h[0][1] + (h[1][1] - h[0][1]) * k);
      }
    } else text('🏆', 500, 66, 90, '#000');
  }

  function hint() {
    if (state !== 'draw' || raw) return;
    const some = world.strokes.length > 0, left = openGaps();
    if (some && fails < 2 && !left.length) return;
    if (lv.dots.length) {
      if (dotI >= lv.dots.length || idle < (lv.dots[dotI].open ? (lv.soft ? 5 : 11) : 2)) return;
      const from = dotI ? lv.dots[dotI - 1] : { x: lv.platforms[0].x1 - 10, y: lv.platforms[0].y }, to = lv.dots[dotI], k = (t * 0.8) % 1;
      hand(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k);
      return;
    }
    if (!lv.soft && fails < 2 && zaps < 3 && idle < (some ? 4 : lv.n === 0 ? 2.5 : 9)) return; // спершу хай придумає сам
    const show = some && left.length ? left : lv.paths; // ще не з'єднані прірви
    show.forEach(function (p) { ctx.globalAlpha = 0.75; poly(p); pen('#ffffff', 9, [16, 14]); ctx.globalAlpha = 1; });
    if (some && !left.length) return;
    const path = show[Math.floor(t / 2.2) % show.length], k = Math.min(1, (t % 2.2) / 1.7), m = path[Math.floor(k * (path.length - 1))];
    hand(m[0], m[1]);
  }

  function draw() {
    ctx.setTransform(view.k, 0, 0, view.k, view.ox * view.k, view.oy * view.k);
    if (!lv) return;
    backdrop();
    if (state === 'mission' || state === 'party') { missionDraw(); sparks(); return; }
    const under = state === 'splash' || (state === 'drive' && world.y() > Math.min.apply(null, lv.platforms.map(function (f) { return f.y; })) + 60);
    below.water(-view.ox, view.h - view.oy, view.w);
    if (under && stateT < 0.4) vehicle();
    if (trace) gateDraw();
    ground();
    below.soil(-view.ox, view.h - view.oy, view.w, lv, theme === THEMES.night);
    finish();
    world.strokes.forEach(function (s) { road(s, line()); });
    if (flashLine > 0 && state === 'draw' && !world.strokes.length && !raw) lv.paths.forEach(function (p) { ctx.globalAlpha = Math.min(0.9, flashLine); road(p.slice(0, Math.ceil(p.length * 0.45)), line()); ctx.globalAlpha = 1; }); // зразок нового олівця
    if (raw && raw.length > 1 && (state === 'draw' || state === 'drive')) {
      if (lv.dots.length) { poly(raw); pen('rgba(255,255,255,.7)', 8); } else road(core.smooth(raw, 1), line());
    }
    if (lv.clouds.length) cloudsDraw();
    if (lv.dots.length) dotsDraw();
    lv.stars.forEach(function (s, i) {
      if (s.got || s.hid || (s.ch && state === 'enter')) return; // на старті там значок місії
      const y = s.y + Math.sin(t * 3 + i) * 4;
      if (s.ch) { // зірка з літерою більша, щоб літеру було видно й на телефоні
        art.star(s.x, y - 14, 46); ctx.fillStyle = '#ffd000'; ctx.fill(); pen('#e08a00', 5);
        text(s.ch, s.x, y - 10, 40, '#c1121f', '#fff');
        return;
      }
      art.star(s.x, y, 21); ctx.fillStyle = '#ffd000'; ctx.fill(); pen('#e08a00', 4);
    });
    if (!(under && stateT < 0.4)) vehicle();
    hint();
    if (state === 'pick') pickDraw();
    if (state === 'trace') letterDraw();
    sparks();
    overlay();
  }
  function sparks() {
    bits.forEach(function (b) {
      ctx.globalAlpha = Math.min(1, b.life * 2); ctx.fillStyle = b.c;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  function overlay() {
    if (lv.dots.length && (state === 'draw' || state === 'drive' || state === 'splash')) askDraw();
    if (state === 'win') {
      const got = lv.stars.filter(function (s) { return s.got; }).length;
      for (let i = 0; i < got; i++) {
        const lit = i < countI, x = mid() + (i - (got - 1) / 2) * 92;
        art.star(x, 130, lit ? 40 : 28); ctx.fillStyle = lit ? '#ffd000' : 'rgba(255,255,255,.6)'; ctx.fill(); pen(lit ? '#e08a00' : '#fff', 5);
        if (lit) text(String(i + 1), x, 133, 32, '#7a4f01');
      }
      if (!got) text('🏆', mid(), 130, 84, '#000');
    } else if (state === 'enter') {
      text('Рівень ' + (lv.n + 1), mid(), 150, 62, '#fff', '#1d6fb8');
      text(lv.car.label, mid(), 212, 34, '#fff', '#1d6fb8');
      text(mission.icon, mid(), 278, 60, '#000');
    }
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); // першим: один збій кадру не зупиняє гру
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (Math.round(view.w * view.s) !== window.innerWidth || Math.round(view.h * view.s) !== window.innerHeight) resize(); // iPhone після повороту повідомляє розмір із запізненням
    update(dt);
    draw();
  }

  // --- кнопки ---
  const ICON = ['🔊', '🔉', '🔇']; // усе, без музики, тиша
  let sound = Math.max(0, ICON.indexOf(read(SOUND)));
  function applySound() {
    audio.setMusic(sound === 0);
    audio.setMuted(sound === 2);
    $('sound').textContent = ICON[sound];
  }
  $('sound').addEventListener('click', function () { sound = (sound + 1) % 3; write(SOUND, ICON[sound]); applySound(); });
  $('play').addEventListener('click', function () {
    audio.init();
    applySound();
    $('menu').hidden = true;
    audio.speak('Я готовий! Поїхали!');
    document.body.classList.add('playing');
    openLevel(true);
  });
  let pencil = Math.max(0, PENCILS.indexOf(read(PENCIL)));
  const line = function () { return PENCILS[pencil] || theme.line; };
  $('pencil').addEventListener('click', function () {
    pencil = (pencil + 1) % PENCILS.length;
    if (line() === theme.line && pencil) pencil = (pencil + 1) % PENCILS.length; // щоб дотик завжди щось міняв
    write(PENCIL, PENCILS[pencil]);
    audio.sfx('pop');
    idle = 0;
    const p = lv.platforms[0];
    spark(p.x1, p.y - 30, 14, PARTY);
    flashLine = 2.2;
  });
  $('go').addEventListener('click', go);
  $('next').addEventListener('click', function () { audio.sfx('click'); openLevel(); });
  $('wipe').addEventListener('click', function () { world.clear(); audio.sfx('turbo'); buttons(); idle = 0; });
  if (progress.level) $('level').textContent = 'Рівень ' + (progress.level + 1);

  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  // iPhone зараховує дотик лише тоді, коли палець відпустили: самого pointerdown замало, щоб повернути звук після дзвінка.
  ['pointerdown', 'pointerup', 'touchend'].forEach(function (n) { window.addEventListener(n, function () { audio.wake(); }, true); });
  window.addEventListener('blur', function () { finger = null; raw = null; });
  ['touchstart', 'touchmove'].forEach(function (n) {
    canvas.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); // жодного гортання й масштабу
  });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    if (e.target && e.target.tagName === 'BUTTON') return;
    if (state === 'draw' && world.strokes.length) go(); else if (state === 'party' && !$('next').hidden) openLevel();
  });
  if (root.stats) root.stats.onClose = function () { if (updateReady && state === 'menu') location.reload(); };
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', function () { audio.setHidden(document.hidden); });

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had || updateReady) return;
      updateReady = true;
      if (state === 'menu' && !(root.stats && root.stats.isOpen())) location.reload(); // посеред гри чекаємо кінця рівня
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
  }

  resize();
  requestAnimationFrame(frame);
  root.main = { peek: function () { return { state: state, lv: lv, world: world, trace: trace, view: view, dotI: dotI, card: [card(), cardY()], fails: fails, zaps: zaps, mission: mission, optX: optX, progress: progress }; }, update: update };
})(window.RG = window.RG || {});
