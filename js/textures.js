// 質感の画像をすべて計算で作る（画像ファイルなし）。起動時に1回だけ
import * as THREE from '../vendor/three.module.min.js';

export const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mod = (a, n) => ((a % n) + n) % n;
const T = new Float32Array(65536); for (let i = 0; i < 65536; i++) T[i] = rnd(i + 1);
const at = (x, y) => T[(x * 73 + y * 7919) & 65535];
// なめらかなでこぼこ。px, py を指定するとその周期でつながる
export function noise(x, y, px = 1e6, py = 1e6) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const x0 = mod(xi, px), x1 = mod(xi + 1, px), y0 = mod(yi, py), y1 = mod(yi + 1, py);
  const a = at(x0, y0), b = at(x1, y0), c = at(x0, y1), d = at(x1, y1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct, px, py) {
  let s = 0, a = .5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y, px, py); n += a; a *= .5; x *= 2; y *= 2; if (px) px *= 2; if (py) py *= 2; }
  return s / n;
}
function pixels(w, h, f) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'), im = g.createImageData(w, h), o = [0, 0, 0, 255];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { o[3] = 255; f(x, y, o); im.data.set(o, i); }
  g.putImageData(im, 0, 0); return cv;
}
function tex(cv, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4; return t;
}
function draw(w, h, f) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); return cv; }

// 風で波打った雪の表面の細かな凹凸
export function snowNormal() {
  const N = 256, H = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, warp = fbm(u * 4, v * 4, 3, 4, 4);
    H[y * N + x] = 1.5 * fbm(u * 5 + warp, v * 14 + warp * 2, 4, 5, 14) + .35 * T[(y * N + x) & 65535];
  }
  const h = (x, y) => H[mod(y, N) * N + mod(x, N)];
  return tex(pixels(N, N, (x, y, o) => {
    const dx = (h(x - 1, y) - h(x + 1, y)) * 2.2, dy = (h(x, y - 1) - h(x, y + 1)) * 2.2, l = 1 / Math.hypot(dx, dy, 1);
    o[0] = (dx * l * .5 + .5) * 255; o[1] = (-dy * l * .5 + .5) * 255; o[2] = (l * .5 + .5) * 255;
  }), { srgb: false, repeat: true });
}
// 鉄板の汚れ・すり傷
export function grime() {
  return tex(pixels(256, 256, (x, y, o) => {
    const u = x / 256, v = y / 256;
    const k = .72 + .3 * fbm(u * 6, v * 6, 4, 6, 6) - .22 * Math.pow(fbm(u * 40, v * 5, 2, 40, 5), 3) + .06 * (T[(y * 256 + x) & 65535] - .5);
    o[0] = o[1] = o[2] = Math.min(255, k * 255);
  }), { repeat: true });
}
export const FOG = '#8496b4', FOG_DAWN = '#dcb8a4';
// 雪山のある空を2枚：夜明け前と、朝焼け
export function skies() {
  const W = 768, H = 640, HOR = 505;
  const mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const layers = [ // 高さ, 起伏, 色(明), 色(暗)
    { base: 118, amp: 150, f: 3.2, seed: 11, lit: [190, 196, 214], dark: [92, 111, 150], haze: .35 },
    { base: 62, amp: 92, f: 5, seed: 47, lit: [172, 186, 212], dark: [78, 99, 140], haze: .28 },
    { base: 16, amp: 44, f: 9, seed: 83, lit: [98, 118, 150], dark: [52, 70, 102], haze: .3 }];
  const ridge = layers.map((l) => Float32Array.from({ length: W + 1 }, (_, x) => {
    let s = 0, a = .55, f = l.f; for (let i = 0; i < 6; i++) { s += a * (1 - Math.abs(2 * noise(x / W * f, l.seed + i * 9) - 1)); a *= .48; f *= 2.1; }
    return HOR - l.base - l.amp * (s - .55);
  }));
  const fog = [[132, 150, 180], [220, 184, 164]];
  const DLIT = [[255, 206, 182], [250, 200, 180], [196, 158, 152]], DDARK = [[128, 118, 156], [118, 112, 150], [86, 84, 112]];
  const second = document.createElement('canvas'); second.width = W; second.height = H;
  const g2 = second.getContext('2d'), im2 = g2.createImageData(W, H);
  const first = pixels(W, H, (x, y, o) => {
    const t = y / H * (H / HOR);
    const k1 = sm(0, .55, t), k2 = sm(.45, .95, t), warm = Math.exp(-Math.pow((x / W - .3) * 2.4, 2)), glow = Math.exp(-Math.pow((x / W - .38) * 2.1, 2));
    const c = sm(.5, .78, fbm(x / 150, y / 34 + 5, 5)) * sm(.1, .5, t);
    const A = [mix(mix(17, 66, k1), 158 + 50 * warm, k2), mix(mix(30, 93, k1), 170 + 10 * warm, k2), mix(mix(62, 142, k1), 196 - 14 * warm, k2)];
    const B = [mix(mix(70, 148, k1), 246 + 9 * glow, k2), mix(mix(104, 156, k1), 186 + 34 * glow, k2), mix(mix(158, 188, k1), 150 + 6 * glow, k2)];
    const cA = [178 + 34 * warm, 184, 206], cB = [255, 178 + 34 * glow, 158];
    const star = t < .5 && T[(y * 769 + x * 31) & 65535] > .9988 ? (1 - t * 2) * 170 * (1 - c) : 0;
    for (let j = 0; j < 3; j++) { A[j] = mix(A[j], cA[j], c * .55) + star; B[j] = mix(B[j], cB[j], c * .7); }
    for (let i = 0; i < 3; i++) {
      const top = ridge[i][x]; if (y < top) continue; const l = layers[i], d = y - top;
      const n = fbm(x / 13 + d * .05, d / 30 + i * 20, 4), slope = (ridge[i][Math.min(W, x + 3)] - ridge[i][Math.max(0, x - 3)]) * .11;
      let q = Math.min(1, Math.max(0, .5 + slope + (n - .5) * 2.3));                 // 斜面の明暗
      if (i === 2) q *= noise(x / 1.6, d / 3) > .5 ? .5 : 1;                       // 手前は林
      const e = Math.min(1, d + .4), hz = l.haze + (1 - l.haze) * sm(top + (HOR - top) * .25, HOR, y);
      for (let j = 0; j < 3; j++) { A[j] = mix(A[j], mix(mix(l.dark[j], l.lit[j], q), fog[0][j], hz), e); B[j] = mix(B[j], mix(mix(DDARK[i][j], DLIT[i][j], q), fog[1][j], hz), e); }
    }
    const P = y > HOR ? fog : [A, B], k = (y * W + x) * 4;
    o[0] = P[0][0]; o[1] = P[0][1]; o[2] = P[0][2]; im2.data[k] = P[1][0]; im2.data[k + 1] = P[1][1]; im2.data[k + 2] = P[1][2]; im2.data[k + 3] = 255;
  });
  g2.putImageData(im2, 0, 0);
  return [tex(first), tex(second)];
}
// 昇ってくる太陽
export function sunGlow() {
  return tex(draw(256, 256, (g) => {
    const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, '#fffbe8'], [.09, '#fff2c4'], [.13, '#ffc27ab8'], [.35, '#ff95504d'], [1, '#ff7a3000']].forEach(([p, c]) => r.addColorStop(p, c));
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  }));
}
// 雪をかぶった針葉樹（3種類を横に並べる）
export function trees() {
  return tex(draw(768, 512, (g) => {
    for (let k = 0; k < 3; k++) {
      const cx = k * 256 + 128; let seed = k * 5000;
      const R = () => rnd(seed++);
      g.lineCap = 'round';
      g.strokeStyle = '#241f22'; g.lineWidth = 11; g.beginPath(); g.moveTo(cx, 510); g.lineTo(cx, 110); g.stroke();
      const wide = 104 - k * 16;
      for (let y = 26; y < 484; y += 6) {
        const t = (y - 26) / 458, half = wide * Math.pow(t, .82) * (.8 + .3 * R()) + 3;
        for (let j = 0; j < 9; j++) { // 枝：暗い葉の上に、垂れた雪
          const side = R() < .5 ? -1 : 1, len = half * (.35 + .65 * R()), droop = len * (.26 + .2 * R());
          const x1 = cx + side * len, y1 = y + droop, sh = 16 + R() * 26 + (side < 0 ? 12 : 0);
          g.strokeStyle = `rgb(${sh},${sh + 13 + R() * 9},${sh + 17})`; g.lineWidth = 3 + R() * 5;
          g.beginPath(); g.moveTo(cx, y); g.quadraticCurveTo(cx + side * len * .6, y + droop * .3, x1, y1); g.stroke();
          for (let q = .35; q < 1; q += .16) { // 小枝
            const px = cx + side * len * q, py = y + droop * q * q; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + side * 5 * R(), py + 8 + 8 * R()); g.stroke();
          }
          if (R() < .52) {
            const l = side < 0 ? 206 : 158, v = R() * 28; g.strokeStyle = `rgba(${l + v},${l + 8 + v},${l + 24 + v * .6},.93)`; g.lineWidth = 2.5 + R() * 4.5;
            const a = .3 + R() * .3; g.beginPath(); g.moveTo(cx + side * len * a, y - 3 + droop * a * a); g.quadraticCurveTo(cx + side * len * .75, y - 3 + droop * .45, x1, y1 - 3); g.stroke();
          }
        }
      }
    }
  }));
}
// 夜空にゆれる光の幕
export function aurora() {
  const W = 512, H = 128;
  return tex(pixels(W, H, (x, y, o) => {
    const u = x / W, v = 1 - y / H, foot = .18 + .22 * fbm(u * 3 + 3, 1, 3) + .08 * Math.sin(u * 9), k = v - foot;
    const ray = .45 + .55 * fbm(u * 46, v * .8 + 7, 3), a = k < 0 ? Math.exp(k * 40) : Math.exp(-k * 4.2), e = Math.min(1, u * 5, (1 - u) * 5) * Math.min(1, (1 - v) * 4) * a * ray, top = Math.min(1, Math.max(0, k * 2.4));
    o[0] = 255 * e * (.12 + .5 * top); o[1] = 255 * e * (.95 - .6 * top); o[2] = 255 * e * (.55 + .2 * top); o[3] = 255;
  }));
}
// 雪煙：もやもやした4種類の形
export function puffs() {
  const N = 128;
  return tex(pixels(N * 2, N * 2, (x, y, o) => {
    const k = (x >= N ? 1 : 0) + (y >= N ? 2 : 0), u = (x % N) / N - .5, v = (y % N) / N - .5;
    const d = Math.hypot(u, v) * 2, n = fbm(u * 5 + k * 17 + 40, v * 5 + 40, 5), n2 = fbm(u * 5 + k * 17 + 40.35, v * 5 + 39.6, 5);
    const a = Math.min(1, Math.max(0, (1 - d) * 1.9 + (n - .5) * 2.4 - .25)) * Math.min(1, (1 - d) * 5);
    o[0] = Math.min(255, Math.max(0, 128 + (n - n2) * 900)); o[1] = n * 255; o[2] = 0; o[3] = 255;
    o[2] = Math.max(0, a) * 255;
  }), { srgb: false });
}
export function trackBed() {
  return tex(draw(256, 256, (g) => {
    g.fillStyle = '#5d6370'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { const l = 60 + rnd(i) * 150; g.fillStyle = `rgb(${l},${l + 5},${l + 16})`; g.fillRect(rnd(i + 9e3) * 256, rnd(i + 2e4) * 256, 3 + rnd(i + 5) * 4, 2 + rnd(i + 6) * 3); }
    for (const y of [28, 156]) { g.fillStyle = '#2d2623'; g.fillRect(20, y, 216, 52); for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? '#3c322d' : '#b9c4d8'; g.fillRect(20 + rnd(i + y) * 200, y + rnd(i + y + 80) * 50, 16, 1.5); } }
  }), { repeat: true });
}
// 踏切の道：わだちの残る圧雪とアスファルト
export function road() {
  return tex(pixels(256, 128, (x, y, o) => {
    const v = y / 128, rut = Math.exp(-Math.pow((Math.abs(v - .28) - .09) * 26, 2)) + Math.exp(-Math.pow((Math.abs(v - .72) - .09) * 26, 2));
    const k = Math.min(1, rut * 1.2 + Math.max(0, fbm(x / 20, y / 20, 4) - .42) * 2.6), n = T[(y * 256 + x) & 65535] * 16;
    o[0] = 196 - 142 * k + n; o[1] = 206 - 148 * k + n; o[2] = 226 - 162 * k + n;
  }), { repeat: true });
}
// 古い板張り
export function planks() {
  return tex(pixels(256, 256, (x, y, o) => {
    const b = Math.floor(y / 32), g = fbm(x / 90 + b * 7, y / 3, 3), e = y % 32 < 2 ? .45 : 1, k = e * (.72 + .5 * g + .12 * rnd(b + 3)) * 235;
    o[0] = Math.min(255, k); o[1] = Math.min(255, k * .985); o[2] = Math.min(255, k * .96);
  }), { repeat: true });
}
// たたむ合図の帯
export function chevron() {
  const t = tex(draw(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64); g.fillStyle = '#ffc21a'; g.globalAlpha = .28; g.fillRect(0, 0, 64, 64); g.globalAlpha = 1;
    g.beginPath(); g.moveTo(0, 48); g.lineTo(32, 16); g.lineTo(64, 48); g.lineTo(64, 28); g.lineTo(32, -4); g.lineTo(0, 28); g.fill();
  }), { repeat: true }); return t;
}
// 車体に映りこむ景色
export function envMap(renderer) {
  const cv = draw(256, 128, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 128);
    [[0, '#263c68'], [.38, '#6d86b3'], [.5, '#c7c3c9'], [.53, '#8fa0c0'], [1, '#5a6d92']].forEach(([p, c]) => s.addColorStop(p, c));
    g.fillStyle = s; g.fillRect(0, 0, 256, 128);
  });
  const t = tex(cv); t.mapping = THREE.EquirectangularReflectionMapping;
  const p = new THREE.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return e;
}
