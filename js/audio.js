// 音はすべて計算で作る（音声ファイルなし）。出発の前に全部作り終える
import { CONFIG as C } from './config.js';
import { initMusic, playMusic } from './music.js';
const V = C.sound, TAU = Math.PI * 2;
let ctx, out, tone, buf = {}, loops = {}, muted = false;

const noise = () => Math.random() * 2 - 1;
// f(t, i, 状態) で1音ぶんの波形を作る。loop=true はつなぎ目をなめらかにする
function make(sec, f, loop) {
  const sr = ctx.sampleRate, n = Math.floor(sec * sr), x = loop ? Math.floor(.25 * sr) : 0, st = {};
  const raw = new Float32Array(n + x);
  for (let i = 0; i < n + x; i++) raw[i] = f(i / sr, st, sr);
  const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
  let peak = 0;
  for (let i = 0; i < n; i++) {
    const k = i / x;
    d[i] = i < x ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i];
    peak = Math.max(peak, Math.abs(d[i]));
  }
  for (let i = 0; i < n; i++) d[i] *= .9 / peak;
  return b;
}
const lp = (st, key, x, hz, sr) => (st[key] = (st[key] || 0) + (x - (st[key] || 0)) * (1 - Math.exp(-TAU * hz / sr)));
const RECIPES = {
  // ぶつかる音：腹に響く低音＋スマホでも聞こえる中音＋雪がはぜる音
  hit: [1.3, (t, s, sr) => {
    s.p = (s.p || 0) + TAU * (46 + 130 * Math.exp(-t * 16)) / sr;
    s.q = (s.q || 0) + TAU * (150 + 260 * Math.exp(-t * 26)) / sr;
    const n = noise();
    return Math.tanh(2.6 * Math.sin(s.p) * Math.exp(-t * 4.2)) + .6 * Math.sin(s.q) * Math.exp(-t * 13)
      + lp(s, 'a', n, 1500, sr) * 2.3 * Math.exp(-t * 7) + (n - lp(s, 'b', n, 3000, sr)) * .35 * Math.exp(-t * 20);
  }],
  // 抜ける音：ぱっと開けて散る
  out: [1.6, (t, s, sr) => {
    const n = noise(), e = Math.min(1, t * 45) * Math.exp(-t * 2.8);
    s.p = (s.p || 0) + TAU * (70 + 80 * Math.exp(-t * 9)) / sr;
    return (n - lp(s, 'a', n, 700, sr)) * e * .8 + lp(s, 'b', n, 420, sr) * 2.4 * Math.exp(-t * 5) + Math.sin(s.p) * .8 * Math.exp(-t * 6);
  }],
  // 雪をかくうなり
  grind: [2, (t, s, sr) => {
    const n = noise(), low = lp(s, 'a', n, 260, sr) * 3.4, mid = lp(s, 'b', n, 1800, sr) - lp(s, 'c', n, 500, sr);
    if (Math.random() < 55 / sr) s.g = 1; s.g = (s.g || 0) * (1 - 60 / sr);
    return low * (.75 + .25 * Math.sin(TAU * 13 * t)) + mid * (.9 + 2.6 * s.g);
  }, true],
  rail: [2, (t, s, sr) => { const n = noise(); return lp(s, 'a', n, 170, sr) * 4 + (lp(s, 'b', n, 700, sr) - lp(s, 'c', n, 400, sr)) * .8; }, true],
  wind: [3, (t, s, sr) => { const n = noise(); return (lp(s, 'a', n, 900, sr) - lp(s, 'b', n, 350, sr)) * (1 + .4 * Math.sin(TAU * t / 1.5)); }, true],
  // 鉄橋：がらんどうの鉄骨が鳴る
  bridge: [2, (t, s, sr) => { const n = noise(); if (Math.random() < 14 / sr) s.k = 1; s.k = (s.k || 0) * (1 - 22 / sr); return lp(s, 'a', n, 210, sr) * 3 + (Math.sin(TAU * 164 * t) + .7 * Math.sin(TAU * 247 * t) + .5 * Math.sin(TAU * 389 * t)) * (.16 + s.k * .8) * (.7 + .3 * Math.sin(TAU * 9 * t)); }, true],
  // 後ろから迫る始発：重いモーターとレールの響き
  chase: [2, (t, s, sr) => { let y = 0; for (const [f, a] of [[96, .7], [144, .8], [193, .6], [289, .4], [433, .2]]) y += a * Math.sin(TAU * f * t + f); return Math.tanh(y * .7) * (.65 + .35 * Math.sin(TAU * 5 * t)) + lp(s, 'a', noise(), 520, sr) * 2; }, true],
  // カーブで車輪がきしむ音
  squeal: [1, (t, s, sr) => (Math.sin(TAU * 1710 * t + 1.5 * Math.sin(TAU * 31 * t)) + .6 * Math.sin(TAU * 2483 * t + 2 * Math.sin(TAU * 23 * t)) + .3 * Math.sin(TAU * 3907 * t)) * (.55 + .3 * Math.sin(TAU * 13 * t)) + lp(s, 'a', noise(), 3000, sr) * .5, true],
  // 朝の小鳥
  bird: [1.3, (t) => { let y = 0; for (const [at, f, d] of [[0, 3300, 1500], [.16, 3900, -900], [.3, 3500, 1300], [.72, 4100, -1200], [.86, 3400, 1600]]) { const u = t - at; if (u > 0 && u < .12) y += Math.sin(TAU * (f * u + d * u * u * 4)) * Math.sin(u / .12 * Math.PI); } return y; }],
  engine: [1, (t) => {
    let y = 0; for (let k = 1; k <= 9; k++) y += Math.sin(TAU * 44 * k * t + k * k) / Math.pow(k, .8);
    return Math.tanh(y * .8) * (.75 + .25 * Math.sin(TAU * 11 * t));
  }],
  clack: [.16, (t, s, sr) => (lp(s, 'a', noise(), 1300, sr) * 2 + Math.sin(TAU * 210 * t) * .7) * Math.exp(-t * 42)],
  // 引っかかった音：鉄がぶつかってきしむ
  clang: [1.1, (t, s, sr) => {
    let y = 0; for (const [f, d] of [[187, 5], [431, 7], [743, 6], [1130, 9], [1787, 12], [2630, 16]]) y += Math.sin(TAU * f * t + f) * Math.exp(-t * d);
    const n = noise(); return Math.tanh(y * .8) + (n - lp(s, 'a', n, 1600, sr)) * .7 * Math.exp(-t * 10) + Math.tanh(3 * Math.sin(TAU * 62 * t)) * .8 * Math.exp(-t * 9);
  }],
  // 雪だるまになる音：ぽふっ
  poff: [.4, (t, s, sr) => { s.p = (s.p || 0) + TAU * (150 + 330 * Math.exp(-t * 14)) / sr; return lp(s, 'a', noise(), 1100, sr) * 2.4 * Math.exp(-t * 14) + .8 * Math.sin(s.p) * Math.exp(-t * 16); }],
  // 見事：澄んだ鐘
  chime: [1.1, (t) => { let y = 0; for (const [f, at] of [[1047, 0], [1568, .07]]) { const u = t - at; if (u > 0) y += (Math.sin(TAU * f * u) + .3 * Math.sin(TAU * f * 2.76 * u) * Math.exp(-u * 9)) * Math.exp(-u * 4.5) * Math.min(1, u * 400); } return y; }],
  bell: [.42, (t) => (Math.sin(TAU * 700 * t) + .6 * Math.sin(TAU * 1180 * t) + .3 * Math.sin(TAU * 1893 * t)) * Math.exp(-t * 9) * Math.min(1, t * 500)],
  // 爪と翼が動く音
  fold: [.3, (t, s, sr) => { const n = noise(); return (lp(s, 'a', n, 2200, sr) - lp(s, 'b', n, 600, sr)) * Math.min(1, t * 40) * Math.exp(-t * 9) + .8 * Math.sin(TAU * 130 * t) * Math.exp(-Math.pow((t - .16) * 40, 2)); }],
  horn: [1.5, (t) => { // 警笛
    const e = Math.min(1, t * 16) * Math.min(1, (1.5 - t) * 5); let y = 0;
    for (const f of [311, 370, 466]) for (let k = 1; k < 5; k++) y += Math.sin(TAU * f * k * t) / (k * k * .8);
    return Math.tanh(y * .7) * e;
  }],
};

export const audio = {
  async load(progress) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
    const keys = Object.keys(RECIPES);
    for (let i = 0; i < keys.length; i++) {
      progress(i / keys.length);
      await new Promise(r => setTimeout(r));
      buf[keys[i]] = make(...RECIPES[keys[i]]);
    }
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .002; comp.release.value = .18;
    out = ctx.createGain(); out.gain.value = V.master;
    tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 18000;
    tone.connect(comp); comp.connect(out); out.connect(ctx.destination);
    initMusic(ctx, out);
    progress(1);
  },
  // 画面に触れた瞬間に呼ぶ（スマホはこれがないと鳴らない）
  unlock() {
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (loops.wind) return;
    for (const k of ['grind', 'rail', 'wind', 'engine', 'bridge', 'chase', 'squeal']) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf[k]; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(tone); src.start();
      loops[k] = { src, g };
    }
  },
  play(k, vol = 1, rate = 1) {
    if (!loops.wind) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf[k]; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g); g.connect(k === 'hit' || k === 'out' || k === 'clang' ? out : tone); s.start(); // 衝撃はこもらせない
    s.onended = () => g.disconnect();
  },
  // 毎コマ：速さ(0〜1)、アクセル、壁の中の深さ(外は0)
  update(sp, throttle, wall, active, bridge = 0, near = 0, squeal = 0) {
    if (!loops.wind) return;
    const now = ctx.currentTime, a = active ? 1 : 0;
    const set = (k, gain, rate) => { loops[k].g.gain.setTargetAtTime(gain * a, now, .05); loops[k].src.playbackRate.setTargetAtTime(rate, now, .06); };
    set('engine', V.engine * (throttle ? .75 : .3), .75 + sp * 1.5 + (throttle ? .12 : 0));
    set('rail', V.rail * sp, .7 + sp * .6);
    set('wind', V.wind * (.25 + sp), .7 + sp * .8);
    set('grind', V.grind * (wall ? Math.min(1, .45 + wall * .2) * Math.min(1, .3 + sp) : sp * .1), wall ? 1.15 - wall * .13 + sp * .25 : 1.5);
    set('bridge', V.bridge * bridge * Math.min(1, .3 + sp), .8 + sp * .3);
    set('squeal', V.squeal * squeal, .9 + sp * .15);
    set('chase', V.chase * near * near, .85 + near * .3);
    tone.frequency.setTargetAtTime(wall ? C.muffle : 18000, now, wall ? .025 : .07);
  },
  hit(depth, sp) { this.play('hit', V.hit * Math.min(1.2, .35 + depth * .22 + sp * .25), 1.25 - depth * .15); },
  out(depth) { this.play('out', V.breakout * Math.min(1, .35 + depth * .22), 1.15 - depth * .08); },
  clack(sp) { this.play('clack', V.clack * (.4 + sp * .6), .9 + Math.random() * .1); },
  clang() { this.play('clang', V.clang); },
  bird() { this.play('bird', V.bird, .9 + Math.random() * .25); },
  poff(n) { this.play('poff', V.poff, .9 + (n % 6) * .09); },
  chime(combo) { this.play('chime', V.chime, 1 + (combo - 2) * .08); },
  bell(near) { this.play('bell', V.bell * near); },
  fold(on) { this.play('fold', V.fold, on ? 1.1 : .85); },
  horn(vol = 1, rate = 1) { this.play('horn', V.horn * vol, rate); },
  music(level, dawn, bright) { if (loops.wind) playMusic(level, dawn, bright); },
  sleep(on) { if (ctx && loops.wind) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); },
  get muted() { return muted; },
  mute(on) { muted = on; if (out) out.gain.value = on ? 0 : V.master; },
};
