// Життя під дорогою: рибки й кит у воді, кріт і кістяк динозавра в землі.
// Лише для краси й дотику: на рівень, зірки й малювання дороги нічого не впливає.
(function (root) {
  'use strict';
  const core = root.core, art = root.art, below = root.below = {};
  const DEEP = 150;                       // менше місця під водою — не малюємо, щоб не тіснити гру
  const FISH = '🐠🐟🐡🦐🐠'.match(/./gu), BIG = '🐳🐢🐙🐬'.match(/./gu);
  let ctx = null, fish = [], mole = null, big = null, seas = [], bone = 0, n = 0, t = 0;

  below.open = function (lv, context) {
    ctx = context; n = lv.n; t = 0; fish = []; seas = [];
    const p = lv.platforms, first = p[0], last = p[p.length - 1];
    for (let i = 1; i < p.length; i++) seas.push([p[i - 1].x1, p[i].x0]);
    const all = seas.reduce(function (s, a) { return s + a[1] - a[0]; }, 0);
    seas.forEach(function (a, k) {
      const many = Math.max(1, Math.min(4, Math.round((a[1] - a[0]) / Math.max(110, all / 5))));
      for (let i = 0; i < many; i++) fish.push({ pic: FISH[(n + i + k) % FISH.length], sea: a, x: a[0] + (a[1] - a[0]) * (i + 0.5) / many, lane: (i * 2 + k + n) % 4, dir: i % 2 ? 1 : -1, v: 16 + (i * 7 + n * 5) % 16, hop: 0 });
    });
    const wide = seas.reduce(function (m, a) { return a[1] - a[0] > m[1] - m[0] ? a : m; }, seas[0]);
    // Великий гість пливе не щоразу й не одразу.
    big = wide && wide[1] - wide[0] > 210 && n % 2 ? { pic: BIG[(n >> 1) % BIG.length], sea: wide, x: wide[1] + 90, wait: 5, hop: 0 } : null;
    mole = { x: first.x1 - 78, hop: 0 };
    bone = last.x0 + 50;
  };
  const laneY = function (f, B) { return core.WATER + 62 + (B - core.WATER - 150) * f.lane / 3; };
  const bigY = function (B) { return core.WATER + (B - core.WATER) * 0.55; };
  const moleY = function (B) { return core.WATER + Math.min(120, (B - core.WATER) * 0.42); };
  const up = function (hop) { return hop > 0 ? Math.sin((1 - hop) * Math.PI) * 34 : 0; };
  let floor = 0;                           // низ видимої частини, відомий після першого кадру

  below.update = function (dt) {
    t += dt;
    fish.forEach(function (f) {
      f.hop = Math.max(0, f.hop - dt * 1.6);
      f.x += f.dir * f.v * dt * (f.hop ? 3 : 1);
      if (f.x < f.sea[0] + 34) f.dir = 1;
      if (f.x > f.sea[1] - 34) f.dir = -1;
    });
    if (mole) mole.hop = Math.max(0, mole.hop - dt * 1.4);
    if (!big) return;
    big.hop = Math.max(0, big.hop - dt * 1.4);
    if (big.wait > 0) { big.wait -= dt; return; }
    big.x -= dt * 24;
    if (big.x < big.sea[0] - 90) { big.x = big.sea[1] + 90; big.wait = 9; }
  };

  function emoji(pic, x, y, size, dir, turn) {
    ctx.save(); ctx.translate(x, y); if (dir > 0) ctx.scale(-1, 1); if (turn) ctx.rotate(turn);
    ctx.font = size + 'px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
    ctx.fillText(pic, 0, 0); ctx.restore();
  }
  // Вода: малюється до берегів, тож усе зайве ховається за землею.
  below.water = function (L, B, wide) {
    floor = B;
    if (!ctx || B - core.WATER < DEEP) return;
    const W = core.WATER, g = ctx.createLinearGradient(0, W, 0, B);
    g.addColorStop(0, 'rgba(10,30,90,0)'); g.addColorStop(1, 'rgba(10,30,90,.38)');
    ctx.fillStyle = g; ctx.fillRect(L, W, wide, B - W);
    seas.forEach(function (a, k) {
      ctx.fillStyle = 'rgba(255,236,179,.5)'; ctx.beginPath(); ctx.moveTo(a[0], B);
      for (let x = a[0]; x <= a[1] + 20; x += 20) ctx.lineTo(x, B - 26 - Math.sin(x * 0.03 + k) * 8);
      ctx.lineTo(a[1] + 20, B); ctx.fill();
      ctx.strokeStyle = 'rgba(38,140,110,.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let x = a[0] + 26, i = 0; x < a[1] - 12; x += 88, i++) {
        const h = 40 + (i * 37 + n * 11) % 34, s = Math.sin(t * 1.3 + i) * 9;
        ctx.beginPath(); ctx.moveTo(x, B - 14); ctx.quadraticCurveTo(x - 12, B - 14 - h / 2, x + s, B - 14 - h);
        ctx.moveTo(x + 13, B - 14); ctx.quadraticCurveTo(x + 24, B - 14 - h / 3, x + 13 + s, B - 14 - h * 0.65); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 5; i++) {        // бульбашки
        const k2 = (t * 0.09 + i * 0.21) % 1, x = a[0] + (a[1] - a[0]) * ((i * 0.37 + 0.15) % 1) + Math.sin(t * 2 + i) * 5;
        ctx.beginPath(); ctx.arc(x, B - 30 - (B - W - 50) * k2, 3 + i % 3 * 2, 0, 7); ctx.stroke();
      }
    });
    if (big && big.wait <= 0) emoji(big.pic, big.x, bigY(B) - up(big.hop) + Math.sin(t * 1.2) * 6, 92, -1, up(big.hop) * 0.006);
    fish.forEach(function (f, i) { emoji(f.pic, f.x, laneY(f, B) - up(f.hop) + Math.sin(t * 1.7 + i * 2) * 6, 50, f.dir, up(f.hop) * 0.012); });
  };

  // Земля: шари, камінці, нірка з кротом і кістяк. Малюється поверх берегів.
  below.soil = function (L, B, wide, lv, dark) {
    if (!ctx || B - core.WATER < DEEP) return;
    lv.platforms.forEach(function (f, i) {
      const a = Math.max(L - 10, f.x0), b = Math.min(L + wide + 10, f.x1);
      if (b - a < 24) return;
      ctx.save(); ctx.beginPath(); ctx.rect(a, f.y + 60, b - a, B - f.y); ctx.clip();
      [0.3, 0.68].forEach(function (k, j) {
        ctx.fillStyle = dark ? 'rgba(255,255,255,.05)' : 'rgba(60,25,10,.13)';
        const y = core.WATER + (B - core.WATER) * k;
        ctx.beginPath(); ctx.moveTo(a, B); for (let x = a; x <= b + 20; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.025 + j * 2 + i) * 12); ctx.lineTo(b + 20, B); ctx.fill();
      });
      for (let x = Math.ceil(a / 46) * 46, y; x < b; x += 46) {   // камінці
        const s = Math.abs(x * 13 + n * 7) % 97;
        y = core.WATER + 20 + s / 97 * (B - core.WATER - 40);
        ctx.fillStyle = ['rgba(255,255,255,.28)', 'rgba(0,0,0,.16)', 'rgba(255,220,150,.35)'][s % 3];
        ctx.beginPath(); ctx.ellipse(x, y, 9 + s % 7, 6 + s % 4, s, 0, 7); ctx.fill();
      }
      if (i === 0) burrow(mole.x, moleY(B));
      if (i === lv.platforms.length - 1) dino(bone, core.WATER + (B - core.WATER) * 0.44);
      ctx.restore();
    });
  };
  function burrow(x, y) {
    ctx.fillStyle = 'rgba(35,18,10,.8)';
    ctx.beginPath(); ctx.ellipse(x, y, 54, 40, 0, 0, 7); ctx.fill();
    art.rr(x - 260, y + 6, 240, 30, 15); ctx.fill();
    // Кріт то визирає, то ховається.
    const peek = mole.hop ? 1 : Math.max(0, Math.min(1, 0.5 + Math.sin(t * 0.7 + n) * 1.6)), my = y + 40 - peek * 38 - up(mole.hop) * 0.6;
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y - (mole.hop ? 14 : 0), 54, mole.hop ? 54 : 40, 0, 0, 7); ctx.clip();
    ctx.fillStyle = '#6b5a66'; ctx.beginPath(); ctx.ellipse(x, my + 14, 31, 36, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e9c9b4'; ctx.beginPath(); ctx.ellipse(x, my + 4, 15, 11, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff7a93'; ctx.beginPath(); ctx.arc(x, my - 3, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; [-12, 12].forEach(function (d) { ctx.beginPath(); ctx.arc(x + d, my - 9, 7, 0, 7); ctx.fill(); });
    ctx.fillStyle = '#22223b'; const e = Math.sin(t * 0.9) * 2.5; [-12, 12].forEach(function (d) { ctx.beginPath(); ctx.arc(x + d + e, my - 9, 3.4, 0, 7); ctx.fill(); });
    ctx.strokeStyle = '#22223b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, my + 5, 6, 0.4, 2.7); ctx.stroke();
    ctx.fillStyle = '#e9b8a0'; [-1, 1].forEach(function (d) { ctx.beginPath(); ctx.ellipse(x + d * 27, my + 20 - (mole.hop ? 22 : 0), 9, 12, d * 0.4, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  function dino(x, y) {
    ctx.save(); ctx.translate(x, y); ctx.scale(0.82, 0.82);
    ctx.strokeStyle = ctx.fillStyle = 'rgba(255,246,222,.85)'; ctx.lineCap = 'round'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(-14, -28); ctx.quadraticCurveTo(4, -4, 34, -8); ctx.quadraticCurveTo(66, -12, 88, 18); ctx.stroke();
    ctx.lineWidth = 4.5;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(14 + i * 11, 4, 13, -1.2, 1.1); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(12, 6); ctx.lineTo(8, 26); ctx.lineTo(15, 38); ctx.moveTo(56, 2); ctx.lineTo(58, 24); ctx.lineTo(66, 38); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-22, -36, 19, 13, 0.15, 0, 7); ctx.fill();
    ctx.fillStyle = '#5b3a29'; ctx.beginPath(); ctx.arc(-19, -40, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#5b3a29'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-38, -31); ctx.lineTo(-20, -29); ctx.stroke();
    ctx.restore();
  }

  // Хто під пальцем? Повертає місце бризок і звук; коротке торкання, не лінія.
  below.tap = function (p) {
    const B = floor;
    if (!ctx || B - core.WATER < DEEP || p[1] < core.WATER) return null;
    const hit = function (o, x, y, r) { return Math.hypot(p[0] - x, p[1] - y) < r && { o: o, x: x, y: y, d: Math.hypot(p[0] - x, p[1] - y) }; };
    const list = fish.map(function (f) { return hit(f, f.x, laneY(f, B), 62); });
    if (big && big.wait <= 0) list.push(hit(big, big.x, bigY(B), 70));
    list.push(hit(mole, mole.x, moleY(B), 66));
    const best = list.filter(Boolean).sort(function (a, b) { return a.d - b.d; })[0];
    if (!best) return null;
    if (!best.o.hop) best.o.hop = 1;
    return { x: best.x, y: best.y, sound: best.o === mole ? 'squeak' : 'bubble' };
  };
})(window.RG = window.RG || {});
