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
  else if (lv.stars.some((s) => !s.got && !s.hid)) bad.stars.push(n);
  for (let k = 0; k < 6; k++) {
    lv = mk(); // рука тремтить, кінці не дістають краю або залазять на землю
    r = run(lv, lv.paths.map((p) => { const dy = (rnd() - 0.5) * 60; const cut = Math.floor(rnd() * 3); return p.slice(cut, p.length - cut).map((q) => [q[0] + (rnd() - 0.5) * 14, q[1] + dy + (rnd() - 0.5) * 22]); }));
    if (r.e !== 'win') bad.wobbly.push(n + ':' + r.e + (r.w ? '@' + Math.round(r.w.x()) : ''));
  }
  lv = mk(); lv.clouds = []; // одна пряма низько, нижче за береги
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
const cols = (lv) => lv.dots.map((d, i) => [d].concat(lv.decoys.filter((q) => q.col === i)));
for (let n = 0; n < 200; n++) {
  const lv = core.makeLevel(n, n);
  lv.paths.forEach((p) => check('хмара не на підказаній дорозі ' + n, !core.zapped(lv, core.fixStroke(p, lv.platforms))));
  if (lv.kind === 'storm') { // пряма дорога хоч через одну хмару не проходить
    const a = lv.platforms[0], b = lv.platforms[1], line = core.resample([[a.x1, a.y], [b.x0, b.y]], 8);
    if (n === 0) check('перша хмара стоїть на прямій', !!core.zapped(lv, line));
    check('хмари ' + n, lv.clouds.length >= 1 && lv.clouds.every((c) => c.x - c.r > a.x1 + 20 && c.x + c.r < b.x0 - 20));
  }
  if (!lv.dots.length) continue;
  const nums = lv.lead.concat(lv.dots.map((d) => d.v)).map(Number);
  check('не більш як чотири колонки ' + n, lv.dots.length <= 4 && core.makeLevel(n, n, true).decoys.length <= 4);
  check('бульбашки в межах екрана ' + n, lv.dots.concat(lv.decoys).every((d) => d.y - lv.r > 172 && d.y + lv.r < core.WATER && d.x > 230 && d.x < 770));
  check('у колонці всі різні ' + n, cols(lv).every((c) => new Set(c.map((d) => d.v)).size === c.length && c.every((p, i) => c.every((q, j) => i === j || Math.abs(p.y - q.y) > lv.r * 2))));
  check('зірка за кожну відповідь ' + n, lv.stars.length === lv.dots.filter((d) => d.open).length && lv.stars.length > 1);
  lv.dots.forEach((d, i) => { check('влучання ' + n, core.touchDot(lv, i, d.x, d.y).good === d); cols(lv)[i].slice(1).forEach((q) => check('хибна ' + n, core.touchDot(lv, i, q.x, q.y).bad === q)); });
  if (lv.kind === 'steps') check('ряд чисел ' + n, nums.every((v, i) => v >= 1 && v <= ((lv.lap >> 1) % 6 === 5 ? 25 : 10) && (!i || v - nums[i - 1] === core.STEPS[(lv.lap >> 1) % 6])) && !lv.dots[0].open && lv.dots[1].open);
  if (lv.kind === 'spell') check('слово ' + n, lv.lead.concat(lv.dots.map((d) => d.v)).join('') === lv.word[0] && (lv.word[0].length < 5 || lv.word[0] === 'РОМЧИК'));
  if (lv.kind === 'pairs') lv.dots.forEach((d) => d.say.forEach((k) => check('запис: ' + k, voice[k])));
  if (lv.kind === 'read') lv.dots.forEach((d) => check('картинка до слова ' + d.q, core.WORDS.find((w) => w[0] === d.q)[1] === d.v));
  if (lv.kind === 'sums') lv.dots.forEach((d) => {
    const parts = d.q.replace('?', d.v).replace('−', '-').split('=');
    const value = (x) => x.split('+').reduce((sum, y) => sum + y.split('-').reduce((m, z, i) => i ? m - Number(z) : Number(z), 0), 0);
    check('приклад ' + d.q, value(parts[0]) === (parts[1] ? value(parts[1]) : Number(d.v)) && d.q.match(/\d+/g).concat(d.v).every((x) => +x > 0 && +x <= 10) && (lv.lap > 2 || d.part.length === 2));
    (d.say || []).forEach((p) => check('запис: ' + p, voice[p]));
  });
}
check('види рівнів чергуються', core.KINDS.every((k, n) => core.makeLevel(n, 0).kind === k));
check('перші слова: тато, мама, баба, Ромчик', [1, 7, 12, 18].map((l) => core.makeLevel(l, 0).word[0]).join() === 'ТАТО,МАМА,БАБА,РОМЧИК');
for (let i = 0; i < 50; i++) {
  const k = core.makeLevel(2, i).pick, l = core.letterAt(i);
  if (k) check('бракує літери ' + l, k.word[0][k.at] === l && k.opts.length === 3 && k.opts.filter((c) => k.word[0].includes(c)).join() === l);
}
check('перші 16 літер — найуживаніші', [...Array(16).keys()].map(core.letterAt).sort().join('') === [...'ОАНИІВРТЕСКЛУДМП'].sort().join(''));
check('за коло трапляються всі 33 літери', new Set([...Array(50).keys()].map(core.letterAt)).size === 33);
check('зірка з літерою: у грозу й на островах', [0, 4].every((n) => core.makeLevel(n, 2).stars.filter((s) => s.ch === 'М').length === 1));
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
require('../js/jobs.js');
const solve = (m) => {
  let guard = 0;
  while (!m.done && guard++ < 60) {
    const it = m.items.find((q) => !q.done && !q.wrong && m.turn(q)), h = m.hint();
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
  for (const r of [0, 1]) { // замок і потяг: кожну деталь — у «чуже» однакове місце
    const m = on('truck', r);
    let ok = true, guard = 0;
    while (!m.done && guard++ < 9) {
      const it = m.items.find((q) => !q.done), twin = m.homes.filter((h) => !h.full && String(m.plan[h.key].slice(3)) === String(it.shape.slice(3))).pop();
      m.move(it.x, it.y, 0, true); m.move(twin.x, twin.y, 0); const e = m.up(0);
      ok = ok && e.type === 'one' && it.x === twin.x && it.y === twin.y;
    }
    check('однакові деталі взаємозамінні ' + r, ok && m.done && m.homes.every((h) => h.full));
  }
  const value = (x) => (x.includes('+') ? x.split('+').reduce((a, b) => a + +b, 0) : x.split('−').reduce((a, b) => a - b));
  for (let r = 0; r < 12; r++) {
    const bus = on('bus', r), tr = on('tractor', r), van = on('van', r);
    check('автобус: приклад дорівнює місцям ' + r, value(bus.sum) === bus.total && bus.total < bus.items.length);
    const bad = tr.items.filter((q) => q.wrong);
    check('трактор: зайве не збирається ' + r, bad.length && [0, 60].every((pad) => tr.move(bad[0].x, bad[0].y, pad, true).type === 'back') && tr.count === 0 && tr.items.filter((q) => !q.wrong).length === tr.total);
    if (tr.goal) check('трактор: приклади ' + r, tr.items.every((q) => (value(q.sum) === tr.goal) === !q.wrong && q.sum.split('+').every((x) => +x > 0 && +x < 10)));
    check('бус: посилка підходить одному будинку ' + r, new Set(van.homes.map((h) => h.sign)).size === 4 && van.items.every((i) => {
      const h = van.homes.find((q) => q.key === i.key).sign;
      return h === i.say && (/\d/.test(h) ? value(i.sign) === +h : i.sign.toUpperCase() === h);
    }));
    for (const id of ['firetruck', 'scooter']) {
      const m = on(id, r), nums = m.items.map((q) => q.num), last = m.items.find((q) => q.num === Math.max(...nums));
      check(id + ': різні числа до 10 ' + r, new Set(nums).size === nums.length && nums.every((v) => v > 0 && v <= 10));
      m.move(last.x, last.y, 0, true); for (let i = 0; i < 120; i++) m.update(1 / 60, 0);
      check(id + ': хибне хитається, найменше блимає ' + r, m.waits === 1 && m.items.find((q) => q.num === Math.min(...nums)));
      check(id + ': найбільше число чекає ' + r, !last.done && last.left === last.need);
    }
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
// --- другі роботи ---
{
  const jobs = [...new Set(Object.values(missions.SECOND))];
  const play = (m, miss) => { // робимо те, що показує рука; miss — щоразу спершу помиляємось
    let t = 0;
    while (!m.done && t < 200) {
      const h = m.hint();
      if (!h) { m.update(0.05, 0); t += 0.05; continue; }
      if (miss && (m.type === 'cards' || m.type === 'bells' || m.type === 'boxes') && t % 1 < 0.5) {
        const bad = (m.answers && m.items.every((q) => q.done) ? m.answers : m.items).find((q) => !q.done && !q.off && !q.open && (q.x !== h[0][0] || q.y !== h[0][1]));
        if (bad) { m.move(bad.x, bad.y, 0, true); m.up(0); m.update(0.55, 0); t += 0.55; continue; }
      }
      m.move(h[0][0], h[0][1], 0, true); if (!m.done) m.move(h[1][0], h[1][1], 0); m.up(0); m.update(0.1, 0); t += 0.1;
    }
    return m.done;
  };
  for (const id of jobs) {
    let fine = true, alone = true, miss = true, inside = true, apart = 1e9;
    for (let n = 0; n < 60; n++) {
      const m = missions.create(id, n);
      inside = inside && m.items.concat(m.homes).every((q) => q.x >= 60 && q.x <= 960 && q.y >= 90 && q.y <= 520);
      if (id !== 'paint') m.items.forEach((a, i) => m.items.forEach((b, j) => { if (j > i) apart = Math.min(apart, Math.hypot(a.x - b.x, a.y - b.y)); }));
      fine = play(m) && fine;
      miss = play(missions.create(id, n), true) && miss;
      const a = missions.create(id, n);
      for (let t = 0; t < 700 && !a.done; t += 0.05) a.update(0.05, 0);
      alone = alone && a.done;
    }
    check(id + ': у межах екрана й не зливається (' + Math.round(apart) + ')', inside && apart >= 90);
    check(id + ': проходиться', fine);
    check(id + ': з помилками теж проходиться', miss);
    check(id + ': без дотиків завершується', alone);
  }
  for (let n = 0; n < 60; n++) {
    const b = missions.create('boxes', n);
    check('коробки: правильна відповідь є одна ' + n, b.sum <= 10 && b.sum === b.items.reduce((s, q) => s + q.count, 0) && b.answers.filter((q) => q.v === b.sum).length === 1 && b.answers.every((q) => q.v > 0 && q.v <= 10));
  }
  const seen = new Set();
  for (let n = 0; n < 60; n++) seen.add(missions.forLevel(core.CARS[n % 9].id, n).id);
  check('трапляються всі роботи', seen.size === 9 + jobs.length);
  check('предмети названо вголос', missions.THINGS.every((q) => voice[q.word[0] + q.word.slice(1).toLowerCase() + '!']));
}
{ // складність: важко — легше, легко — назад; на вигляді рівня це не позначається
  const p = core.load('{"level":40}');
  check('важко — на коло легше, не більш як на три', [5, 9, 3, 4].map((m) => core.adapt(p, m)).join() === '1,2,3,3');
  check('два легкі рівні — повертаємось', [0, 1, 0, 2, 0, 0].map((m) => core.adapt(p, m)).join() === '3,2,2,2,2,1');
  check('на першому колі теж легшає, один раз', [9, 9].map(((q) => (m) => core.adapt(q, m))(core.load('{"level":5}'))).join() === '1,1');
  for (let n = 0; n < 11; n++) {
    const a = core.makeLevel(n, 1, true, 0), b = core.makeLevel(n, 1, true, 1), w = core.createWorld(b);
    check('перше коло, легше ' + n + ' ' + b.kind, b.soft && !a.soft && b.clouds.length <= a.clouds.length && b.dots.length <= 2 && (b.kind === a.kind) && b.clouds.length < 2);
    b.paths.forEach((p) => w.addStroke(p)); w.go();
    let ev = null;
    for (let i = 0; i < 60 * 30 && !ev; i++) { const e = w.update(1 / 60); if (e === 'win' || e === 'fall' || e === 'stuck') ev = e; }
    check('перше коло, легше: проїжджається ' + n + ' ' + ev, ev === 'win' && b.stars.length >= (b.dots.length ? 1 : 3) && !core.zapped(b, [].concat(...b.paths), 0));
  }
  check('легшання зберігається', core.load(JSON.stringify(p)).ease === 1);
  for (let n = 11; n < 60; n++) {
    const a = core.makeLevel(n, 3, false, 0), b = core.makeLevel(n, 3, false, 2);
    check('легше: той самий вид і машина ' + n, a.kind === b.kind && a.theme === b.theme && a.car === b.car && b.decoys.length <= a.decoys.length + 1 && String(a.word) === String(b.word));
  }
  const early = [];
  for (let n = 0, abc = 0; n < 22; n++) { const l = core.makeLevel(n, abc); if (l.letter) { abc++; early.push(l.pick.word[0]); } if (l.word) early.push(l.word[0]); }
  check('перші два кола — лише чотири перші слова: ' + early, early.length === 8 && early.every((w) => ['МАМА', 'ТАТО', 'БАБА', 'РОМЧИК'].includes(w)));
}
{
  const twin = (word, c) => (c === 'И' && word.includes('І')) || (c === 'І' && word.includes('И'));
  let twins = 0;
  for (let n = 0; n < 400; n++) {
    const l = core.makeLevel(n, n);
    if (l.word) twins += l.decoys.filter((d) => twin(l.word[0], d.v)).length;
    if (l.pick) twins += l.pick.opts.filter((c) => c !== l.letter && twin(l.pick.word[0], c)).length;
  }
  check('І та И не стоять поруч як варіанти: ' + twins, !twins);
}
check('злиття прогресу: стара вкладка не стирає', JSON.stringify(core.merge(core.load('{"level":3,"abc":9,"stars":1}'), '{"level":41,"abc":2,"stars":153}')) === '{"level":41,"abc":9,"stars":153,"ease":0,"calm":0}');
const silent = Object.values(missions.LIST).map((m) => m.title).filter((x) => !voice[x]);
check('усі місії озвучено: ' + silent.join(' | '), !silent.length);
check('усі машини озвучено', core.CARS.every((c) => voice[c.label]));
const mute = core.WORDS.filter((w) => !voice[core.wordKey(w)]).map((w) => w[0]);
if (mute.length) console.log('слова без запису:', mute.join(' '));
check('більшість слів озвучено', mute.length <= 14);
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
