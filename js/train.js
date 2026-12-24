// 架空のラッセル車（黒）と機関車（赤）。先頭の先端が z=0、後ろが +z
import * as THREE from '../vendor/three.module.min.js';

// 形をまとめて1つの描画にする。模様は面の向きに合わせて貼る
export function merge(parts) {
  const pos = [], nor = [], col = [], uv = [], c = new THREE.Color();
  for (const { g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } of parts) {
    const h = g.index ? g.toNonIndexed() : g.clone();
    if (!h.attributes.normal) h.computeVertexNormals();
    h.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    const P = h.attributes.position.array, N = h.attributes.normal.array; c.set(color);
    for (let i = 0; i < P.length; i += 3) {
      pos.push(P[i], P[i + 1], P[i + 2]); nor.push(N[i], N[i + 1], N[i + 2]); col.push(c.r, c.g, c.b);
      const ax = Math.abs(N[i]), ay = Math.abs(N[i + 1]), az = Math.abs(N[i + 2]);
      if (ay >= ax && ay >= az) uv.push(P[i] * .3, P[i + 2] * .3); else if (ax >= az) uv.push(P[i + 2] * .3, P[i + 1] * .3); else uv.push(P[i] * .3, P[i + 1] * .3);
    }
  }
  const o = new THREE.BufferGeometry(), A = (n, a, k) => o.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
  A('position', pos, 3); A('normal', nor, 3); A('color', col, 3); A('uv', uv, 2); return o;
}
export const box = (w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) => ({ g: new THREE.BoxGeometry(w, h, d), color, p: [x, y, z], r: [rx, ry, rz] });
export const cyl = (r, h, color, x, y, z, rx = 0, ry = 0, rz = 0, r2 = r, n = 10) => ({ g: new THREE.CylinderGeometry(r2, r, h, n), color, p: [x, y, z], r: [rx, ry, rz] });
// 角の丸い車体。x中心, y下端, z手前
function body(w, h, d, rad, color, x, y, z) {
  const s = new THREE.Shape(), a = w / 2;
  s.moveTo(-a, 0); s.lineTo(a, 0); s.lineTo(a, h - rad); s.quadraticCurveTo(a, h, a - rad, h); s.lineTo(-a + rad, h); s.quadraticCurveTo(-a, h, -a, h - rad);
  return { g: new THREE.ExtrudeGeometry(s, { depth: d - .1, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2, curveSegments: 5 }), color, p: [x, y, z + .05] };
}
const rail = (x, y, z0, z1, color, posts = 4) => {
  const a = [cyl(.03, z1 - z0, color, x, y, (z0 + z1) / 2, Math.PI / 2, 0, 0, .03, 6)];
  for (let i = 0; i <= posts; i++) a.push(cyl(.025, .75, color, x, y - .37, z0 + (z1 - z0) * i / posts, 0, 0, 0, .025, 5));
  return a;
};

// 粉雪をかぶった鉄の材質
export function metal(grime, env) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, map: grime, roughnessMap: grime, roughness: .75, metalness: .32, envMap: env, envMapIntensity: .9, side: THREE.DoubleSide });
  // 上を向いた面に粉雪を積もらせる
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying float vUp;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vUp = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying float vUp;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gr = texture2D(map, vP.xz * .23 + vP.y * .1).r + .5 * texture2D(map, vP.xz * .9).r;
        float sn = smoothstep(.45, .95, vUp) * smoothstep(1.12, 1.3, gr + abs(vP.x) * .05);
        sn = max(sn, smoothstep(.6, 0., vP.y - gr * .55 + .25) * .55);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .89, .97), sn);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1., sn);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - sn;');
  };
  return mat;
}

export function buildTrain(mat) {
  const K = '#1c1e22', K2 = '#2c3036', R = '#a81e17', R2 = '#751511', Y = '#e0a010', G = '#5b616b', W = '#d9cdb4', STEEL = '#777e88';
  const p = [];
  // ---- ラッセル車 ----
  p.push(box(2.3, .5, 6.9, '#101114', 0, .6, 5.7), body(2.7, 2.0, 5.3, .55, K, 0, .85, 3.35));
  for (let i = 0; i < 7; i++) p.push(box(2.3, .04, .06, K2, 0, 2.87, 3.75 + i * .75));                    // 屋根の継ぎ目
  for (const x of [-1, 1]) {
    p.push(...rail(x * 1.32, 3.25, 5.9, 8.4, STEEL, 3));
    p.push(box(.05, .1, 4.9, Y, x * 1.4, 1.55, 6));
    p.push(cyl(.21, .34, K2, x * .72, 3.62, 3.75, Math.PI / 2, 0, 0, .25, 14));                            // 前照灯
    for (let i = 0; i < 3; i++) p.push(cyl(.42, .16, '#25272c', x * .75, .3, 4.4 + i * 1.25, 0, 0, Math.PI / 2, .42, 16));
  }
  p.push(body(1.95, .95, 1.75, .28, K2, 0, 2.7, 3.85));                                                  // 見張り台
  p.push(box(2.12, .07, 1.95, K, 0, 3.7, 4.7), cyl(.05, .5, STEEL, -.6, 3.95, 5.1), box(.7, .06, .8, K2, .35, 2.93, 7.6), cyl(.18, .3, K2, -.6, 3, 7.3));
  p.push(cyl(.1, .16, '#40300a', .6, 3.8, 5.2));
  // ---- 機関車 ----
  p.push(box(2.3, .5, 9.4, '#101114', 0, .6, 13.5), box(2.85, .16, 9.5, G, 0, 1.05, 13.5));
  p.push(body(1.75, 1.45, 4.9, .3, R, 0, 1.1, 9.0), box(1.8, .13, 4.85, W, 0, 1.62, 11.45));
  for (const x of [-1, 1]) {
    p.push(...rail(x * 1.34, 2.05, 8.95, 13.7, W, 5));
    for (let i = 0; i < 4; i++) { p.push(box(.03, .62, .85, R2, x * .9, 2.02, 9.7 + i * 1.08)); for (let j = 0; j < 5; j++) p.push(box(.05, .035, .74, K, x * .91, 1.8 + j * .11, 9.7 + i * 1.08)); }
    for (let i = 0; i < 4; i++) p.push(cyl(.45, .16, '#25272c', x * .75, .32, 10.2 + i * 2.1, 0, 0, Math.PI / 2, .45, 16));
  }
  for (const z of [10.0, 11.5]) {                                                                      // 放熱ファン
    p.push(cyl(.56, .12, K, 0, 2.6, z, 0, 0, 0, .54, 22), cyl(.13, .16, STEEL, 0, 2.64, z));
    for (let i = 0; i < 4; i++) p.push(box(1.02, .025, .05, STEEL, 0, 2.68, z, 0, i * Math.PI / 4));
  }
  p.push(cyl(.17, .55, '#17181b', .35, 2.8, 12.7, 0, 0, 0, .2, 12), box(.6, .1, .6, R2, -.4, 2.6, 12.9));
  p.push(body(2.75, 2.45, 2.7, .4, R, 0, 1.1, 13.9), box(2.8, .14, 2.72, W, 0, 1.72, 15.25));
  p.push(box(3.0, .08, 3.0, R2, 0, 3.6, 15.25), box(.8, .1, .9, K2, .5, 3.68, 14.8));
  p.push(cyl(.05, .6, STEEL, -.8, 3.78, 14.4, Math.PI / 2, 0, 0, .13), cyl(.05, .45, STEEL, -.55, 3.78, 14.4, Math.PI / 2, 0, 0, .12)); // 警笛
  p.push(body(2.2, .95, 1.6, .25, R, 0, 1.1, 16.6));
  const group = new THREE.Group(), add = (parts, parent = group, m = mat) => { const o = new THREE.Mesh(merge(parts), m); o.castShadow = true; o.receiveShadow = m === mat; parent.add(o); return o; };
  add(p);
  // 明かり
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lit = [];
  for (const x of [-.62, 0, .62]) { lit.push(box(.5, .46, .02, '#ffcf7a', x, 3.2, 5.62)); lit.push(box(.5, .46, .02, '#ffcf7a', x, 3.2, 3.83)); }
  for (const x of [-.65, .65]) lit.push(box(.85, .7, .02, '#ffc66b', x, 2.95, 13.88));
  for (const x of [-1, 1]) lit.push(cyl(.17, .03, '#fff3d0', x * .72, 3.62, 3.57, Math.PI / 2));
  const lights = add(lit, group, glow); lights.castShadow = false;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffb020' })); beacon.position.set(.6, 3.95, 5.2); group.add(beacon);

  // ---- 爪（先頭の雪かき）---- 反りのある鉄板
  const plow = new THREE.Group(); group.add(plow);
  const blade = (x) => {
    const U = 12, V = 9, P = [], I = [];
    for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
      const u = i / U, v = j / V;
      P.push(x * (.04 + 1.86 * u), .1 + (1.75 + .85 * u) * v, 3.3 * u + .95 * Math.sin(v * Math.PI * .62) * (1 - .35 * u) - .35 * v * v);
    }
    for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = j * (U + 1) + i, b = a + U + 1; x > 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const pp = [box(.09, .12, 1.2, Y, 0, 1.85, 1.15, .1)];
  for (const x of [-1, 1]) {
    pp.push({ g: blade(x), color: '#3a3f47' }, box(.12, .1, 3.0, '#23262b', x * .95, .5, 2.6, 0, x * .5));
    for (let i = 0; i < 6; i++) { const u = (i + .5) / 6; pp.push(box(.1, .1, .64, i % 2 ? Y : K, x * (.04 + 1.86 * u), 1.9 + .85 * u, 3.3 * u + .55 - .15 * u, 0, x * .52)); }
  }
  add(pp, plow);
  // ---- 翼 ---- 付け根で回って開く
  const wings = [-1, 1].map((x) => {
    const w = new THREE.Group(); w.position.set(x * 1.72, 0, 3.7); group.add(w);
    const q = [box(.09, 1.75, 3.5, '#3a3f47', 0, 1.65, 1.75), cyl(.08, 1.9, STEEL, 0, 1.65, 0), cyl(.05, 2.1, STEEL, -x * .35, 1.5, 1.5, Math.PI / 2, 0, -x * .25)];
    for (let i = 0; i < 7; i++) q.push(box(.13, .15, .5, i % 2 ? K : Y, 0, 2.55, .25 + i * .5));
    for (const y of [1.15, 1.9]) q.push(box(.14, .07, 3.4, '#23262b', 0, y, 1.75));
    add(q, w); return w;
  });
  group.userData = {
    beacon,
    setFold(f) { const e = f * f * (3 - 2 * f); plow.position.y = e * .55; plow.rotation.x = e * .05; wings.forEach((w, i) => { w.rotation.y = (i ? 1 : -1) * (.6 * (1 - e) - .02); w.position.y = e * .3; }); },
  };
  group.userData.setFold(0);
  return group;
}

// ---- 架空の始発列車（3両）---- 先頭が z=0、後ろが +z
export function buildFirstTrain(mat) {
  const CR = '#d8cfb8', GR = '#1f5a48', D = '#15171b', L = 15, p = [], lit = [];
  for (let c = 0; c < 3; c++) {
    const z = c * (L + .7) + .3;
    p.push(body(2.75, 2.75, L, .5, CR, 0, .95, z), box(2.86, .75, L - .1, GR, 0, 1.45, z + L / 2), box(2.86, .1, L - .1, GR, 0, 3.12, z + L / 2), box(2.3, .55, L - .6, D, 0, .6, z + L / 2));
    for (let i = 0; i < 3; i++) p.push(box(1.5, .28, 2.2, '#8a8f98', 0, 3.8, z + 3 + i * 4.4));
    for (const x of [-1, 1]) for (let i = 0; i < 6; i++) lit.push(box(.03, .8, 1.5, i % 3 === 1 ? '#ffdf9e' : '#ffd080', x * 1.425, 2.45, z + 1.6 + i * 2.35));
    if (c) p.push(box(1.5, 2.2, .8, D, 0, 2.0, z - .4));
  }
  p.push(box(2.3, 1.05, .1, '#0d1420', 0, 2.6, .27), box(2.5, .5, .12, GR, 0, 1.45, .26), box(1.9, .5, .5, '#2a2e35', 0, .55, .3));
  for (const x of [-1, 1]) { lit.push(cyl(.17, .05, '#fff6dc', x * .95, 1.75, .2, Math.PI / 2, 0, 0, .17, 14)); p.push(cyl(.05, 1, D, x * .5, 2.6, .2, 0, 0, x * .5, .05, 5)); }
  lit.push(cyl(.15, .05, '#fff6dc', 0, 3.45, .22, Math.PI / 2, 0, 0, .15, 14), box(1.0, .2, .03, '#ffb84d', 0, 3.18, .2));
  const g = new THREE.Group(), m = new THREE.Mesh(merge(p), mat); m.castShadow = m.receiveShadow = true;
  g.add(m, new THREE.Mesh(merge(lit), new THREE.MeshBasicMaterial({ vertexColors: true }))); return g;
}

// ---- 人と雪だるま ---- 足元が y=0、正面が -z
const ball = (r, color, x, y, z, sx = 1, sy = 1, sz = 1) => ({ g: new THREE.SphereGeometry(r, 14, 10), color, p: [x, y, z], s: [sx, sy, sz] });
export const PERSON = {
  coat: () => merge([cyl(.27, .72, '#fff', 0, 1.02, 0, 0, 0, 0, .19, 12), ball(.2, '#fff', 0, 1.38, 0, 1.12, .55, .85), cyl(.075, .58, '#fff', -.26, 1.12, -.02, 0, 0, -.14, .07, 8)]),
  arm: () => merge([cyl(.07, .5, '#fff', 0, .25, 0, 0, 0, 0, .065, 8)]),   // 根元が原点。上へ伸びる
  rest: () => merge([cyl(.075, .68, '#23262e', -.1, .34, 0, 0, 0, 0, .085, 8), cyl(.075, .68, '#23262e', .1, .34, 0, 0, 0, 0, .085, 8), ball(.09, '#17181c', -.1, .06, -.05, 1, .6, 1.6), ball(.09, '#17181c', .1, .06, -.05, 1, .6, 1.6),
    ball(.125, '#d9a583', 0, 1.6, 0, .92, 1.08, .95), cyl(.13, .1, '#8f2f2a', 0, 1.46, 0, 0, 0, 0, .12, 12), ball(.14, '#2b2f3d', 0, 1.67, .012, 1, .85, 1.02), ball(.045, '#dfe5ee', 0, 1.82, .01),
    ball(.016, '#1a1412', -.045, 1.62, -.118), ball(.016, '#1a1412', .045, 1.62, -.118), box(.07, .012, .01, '#7a3a2c', 0, 1.55, -.115)]),
  snowman: () => {
    const lump = (r, y, k) => { const g = new THREE.SphereGeometry(r, 22, 16), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.sin(P.getX(i) * 19 + k) * Math.cos(P.getY(i) * 17 + P.getZ(i) * 13); P.setXYZ(i, P.getX(i) * (1 + a * .035), P.getY(i) * (.93 + a * .02), P.getZ(i) * (1 + a * .035)); } g.computeVertexNormals(); return { g, color: '#f2f6ff', p: [0, y, 0] }; };
    const p = [lump(.52, .45, 1), lump(.37, 1.18, 4), ball(.14, '#2b2f3d', 0, 1.56, .02, 1.25, .7, 1.25), ball(.05, '#dfe5ee', 0, 1.68, .02), cyl(.055, .3, '#e2721f', 0, 1.16, -.47, -Math.PI / 2, 0, 0, .008, 8)];
    for (const x of [-1, 1]) p.push(ball(.045, '#14161a', x * .13, 1.29, -.33), cyl(.018, .55, '#4a3527', x * .68, .85, 0, 0, 0, -x * 1.05, .012, 5), cyl(.012, .16, '#4a3527', x * .88, .99, 0, 0, 0, x * .1, .01, 5));
    for (let i = -2; i < 3; i++) p.push(ball(.022, '#14161a', i * .06, 1.03 + i * i * .012, -.36)); for (const y of [.4, .6]) p.push(ball(.04, '#14161a', 0, y, -.52));
    p.push(cyl(.3, .1, '#a32a22', 0, .88, 0, 0, 0, 0, .3, 16), box(.1, .34, .05, '#a32a22', .14, .7, -.42, -.15)); return merge(p);
  },
};
