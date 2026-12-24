// 静かなBGM。やわらかいピアノの音を1つだけ作り、高さを変えて並べる（音声ファイルなし）
// 夜明け前は寂しげな響き、朝が近づくと明るい和音に変わる
import { CONFIG as C } from './config.js';
const TAU = Math.PI * 2, BEAT = 60 / 88 / 2, ROOT = 62; // 8分音符の長さ(秒)、もとの音の高さ（レ）
// 1小節=8分音符8つ。[低音, 和音...] は音の番号、旋律は [拍, 音]
const DARK = [
  [[38, 57, 62, 65], [[0, 69], [3, 72], [6, 69]]], [[34, 58, 62, 65], [[2, 65], [5, 67]]], [[41, 57, 60, 65], [[0, 69], [4, 67]]], [[36, 55, 60, 64], [[1, 64], [4, 62]]],
  [[38, 57, 62, 65], [[0, 74], [3, 72], [6, 69]]], [[43, 58, 62, 67], [[2, 70], [5, 69]]], [[34, 58, 62, 65], [[0, 67], [4, 65]]], [[33, 57, 62, 64], [[2, 64]]],
];
const LIGHT = [
  [[38, 57, 62, 66], [[0, 69], [3, 74], [6, 78]]], [[37, 57, 61, 64], [[2, 76], [5, 73]]], [[35, 59, 62, 66], [[0, 74], [4, 71]]], [[43, 59, 62, 67], [[1, 71], [4, 69]]],
  [[38, 57, 62, 66], [[0, 78], [3, 81], [6, 78]]], [[33, 57, 61, 64], [[2, 76], [5, 73]]], [[43, 59, 62, 67], [[0, 74], [4, 71]]], [[33, 57, 62, 64], [[2, 73], [5, 74]]],
];
const ROLL = [1, 3, 2, 3, 1, 3, 2, 3]; // 線路の刻みのような伴奏
let ctx, bus, piano, pad, next = 0, step = 0, set = DARK;
export function initMusic(c, dest) {
  ctx = c; const sr = c.sampleRate;
  const make = (sec, f) => { const b = c.createBuffer(1, Math.floor(sec * sr), sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / sr, sec); return b; };
  const f0 = 440 * Math.pow(2, (ROOT - 69) / 12);
  piano = make(2.6, (t, T) => Math.min(1, t * 160) * Math.min(1, (T - t) * 8) * .5 * (Math.sin(TAU * f0 * t) * Math.exp(-t * 1.9) + .34 * Math.sin(TAU * f0 * 2.001 * t) * Math.exp(-t * 3.2) + .1 * Math.sin(TAU * f0 * 3.003 * t) * Math.exp(-t * 5)));
  pad = make(5.6, (t, T) => Math.min(1, t / 1.6) * Math.min(1, (T - t) / 1.9) * .2 * (Math.sin(TAU * f0 * t) + Math.sin(TAU * f0 * 1.0025 * t + 1) + .3 * Math.sin(TAU * f0 * 1.998 * t)));
  bus = c.createGain(); bus.gain.value = 0;
  const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2600;
  const echo = c.createDelay(2), back = c.createGain(), wet = c.createGain(); echo.delayTime.value = BEAT * 3; back.gain.value = .32; wet.gain.value = .3;
  bus.connect(soft); soft.connect(dest); soft.connect(echo); echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(dest);
}
function note(buf, n, at, vol) {
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.playbackRate.value = Math.pow(2, (n - ROOT) / 12); g.gain.value = vol;
  s.connect(g); g.connect(bus); s.start(at); s.onended = () => g.disconnect();
}
// 毎コマ呼ぶ。少し先の音まで予約する。level: 場面ごとの大きさ  dawn: 朝の近さ  bright: 絶好調
export function playMusic(level, dawn, bright = false, ahead = .3) {
  if (!bus) return;
  const now = ctx.currentTime; bus.gain.setTargetAtTime(C.sound.music * level, now, .8);
  if (next < now) next = now + .1;                 // 裏に回って止まっていたら、今から続ける
  for (; next < now + ahead; next += BEAT, step = (step + 1) % 64) {
    const k = step % 8; if (k === 0 && step % 32 === 0) set = dawn > .5 ? LIGHT : DARK;
    const [ch, tune] = set[step >> 3];
    if (k === 0) { note(piano, ch[0], next, .5); for (const n of ch.slice(1)) note(pad, n, next, .5); }
    note(piano, ch[ROLL[k]], next, k % 4 ? .13 : .2);
    for (const [at, n] of tune) if (at === k) { note(piano, n, next + Math.random() * .012, .5); if (bright) note(piano, n + 12, next + BEAT / 2, .2); }
  }
}
