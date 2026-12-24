// Google Play 用のスクリーンショットを、実際のゲーム画面から20言語で撮る
//   使い方: リポジトリで python3 -m http.server 8123 を動かしてから
//           node scripts/store/shots.cjs <出力先> ja,en,... [撮る場面の番号,...]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , OUT, LANGS, ONLY] = process.argv, root = path.join(__dirname, '../..');
// st: ステージ  at: 撮る位置（run から求める）  v: 速さ(m/s)  fold: たたみ始める位置
const near = (r, type, n = 0) => r.order.filter((o) => o.type === type)[n].start;
const SCENES = [
  { st: 8, at: 'near(run,"wall",5)+3', v: 29, score: 1240, combo: 3 },                               // 雪の壁に突っこむ
  { st: 4, at: 'near(run,"station",1)-24', v: 17, score: 860, combo: 2, fold: 'near(run,"station",1)-60' },    // 駅
  { st: 9, at: 'near(run,"curve",0)+34', v: 32, score: 640, combo: 2 },                                       // オーロラの湖
  { st: 7, at: 'near(run,"switch",1)+19', v: 30, score: 720, combo: 3, fold: 'near(run,"switch",1)-5.6' },       // ポイントの寸前でたたむ
  { st: 3, at: 'near(run,"bridge",1)-20', v: 30, score: 980, combo: 3 },      // 海辺の鉄橋
  { st: 5, at: 'near(run,"curve",1)-12', v: 24, score: 1130, combo: 4 },                                      // 峠のカーブ
  { st: 6, at: 'near(run,"crossing",1)-22', v: 30, score: 540, combo: 2 },                                    // 吹雪の踏切
  { st: 1, at: 'run.goal-60', v: 34, score: 1980, combo: 4, end: 1.1 },                                       // 開通と始発
];
const HOOK = `
const near = ${near};
window.__scene = (c) => {
  stage = c.st; begin(); $('pop').classList.remove('go'); const E = (x) => eval(x), at = E(c.at), s = Math.max(5, at - c.v * 1.1);
  Object.assign(run, { s, far: s, v: c.v, chase: s - 230, score: c.score, combo: c.combo });
  run.broken = run.walls.filter((w) => w.end < s).length; run.passed = run.marks.filter((w) => w.end < s).length;
  run.stationAt = run.stations.filter((w) => w.end < s).length; run.curveAt = run.curves.filter((w) => w.end < s).length; run.order.forEach((o) => { o.done = o.end < s; });
  for (const w of run.walls) if (w.end < s) w.broken = true;
  const fold = c.fold ? E(c.fold) : 1e9; keys.go = true;
  window.__done = false; let left = 0;
  const watch = () => { if (run.s >= fold - .01 && !keys.fold) { keys.fold = true; }
    if (c.end ? cineT > c.end : run.s >= at) { window.__done = true; stepping = false; document.getAnimations().forEach((a) => a.pause()); return; } setTimeout(watch, 4); };
  watch(); return [Math.round(s), Math.round(at), Math.round(run.goal)];
};
window.__go = () => { stepping = true; keys.fold = keys.go = false; };
`;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const lang of LANGS.split(',')) {
    const dir = path.join(OUT, lang); fs.mkdirSync(dir, { recursive: true });
    const c = await b.newContext({ viewport: { width: 390, height: 629 }, deviceScaleFactor: 1000 / 390, hasTouch: true, isMobile: true });
    const p = await c.newPage(); p.on('pageerror', (e) => { console.log(lang, 'ERR', e.stack.slice(0, 500)); process.exitCode = 1; });
    await p.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(root + '/js/config.js', 'utf8').replace(/gameOver: \{[^}]*\}/, 'gameOver: { wall: false, caught: false, snowman: false }') }));
    // 撮る瞬間に時間を止められるようにする
    await p.route('**/main.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'let stepping = true;\n' + fs.readFileSync(root + '/js/main.js', 'utf8').replace('if (document.hidden) return;\n', 'if (document.hidden || !stepping) return;\n') + HOOK }));
    await p.goto(`http://localhost:8123/?q=high&stage=10&lang=${lang}`); await p.waitForSelector('#start:not([disabled])', { timeout: 40000 });
    for (let i = 0; i < SCENES.length; i++) {
      if (ONLY && !ONLY.split(',').includes(String(i + 1))) continue;
      const at = await p.evaluate((s) => { return window.__scene(s); }, SCENES[i]);
      await p.waitForFunction(() => window.__done, null, { timeout: 60000 });
      await p.screenshot({ path: path.join(dir, `${i + 1}.png`) }); console.log(lang, i + 1, at.join(' '));
      await p.evaluate(() => window.__go()); 
    }
    await c.close();
  }
  await b.close();
})();
