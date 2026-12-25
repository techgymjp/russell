// 進行・入力・カメラ・画面表示
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG as C } from './config.js';
import { KMH, TAIL, createRun, step } from './physics.js';
import { createWorld } from './world.js';
import { createFx } from './fx.js';
import { sideAt, riseAt } from './bend.js';
import { isApp, shareApp, onBack, exitApp } from './native.js';
import { audio } from './audio.js';
import { ads } from './ads.js';
import { APP_VERSION } from './build-info.js';
import { LANGS, lang, t, apply, setLang } from './i18n.js';

const $ = (id) => document.getElementById(id);
// 題名と「準備中」を先に見せてから、景色を作り始める
apply(); $('start').textContent = t('loading');
await new Promise((r) => setTimeout(r, 60));
const phone = matchMedia('(pointer: coarse)').matches;
// 画質の段階。前に重かった端末は、はじめから軽い段階で始める（?q=low などで指定もできる）
const TIERS = ['high', 'mid', 'low'], memo = { get(k) { try { return localStorage.getItem('russell.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('russell.' + k, v); } catch { /* 保存できなくても遊べる */ } } };
const asked = new URLSearchParams(location.search).get('q'), fixed = !!C.quality[asked] && asked !== 'budget';
// 一時的な重さかもしれないので、3日たったら忘れて測り直す
const keepTier = (v) => memo.set('tier', v + ' ' + Date.now()), [oldTier, oldAt] = (memo.get('tier') || '').split(' ');
let tier = fixed ? asked : TIERS.includes(oldTier) && Date.now() - oldAt < 2592e5 ? oldTier : phone ? 'high' : 'pc';
const Q = { ...C.quality[tier] };
const SH = C.shake, shakeK = SH.power * (matchMedia('(prefers-reduced-motion: reduce)').matches ? SH.reducedMotion : 1);

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !phone, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = Q.shadow > 0; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const camera = new THREE.PerspectiveCamera(C.camera.fov, 1, .3, 900);
let ratio = Math.min(devicePixelRatio, Q.pixelRatio);

const scene = new THREE.Scene();
let run = createRun(C);
const world = createWorld(scene, Q, renderer, run), fx = createFx(scene, Q);
const ZENITH = [new THREE.Color('#111e3e'), new THREE.Color('#46689e')];
let dawn = 0;
const LAST = C.stages.length; let stage = 1, open = 1; // 今のステージ、これまでに開いたステージ
function reset() { run = createRun(C, stage); dawn = run.R.look.dawn || 0; world.setRun(run); fx.clear(); fx.weather(run.R.look.snow); }
const nameOfStage = (n) => `${n}. ${t('n' + n)}`;
function resize() {
  const w = $('app').clientWidth, h = $('app').clientHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  fx.U.uScale.value = h * ratio * .8;
}
addEventListener('resize', resize);

// ---- 手ごたえ ----
let trauma = 0, stop = 0, white = 0, kick = 0, kickV = 0, fovKick = 0, clackAt = 0, goalT = 0, dropT = 0, red = 0, bellT = 0, timingT = 0, cineS = 0, cineT = 0, hornT = 0, birdT = 0, lean = 0, look2 = 0, lookUp = 0, sparkT = 0, hotK = 0;
const buzz = (ms) => { if (SH.vibrate && navigator.vibrate) navigator.vibrate(ms); };
function pop(text, cls = '', sub = '') {
  const e = $('pop'); $('pop-main').textContent = text; $('pop-sub').textContent = sub;
  e.className = cls + (text.length > 11 || /[ぁ-ん一-龠가-힣]/.test(text) && text.length > 7 ? ' long' : ''); void e.offsetWidth; e.classList.add('go');
}
// たたんだ位置を帯の上に示す。metres: 踏切の何m手前で押したか（マイナスは過ぎてから）
function timing(metres, win = run.marks[Math.min(run.passed, run.marks.length - 1)].window, v = 0) {
  const edge = (sec) => 76 - (sec + .6 * C.fold.time) * v / win * 36; // 「きわどい」になる所
  $('hot').hidden = !v; $('hot').style.left = Math.max(40, edge(C.edge.close)) + '%'; $('hot').style.right = 100 - Math.max(40, edge(0)) + '%';
  const x = 76 - metres / win * 36;
  $('timing').lastElementChild.style.left = Math.min(99, Math.max(1, x)) + '%';
  $('timing').classList.add('on'); timingT = 1.8;
}
const failText = () => t({ first: 'overT', derail: 'derailT', wall: 'failWall', snowman: 'failMen', caught: run.kind === 'late' ? 'late' : 'openEarly' }[run.cause]);
const on = {
  hit(w, v) {
    const force = Math.min(1, v / 36) * Math.min(1.3, .45 + w.depth * .28);
    trauma = Math.min(1, trauma + SH.hit * force * 1.5);
    stop = SH.hitStop * (.5 + force); kickV += 26 * force * SH.lurch; fovKick = -7 * force;
    white = Math.max(white, C.spray.whiteout * force * .8); dropT = .5;
    fx.burst(run.s, v, w.depth, true); audio.hit(w.depth, v / 36); buzz(30 + w.depth * 25);
  },
  breakout(w) {
    trauma = Math.min(1, trauma + .18); fovKick = 9 * Math.min(1, .4 + w.depth * .2); white *= .5;
    fx.burst(run.s, run.v + 6, w.depth, false); audio.out(w.depth); pop(t('broke')); buzz(20);
  },
  fold(v) { audio.fold(v); },
  caught(o, kind) {
    trauma = 1.1 * SH.caught; stop = SH.hitStop * 1.4; kickV += 24 * SH.lurch; fovKick = -8; red = .5; dropT = .9;
    fx.sparks(run.s, run.v, Math.round(Q.particles * .16)); audio.clang(); buzz([60, 40, 90]);
    pop(t(kind === 'late' ? 'late' : 'openEarly'), 'bad');
    if (kind === 'late') timing(o.start - run.pressS < 60 && held().fold ? o.start - run.pressS : -99);
  },
  late(o, sec) { $('pop-sub').textContent = t('lateBy', { s: Math.max(.01, sec).toFixed(2) }); timing(-(sec - .108) * Math.max(run.v, 8)); },
  early(o, sec) { pop(t('early'), '', t('earlyBy', { s: sec.toFixed(1) })); timing(o.start - run.pressS, o.window); },
  perfect(o, kind, bonus, hot) {
    audio.chime(run.combo + (kind === 'god' ? 3 : kind === 'edge' ? 1.5 : 0)); pop(t(hot ? 'fever' : kind), hot || kind === 'god' ? 'good hot' : 'good', bonus ? `+${bonus}` : ''); timing(o.start - run.pressS, o.window, run.pressV);
    if (hot) { audio.horn(.6, 1.12); fovKick = 6; } buzz(15);
    const e = $('combo'); e.classList.remove('up'); void e.offsetWidth; e.classList.add('up');
  },
  stuck() { trauma = Math.min(1, trauma + .3); audio.play('hit', .45 * C.sound.hit, .8); },
  retry() { audio.horn(); },
  goal() { goalT = 5; cineS = run.s + 62; cineT = 0; audio.horn(); buzz(40); pop(t('clear'), 'good'); },
  snowman(st, p) {
    world.hit(p); fx.poof(p.x, world.TOP, p.s, true); audio.poff(st.hits); buzz(12);
    if (C.gameOver.snowman) { p.shake = p.shake || world.time + 1.7; return; }
    pop(`${t('snowmen')} ×${st.hits}`, 'bad', `−${st.hits * C.station.penalty}`);
  },
  station(st, quiet) {
    if (quiet) { audio.chime(run.combo); pop(t('quiet'), 'good'); }
  },
  danger() { pop(t('tooFast'), 'bad'); red = .25; audio.horn(.5, 1.25); buzz([40, 30, 40]); trauma = Math.min(1, trauma + .25); },
  curve(o, good) { if (good) { audio.chime(run.combo); pop(t('perfect'), 'good'); } },
  over(cause) {
    goalT = C.camera.endSecs[cause]; cineT = 0; trauma = Math.min(1, trauma + .35); buzz([200, 80, 200]);
    if (cause === 'first') { audio.horn(1.6, .84); audio.horn(1.2, .8); }
    else if (cause === 'derail') { trauma = 1; fx.sparks(run.s, run.v, 60); fx.burst(run.s, run.v, .5, true); audio.clang(); audio.hit(3, 1); }
    else if (cause === 'snowman') world.shakeOff(run.stations[run.stationAt]);
    pop(failText(), 'bad');
  },
};

// ---- 入力 ---- 左下=加速、右下=たたむ。2本の指で同時に押せる
let mode = 'title';
const keys = { go: false, fold: false }, finger = { go: null, fold: null }, KEYMAP = { Space: 'go', ArrowUp: 'go', ArrowRight: 'fold' };
const input = { go: false, fold: false };
const held = () => { for (const k in input) input[k] = mode === 'play' && (keys[k] || finger[k] !== null); return input; };
for (const [k, id] of [['go', 'accel'], ['fold', 'fold']]) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (finger[k] !== null) return; finger[k] = e.pointerId; try { b.setPointerCapture(e.pointerId); } catch { /* 古い端末 */ } audio.unlock(); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, (e) => { if (e.pointerId === finger[k]) finger[k] = null; });
  b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
}
document.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { const k = KEYMAP[e.code]; if (k && mode === 'play') { e.preventDefault(); keys[k] = true; } });
addEventListener('keyup', (e) => { const k = KEYMAP[e.code]; if (k) { if (mode === 'play') e.preventDefault(); keys[k] = false; } });
const letGo = () => { keys.go = keys.fold = false; finger.go = finger.fold = null; };
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { letGo(); last = 0; if (ads.showing) return; if (document.hidden) pause(); audio.sleep(document.hidden); });

// ---- 画面の切り替え ----
function show(m) {
  mode = m; letGo();
  for (const id of ['title', 'howto', 'result', 'pause', 'cont']) $(id).hidden = id !== m;
  for (const id of ['hud', 'accel', 'fold', 'mute', 'stop']) $(id).hidden = m !== 'play';
  ads.banner(['title', 'howto', 'result', 'pause'].includes(m)); // 遊んでいる間はバナーを出さない
}
// 全画面広告をはさんでから進む（ウェブ版ではすぐ進む）
let waiting = false, agains = 0;
async function afterAd(next, on = true) {
  if (waiting) return; waiting = true; audio.unlock();
  if (on) await ads.interstitial();
  waiting = false; next();
}
// ---- 一時停止 ---- 再開するときは 3・2・1 と数える
let hold = 0, holdShown = 0;
const countIn = () => { show('play'); hold = C.resume.count; holdShown = 0; last = 0; };
function pause() { if (mode === 'play' && run.state === 'run') show('pause'); }
const sideways = matchMedia('(orientation:landscape) and (max-height:500px) and (pointer:coarse)'); // 横向きの間は案内を出して止める（見た目は CSS の #turn）
sideways.addEventListener('change', (e) => { if (e.matches) pause(); });
$('stop').onclick = pause; $('resume').onclick = () => afterAd(countIn);
// ---- 広告を見て、少し手前から続ける ---- 安全な所を通るたびに、そのときの様子を控えておく
let saves = [], conts = 0, offerT = 0;
function remember() {
  if (!isApp || run.state !== 'run' || run.inWall || run.fold > 0 || run.inStation || run.tilt > 0 || run.s - (saves.at(-1)?.s || 0) < 40) return;
  saves.push(structuredClone(run));
}
const canContinue = () => run.state === 'over' && conts < C.ads.continues && ads.rewardReady;
function offer() { offerT = C.ads.offer; $('c-ad').textContent = t('contAd', { n: C.ads.continues - conts }); show('cont'); }
$('c-end').onclick = finish;
$('c-ad').onclick = async () => {
  if (waiting) return; waiting = true; offerT = Infinity;
  const ok = await ads.rewarded(); waiting = false;
  if (!ok) { finish(); return; }
  while (saves.length && saves.at(-1).s > run.s - C.resume.back) saves.pop();
  const back = saves.at(-1); conts++;
  run = back ? structuredClone(back) : createRun(C, stage);
  run.wasHeld = false; run.chase = Math.min(run.chase, run.s - TAIL - C.resume.gap); run.gap = run.s - TAIL - run.chase;
  world.setRun(run); calm(); countIn();
};
// 前の場面の揺れや表示を消す
function calm() {
  fx.clear(); trauma = stop = white = kick = kickV = fovKick = goalT = dropT = red = bellT = timingT = cineT = hornT = lean = look2 = lookUp = 0; clackAt = run.s;
  $('pop').classList.remove('go'); $('timing').classList.remove('on'); $('hud').classList.remove('cine', 'fever');
}
function begin() {
  document.activeElement?.blur();
  audio.unlock(); reset(); calm(); birdT = hold = conts = 0; saves = [];
  show('play'); audio.horn(); pop(nameOfStage(stage), '', t('mission'));
}
const MAN = '<svg viewBox="0 0 22 28"><circle cx="11" cy="19.500" r="8" fill="#fff"/><circle cx="11" cy="8.500" r="6" fill="#fff"/><path d="M5.500 6a5.500 5 0 0 1 11 0z" fill="#c5281f"/><circle cx="9" cy="8.500" r="1" fill="#14161a"/><circle cx="13" cy="8.500" r="1" fill="#14161a"/><path d="m11 10 4 1-4 1z" fill="#e2721f"/></svg>';
function finish() {
  const tons = (x) => `${Math.round(x).toLocaleString('en')} ${t('t')}`;
  const key = '.s' + stage, ok = run.state === 'goal', score = Math.round(run.score), R = run.R.rank, best = +memo.get('best' + key) || 0;
  $('r-title').textContent = ok ? t(stage === LAST ? 'allClear' : 'clear') : failText();
  $('r-score').textContent = score.toLocaleString('en');
  $('r-rank').textContent = !ok ? '–' : score >= R.S ? 'S' : score >= R.A ? 'A' : score >= R.B ? 'B' : 'C';
  const rank = $('r-rank').textContent, had = memo.get('rank' + key); if (ok && (!had || 'SABC'.indexOf(rank) < 'SABC'.indexOf(had))) memo.set('rank' + key, rank); // いちばん良かった評価
  const fresh = score > best; if (fresh) memo.set('best' + key, score);
  // あと少し、が分かるように、ゴールまでの残りとこれまでの最高到達地点を出す
  const goal = Math.round(run.goal), at = ok ? goal : Math.min(goal - 1, Math.round(run.s)), far = Math.min(goal, Math.max(+memo.get('far' + key) || 0, at)); memo.set('far' + key, far);
  $('r-to').hidden = ok; $('r-to').textContent = t('toGoal', { m: goal - at }); $('r-bar').hidden = ok;
  $('r-bar').firstElementChild.style.width = at / goal * 100 + '%'; $('r-bar').lastElementChild.style.insetInlineStart = far / goal * 100 + '%';
  $('r-best').className = fresh ? 'new' : ''; $('r-best').textContent = fresh ? t('newBest') : best ? `${t('best')} ${best.toLocaleString('en')}` : '';
  const c = Math.round(C.firstTrain.clock + run.time), two = (x) => String(x).padStart(2, '0');
  $('r-tname').textContent = t(ok ? 'arrive' : 'farthest');
  $('r-time').textContent = ok ? `${Math.floor(c / 3600)}:${two(Math.floor(c / 60) % 60)}:${two(c % 60)}` : `${far.toLocaleString('en')} m`;
  $('r-men').textContent = run.snowmen; $('men').innerHTML = MAN.repeat(Math.min(28, run.snowmen));
  $('r-snow').textContent = tons(run.tons); $('r-left').textContent = tons(run.left);
  $('r-conts').parentElement.hidden = !conts; $('r-conts').textContent = conts;
  $('r-perfect').textContent = `${run.perfect} / ${run.marks.length}`;
  $('r-day').textContent = nameOfStage(stage);
  cleared = ok && stage < LAST; if (cleared && stage === open) memo.set('open', open = stage + 1);
  $('share').textContent = t('share'); $('again').textContent = t(cleared ? 'nextStage' : 'again');
  show('result');
}
let cleared = false;
// 開通すると次のステージへ。タイトルでは、開いたステージの中から選べる
const pick = (n) => {
  stage = Math.min(open, Math.max(1, n)); $('stages').hidden = open < 2; $('st-n').textContent = nameOfStage(stage); $('st-rank').textContent = memo.get('rank.s' + stage) || '';
  $('st-prev').disabled = stage < 2; $('st-next').disabled = stage >= open;
};
$('start').onclick = () => afterAd(begin);
$('again').onclick = () => afterAd(() => { if (cleared) stage++; cleared = false; begin(); }, ++agains % C.ads.againEvery === 0);
$('st-prev').onclick = () => { pick(stage - 1); reset(); }; $('st-next').onclick = () => { pick(stage + 1); reset(); };
$('how').onclick = () => show('howto'); $('close').onclick = () => afterAd(() => show('title'));
$('home').onclick = $('p-home').onclick = () => afterAd(() => { if (cleared) stage++; cleared = false; pick(stage); reset(); show('title'); });
$('mute').onclick = () => { audio.mute(!audio.muted); $('mute').setAttribute('aria-pressed', audio.muted); };
$('share').onclick = async () => {
  const text = t('text', { p: Math.round(run.score).toLocaleString('en'), t: Math.round(run.tons), m: run.snowmen }) + (conts ? ` (${t('conts')} ${conts})` : '') + ' #techgym'; // ハッシュタグは全言語共通
  const url = 'https://techgymjp.github.io/russell/'; // シェアしたときに開くページ
  if (await shareApp(text, url)) return;
  if (navigator.share) {
    try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $('share').textContent = t('copied'); }
  catch { window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener'); }
};
for (const [k, v] of Object.entries(LANGS)) $('lang').add(new Option(v, k));
let loaded = false;
const startLabel = (p) => { $('start').textContent = loaded ? t('start') : `${t('loading')} ${Math.round(p * 100)}%`; };
$('lang').onchange = (e) => { setLang(e.target.value); startLabel(0); pick(stage); };

// アプリの「戻る」：遊んでいる途中なら一時停止、タイトルと結果の画面なら終了
onBack(() => {
  if (ads.showing || waiting) return;
  if (mode === 'title' || mode === 'result') exitApp(); else if (mode === 'howto') $('close').onclick(); else if (mode === 'pause') $('resume').onclick(); else if (mode === 'cont') finish(); else pause();
});
// アプリのタイトルにだけ、版の番号・プライバシーポリシー・（必要な地域では）広告の設定を小さく出す
$('store').hidden = isApp; // ストアへのリンクはウェブ版だけに出す
if (isApp) { ads.banner(true); $('app-foot').hidden = false; $('ver').textContent = APP_VERSION; $('ad-set').onclick = ads.privacy; ads.started.then(() => { $('ad-set').hidden = !ads.needPrivacy; }); }

// 終わりの場面は、画面をたたくと飛ばせる
const skip = () => { if (mode === 'play' && (run.state === 'over' || run.state === 'goal') && cineT > .8) goalT = 0; };
addEventListener('pointerdown', skip); addEventListener('keydown', (e) => { if (!e.repeat) skip(); });

// ---- 毎コマ ----
let last = 0, time = 0, slow = 0, frames = 0, shown = -1;
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  if (mode !== 'play' && now - last < 30) return;     // メニュー中は描画を控える
  const real = last ? (now - last) / 1000 : 0; last = now;
  const dt = Math.min(real, .05);
  if (mode === 'play') tune(real);

  // ぶつかった瞬間だけ時間がほぼ止まる
  const g = stop > 0 ? dt * .08 : dt; stop = Math.max(0, stop - dt); time += dt;
  if (mode === 'cont' && (offerT -= dt) <= 0) finish();
  if (mode === 'play' && hold > 0) {
    const n = Math.ceil(hold); if (n !== holdShown) { holdShown = n; pop(String(n)); } if ((hold -= dt) <= 0) $('pop').classList.remove('go');
  } else if (mode === 'play') {
    remember();
    for (let left = g; left > 1e-6; left -= 1 / 120) step(run, C, held(), Math.min(left, 1 / 120), on);
    if ((run.state === 'goal' || run.state === 'over') && (goalT -= dt) <= 0) canContinue() ? offer() : finish();
  }
  const playing = mode === 'play', cine = playing && (run.state === 'goal' || run.state === 'over'), v = playing ? Math.abs(run.v) : 0, sp = v * KMH / C.run.maxSpeed, w = playing && run.inWall;
  if (playing && hold <= 0 && run.fold < .5 && !(run.marks[run.passed]?.start <= run.s) && run.state !== 'back' && run.s >= run.far - .01) fx.stream(run.s, v, w ? w.depth : run.inStation ? run.inStation.depth : C.snow.trackDepth, !!w, g);
  const back = cine ? run.s - 90 : run.s;
  // 夜明け：走るほど朝に近づき、最後の壁を抜けると日が昇る
  const want = !playing ? 0 : run.broken === run.walls.length ? 1 : .42 * Math.pow(run.s / run.goal, 1.5);
  if (want > dawn) dawn = Math.min(want, dawn + dt * .22); world.setDawn(dawn); fx.dawn(dawn, world.dark); fx.boost = run.fever > 0 ? C.fever.spray : 1;
  audio.music(playing ? (cine ? .8 : 1) : .75, dawn, playing && run.fever > 0);
  if (playing && dawn > .8 && (birdT -= dt) <= 0) { birdT = 1.6 + Math.random() * 3; audio.bird(); }
  world.bend(run.s - 6); world.update(run.s, run.far, dt, back); fx.update(g, run.s);

  // カーブ：速すぎると外側へ傾き、火花が出る
  const cv = run.curves[run.curveAt], outer = run.derailed || (cv && run.s > cv.start ? -Math.sign(cv.turn) : lean < 0 ? 1 : -1);
  const wantLean = playing ? -outer * Math.min(1, run.tilt) * .2 : 0; lean += (wantLean - lean) * Math.min(1, dt * 9);
  if (playing && !cine && run.squeal > .15) { trauma = Math.max(trauma, .2 + .35 * run.tilt); if ((sparkT -= dt) <= 0) { sparkT = .05; fx.sparks(run.s - 4, run.v, 2); } }
  look2 += (sideAt(32) - look2) * Math.min(1, dt * 6); lookUp += (riseAt(32) - lookUp) * Math.min(1, dt * 4);

  // 揺れ
  if (w) trauma = Math.max(trauma, SH.grind * Math.min(1.5, .6 + w.depth * .28) * Math.min(1, .35 + sp));
  trauma = Math.max(0, trauma - SH.decay * dt * (.3 + trauma));
  const a = (trauma * trauma * 1.5 + SH.run * sp * .35) * shakeK, n = (f, p) => Math.sin(time * f + p) * .6 + Math.sin(time * f * 1.73 + p * 2.1) * .4;
  kickV += (-kick * 95 - kickV * 11) * dt; kick += kickV * dt;          // つんのめって戻るばね
  fovKick *= Math.exp(-4.5 * dt);
  world.train.position.y = n(53, 4) * a * .1; world.train.rotation.z = n(41, 2) * a * .035 + lean; world.train.position.x = world.train.rotation.y = 0;
  world.train.rotation.x = -Math.min(.05, Math.max(-.05, kick * .02)) * shakeK;
  const K = C.camera, pull = sp * 1.6;
  camera.position.set(K.side + n(47, 0) * a * .75, K.height + n(59, 1) * a * .65 - kick * .25 * shakeK, -run.s + K.back + pull - kick * shakeK);
  camera.lookAt(K.side * .3 + look2 * .4 + n(37, 3) * a * .5, 1.7 + lookUp * .8 + n(43, 5) * a * .5, -run.s - 13);
  camera.rotateZ(n(31, 6) * a * .06 - lean * .45);
  world.around.visible = cine; world.sky.visible = !cine; // 重ねると継ぎ目が見える
  if (cine) scene.background.lerpColors(ZENITH[0], ZENITH[1], dawn).multiplyScalar(world.dark); // 見上げたとき、空の絵の上のはしをなじませる
  if (cine) camera.position.setScalar(0), film(dt);
  else if (world.first.visible) world.first.visible = false;
  const fov = cine ? 58 : K.fov + sp * 9 + (hotK += ((playing && run.fever > 0 ? 1 : 0) - hotK) * Math.min(1, dt * 3)) * 5 + fovKick * shakeK;
  if (Math.abs(fov - camera.fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }

  // 雪で白くなる画面
  if (w) white = Math.max(white, C.spray.whiteout * Math.min(1, w.depth / 3) * .55 * (.8 + .2 * n(19, 1)));
  white *= Math.exp(-3.2 * dt);
  $('white').style.opacity = playing ? white.toFixed(3) : 0;

  if (red > 0) { red -= dt; $('white').style.background = red > 0 ? '#ff4a2a' : ''; if (red > 0) $('white').style.opacity = (red * .7).toFixed(3); }

  // 音
  const near = playing && run.marks[run.passed];
  if (near && near.type === 'crossing' && near.start - run.s < 230 && (bellT -= dt) <= 0) { bellT = .42; audio.bell(Math.min(1, .25 + 30 / Math.max(20, near.start - run.s))); }
  audio.update(sp, held().go, w ? w.depth : 0, playing, near && near.type === 'bridge' && run.s > near.start - 4 ? 1 : 0, !playing ? 0 : cine ? .8 : Math.max(0, 1 - run.gap / 260), playing ? run.squeal : 0);
  if (playing && run.v > 0 && run.s > clackAt) { clackAt = run.s + 25; audio.clack(sp); setTimeout(() => mode === 'play' && audio.clack(sp), Math.min(400, 2300 / Math.max(3, v))); }

  if (playing) hud(dt);
  if (playing && !cine && run.gap < C.firstTrain.warn && (hornT -= dt) <= 0) { hornT = 2.6; audio.horn(.3 + .5 * (1 - run.gap / C.firstTrain.warn), .84); }
  renderer.render(scene, camera);
}
// 終わりの場面：線路わきから、走り去るラッセル車と始発を見送る
const look = new THREE.Vector3(), aim = new THREE.Vector3();
function film(dt) {
  $('hud').classList.add('cine'); cineT += dt; world.first.visible = true;
  if (run.state === 'goal') {
    camera.position.set(6.4, 2.5, -cineS);
    const head = run.s - TAIL - 48; world.first.position.z = -head;           // 少し間をあけて始発が続く
    const t2 = cineT < 2.3 ? run.s - 7 : head - 4;
    aim.set(0, 1.9, -t2);
    if (cineT > 2.5 && hornT > -50) { hornT = -99; audio.horn(1, .84); }
  } else if (run.cause === 'snowman') { // 雪だるまになった人たち。すぐ雪を払って手を振る
    const st = run.stations[run.stationAt], q = st.people.find((p) => p.hit), d = Math.sign(q.x); world.first.visible = false;
    camera.position.set(d * 4.6, 3.0, -(q.s + 17 + cineT * .8)); aim.set(d * 5.7, 1.7, -(q.s + 2));
  } else if (run.cause === 'wall' || run.cause === 'caught') {
    world.first.visible = false; const d = 1; // 左は電柱があるので、右から見る
    camera.position.set(d * 8, 7.2 + cineT * .3, -(run.s + 10)); aim.set(0, 1.4, -(run.s - 5));
  } else if (run.derailed) { // 脱線：外側の雪の土手へ乗り上げて止まる
    const d = run.derailed, k = 1 - Math.exp(-1.6 * cineT); world.first.visible = false;
    world.train.position.set(d * 4.6 * k, .55 * k, world.train.position.z); world.train.rotation.set(-.03 * k, -d * .16 * k, -d * .3 * k);
    if (run.v > 5 && (sparkT -= dt) <= 0) { sparkT = .09; fx.poof(d * 6.5, .8, run.s - 1, true); fx.poof(d * 6, .6, run.s - 9, false); }
    camera.position.set(-d * 9.5, 6.4, -(run.s + 12)); aim.set(d * 2.4, 1.6, -(run.s - 5));
  } else {
    const tail = run.s - TAIL; run.chaseHead = Math.min(tail - 1.6, (run.chaseHead ?? tail - 26) + 30 * dt);
    world.first.position.z = -run.chaseHead;
    camera.position.set(10.5, 5.2, -(tail - 13)); aim.set(0, 1.6, -(tail + 1));
  }
  if (cineT <= dt * 1.5) look.copy(aim); else look.lerp(aim, 1 - Math.exp(-7 * dt));
  camera.lookAt(look);
}
const v0 = () => Math.max(0, run.v);
let steepShown = 0, limitShown = -1, nameOf = null, scoreShown = -1, comboShown = 0;
function hud(dt) {
  const h = held(); $('accel').classList.toggle('on', h.go); $('fold').classList.toggle('on', h.fold);
  const k = Math.round(Math.abs(run.v) * KMH), p = Math.round(run.score);
  if (k !== shown) $('kmh').textContent = shown = k;
  if (p !== scoreShown) $('score').textContent = (scoreShown = p).toLocaleString('en');
  if (run.combo !== comboShown) $('combo').textContent = '×' + (comboShown = run.combo);
  $('hud').classList.toggle('fever', run.fever > 0);
  dropT -= dt; $('speed').classList.toggle('drop', dropT > 0 || !!run.inWall);
  if (timingT > 0 && (timingT -= dt) <= 0) $('timing').classList.remove('on');
  const m = run.marks[run.passed], gap = m ? m.start - run.s : 1e9;
  const s0 = run.stations[run.stationAt], rush = s0 && s0.start - run.s < v0() * 1.2 && k > C.station.safeSpeed; // 駅に速すぎるまま入りそうなら、たたむ合図
  $('fold').classList.toggle('now', !!(m && gap <= m.window || rush) && !h.fold);       // 今たたむ、の合図
  $('gap').textContent = Math.max(0, Math.round(run.gap)); $('chase').classList.toggle('warn', run.gap < C.firstTrain.warn);
  // 駅かカーブが近づいたら、近いほうの守る速さを出す
  const st = run.stations[run.stationAt], cv = run.curves[run.curveAt];
  const atSt = st && st.start - run.s < C.station.sign, atCv = cv && cv.start - run.s < C.curve.sign, useCv = atCv && !(atSt && st.start < cv.start);
  const nw = run.walls[run.broken], o1 = run.order.find((x) => !x.done), min = !useCv && !atSt && nw && nw === o1 && !run.inWall && nw.start - run.s < 230 && nw.need > 30; // 壁：割るのに要る速さ（青い標識）
  const limit = useCv ? cv.limit : atSt ? C.station.safeSpeed : min ? nw.need : 0; $('limit').classList.toggle('min', !!min);
  if (limit !== limitShown) { limitShown = limit; $('limit').hidden = !limit; if (limit) { $('limit').textContent = limit; $('limit').classList.toggle('wide', limit > 99); } }
  $('speed').classList.toggle('over', !!limit && (min ? k < limit && nw.start - run.s < 120 : k > limit && (useCv || run.fold < .5)));
  const sl = run.slopes.find((x) => run.s < x.end - 20), steep = sl && sl.start - run.s < C.slope.sign ? sl.grade : 0;
  if (steep !== steepShown) { steepShown = steep; $('grade').hidden = !steep; if (steep) { $('g-text').textContent = t(steep > 0 ? 'up' : 'down'); $('grade').className = steep > 0 ? 'up' : 'down'; } }
  const o = run.order.find((x) => !x.done && !(x.type === 'curve' && run.s > x.start));
  $('next').hidden = !o; if (!o) return;
  if (o !== nameOf) { nameOf = o; $('n-name').textContent = t(o.type === 'wall' ? 'next' : o.type); }
  $('n-depth').textContent = o.type === 'wall' ? o.depth.toFixed(1) + ' m' : Math.max(0, Math.round(o.start - run.s)) + ' m';
  const from = o.from;
  $('n-bar').style.transform = `scaleX(${Math.min(1, Math.max(0, (run.s - from) / (o.front - from))).toFixed(3)})`;
}
// もたつくときは、解像度→影→雪煙と木 の順に軽くする
let relief = 0;
function lighter() {
  if (ratio > Q.minPixelRatio) { ratio = Math.max(Q.minPixelRatio, ratio * .85); resize(); return; }
  relief++;
  if (relief === 1 && world.sun.castShadow) world.sun.castShadow = false;
  else if (relief <= 2) { relief = 2; fx.lighten(.6); world.trees(.6); if (!fixed && tier !== 'low') keepTier(tier === 'mid' ? 'low' : 'mid'); }
}
function tune(real) {
  if (fixed || relief >= 2 || real <= 0 || real > .25) return;
  slow += real; if (++frames < 45) return;
  const avg = slow / frames; slow = frames = 0;
  if (avg > .0215) lighter();
}
// 起動時に数コマ描いて速さを測る。遅ければ軽い段階へ
function measure() {
  if (fixed) return;
  const gl = renderer.getContext(), px = new Uint8Array(4), one = () => { renderer.render(scene, camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); };
  one(); one(); const t0 = performance.now(); for (let i = 0; i < 4; i++) one();
  const ms = (performance.now() - t0) / 4, B = C.quality.budget, to = ms > B.low ? 'low' : ms > B.mid ? 'mid' : null;
  if (!to || TIERS.indexOf(to) <= TIERS.indexOf(tier)) return;
  tier = to; const q = C.quality[to]; Q.minPixelRatio = q.minPixelRatio; ratio = Math.min(ratio, q.pixelRatio); world.sun.castShadow = false;
  fx.lighten(Math.min(1, q.particles / Q.particles)); world.trees(Math.min(1, q.trees / Q.trees)); resize(); one();
}

// ---- 起動 ---- 音を全部作り終えてから「出発」を押せるようにする
$('lang').value = lang; startLabel(0);
resize(); requestAnimationFrame(tick);
try { await audio.load(startLabel); } catch (e) { console.warn('音の準備に失敗。音なしで続けます', e); }
world.update(0, 0, 0); world.setRun(run); camera.position.set(0, C.camera.height, C.camera.back); camera.lookAt(0, 1.7, -13); measure();
open = Math.min(LAST, Math.max(1, +memo.get('open') || 1));
open = Math.min(LAST, Math.max(open, +new URLSearchParams(location.search).get('stage') || 1)); // ?stage=10 で全ステージを開いて確かめられる @web-only
pick(open); reset();
loaded = true; startLabel(1); $('start').disabled = false;
