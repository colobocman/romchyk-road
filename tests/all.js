const { check, done } = require('./t.js');
const core = require('../js/core.js');
const voice = require('../js/voice-data.js');
const audio = require('../js/audio.js');
const fs = require('fs'), path = require('path');

let seed = 5;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function run(lv, strokes) {
  const w = core.createWorld(lv);
  strokes.forEach((s) => w.addStroke(core.fixStroke(s, lv.platforms)));
  w.go();
  for (let t = 0; t < 40; t += 1 / 60) {
    const e = w.update(1 / 60);
    if (![w.a.x, w.a.y, w.b.x, w.b.y].every(isFinite)) return { e: 'NaN' };
    if (e && e !== 'land') return { e, t, w };
  }
  return { e: 'вічність' };
}
const bad = { ideal: [], wobbly: [], low: [], back: [], stars: [] };
let ends = {}, empty = 0;
for (let n = 0; n < 160; n++) {
  const mk = () => core.makeLevel(n, n);
  let lv = mk();
  let r = run(lv, lv.paths);
  if (r.e !== 'win') bad.ideal.push(n + ':' + r.e + (r.w ? '@' + Math.round(r.w.x()) : ''));
  else if (lv.stars.some((s) => !s.got)) bad.stars.push(n);
  for (let k = 0; k < 6; k++) {
    lv = mk(); // рука тремтить, кінці не дістають краю або залазять на землю
    r = run(lv, lv.paths.map((p) => { const dy = (rnd() - 0.5) * 60; const cut = Math.floor(rnd() * 3); return p.slice(cut, p.length - cut).map((q) => [q[0] + (rnd() - 0.5) * 14, q[1] + dy + (rnd() - 0.5) * 22]); }));
    if (r.e !== 'win') bad.wobbly.push(n + ':' + r.e + (r.w ? '@' + Math.round(r.w.x()) : ''));
  }
  lv = mk(); // одна пряма низько, нижче за береги
  r = run(lv, [[[60, 470], [940, 470]]]);
  if (r.e !== 'win') bad.low.push(n + ':' + r.e + (r.w ? '@' + Math.round(r.w.x()) : ''));
  lv = mk(); // намалював справа наліво
  r = run(lv, lv.paths.map((p) => p.slice().reverse()));
  if (r.e !== 'win') bad.back.push(n + ':' + r.e);
  lv = mk();
  if (run(lv, []).e === 'fall') empty++;
  for (let k = 0; k < 4; k++) { // каракулі
    lv = mk();
    const s = []; let x = rnd() * 1000, y = rnd() * 500;
    for (let i = 0; i < 60; i++) { x += (rnd() - 0.5) * 160; y += (rnd() - 0.5) * 160; s.push([Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(550, y))]); }
    r = run(lv, [s]); ends[r.e] = (ends[r.e] || 0) + 1;
  }
}
console.log('каракулі закінчились:', JSON.stringify(ends));
Object.keys(bad).forEach((k) => { if (bad[k].length) console.log(k, bad[k].length, bad[k].slice(0, 14).join(' ')); });
check('рівна дорога завжди доїжджає', !bad.ideal.length);
check('на ній усі зірки', !bad.stars.length);
check('тремтлива рука: не менш як 97% доїжджає', bad.wobbly.length <= 160 * 6 * 0.03);
check('низька пряма теж міст', bad.low.length <= 4);
check('намальовано справа наліво', !bad.back.length);
check('без дороги машинка падає у воду', empty === 160);
check('каракулі завжди чимось закінчуються', !ends.NaN && !ends['вічність']);

check('33 літери: порядок і форми збігаються', core.LETTER_ORDER.length === 33 && new Set(core.LETTER_ORDER).size === 33 && core.LETTER_ORDER.every((l) => core.LETTERS[l]));
core.LETTER_ORDER.forEach((l) => {
  const tr = core.createTrace(l);
  const all = tr.strokes;
  check(l + ': у межах екрана', all.every((s) => s.every((p) => p[0] > 330 && p[0] < 670 && p[1] >= 40 && p[1] <= 420)));
  const far = core.createTrace(l); for (let i = 0; i < 50; i++) far.touch(20, 20);
  check(l + ': дотик збоку нічого не зараховує', !far.done && far.pi === 0);
  all.forEach((s) => s.forEach((p) => tr.touch(p[0] + 12, p[1] - 12)));
  check(l + ': обводиться', tr.done);
});
for (let n = 2; n < 160; n += 7) {
  const lv = core.makeLevel(n, 0), d = lv.dots;
  check('камінці ' + n, d.length >= 3 && d.every((q, i) => q.num === d[0].num + i * (d[1].num - d[0].num) && q.num >= 1 && q.num <= 10));
  check('камінці ' + n + ' не зливаються', d.every((q, i) => !i || q.x - d[i - 1].x > lv.dotR));
}
check('види рівнів чергуються', [0, 1, 2, 3, 4, 5, 6].map((n) => core.makeLevel(n, 0).kind).join() === 'gap,letter,dots,hill,letter,island,word');
check('перші 16 літер — найуживаніші', [...Array(16).keys()].map(core.letterAt).sort().join('') === [...'ОАНИІВРТЕСКЛУДМП'].sort().join(''));
check('за коло трапляються всі 33 літери', new Set([...Array(50).keys()].map(core.letterAt)).size === 33);
core.WORDS.forEach((w) => check('слово ' + w[0] + ' з найуживаніших літер', [...w[0]].every((c) => core.POPULAR.includes(c) && voice[c])));
check('після 21-го рівня нові перешкоди', core.makeLevel(21, 0).kind === 'peak' && core.makeLevel(26, 0).kind === 'twin' && core.makeLevel(28, 0).kind === 'gap');
check('до 21-го їх немає', [...Array(21).keys()].every((n) => !/peak|twin/.test(core.makeLevel(n, 0).kind) && !core.makeLevel(n, 0).plain));
check('лічба назад і через один', core.makeLevel(23, 0).dots.map((d) => d.num).join() === '7,6,5,4,3,2,1' && core.makeLevel(30, 0).dots.map((d) => d.num).join() === '2,4,6,8,10');
for (let n = 41; n < 160; n += 7) {
  const lv = core.makeLevel(n, 0);
  check('зайві літери ' + n, lv.decoys.length > 0 && lv.decoys.every((d) => d.ch && !lv.word[0].includes(d.ch) && d.y > 185 && lv.dots.every((q) => Math.hypot(q.x - d.x, q.y - d.y) > 56)));
}
check('слова довшають', core.WORDS.every((w, i) => !i || w[0].length >= core.WORDS[i - 1][0].length));
for (let n = 6; n < 7 * 22; n += 7) {
  const lv = core.makeLevel(n, 0), r = run(core.makeLevel(n, 0), lv.paths);
  check('слово на рівні ' + n, lv.dots.map((d) => d.ch).join('') === lv.word[0] && r.e === 'win' && lv.dots.every((q, i) => !i || q.x - lv.dots[i - 1].x > lv.dotR));
}
check('зірка з літерою: на прірві, підйомі й острові', [0, 3, 5].every((n) => core.makeLevel(n, 2).stars.filter((s) => s.ch === 'М').length === 1));
check('збереження: зіпсоване', core.load('{oops').level === 0 && core.load(null).level === 0 && core.load('{"level":-3,"abc":"x"}').level === 0);
check('збереження: читається', core.load('{"level":7,"letter":2,"stars":9}').level === 7);

core.LETTER_ORDER.forEach((l) => audio.voiceParts('Це буква ' + l + '!').forEach((p) => check('запис: ' + p, voice[p])));
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
if (fs.existsSync(path.join(__dirname, '../js/main.js'))) {
  const main = read('js/main.js'), html = read('index.html'), sw = read('sw.js');
  const said = [...main.matchAll(/speak\('([^']+)'[,)]/g)].map((m) => m[1]).concat([...main.match(/PRAISE = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]));
  said.forEach((t) => check('запис: ' + t, voice[t]));
  [...html.matchAll(/<script src="([^"]+)"/g)].forEach((m) => check('у кеші: ' + m[1], sw.includes("'./" + m[1] + "'")));
  check('системного голосу немає', !/speechSynthesis|SpeechSynthesis/.test(main + html + read('js/audio.js')));
  check('чужих кешів не чіпає', /indexOf\('rb-'\)/.test(sw));
}

// --- місії на фініші ---
const missions = require('../js/missions.js');
const solve = (m) => {
  let guard = 0;
  while (!m.done && guard++ < 60) {
    const it = m.items.find((q) => !q.done && !q.wrong), h = m.hint();
    if (m.type === 'tap') m.move(it.x, it.y, 0, true);
    else if (m.type === 'rub') { m.move(it.x, it.y, 0, true); for (let i = 0; i < 80 && !it.done; i++) m.update(1 / 60, 0); }
    else { m.move(h[0][0], h[0][1], 0, true); m.move(h[1][0], h[1][1], 0); m.up(0); }
  }
  return m.done;
};
check('місія є в кожної машини', core.CARS.every((c) => missions.LIST[c.id]));
let far = true, solved = true, helped = true, wrong = true, close = 1e9, repeat = true;
for (let n = 0; n < 99; n++) {
  const id = core.CARS[n % 9].id;
  let m = missions.create(id, n);
  repeat = repeat && JSON.stringify(m.items) === JSON.stringify(missions.create(id, n).items);
  m.items.concat(m.homes).forEach((q) => { if (q.x < 60 || q.x > 950 || q.y < 90 || q.y > 520) far = false; });
  m.items.forEach((a, i) => m.items.forEach((b, j) => { if (j > i) close = Math.min(close, Math.hypot(a.x - b.x, a.y - b.y)); }));
  solved = solve(m) && solved;
  m = missions.create(id, n);
  let t = 0;
  while (!m.done && t < 400) { m.update(0.05, 0); t += 0.05; }
  helped = helped && m.done; // ніхто не торкається — гра показує сама
  if (m.type === 'drag') {
    m = missions.create(id, n);
    const it = m.items[0], other = m.homes.find((h) => h.key !== it.key && Math.hypot(h.x - m.homes.find((q) => q.key === it.key).x, h.y - m.homes.find((q) => q.key === it.key).y) > 100);
    if (other) {
      m.move(it.x, it.y, 0, true); m.move(other.x, other.y, 0); m.up(0);
      wrong = wrong && !it.done && m.count === 0;
      for (let i = 0; i < 120; i++) m.update(1 / 60, 0);
      wrong = wrong && Math.hypot(it.x - it.hx, it.y - it.hy) < 3;
    }
  }
}
check('місії: усе в межах екрана', far);
check('місії: речі не зливаються (' + Math.round(close) + ')', close >= 60);
check('місії: проходяться', solved);
check('місії: без дотиків завершуються самі', helped);
check('місії: не туди — річ повертається', wrong);
check('місії: той самий рівень — та сама місія', repeat);
{
  const on = (id, r) => missions.create(id, core.CARS.findIndex((c) => c.id === id) + r * 9);
  for (const r of [3, 4]) { // замок і потяг: кожну деталь — у «чуже» однакове місце
    const m = on('truck', r);
    let ok = true, guard = 0;
    while (!m.done && guard++ < 9) {
      const it = m.items.find((q) => !q.done), twin = m.homes.filter((h) => !h.full && String(m.plan[h.key].slice(3)) === String(it.shape.slice(3))).pop();
      m.move(it.x, it.y, 0, true); m.move(twin.x, twin.y, 0); const e = m.up(0);
      ok = ok && e.type === 'one' && it.x === twin.x && it.y === twin.y;
    }
    check('однакові деталі взаємозамінні ' + r, ok && m.done && m.homes.every((h) => h.full));
  }
  check('місії до 28-го рівня без зайвого й прикладів', [0, 1, 2].every((r) => !on('bus', r).sum && !on('tractor', r).sign && !on('van', r).homes[0].sign));
  for (let r = 3; r < 9; r++) {
    const bus = on('bus', r), tr = on('tractor', r), van = on('van', r), [a, b] = bus.sum.split('+').map(Number);
    check('автобус: приклад дорівнює місцям ' + r, a > 0 && b > 0 && a + b === bus.total);
    const bad = tr.items.find((q) => q.wrong);
    check('трактор: зайве не збирається ' + r, bad && [0, 60].every((pad) => tr.move(bad.x, bad.y, pad, true).type === 'back') && tr.count === 0 && !bad.done && tr.items.filter((q) => !q.wrong).length === tr.total);
    check('бус: знаки різні й збігаються ' + r, new Set(van.homes.map((h) => h.sign)).size === van.homes.length && van.items.every((i) => van.homes.find((h) => h.key === i.key).sign === i.sign));
  }
}
{ // вузький екран: запас влучання 60, але точно на чужого — не зараховуємо
  let wrongOk = 0, rightBad = 0;
  for (let n = 0; n < 500; n++) {
    const id = core.CARS[n % 9].id;
    if (id !== 'moto' && id !== 'van') continue;
    const k = missions.create(id, n).items.length;
    for (let i = 0; i < k; i++) missions.create(id, n).homes.forEach((_, j) => {
      const m = missions.create(id, n), it = m.items[i], h = m.homes[j];
      m.move(it.x, it.y, 60, true); m.move(h.x, h.y, 60); const e = m.up(60);
      if (h.key === it.key ? e.type !== 'one' : e.type === 'one') { if (h.key === it.key) rightBad++; else wrongOk++; }
    });
  }
  check('місії: чужа домівка не приймає навіть із запасом', !wrongOk && !rightBad);
}
check('злиття прогресу: стара вкладка не стирає', JSON.stringify(core.merge(core.load('{"level":3,"abc":9,"stars":1}'), '{"level":41,"abc":2,"stars":153}')) === '{"level":41,"abc":9,"stars":153}');
const silent = Object.values(missions.LIST).map((m) => m.title).filter((x) => !voice[x]);
check('усі місії озвучено: ' + silent.join(' | '), !silent.length);
check('усі машини озвучено', core.CARS.every((c) => voice[c.label]));
check('усі слова озвучено', core.WORDS.every((w) => { const x = w[0][0] + w[0].slice(1).toLowerCase(); return voice[x + '!'] || voice[x]; }));
// --- журнал для батьків ---
{
  const f = (p) => require('fs').readFileSync(require('path').join(__dirname, '..', p), 'utf8');
  const s = f('js/stats.js');
  check('журнал: нічого не шле в мережу', !/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|new Image|https?:/.test(s));
  ['romchyk-road/js/stats.js', 'romchyk-racing/js/stats.js', 'romchyk-game/stats.js', 'romchyk-farm/stats.js'].forEach((p) => {
    const q = require('path').join(__dirname, '../..', p);
    if (require('fs').existsSync(q)) check('журнал: однаковий файл у ' + p, require('fs').readFileSync(q, 'utf8') === s);
  });
}
done();
