// 線路を曲げる仕組み。物はすべて「まっすぐな線路」の座標に置き、描く瞬間に画面側(GPU)でカーブに沿って曲げる
import * as THREE from '../vendor/three.module.min.js';
import { headingAt, gradeAt } from './physics.js';
import { CONFIG as C } from './config.js';
const N = 64, STEP = 8, BACK = 112;       // 後ろ112m〜前400mを8mきざみ
const table = new Float32Array(N * 4), origin = new Float32Array(2), rise = new Float32Array(N); // rise: 坂の高さ
export const BEND = { uBend: { value: table }, uBendO: { value: origin }, uBendY: { value: rise } };
export const BEND_GLSL = `
uniform vec4 uBend[${N}]; uniform vec2 uBendO; uniform vec4 uBendY[${N / 4}];
float riseAt(int i) { i = min(i, ${N - 1}); return uBendY[i / 4][i % 4]; }
vec4 bend(vec4 w) {
  if (uBendO.y < .5) return w;
  float d = -w.z - uBendO.x + ${BACK}.; int i = int(clamp(floor(d / ${STEP}.), 0., ${N - 1}.)); vec4 b = uBend[i]; float u = d - float(i) * ${STEP}.;
  float s = sin(b.z), c = cos(b.z), a = b.z + b.w * u, x = clamp(w.x, -60., 60.);
  vec2 p = b.xy + vec2(s, -c) * u + vec2(c, s) * .5 * b.w * u * u;
  return vec4(p.x + cos(a) * x + w.x - x, w.y + mix(riseAt(i), riseAt(i + 1), clamp(u / ${STEP}., 0., 1.)), p.y + sin(a) * x - uBendO.x, w.w);
}`;
// 霧のかかる物（＝空と影の計算を除くすべて）だけを曲げる。影はまっすぐな座標のまま計算するのでずれない
const K = THREE.ShaderChunk;
K.clipping_planes_pars_vertex += `\n#ifdef USE_FOG\n${BEND_GLSL}\n#endif\n`;
K.project_vertex = K.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', `
#ifdef USE_FOG
  mvPosition = viewMatrix * bend(modelMatrix * mvPosition);
#else
  mvPosition = modelViewMatrix * mvPosition;
#endif`);
for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'points']) Object.assign(THREE.ShaderLib[k].uniforms, BEND);

// s0 の地点を中心（曲がり0）にして、前後の線路の形を表にする
export function setBend(run, s0) {
  const h0 = headingAt(run, s0), h = (d) => headingAt(run, s0 + d) - h0, mid = BACK / STEP;
  const put = (i, x, z) => { const a = h(i * STEP - BACK), j = i * 4; table[j] = x; table[j + 1] = z; table[j + 2] = a; table[j + 3] = i === N - 1 || i === 0 ? 0 : (h((i + 1) * STEP - BACK) - a) / STEP; };
  let x = 0, z = 0; put(mid, 0, 0);
  for (let i = mid; i < N - 1; i++) { const a = h((i + .5) * STEP - BACK); x += Math.sin(a) * STEP; z -= Math.cos(a) * STEP; put(i + 1, x, z); }
  x = z = 0;
  for (let i = mid; i > 0; i--) { const a = h((i - .5) * STEP - BACK); x -= Math.sin(a) * STEP; z += Math.cos(a) * STEP; put(i - 1, x, z); }
  // 坂：車両のいる所の傾きを水平とみなし、そこからの上がり下がりを積む
  const g0 = gradeAt(run, s0), g = (d) => (gradeAt(run, s0 + d) - g0) * STEP * C.slope.look; rise[mid] = 0;
  for (let i = mid; i < N - 1; i++) rise[i + 1] = rise[i] + g((i + .5) * STEP - BACK);
  for (let i = mid; i > 0; i--) rise[i - 1] = rise[i] - g((i - .5) * STEP - BACK);
  origin[0] = s0; origin[1] = 1; return h0;
}
// 中心から d m 先の、横へのずれ
export const riseAt = (d) => rise[Math.round((d + BACK) / STEP)];
export const sideAt = (d) => table[Math.round((d + BACK) / STEP) * 4];
