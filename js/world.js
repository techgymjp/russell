// 景色・線路・雪の壁・車両
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG as C } from './config.js';

const HALF = 1.9;                 // 線路の溝の半分の幅
const GROUND = 0.5;               // まわりの雪原の高さ（レール面=0）
const rnd = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// 色つきの形をまとめて1つの描画にする（スマホ向けに描画回数を減らす）
function merge(parts) {
  const pos = [], nor = [], col = [], c = new THREE.Color();
  for (const { g, color, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } of parts) {
    const h = g.index ? g.toNonIndexed() : g.clone();
    h.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    h.computeVertexNormals();
    pos.push(...h.attributes.position.array); nor.push(...h.attributes.normal.array);
    c.set(color);
    for (let i = 0; i < h.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
const box = (w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) =>
  ({ g: new THREE.BoxGeometry(w, h, d), color, p: [x, y, z], r: [rx, ry, rz] });

function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
function snowTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#eef3fb'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = rnd(i) * w, y = rnd(i + 500) * h, r = 4 + rnd(i + 900) * 14;
      g.fillStyle = i % 2 ? 'rgba(170,192,226,.16)' : 'rgba(255,255,255,.28)';
      for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
        g.beginPath(); g.ellipse(x + ox, y + oy, r, r * 0.45, 0, 0, 7); g.fill();
      }
    }
  }, true);
}

// ---- 架空のラッセル車（黒）と機関車（赤）。先頭の先端が z=0、後ろが +z ----
function buildTrain() {
  const K = '#23262e', K2 = '#3a4150', R = '#c5281f', R2 = '#8f1a16', S = '#e9f0fb', Y = '#ffd35a', G = '#59606d';
  const parts = [];
  // くさび形の雪かき：左右の板を前で合わせる
  const wedge = new THREE.BufferGeometry();
  const V = [[0, .12, 0], [-1.75, .12, 3], [-1.95, 2.5, 3.5], [0, 2.1, 1.5], [1.75, .12, 3], [1.95, 2.5, 3.5]];
  const tri = [[0, 2, 1], [0, 3, 2], [0, 4, 5], [0, 5, 3], [3, 5, 2]];
  wedge.setAttribute('position', new THREE.Float32BufferAttribute(tri.flat().flatMap(i => V[i]), 3));
  parts.push({ g: wedge, color: '#3c4350' });
  parts.push(box(.12, 2.6, .12, Y, 0, 1.15, .72, .62));                       // 先端の黄色い縁
  for (const x of [-1, 1]) {
    parts.push(box(.1, 1.9, 2.6, '#4a5260', x * 2.0, 1.25, 4.5, 0, x * -.12));  // 横の翼
    parts.push(box(.12, .12, 2.6, Y, x * 2.0, 2.2, 4.5, 0, x * -.12));
  }
  parts.push(box(2.7, 1.9, 5, K, 0, 1.75, 6.0), box(2.8, .18, 5.2, K2, 0, 2.8, 6.0), box(1.5, .1, 2.2, S, .3, 2.92, 7.3));
  parts.push(box(2.0, .75, 1.7, K2, 0, 3.2, 5.0), box(2.1, .14, 1.8, S, 0, 3.64, 5.0));
  parts.push(box(1.6, .36, .05, Y, 0, 3.25, 5.88));                            // 見張り窓の明かり
  parts.push(box(2.3, .6, 6.8, '#171a20', 0, .55, 5.6));
  // 機関車
  parts.push(box(2.3, .6, 9, '#171a20', 0, .55, 13.6));
  parts.push(box(2.75, .3, 9.2, G, 0, 1.0, 13.6));
  parts.push(box(1.75, 1.35, 4.6, R, 0, 1.8, 11.6), box(.9, .1, 2.6, S, .3, 2.52, 12.4));
  parts.push(box(.5, .5, .5, '#1b1e25', 0, 2.8, 10.7));
  parts.push(box(1.78, .14, 4.62, '#f3e6c8', 0, 1.5, 11.6));
  parts.push(box(2.7, 2.3, 2.6, R, 0, 2.3, 15.2), box(2.9, .2, 2.9, R2, 0, 3.52, 15.2), box(2.1, .12, 2.0, S, 0, 3.66, 15.0));
  parts.push(box(2.72, .14, 2.62, '#f3e6c8', 0, 1.7, 15.2));
  parts.push(box(.85, .7, .05, Y, -.6, 2.75, 16.52), box(.85, .7, .05, Y, .6, 2.75, 16.52));
  parts.push(box(.05, .7, 1.4, Y, -1.37, 2.75, 15.2), box(.05, .7, 1.4, Y, 1.37, 2.75, 15.2));
  parts.push(box(2.2, .9, 1.4, R, 0, 1.55, 17.2), box(2.1, .1, 1.3, S, 0, 2.05, 17.2));
  parts.push(box(.22, .22, .06, '#ff5a3c', -.8, 1.55, 17.93), box(.22, .22, .06, '#ff5a3c', .8, 1.55, 17.93));
  const mesh = new THREE.Mesh(merge(parts), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));
  const group = new THREE.Group(); group.add(mesh);
  // 前照灯の光（板を重ねただけの軽い表現）
  const glow = canvasTex(64, 128, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = y / h, dx = (x / w - .5) / (.1 + .3 * (1 - t));
      const a = Math.max(0, 1 - dx * dx) * Math.pow(t, 1.3) * Math.min(1, (1 - t) * 4);
      const i = (y * w + x) * 4; im.data[i] = 255; im.data[i + 1] = 226; im.data[i + 2] = 160; im.data[i + 3] = a * 120;
    }
    g.putImageData(im, 0, 0);
  });
  const light = new THREE.Mesh(new THREE.PlaneGeometry(13, 42),
    new THREE.MeshBasicMaterial({ map: glow, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  light.rotation.x = -Math.PI / 2; light.position.set(0, GROUND + .06, -20.5);
  group.add(light); group.userData.light = light;
  return group;
}

// ---- 雪の壁 ---- 四方が切り立った雪の山
function snowBlock(x0, x1, len, depth, seed, taper) {
  const nx = 6, nz = Math.max(3, Math.round(len / 2));
  const us = [0, .001], vs = [0, .001];
  for (let i = 1; i < nx; i++) us.push(i / nx);
  for (let i = 1; i < nz; i++) vs.push(i / nz);
  us.push(.999, 1); vs.push(.999, 1);
  const pos = [], idx = [], W = us.length, H = vs.length;
  vs.forEach((v, j) => us.forEach((u, i) => {
    const edge = i === 0 || j === 0 || i === W - 1 || j === H - 1;
    const bump = .86 + .28 * rnd(seed + i * 7.3 + j * 13.7);
    let h = edge ? 0 : depth * bump * taper(u);
    const jx = edge ? 0 : (rnd(seed + i + j * 31) - .5) * .3;
    pos.push(x0 + (x1 - x0) * u + jx, h, -len * v);
  }));
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) {
    const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const n = g.toNonIndexed(); n.computeVertexNormals();
  return n;
}

export function createWorld(scene, Q, run) {
  const FOG = '#5872a6';
  scene.fog = new THREE.Fog(FOG, 45, 330);
  scene.background = new THREE.Color(FOG);
  scene.add(new THREE.HemisphereLight('#a9c4ff', '#40558c', 2.1));
  const sun = new THREE.DirectionalLight('#dfe9ff', 1.7); sun.position.set(-5, 8, 5); scene.add(sun);

  const follow = new THREE.Group(); scene.add(follow);   // 車両と一緒に進むもの

  // 空：上は濃い青、地平は薄い雪明かり
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1500, 700), new THREE.MeshBasicMaterial({
    fog: false, depthWrite: false, map: canvasTex(4, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#0f1c44'); gr.addColorStop(.35, '#2a4280'); gr.addColorStop(.62, FOG); gr.addColorStop(1, FOG);
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }) }));
  sky.position.set(0, 140, -520); sky.renderOrder = -2; follow.add(sky);
  // 遠くの山なみ
  const ridge = new THREE.Shape(); ridge.moveTo(-420, 0);
  for (let i = 0; i <= 42; i++) ridge.lineTo(-420 + i * 20, 22 + 46 * rnd(i + 3) * (0.5 + Math.abs(i - 21) / 28));
  ridge.lineTo(420, 0);
  const hills = new THREE.Mesh(new THREE.ShapeGeometry(ridge), new THREE.MeshBasicMaterial({ color: '#4a639a', fog: false }));
  hills.position.set(0, -4, -480); hills.renderOrder = -1; follow.add(hills);

  // 雪原（左右）と、これからかく線路の上の雪。模様をずらして進んで見せる
  const LEN = 420, TILE = 9, scrolls = [];
  const snowMat = (rx, ry) => { const t = snowTex(); t.repeat.set(rx, ry); return new THREE.MeshLambertMaterial({ map: t, color: '#7088c0' }); };
  const ground = (x0, x1, y, zc, len, mat, parent) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, len), mat);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, zc); parent.add(m); return m;
  };
  const sideMat = snowMat(130 / TILE, LEN / TILE); scrolls.push([sideMat.map, TILE]);
  ground(-HALF - 130, -HALF, GROUND, -LEN / 2 + 40, LEN, sideMat, follow);
  ground(HALF, HALF + 130, GROUND, -LEN / 2 + 40, LEN, sideMat, follow);
  const cliffMat = new THREE.MeshLambertMaterial({ color: '#5f78b2' });
  for (const x of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(LEN, GROUND + .3), cliffMat);
    m.rotation.y = -x * Math.PI / 2; m.position.set(x * HALF, GROUND / 2 - .15, -LEN / 2 + 40); follow.add(m);
  }
  const bedTile = 2.4;
  const bedTex = canvasTex(64, 64, (g) => {
    g.fillStyle = '#7f8fae'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#a8b8d6' : '#5f6c88'; g.fillRect(rnd(i) * 64, rnd(i + 70) * 64, 3, 2); }
    g.fillStyle = '#3f3632'; g.fillRect(6, 8, 52, 13); g.fillRect(6, 40, 52, 13);
    g.fillStyle = '#6c5d55'; g.fillRect(6, 8, 52, 3); g.fillRect(6, 40, 52, 3);
  }, true);
  bedTex.repeat.set(1, LEN / bedTile); scrolls.push([bedTex, bedTile]);
  ground(-HALF, HALF, -.22, -LEN / 2 + 40, LEN, new THREE.MeshLambertMaterial({ map: bedTex }), follow);
  const railMat = new THREE.MeshLambertMaterial({ color: '#c9d4e8' });
  for (const x of [-.62, .62]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(.1, .2, LEN), railMat); m.position.set(x, -.12, -LEN / 2 + 40); follow.add(m);
  }
  const cover = new THREE.Group(); scene.add(cover);
  const coverMat = snowMat(HALF * 2 / TILE, 330 / TILE); scrolls.push([coverMat.map, TILE]);
  ground(-HALF, HALF, C.snow.trackDepth, -165, 330, coverMat, cover);
  const lip = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, .6), cliffMat); lip.position.y = C.snow.trackDepth - .3; cover.add(lip);

  // 木と電柱：同じ物を前へ送り直して使い回す
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const cone = (r, h) => new THREE.ConeGeometry(r, h, 6);
  const tree = merge([
    { g: new THREE.CylinderGeometry(.18, .25, 1.4, 5), color: '#3a2f38', p: [0, .7, 0] },
    { g: cone(1.7, 2.8), color: '#2b4a63', p: [0, 2.3, 0] }, { g: cone(1.35, 1.8), color: '#dfe9fa', p: [0, 3.1, 0] },
    { g: cone(1.25, 2.4), color: '#2f5069', p: [0, 4.0, 0] }, { g: cone(.95, 1.7), color: '#eef4ff', p: [0, 4.75, 0] }]);
  const pole = merge([box(.18, 7, .18, '#39415a', 0, 3.5, 0), box(1.7, .13, .13, '#39415a', 0, 6.3, 0), box(1.7, .08, .16, '#e6eefb', 0, 6.41, 0)]);
  const repeated = (geo, count, gap, place) => {
    const im = new THREE.InstancedMesh(geo, lambert, count); im.frustumCulled = false; scene.add(im);
    let last = null;
    return (s) => {
      const base = Math.floor((s - 26) / gap); if (base === last) return; last = base;
      for (let i = 0; i < count; i++) { place(base + i); im.setMatrixAt(i, m4.compose(p3, q, s3)); }
      im.instanceMatrix.needsUpdate = true;
    };
  };
  const tgap = 270 / Q.trees;
  const props = [
    repeated(tree, Q.trees, tgap, (n) => {
      const side = rnd(n) < .5 ? -1 : 1, k = .8 + rnd(n + .3) * .9;
      p3.set(side * (11 + rnd(n + .6) * rnd(n + .8) * 60), GROUND - .2, -n * tgap); s3.set(k, k, k); q.setFromAxisAngle(up, rnd(n) * 6);
    }),
    repeated(pole, 8, 38, (n) => { p3.set(-6.4, GROUND - .2, -n * 38); s3.set(1, 1, 1); q.identity(); }),
  ];

  // 雪の壁。真ん中は車両が進んだぶんだけ削れ、左右の土手は残る
  const wallMat = new THREE.MeshLambertMaterial({ color: '#eef4ff', emissive: '#26304e', flatShading: true });
  const walls = run.walls.map((w) => {
    const g = new THREE.Group(); g.position.z = -w.start; scene.add(g);
    const core = new THREE.Mesh(snowBlock(-HALF, HALF, w.length, w.depth, w.i * 100 + 1, () => 1), wallMat);
    core.position.z = -w.length;                       // 奥の端を支点にして縮める
    core.geometry.translate(0, 0, w.length);
    g.add(core);
    const edge = Math.max(.7, w.depth);
    g.add(new THREE.Mesh(snowBlock(-HALF - 11, -HALF, w.length, edge, w.i * 100 + 37, (u) => Math.pow(u, .7)), wallMat));
    g.add(new THREE.Mesh(snowBlock(HALF, HALF + 11, w.length, edge, w.i * 100 + 71, (u) => Math.pow(1 - u, .7)), wallMat));
    return { g, core, w };
  });

  const train = buildTrain(); scene.add(train);

  return {
    train,
    update(s, far) {
      train.position.z = -s; follow.position.z = -s; cover.position.z = -far - 1.2;
      for (const [t, tile] of scrolls) t.offset.y = ((t === coverMat.map ? far + 1.2 : s - 40) / tile) % 1;
      for (const f of props) f(s);
      for (const { g, core, w } of walls) {
        g.visible = w.end > s - 40 && w.start < s + 330;
        if (!g.visible) continue;
        const left = (w.end - w.front) / w.length;
        core.visible = left > .002; core.scale.z = Math.max(.002, left);
      }
    },
  };
}
