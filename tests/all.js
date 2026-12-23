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
for (let n = 0; n < 90; n++) {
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
check('тремтлива рука: не менш як 97% доїжджає', bad.wobbly.length <= 90 * 6 * 0.03);
check('низька пряма теж міст', bad.low.length <= 2);
check('намальовано справа наліво', !bad.back.length);
check('без дороги машинка падає у воду', empty === 90);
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
for (let n = 1; n < 90; n += 5) {
  const lv = core.makeLevel(n, 0), d = lv.dots;
  check('камінці ' + n, d.length >= 3 && d.every((q, i) => q.num === d[0].num + i && q.num >= 1 && q.num <= 10));
  check('камінці ' + n + ' не зливаються', d.every((q, i) => !i || q.x - d[i - 1].x > lv.dotR));
}
check('види рівнів чергуються', [0, 1, 2, 3, 4].map((n) => core.makeLevel(n, 0).kind).join() === 'gap,dots,letter,hill,island');
check('збереження: зіпсоване', core.load('{oops').level === 0 && core.load(null).level === 0 && core.load('{"level":-3,"letter":"x"}').level === 0);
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
done();
