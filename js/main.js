// 進行・入力・カメラ・画面表示
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG as C } from './config.js';
import { KMH, createRun, step } from './physics.js';
import { createWorld } from './world.js';
import { createFx } from './fx.js';
import { audio } from './audio.js';
import { LANGS, lang, t, apply, setLang } from './i18n.js';

const $ = (id) => document.getElementById(id);
const phone = matchMedia('(pointer: coarse)').matches;
const Q = phone ? C.quality.phone : C.quality.pc;
const SH = C.shake, shakeK = SH.power * (matchMedia('(prefers-reduced-motion: reduce)').matches ? SH.reducedMotion : 1);

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: !phone, powerPreference: 'high-performance' });
const camera = new THREE.PerspectiveCamera(C.camera.fov, 1, .3, 900);
let ratio = Math.min(devicePixelRatio, Q.pixelRatio);

let scene, world, fx, run;
function reset() {
  if (scene) scene.traverse((o) => {
    o.geometry?.dispose();
    for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); }
    if (o.isInstancedMesh) o.dispose();
  });
  run = createRun(C);
  scene = new THREE.Scene();
  world = createWorld(scene, Q, run);
  fx = createFx(scene, Q);
  resize();
}
function resize() {
  const w = $('app').clientWidth, h = $('app').clientHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  if (fx) fx.U.uScale.value = h * ratio * .8;
}
addEventListener('resize', resize);

// ---- 手ごたえ ----
let trauma = 0, stop = 0, white = 0, kick = 0, kickV = 0, fovKick = 0, clackAt = 0, goalT = 0, dropT = 0;
const buzz = (ms) => { if (SH.vibrate && navigator.vibrate) navigator.vibrate(ms); };
const pop = (text) => { const e = $('pop'); e.textContent = text; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); };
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
  stuck() { trauma = Math.min(1, trauma + .3); audio.play('hit', .45 * C.sound.hit, .8); },
  retry() { audio.horn(); },
  goal() { goalT = 2.2; audio.horn(); },
};

// ---- 入力：加速だけ ----
let mode = 'title', key = false, finger = null;
const held = () => mode === 'play' && (key || finger !== null);
const btn = $('accel');
btn.addEventListener('pointerdown', (e) => { e.preventDefault(); finger = e.pointerId; try { btn.setPointerCapture(finger); } catch { /* 古い端末 */ } audio.unlock(); });
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(n, (e) => { if (e.pointerId === finger) finger = null; });
btn.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => { if (e.code === 'Space' && mode === 'play') { e.preventDefault(); key = true; } });
addEventListener('keyup', (e) => { if (e.code === 'Space') { if (mode === 'play') e.preventDefault(); key = false; } });
const letGo = () => { key = false; finger = null; };
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { letGo(); last = 0; audio.sleep(document.hidden); });

// ---- 画面の切り替え ----
function show(m) {
  mode = m; letGo();
  for (const id of ['title', 'howto', 'result']) $(id).hidden = id !== m;
  for (const id of ['hud', 'accel', 'mute']) $(id).hidden = m !== 'play';
}
function begin() {
  document.activeElement?.blur();
  audio.unlock(); reset();
  trauma = stop = white = kick = kickV = fovKick = clackAt = goalT = dropT = 0;
  $('pop').classList.remove('go');
  show('play'); audio.horn();
}
function finish() {
  $('r-snow').textContent = `${Math.round(run.tons).toLocaleString('en')} ${t('t')}`;
  $('r-walls').textContent = run.broken;
  $('r-top').textContent = `${Math.round(run.top * KMH)} km/h`;
  $('share').textContent = t('share');
  show('result');
}
$('start').onclick = begin; $('again').onclick = begin;
$('how').onclick = () => show('howto'); $('close').onclick = () => show('title');
$('home').onclick = () => { reset(); show('title'); };
$('mute').onclick = () => { audio.mute(!audio.muted); $('mute').setAttribute('aria-pressed', audio.muted); };
$('share').onclick = async () => {
  const text = t('text', { n: run.broken, t: Math.round(run.tons), v: Math.round(run.top * KMH) });
  const url = location.origin + location.pathname;
  if (navigator.share) {
    try { await navigator.share({ text, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $('share').textContent = t('copied'); }
  catch { window.open(`https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`, '_blank', 'noopener'); }
};
for (const [k, v] of Object.entries(LANGS)) $('lang').add(new Option(v, k));
let loaded = false;
const startLabel = (p) => { $('start').textContent = loaded ? t('start') : `${t('loading')} ${Math.round(p * 100)}%`; };
$('lang').onchange = (e) => { setLang(e.target.value); startLabel(0); };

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
  if (mode === 'play') {
    for (let left = g; left > 1e-6; left -= 1 / 120) step(run, C, held(), Math.min(left, 1 / 120), on);
    if (run.state === 'goal' && (goalT -= dt) <= 0) finish();
  }
  const playing = mode === 'play', v = playing ? Math.abs(run.v) : 0, sp = v * KMH / C.run.maxSpeed, w = playing && run.inWall;
  if (playing && run.state !== 'back' && run.s >= run.far - .01) fx.stream(run.s, v, w ? w.depth : C.snow.trackDepth, !!w, g);
  world.update(run.s, run.far); fx.update(g, run.s);

  // 揺れ
  if (w) trauma = Math.max(trauma, SH.grind * Math.min(1.5, .6 + w.depth * .28) * Math.min(1, .35 + sp));
  trauma = Math.max(0, trauma - SH.decay * dt * (.3 + trauma));
  const a = (trauma * trauma * 1.5 + SH.run * sp * .35) * shakeK, n = (f, p) => Math.sin(time * f + p) * .6 + Math.sin(time * f * 1.73 + p * 2.1) * .4;
  kickV += (-kick * 95 - kickV * 11) * dt; kick += kickV * dt;          // つんのめって戻るばね
  fovKick *= Math.exp(-4.5 * dt);
  world.train.position.y = n(53, 4) * a * .1; world.train.rotation.z = n(41, 2) * a * .035;
  world.train.rotation.x = -Math.min(.05, Math.max(-.05, kick * .02)) * shakeK;
  const K = C.camera, pull = sp * 1.6;
  camera.position.set(K.side + n(47, 0) * a * .75, K.height + n(59, 1) * a * .65 - kick * .25 * shakeK, -run.s + K.back + pull - kick * shakeK);
  camera.lookAt(K.side * .3 + n(37, 3) * a * .5, 1.7 + n(43, 5) * a * .5, -run.s - 13);
  camera.rotateZ(n(31, 6) * a * .06);
  const fov = K.fov + sp * 9 + fovKick * shakeK;
  if (Math.abs(fov - camera.fov) > .02) { camera.fov = fov; camera.updateProjectionMatrix(); }

  // 雪で白くなる画面
  if (w) white = Math.max(white, C.spray.whiteout * Math.min(1, w.depth / 3) * .55 * (.8 + .2 * n(19, 1)));
  white *= Math.exp(-3.2 * dt);
  $('white').style.opacity = playing ? white.toFixed(3) : 0;

  // 音
  audio.update(sp, held(), w ? w.depth : 0, playing);
  if (playing && run.v > 0 && run.s > clackAt) { clackAt = run.s + 25; audio.clack(sp); setTimeout(() => mode === 'play' && audio.clack(sp), Math.min(400, 2300 / Math.max(3, v))); }

  if (playing) hud(dt);
  renderer.render(scene, camera);
}
function hud(dt) {
  btn.classList.toggle('on', held());
  const k = Math.round(Math.abs(run.v) * KMH);
  if (k !== shown) $('kmh').textContent = shown = k;
  dropT -= dt; $('speed').classList.toggle('drop', dropT > 0 || !!run.inWall);
  const w = run.walls[run.broken];
  $('next').hidden = !w;
  if (w) {
    $('n-depth').textContent = w.depth.toFixed(1) + ' m';
    const from = w.i ? run.walls[w.i - 1].end : 0;
    $('n-bar').style.transform = `scaleX(${Math.min(1, Math.max(0, (run.s - from) / (w.front - from))).toFixed(3)})`;
  }
}
// もたつくときは解像度を下げる
function tune(real) {
  if (real <= 0 || real > .25) return;
  slow += real; if (++frames < 45) return;
  const avg = slow / frames; slow = frames = 0;
  if (avg > .0215 && ratio > Q.minPixelRatio) { ratio = Math.max(Q.minPixelRatio, ratio * .85); resize(); }
}

// ---- 起動 ---- 音を全部作り終えてから「出発」を押せるようにする
apply(); $('lang').value = lang; startLabel(0);
reset(); requestAnimationFrame(tick);
try { await audio.load(startLabel); } catch (e) { console.warn('音の準備に失敗。音なしで続けます', e); }
renderer.compile(scene, camera);
loaded = true; startLabel(1); $('start').disabled = false;
