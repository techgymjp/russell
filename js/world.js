// 景色・線路・雪の壁・踏切・ポイント
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG as C } from './config.js';
import * as X from './textures.js';
import { setBend } from './bend.js';
import { gradeAt } from './physics.js';
import { buildTrain, buildFirstTrain, metal, PERSON, merge, box, cyl } from './train.js';
const { rnd, noise, fbm, FOG } = X;

const HALF = 1.9;                 // 線路の溝の半分の幅
const GROUND = 0.5;               // まわりの雪原の高さ（レール面=0）

// 自然な丸みと荒れのある雪の山。四方は切り立つ
function snowBlock(x0, x1, len, depth, seed, taper) {
  const nx = Math.max(8, Math.round((x1 - x0) * 2)), nz = Math.max(6, Math.round(len * 1.6));
  const us = [0, .004, .02], vs = [0, .3 / len * .1, .3 / len];
  for (let i = 1; i < nx; i++) us.push(i / nx);
  for (let i = 1; i < nz; i++) { const v = i / nz; if (v * len > .45 && v * len < len - .45) vs.push(v); }
  us.push(.98, .996, 1); vs.push(1 - .3 / len, 1 - .03 / len, 1);
  const W = us.length, H = vs.length, pos = [], uv = [], idx = [];
  vs.forEach((v, j) => us.forEach((u, i) => {
    const X0 = x0 + (x1 - x0) * u, Z = len * v, e = Math.min(i, W - 1 - i, j, H - 1 - j);
    const top = depth * taper(u) * (.8 + .36 * fbm(X0 * .55 + seed, Z * .5, 3)) + .1 * (noise(X0 * 3 + seed, Z * 3) - .5);
    const y = e === 0 ? -.1 : e === 1 ? top * .8 : e === 2 ? top * .97 : top;
    const face = e < 2 ? (noise(X0 * 2 + seed, Z * 2 + y) - .5) * .35 : 0; // 切り口の荒れ
    pos.push(X0 + (i < 2 || i > W - 3 ? face * .4 : 0), y, -Z + (j < 2 ? face : 0)); uv.push(X0 / 3.2, (Z + (j < 3 ? -y : y)) / 3.2);
  }));
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, c = a + W; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

export function createWorld(scene, Q, renderer, first) {
  scene.fog = new THREE.Fog(FOG, 35, 330); scene.background = new THREE.Color(FOG);
  const hemi = new THREE.HemisphereLight('#a8c0ee', '#5b6885', 1.55); scene.add(hemi);
  const follow = new THREE.Group(); scene.add(follow);   // 車両と一緒に進むもの
  // 地平からの弱い朝の光。車両のまわりだけ影を落とす
  const sun = new THREE.DirectionalLight('#ffe3d0', 2.1); sun.position.set(-22, 17, -9); sun.target.position.set(0, 0, 0); follow.add(sun, sun.target);
  sun.castShadow = Q.shadow > 0;
  if (Q.shadow) { sun.shadow.mapSize.set(Q.shadow, Q.shadow); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 24, bottom: -24, near: 1, far: 70 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .06; }
  // 前照灯
  const lamp = new THREE.SpotLight('#ffd9a0', 90, 110, .3, .85, 1.05); lamp.position.set(0, 3.7, 3); lamp.target.position.set(0, .2, -26); follow.add(lamp, lamp.target);

  const [night, dawnTex] = X.skies(), uDawn = { value: 0 }, uHaze = { value: 0 }, uFogC = { value: scene.fog.color };
  const skyMat = new THREE.MeshBasicMaterial({ map: night, fog: false, depthWrite: false, toneMapped: false });
  skyMat.onBeforeCompile = (s) => { // 夜明け前から朝焼けへ溶けこませる
    s.uniforms.uDawn = uDawn; s.uniforms.uHaze = uHaze; s.uniforms.uFogC = uFogC; s.uniforms.uMap2 = { value: dawnTex };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDawn, uHaze; uniform vec3 uFogC; uniform sampler2D uMap2;')
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uMap2, vMapUv).rgb, uDawn); diffuseColor.rgb = mix(diffuseColor.rgb, uFogC / max(diffuse, vec3(.05)), uHaze);');
  };
  const disc = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), new THREE.MeshBasicMaterial({ map: X.sunGlow(), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, toneMapped: false }));
  disc.renderOrder = -1; disc.visible = false; follow.add(disc);
  for (const m of [night, dawnTex]) m.wrapS = THREE.MirroredRepeatWrapping; // カーブで向きが変わると、遠くの山が横へ流れる
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(480, 400), skyMat);
  sky.position.set(0, 113, -520); sky.renderOrder = -2; follow.add(sky);
  const around = new THREE.Group(); follow.add(around); // 後ろや横を映すときだけ使う、まわりの空
  for (let i = 0; i < 4; i++) { const k = sky.clone(), a = i * Math.PI / 2; k.position.set(Math.sin(a) * 524, 113, -Math.cos(a) * 524); k.rotation.y = -a; k.scale.x = i % 2 ? -2.25 : 2.25; k.renderOrder = -3; around.add(k); }

  const bump = X.snowNormal();
  const snowMat = (color, ns = .9, rx = 1, ry = 1) => {
    const n = bump.clone(); n.needsUpdate = true; n.repeat.set(rx, ry);
    return new THREE.MeshLambertMaterial({ color, normalMap: n, normalScale: new THREE.Vector2(ns, ns) });
  };
  let run = first, look = first.R.look, time = 0;
  // ---- 雪原 ---- 起伏のある地面を1枚作り、前へ送り直して使い回す
  const P = 120, xs = [HALF, HALF + .05, 2.4, 3, 3.8, 4.8, 6, 7.5, 9.5, 12, 15, 19, 24, 30, 38, 48, 62, 80, 105, 140], NZ = 60;
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const hill = (x, z) => {
    const a = Math.abs(x), far = Math.min(1, Math.max(0, (a - 9) / 40));
    const berm = Math.exp(-Math.pow((a - 3.7) / 1.3, 2)) * (.35 + .75 * noise(z / 7.5 + (x > 0 ? 40 : 0), 3, 16));   // 線路わきの雪の土手
    const bank = look.bank ? look.bank * smooth(5.3, 8, a) * (.82 + .36 * noise(z / 6 + 9, x > 0 ? 3 : 8, 20)) : 0; // 線路の両側にそびえる雪の壁
    const wet = look.water === 'sea' ? smooth(10, 17, x) : look.water === 'ice' ? smooth(14, 24, a) * (1 - smooth(75, 110, a)) : 0; // 水辺へ下がる
    return -6 * wet + (1 - wet) * (GROUND - .06 + berm + bank + .5 * Math.min(1, (a - HALF) / 6) * fbm(x / 9 + 50, z / 7.5, 3, 0, 16) + far * look.hills * Math.pow(fbm(x / 34 + 9, z / 30, 3, 0, 4), 2));
  };
  const flat = { value: [new THREE.Vector4(1e5, 1, 0, 3), new THREE.Vector4(1e5, 1, 0, 3), new THREE.Vector4(1e5, 1, 0, 3), new THREE.Vector4(1e5, 1, 0, 3)] };
  const groundMat = snowMat('#c3d0e8', 1.2);
  groundMat.onBeforeCompile = (s) => { // 踏切とポイントの所は平らにならす
    s.uniforms.uFlat = flat;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uFlat[4];')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float wz = (modelMatrix * vec4(position, 1.)).z;
        for (int i = 0; i < 4; i++) { float k = smoothstep(uFlat[i].y + uFlat[i].w, uFlat[i].y, abs(wz - uFlat[i].x)) * max(step(uFlat[i].z, 0.), smoothstep(60., 30., abs(position.x)) * step(-.6, position.y)); transformed.y = mix(transformed.y, uFlat[i].z, k); }`);
  };
  const side = (dir) => {
    const pos = [], nor = [], uv = [], idx = [], W = xs.length, n = new THREE.Vector3();
    for (let j = 0; j <= NZ; j++) xs.forEach((x, i) => {
      const X0 = x * dir, Z = j / NZ * P, h = i === 0 ? -.3 : hill(X0, Z), e = .3;
      n.set(hill(X0 - e, Z) - hill(X0 + e, Z), 2 * e, -(hill(X0, Z - e) - hill(X0, Z + e))).normalize();
      if (i === 0) n.set(-dir, .15, 0);
      pos.push(X0, h, -Z); nor.push(n.x, n.y, n.z); uv.push(X0 / 5 + (i ? 0 : .15), Z / 5);
    });
    for (let j = 0; j < NZ; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + W; dir > 0 ? idx.push(a, a + 1, b, a + 1, b + 1, b) : idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  };
  const tiles = []; let land = [side(-1), side(1)];
  for (let i = 0; i < 4; i++) { const t = new THREE.Group(); for (const g of land) { const m = new THREE.Mesh(g, groundMat); m.receiveShadow = true; m.frustumCulled = false; t.add(m); } scene.add(t); tiles.push(t); }

  // ---- 線路 ----
  const LEN = 420, scrolls = [], plane = (w, l, mat, y, z, parent) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, Math.round(l / 4)), mat); m.frustumCulled = false; m.rotation.x = -Math.PI / 2; m.position.set(0, y, z); m.receiveShadow = true; parent.add(m); return m; };
  const bed = X.trackBed(); bed.repeat.set(1, 200 / 2.4); scrolls.push([bed, 2.4, () => -180]);
  plane(HALF * 2, 200, new THREE.MeshLambertMaterial({ map: bed }), -.22, 80, follow);
  const steel = new THREE.MeshStandardMaterial({ color: '#aab4c4', metalness: .8, roughness: .35 });
  for (const x of [-.62, .62]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.09, .2, 200, 1, 1, 50), steel); m.frustumCulled = false; m.position.set(x, -.12, 80); follow.add(m); }
  const cover = new THREE.Group(); scene.add(cover);
  const coverMat = snowMat('#c3d0e8', .9, HALF * 2 / 3.5, 330 / 3.5); scrolls.push([coverMat.normalMap, 3.5, () => 1.2]);
  plane(HALF * 2, 330, coverMat, C.snow.trackDepth, -165, cover);

  // ---- 海と、凍った湖 ----
  const wetMat = new THREE.MeshStandardMaterial({ color: '#23405c', roughness: .3, metalness: .1 }), wetG = new THREE.PlaneGeometry(280, 420, 14, 80), wet = new THREE.Mesh(wetG, wetMat);
  wet.rotation.x = -Math.PI / 2; wet.position.set(0, -2, -130); wet.receiveShadow = true; follow.add(wet); wetMat.normalMap = bump.clone(); wetMat.normalMap.needsUpdate = true; wetMat.normalMap.repeat.set(20, 30);
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(620, 190), new THREE.MeshBasicMaterial({ map: X.aurora(), transparent: true, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, toneMapped: false })); // 光の幕
  veil.renderOrder = -1; veil.position.set(0, 140, -515); follow.add(veil);

  // ---- 木と電柱・電線 ----
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const repeated = (geo, mat, count, gap, place, tag) => { // tag: 景色の set にこの名前があるステージだけに置く
    const im = new THREE.InstancedMesh(geo, mat, count); im.frustumCulled = false; scene.add(im); if (mat.map === treeTex) treeMeshes.push(im); let last = null, at = null;
    return (s) => {
      im.visible = !tag || (' ' + look.set + ' ').includes(` ${tag} `); if (!im.visible) return;
      const base = Math.floor((s - 30) / gap); if (base === last && at === run) return; last = base; at = run;
      for (let i = 0; i < count; i++) { place(base + count - 1 - i); im.setMatrixAt(i, m4.compose(p3, q, s3)); }
      im.instanceMatrix.needsUpdate = true;
    };
  };
  const treeTex = X.trees(), per = Math.round(Q.trees / 3), tgap = 300 / per;
  const nearMark = (z, r) => run.order.some((m) => m.type !== 'wall' && m.type !== 'curve' && z > m.start - r && z < m.end + r);
  const treeMeshes = [], props = [0, 1, 2, 3, 4, 5, 6].map((kind) => { const k = kind % 3; // 4つ目からは、深い森のステージだけ
    const g = new THREE.PlaneGeometry(4.6, 9.2); g.translate(0, 4.4, 0);
    for (let i = 0; i < 4; i++) g.attributes.uv.setX(i, (k + g.attributes.uv.getX(i)) / 3);
    g.attributes.normal.array.forEach((_, i, a) => { a[i] = i % 3 === 1 ? .9 : i % 3 === 2 ? .45 : 0; });
    return repeated(g, new THREE.MeshLambertMaterial({ map: treeTex, alphaTest: .45, side: THREE.DoubleSide }), per, tgap, (n) => {
      const a = n * 7 + kind, sd = rnd(a) < .5 ? -1 : 1, z = (n + rnd(a + .4)) * tgap, [near, wide, big, few] = look.trees, x = sd * (near + Math.pow(rnd(a + .6), 1.5) * wide), h = (.62 + rnd(a + .3) * .75) * big;
      const y = hill(x, ((z % P) + P) % P), thin = y < -.5 || Math.abs(x) < 20 && rnd(a + .77) < few;
      p3.set(x, y - .3, -z); q.identity(); s3.set(h * (sd < 0 ? -1 : 1), thin || nearMark(z, 14) && Math.abs(x) < 34 ? 0 : h, h);
    }, kind > 2 ? 'forest' : '');
  });
  const wood = '#4a4038', pp = [cyl(.13, 8, wood, 0, 4, 0, 0, 0, 0, .1, 8), box(1.9, .12, .12, wood, 0, 7.2, 0), box(1.3, .1, .1, wood, 0, 6.5, 0), box(1.9, .06, .15, '#dfe7f5', 0, 7.29, 0)];
  for (const x of [-.8, 0, .8]) {
    pp.push(cyl(.05, .18, '#d8dee8', x, 7.38, 0, 0, 0, 0, .05, 6));
    for (let i = 0; i < 8; i++) { const a = i / 8, b = (i + 1) / 8, y = (t) => 7.45 - 2.4 * t * (1 - t), dy = y(b) - y(a), l = 38 / 8; pp.push(box(.022, .022, Math.hypot(l, dy), '#20242c', x, (y(a) + y(b)) / 2, -(a + b) / 2 * 38, Math.atan2(dy, l))); }
  }
  props.push(repeated(merge(pp), new THREE.MeshLambertMaterial({ vertexColors: true }), 8, 38, (n) => { p3.set(-7.2, .3, -n * 38 - 9); s3.set(1, 1, 1); q.identity(); }));

  // ---- 田んぼのあぜ、農家、かかし ----
  const cloth0 = new THREE.MeshLambertMaterial({ vertexColors: true }), glow0 = new THREE.MeshBasicMaterial({ vertexColors: true });
  const aze = []; for (const x of [-1, 1]) { for (const d of [13, 27, 43, 62]) aze.push(cyl(.55, 30, '#dfe7f6', x * d, 0, -15, Math.PI / 2, 0, 0, .55, 8)); aze.push(cyl(.5, 50, '#dfe7f6', x * 37, 0, -1, 0, 0, Math.PI / 2, .5, 8)); }
  props.push(repeated(merge(aze), new THREE.MeshLambertMaterial({ vertexColors: true, color: '#c3d0e8' }), 11, 30, (n) => { p3.set(0, GROUND + .1, -n * 30); q.identity(); s3.set(1, nearMark(n * 30 + 15, 15) ? 0 : .9, 1); }, 'farm'));
  const slope = (w, d, y, pitch, parts, thick, color) => { for (const x of [-1, 1]) parts.push(box(w, thick, d, color, x * w * .5 * Math.cos(pitch) * .97, y, 0, 0, 0, -x * pitch)); };
  const house = [box(8, 3, 11, '#b8ab98', 0, 1.4, 0), box(8.1, 1.1, 11.1, '#54463a', 0, .5, 0), box(4, 2.4, 4.5, '#6b5a4a', 5.6, 1.1, 2)];
  for (const z of [-5.5, -1.8, 1.8, 5.5]) house.push(box(8.12, 3, .18, '#40342b', 0, 1.4, z)); for (const z of [-5.4, 5.4]) house.push({ g: new THREE.CylinderGeometry(0, 4.0, 3.4, 4, 1), color: '#9d907e', p: [0, 4.4, z], r: [0, Math.PI / 4, 0], s: [1.35, 1, .03] });
  slope(6.6, 12.6, 4.6, .82, house, .3, '#3c3530'); slope(6.4, 12.3, 4.95, .82, house, .55, '#eaf0fb'); house.push(box(4.8, .4, 5.4, '#eaf0fb', 5.8, 2.5, 2, 0, 0, -.18), box(.5, .9, .5, '#4a4540', 1.6, 7.0, 2));
  const hw = []; for (const x of [-4.08, 4.08]) for (const z of [-3.6, 0, 3.6]) hw.push(box(.04, 1.1, 1.7, '#ffc873', x, 1.6, z)); hw.push(box(2.4, 1.1, .04, '#ffc873', 0, 1.6, -5.62), box(2.4, 1.1, .04, '#ffc873', 0, 1.6, 5.62));
  const atHouse = (n) => { const sd = rnd(n + .1) < .5 ? -1 : 1, z = n * 62 + rnd(n) * 20, x = sd * (23 + rnd(n + .5) * 22); p3.set(x, GROUND + .1, -z); q.setFromEuler(new THREE.Euler(0, rnd(n + .2) * 1.2 - .6, 0)); s3.setScalar(nearMark(z, 16) ? 0 : 1); };
  props.push(repeated(merge(house), cloth0, 6, 62, atHouse, 'house'), repeated(merge(hw), glow0, 6, 62, atHouse, 'house'));
  const crow = [cyl(.05, 2.2, '#6b553f', 0, 1.1, 0), cyl(.04, 1.7, '#6b553f', 0, 1.5, 0, 0, 0, Math.PI / 2), cyl(.36, .9, '#5a6f96', 0, 1.25, 0, 0, 0, 0, .26, 9), cyl(.12, 1.3, '#5a6f96', 0, 1.5, 0, 0, 0, Math.PI / 2, .12, 7), cyl(.17, .32, '#d9c7a0', 0, 1.95, 0, 0, 0, 0, .17, 9), cyl(.46, .24, '#a88a52', 0, 2.2, 0, 0, 0, 0, .02, 12), cyl(.36, .16, '#eef3fc', 0, 2.31, 0, 0, 0, 0, .02, 10)];
  props.push(repeated(merge(crow), cloth0, 5, 83, (n) => { const z = n * 83 + 31; p3.set((n % 2 ? -1 : 1) * (9.5 + rnd(n) * 2.5), GROUND + .1, -z); q.setFromEuler(new THREE.Euler(0, (n % 2 ? 1 : -1) * 1.1 + Math.PI, .06)); s3.setScalar(nearMark(z, 12) ? 0 : 1); }, 'farm'));

  // ---- 湯けむりの里：2階建ての宿、赤いちょうちん、湯気 ----
  const inn = [box(9, 5.8, 14, '#6e5442', 0, 2.8, 0), box(9.2, .3, 14.4, '#3c2f27', 0, 2.9, 0), box(9.1, .9, 14.1, '#4a4440', 0, .4, 0)], iw = [];
  slope(7.4, 16, 7.3, .62, inn, .3, '#37302c'); slope(7.2, 15.7, 7.7, .62, inn, .6, '#eaf0fb');
  for (const x of [-4.56, 4.56]) for (const y of [1.6, 4.3]) for (let i = 0; i < 5; i++) { iw.push(box(.05, 1.3, 1.9, '#ffbe6a', x, y, -5.4 + i * 2.7)); inn.push(box(.12, 1.4, .1, '#33271f', x, y, -5.4 + i * 2.7), box(.12, .1, 2.1, '#33271f', x, y, -5.4 + i * 2.7)); }
  for (const z of [-7.05, 7.05]) for (const y of [1.6, 4.3]) iw.push(box(5, 1.2, .05, '#ffbe6a', 0, y, z));
  const atInn = (n) => { const sd = n % 2 ? 1 : -1, z = n * 26 + rnd(n) * 6; p3.set(sd * (17.5 + rnd(n + .5) * 7), GROUND + .1, -z); q.setFromEuler(new THREE.Euler(0, rnd(n + .2) * .5 - .25, 0)); s3.setScalar(nearMark(z, 14) ? 0 : .85 + rnd(n + .7) * .3); };
  props.push(repeated(merge(inn), cloth0, 13, 26, atInn, 'onsen'), repeated(merge(iw), glow0, 13, 26, atInn, 'onsen'));
  const lan = [], lanP = []; for (const x of [-9, 9]) { lanP.push(cyl(.06, 3.4, '#3a2c24', x, 1.7, 0), box(.7, .1, .1, '#3a2c24', x, 3.3, 0), box(.9, .12, .3, '#eef3fc', x, 3.42, 0)); lan.push(cyl(.26, .62, '#ff5a32', x, 2.9, 0, 0, 0, 0, .26, 10)); }
  const atLan = (n) => { p3.set(0, .4, -n * 13); q.identity(); s3.setScalar(nearMark(n * 13, 5) ? 0 : 1); };
  props.push(repeated(merge(lanP), cloth0, 25, 13, atLan, 'onsen'), repeated(merge(lan), glow0, 25, 13, atLan, 'onsen'));
  const steamMat = new THREE.MeshBasicMaterial({ map: X.sunGlow(), transparent: true, opacity: .3, depthWrite: false, color: '#dfe6f4' });
  props.push(repeated(new THREE.PlaneGeometry(9, 13), steamMat, 18, 18, (n) => { const sd = rnd(n) < .5 ? -1 : 1; p3.set(sd * (11 + rnd(n + .3) * 24), 5 + rnd(n + .6) * 5, -n * 18); q.identity(); s3.setScalar(.7 + rnd(n + .8)); }, 'onsen'));
  // ---- 防雪柵 ----
  const fence = []; for (let i = 0; i < 5; i++) fence.push(box(.16, 3.6, .16, '#59636f', 0, 1.6, -i * 3, 0, 0, -.18)); for (let i = 0; i < 6; i++) fence.push(box(.05, .32, 12.6, '#8e9aa8', -.12 + i * .1, .7 + i * .52, -6, 0, 0, -.18)); fence.push(box(.3, .16, 12.6, '#eef3fc', .42, 3.5, -6));
  for (const d of [-1, 1]) props.push(repeated(merge(fence), cloth0, 22, 15, (n) => { p3.set(d * 12, GROUND + hill(d * 12, 0) - .4, -n * 15); q.setFromEuler(new THREE.Euler(0, d > 0 ? 0 : Math.PI, 0)); if (d < 0) p3.z -= 12; s3.setScalar(nearMark(n * 15 + 6, 14) ? 0 : 1); }, 'fence'));
  // ---- 操車場：並んだ線路、止まった貨車、照明塔 ----
  const yr = []; for (const x of [-20, -15.5, -11, 11, 15.5, 20]) for (const d of [-.62, .62]) yr.push(box(.1, .14, 30, '#8f9bad', x + d, .72, -15));
  props.push(repeated(merge(yr), cloth0, 11, 30, (n) => { p3.set(0, 0, -n * 30); q.identity(); s3.setScalar(1); }, 'yard'));
  const wag = [box(2.7, 2.5, 11.5, '#ffffff', 0, 2.3, 0), box(2.3, .4, 11.9, '#30343c', 0, .95, 0), box(2.8, .3, 11.6, '#eef3fc', 0, 3.7, 0)]; for (const z of [-4, -2.8, 2.8, 4]) for (const x of [-.7, .7]) wag.push(cyl(.42, .2, '#1f2228', x, .75, z, 0, 0, Math.PI / 2, .42, 12)); for (let i = -5; i < 6; i++) wag.push(box(2.8, 2.4, .08, '#cfd4da', 0, 2.3, i * 1.05));
  const wagMat = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#7b6a62' });
  props.push(repeated(merge(wag), wagMat, 60, 4.4, (n) => { const lane = ((n % 3) + 3) % 3, car = Math.floor(n / 3), side = Math.floor(car / 7) % 2 ? 1 : -1; p3.set(side * (11 + lane * 4.5), .1, -car * 13.2); q.identity(); s3.setScalar(rnd(Math.floor(car / 7) * 3 + lane) < .35 || nearMark(car * 13.2, 11) ? 0 : 1); }, 'yard'));
  const tow = [], twL = []; for (const x of [-1, 1]) for (const z of [-1, 1]) tow.push(cyl(.09, 17, '#4a525e', x * .8, 8.5, z * .8, z * .035, 0, -x * .035, .09, 6)); for (let i = 1; i < 6; i++) tow.push(box(1.7 - i * .15, .08, 1.7 - i * .15, '#4a525e', 0, i * 2.8, 0)); tow.push(box(4, .3, .5, '#4a525e', 0, 17, 0)); for (const x of [-1.5, -.5, .5, 1.5]) twL.push(box(.75, .6, .2, '#fff3d0', x, 17.4, .3));
  const glowG = new THREE.PlaneGeometry(20, 20); glowG.translate(0, 17.4, .6); const atTow = (n) => { p3.set((n % 2 ? 1 : -1) * 26, .3, -n * 45); q.identity(); s3.setScalar(1); };
  props.push(repeated(merge(tow), cloth0, 8, 45, atTow, 'yard'), repeated(merge(twL), glow0, 8, 45, atTow, 'yard'), repeated(glowG, new THREE.MeshBasicMaterial({ map: X.sunGlow(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .8 }), 8, 45, atTow, 'yard'));
  // ---- 海：灯台と漁船 ----
  const lh = [cyl(9, 4, '#5a6474', 0, -1, 0, 0, 0, 0, 5.5, 9), cyl(5.4, .7, '#e8eef9', 0, 1.2, 0, 0, 0, 0, 4.8, 9), cyl(1.7, 13, '#f3f5f8', 0, 7.5, 0, 0, 0, 0, 1.2, 14), cyl(1.52, 1.8, '#c23a2c', 0, 7.5, 0, 0, 0, 0, 1.45, 14), cyl(1.9, .3, '#3a4150', 0, 14, 0, 0, 0, 0, 1.9, 14), cyl(1.3, 1.2, '#c23a2c', 0, 16.5, 0, 0, 0, 0, .1, 14)];
  const atLh = (n) => { p3.set(62, 0, -n * 330 - 190); q.identity(); s3.setScalar(1.2); };
  props.push(repeated(merge(lh), cloth0, 2, 330, atLh, 'sea'), repeated(merge([cyl(1, 1.7, '#ffe7a8', 0, 15, 0, 0, 0, 0, 1, 12)]), glow0, 2, 330, atLh, 'sea'));
  const boat = [box(2.6, 1.1, 8, '#e9edf2', 0, .4, 0), box(2.7, .3, 8.1, '#2f5d8c', 0, .8, 0), box(1.8, 1.7, 2.4, '#dfe4ea', 0, 1.7, 1.2), box(2, .25, 2.7, '#eef3fc', 0, 2.65, 1.2), cyl(.07, 4.4, '#4a4038', 0, 3, -1), { g: new THREE.ConeGeometry(1.3, 2.4, 4), color: '#e9edf2', p: [0, .45, -4.9], r: [-Math.PI / 2, Math.PI / 4, 0], s: [1, 1, .55] }];
  props.push(repeated(merge(boat), cloth0, 6, 64, (n) => { p3.set(26 + rnd(n) * 30, -2, -n * 64 - rnd(n + .3) * 30); q.setFromEuler(new THREE.Euler(0, rnd(n + .4) * 3, .04)); s3.setScalar(1); }, 'sea'));
  // ---- 凍った湖：氷の上の、釣りの小さなテント ----
  const tent = [], TC = ['#d8583a', '#e0a83a', '#4a86c4']; TC.forEach((c, i) => { const x = i * 7 - 7, z = i % 2 * 5; tent.push({ g: new THREE.ConeGeometry(1.9, 2.5, 4), color: c, p: [x, 1.2, z], r: [0, Math.PI / 4 + i, 0], s: [1, 1, 1] }, { g: new THREE.ConeGeometry(.9, .7, 4), color: '#eef3fc', p: [x, 2.2, z], r: [0, Math.PI / 4 + i, 0], s: [1, 1, 1] }); });
  props.push(repeated(merge(tent), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#5a3a20' }), 7, 50, (n) => { p3.set((n % 2 ? 1 : -1) * (34 + rnd(n) * 18), -1.3, -n * 50); q.setFromEuler(new THREE.Euler(0, rnd(n + .2) * 3, 0)); s3.setScalar(1); }, 'lake'));

  // ---- 雪の壁 ---- 真ん中は車両が進んだぶんだけ削れ、左右の土手は残る
  const wallMat = snowMat('#f3f7ff', 1.5);
  const makeWall = (w) => {
    const g = new THREE.Group(); 
    const mesh = (geo) => { const m = new THREE.Mesh(geo, wallMat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const core = mesh(snowBlock(-HALF - .1, HALF + .1, w.length, w.depth * 1.05, w.length * 7 + 1, () => 1));
    core.geometry.translate(0, 0, w.length); core.position.z = -w.length;       // 奥の端を支点にして縮める
    const e = Math.max(1.1, w.depth);
    mesh(snowBlock(-HALF - 12, -HALF, w.length, e, w.length * 7 + 37, (u) => Math.pow(u, .75)));
    mesh(snowBlock(HALF, HALF + 12, w.length, e, w.length * 7 + 71, (u) => Math.pow(1 - u, .75)));
    return { g, core };
  };

  const steelMat = metal(X.grime(), X.envMap(renderer));
  // ---- 踏切・ポイント ----
  const lam = new THREE.MeshLambertMaterial({ vertexColors: true }), basic = (c) => new THREE.MeshBasicMaterial({ color: c });
  const roadTex = X.road(), bed2 = X.trackBed(), chev = X.chevron(); chev.repeat.set(2, 1); bed2.repeat.set(1.4, 7);
  const roadMat = new THREE.MeshLambertMaterial({ map: roadTex }), bedMat = new THREE.MeshLambertMaterial({ map: bed2 });
  const stripMat = new THREE.MeshBasicMaterial({ map: chev, transparent: true, depthWrite: false }), RED = basic('#ff2a18'), DARK = basic('#3a0f0c'), BLUE = basic('#57b7ff'), YEL = basic('#ffc21a'), GRN = basic('#35e08a');
  const ball = new THREE.SphereGeometry(.2, 12, 8);
  const water = new THREE.MeshStandardMaterial({ color: '#23364f', roughness: .28, metalness: .1, envMap: steelMat.envMap, normalMap: bump, normalScale: new THREE.Vector2(.35, .35) }), snowCap = new THREE.MeshLambertMaterial({ vertexColors: true });
  const makeMark = (m) => {
    const g = new THREE.Group(); const L = m.length, parts = [], reds = [];
    const lampAt = (mat, x, y, z, s = 1) => { const b = new THREE.Mesh(ball, mat); b.position.set(x, y, z); b.scale.setScalar(s); g.add(b); return b; };
    const win = m.window, strip = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2 + .8, win), stripMat); strip.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2) a[i] = v * win / 2; }); strip.rotation.x = -Math.PI / 2; strip.position.set(0, .56, win / 2); g.add(strip);
    // 黄色い柱＝たたみ始め、緑の柱＝開いてよい
    for (const x of [-1, 1]) {
      for (const [z, c, mt] of [[win, '#e0a010', YEL], [-L, '#1f9d62', GRN]]) {
        for (let i = 0; i < 6; i++) parts.push(cyl(.09, .5, i % 2 ? c : '#1c1e22', x * 3.1, .55 + i * .5, z)); lampAt(mt, x * 3.1, 3.65, z, 1.2);
      }
    }
    if (m.type === 'crossing') {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(L, 70), roadMat); r.rotation.set(-Math.PI / 2, 0, Math.PI / 2); r.position.set(0, .42, -L / 2); r.receiveShadow = true;
      r.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = 0; }); const u = r.geometry.attributes.uv; [[0, 1], [0, 0], [7, 1], [7, 0]].forEach(([a, b], i) => u.setXY(i, a, b)); g.add(r);
      for (const x of [-.62, .62]) parts.push(box(.09, .06, L, '#8b95a5', x, .45, -L / 2), box(.16, .04, L, '#23262b', x * .82, .44, -L / 2));
      for (const x of [-1, 1]) {
        const px = x * 4.6, pz = x > 0 ? .4 : -L - .4;
        parts.push(cyl(.09, 4.6, '#30343c', px, 2.3, pz, 0, 0, 0, .08));
        for (const a of [.8, -.8]) for (let i = -3; i < 4; i++) parts.push(box(.3, .2, .05, i % 2 ? '#1c1e22' : '#e0a010', px + Math.cos(a) * i * .29, 4.25 + Math.sin(a) * i * .29, pz + .1, 0, 0, a));
        parts.push(box(1.3, .5, .12, '#1c1e22', px, 3.1, pz)); reds.push([lampAt(RED, px - .4, 3.1, pz + .1), lampAt(RED, px + .4, 3.1, pz + .1)]);
        const bx = x * 5.4; parts.push(box(.4, 1.1, .4, '#d8d2c4', bx, 1.0, pz)); // 遮断機：道をふさいで下りている
        for (let i = 0; i < 12; i++) parts.push(box(.08, .09, .55, i % 2 ? '#e0a010' : '#1c1e22', bx, 1.45, pz - x * (.3 + i * .55)));
      }
    } else if (m.type === 'bridge') { // 鉄橋：両わきの鉄骨が近く、翼を広げたままでは当たる
      const RU = '#7a3b2c', RD = '#5d2d23', caps = [], n = 6, d = L / n;
      const riv = new THREE.Mesh(new THREE.PlaneGeometry(260, L + 16), water); riv.rotation.x = -Math.PI / 2; riv.position.set(0, -6.2, -L / 2); g.add(riv);
      for (let i = 0; i < 9; i++) caps.push({ g: new THREE.SphereGeometry(1, 9, 6), color: '#eaf0fb', p: [(rnd(i) - .5) * 60, -6.3, -L * (.1 + .8 * rnd(i + 9))], s: [1.2 + rnd(i + 4) * 2.2, .5, 1 + rnd(i + 6)] });
      parts.push(box(5.2, .12, L, '#3f444d', 0, .3, -L / 2), box(4.6, 1.1, L, RD, 0, -.42, -L / 2));
      for (let i = 0; i < L / 1.1; i++) parts.push(box(2.6, .1, .42, '#3b302a', 0, .38, -.5 - i * 1.1));
      for (const x of [-.62, .62]) parts.push(box(.1, .13, L, '#b9c3d2', x, .48, -L / 2));
      for (const x of [-2.62, 2.62]) {
        parts.push(box(.34, .4, L, RU, x, .55, -L / 2), box(.34, .34, L - d * 2 + .4, RU, x, 4.7, -L / 2)); caps.push(box(.4, .14, L - d * 2, '#eaf0fb', x, 4.94, -L / 2), box(.4, .1, L, '#eaf0fb', x, .8, -L / 2));
        for (let i = 0; i <= n; i++) { if (i && i < n) parts.push(box(.24, 4.1, .24, RU, x, 2.6, -i * d)); if (i < n) { const up = i === 0 ? 1 : i === n - 1 ? -1 : i % 2 ? -1 : 1; parts.push(box(.2, .2, Math.hypot(d, 4.15), i % 2 ? RU : RD, x, 2.63, -(i + .5) * d, up * Math.atan2(4.15, d))); } }
      }
      for (const z of [.25, .75]) parts.push(box(6.4, 6, 2, '#8b8f97', 0, -3.6, -L * z)); for (const z of [1.2, -L - 1.2]) parts.push(box(8, 7, 2.6, '#80858e', 0, -3.6, z));
      g.add(new THREE.Mesh(merge(caps), snowCap));
    } else {
      const b = new THREE.Mesh(new THREE.PlaneGeometry(6.4, L), bedMat); b.rotation.x = -Math.PI / 2; b.position.set(.6, .4, -L / 2); b.receiveShadow = true; g.add(b);
      for (const x of [-.62, .62]) {
        parts.push(box(.1, .12, L, '#aab4c4', x, .46, -L / 2));
        for (let i = 0; i < 10; i++) { const t = (i + .5) / 10, z = L * t, dx = 2.9 * t * t, sl = 5.8 * t / L; parts.push(box(.1, .13, L / 10 + .06, '#b9c3d2', x + dx, .46, -z, 0, -Math.atan(sl))); } // 分かれていく線路
      }
      parts.push(box(3.4, .1, .22, '#4a4038', .3, .43, -1.4), box(.7, .45, .9, '#c9c2b2', -2.6, .62, -1.4), cyl(.05, 2.6, '#30343c', -2.6, 1.8, -1.4), cyl(.05, 2.4, STEEL2, -1.5, .5, -1.4, 0, 0, Math.PI / 2));
      parts.push(box(.7, .7, .1, '#1c1e22', -2.6, 3.2, -1.45, 0, 0, Math.PI / 4)); lampAt(BLUE, -2.6, 3.2, -1.36, 1.3);
    }
    const mesh = new THREE.Mesh(merge(parts), lam); mesh.receiveShadow = mesh.castShadow = true; g.add(mesh);
    return { g, reds, strip };
  };

  // ---- カーブ ---- 外側に、曲がる向きを示す矢印の板を並べる
  const makeCurve = (o) => {
    const g = new THREE.Group(), parts = [], d = Math.sign(o.angle), x = -d * 5;
    for (let z = 6; z < o.length - 4; z += 11) {
      parts.push(cyl(.07, 3, '#30343c', x, 1.5, -z), box(1.7, 1.15, .08, '#f3f5f8', x, 2.9, -z), box(1.7, .1, .16, '#eaf0fb', x, 3.52, -z));
      for (const k of [-.42, .22]) for (const y of [-1, 1]) parts.push(box(.62, .2, .05, '#d8281c', x + d * (k + .1), 2.9 + y * .2, -z + .06, 0, 0, -d * y * .75));
    }
    const m = new THREE.Mesh(merge(parts), lam); m.castShadow = true; g.add(m);
    return { g };
  };

  // ---- 坂 ---- 入口の両わきに、上りか下りかの矢印の板
  const makeSlope = (o) => {
    const g = new THREE.Group(), parts = [], up = o.grade > 0 ? 1 : -1;
    for (const d of [-1, 1]) {
      const x = d * 4.6; parts.push(cyl(.08, 3.4, '#30343c', x, 1.7, 0), box(1.9, 1.5, .1, '#1c1e22', x, 3.7, -.02), box(1.75, 1.35, .1, '#f0b21e', x, 3.7, .02), box(1.9, .12, .2, '#eef3fc', x, 4.5, 0));
      const a = up * .55; parts.push(box(1.25, .2, .06, '#1c1e22', x, 3.7, .09, 0, 0, a)); for (const k of [-1, 1]) parts.push(box(.55, .2, .06, '#1c1e22', x + Math.cos(a) * .5 - Math.cos(a + k * .75) * .2, 3.7 + Math.sin(a) * .5 - Math.sin(a + k * .75) * .2, .09, 0, 0, a + k * .75));
    }
    g.add(new THREE.Mesh(merge(parts), lam)); return { g };
  };

  const train = buildTrain(steelMat); scene.add(train);
  const first1 = buildFirstTrain(steelMat); first1.visible = false; scene.add(first1);

  // ---- 駅 ---- 木造の待合室と、雪をのせた屋根のホーム
  const plankTex = X.planks(), concTex = X.grime(); concTex.repeat.set(1, 1);
  const wood2 = new THREE.MeshLambertMaterial({ vertexColors: true, map: plankTex }), conc = new THREE.MeshLambertMaterial({ vertexColors: true, map: concTex }), litMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const E = 4.25, TOP = 1.05; // ホームの端と高さ
  const snMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const makeStation = (o) => {
    const g = new THREE.Group(); const L = o.length, c = [], w = [], li = [], sn = [];
    // 線路にたまった雪。通ったぶんだけ削れる
    const pile = new THREE.Mesh(snowBlock(-HALF, HALF, L, o.depth, o.length * 7 + 5, () => 1), wallMat); pile.geometry.translate(0, 0, L); pile.position.z = -L; pile.receiveShadow = true; g.add(pile);
    for (const x of [-1, 1]) {
      c.push(box(4.6, TOP, L, '#9aa0a8', x * (E + 2.3), TOP / 2, -L / 2), box(.35, .02, L, '#d9a514', x * (E + .75), TOP + .012, -L / 2), box(.12, .1, L, '#c9ced6', x * (E + .06), TOP, -L / 2));
      sn.push(box(1.3, .12, L - 1, '#e8eef9', x * (E + 3.9), TOP + .05, -L / 2));
      const n = Math.floor(L / 9);
      for (let i = 0; i <= n; i++) { const z = -3 - i * (L - 6) / n; w.push(box(.16, 2.9, .16, '#6d5a49', x * (E + 3.1), TOP + 1.45, z), box(3.2, .12, .12, '#5d4b3d', x * (E + 2.6), TOP + 2.8, z), box(.09, 1.1, .09, '#5d4b3d', x * (E + 2.6), TOP + 2.45, z, 0, 0, -x * .8)); if (i < n) { li.push(box(.16, .06, 1.1, '#ffe2ac', x * (E + 2), TOP + 2.72, z - 4)); } }
      w.push(box(3.5, .1, L - 3, '#54463b', x * (E + 2.7), TOP + 2.92, -L / 2, 0, 0, x * .07)); sn.push(box(3.6, .26, L - 2.8, '#eef3fc', x * (E + 2.7), TOP + 3.1, -L / 2, 0, 0, x * .07));
      for (const z of [-L * .3, -L * .72]) { w.push(box(.5, .08, 2, '#8a6f55', x * (E + 3.7), TOP + .45, z), box(.08, .5, 2, '#8a6f55', x * (E + 3.95), TOP + .7, z), box(.4, .42, .1, '#33363c', x * (E + 3.7), TOP + .22, z - .8), box(.4, .42, .1, '#33363c', x * (E + 3.7), TOP + .22, z + .8)); }
      // 名前のない駅名標（雪の結晶の印だけ）
      c.push(box(.08, .75, 2.2, '#f1f3f6', x * (E + 3.4), TOP + 1.75, -L * .5)); for (let i = 0; i < 3; i++) c.push(box(.02, .5, .05, '#2a5aa0', x * (E + 3.35), TOP + 1.78, -L * .5, i * Math.PI / 3)); c.push(box(.02, .1, 2.2, '#2a5aa0', x * (E + 3.35), TOP + 1.44, -L * .5));
    }
    // 待合室（左側）
    const hx = -(E + 6.9), hz = -L * .5; w.push(box(4, 3.1, 12, '#7b6552', hx, TOP + 1.3, hz)); for (let i = 0; i < 4; i++) { li.push(box(.03, 1.1, 1.5, '#ffcf82', hx + 2.02, TOP + 1.6, hz - 4.4 + i * 2.9)); w.push(box(.06, 1.1, .06, '#4b3d31', hx + 2.05, TOP + 1.6, hz - 4.4 + i * 2.9), box(.06, .06, 1.5, '#4b3d31', hx + 2.05, TOP + 1.6, hz - 4.4 + i * 2.9)); }
    for (const x of [-1, 1]) { w.push(box(2.9, .14, 13, '#4d4038', hx + x * 1.25, TOP + 3.5, hz, 0, 0, -x * .55)); sn.push(box(2.8, .32, 12.8, '#f1f5fd', hx + x * 1.25, TOP + 3.72, hz, 0, 0, -x * .55)); }
    for (const [parts, mt, sh] of [[c, conc, 1], [w, wood2, 1], [sn, snMat, 1], [li, litMat, 0]]) { const m = new THREE.Mesh(merge(parts), mt); m.castShadow = m.receiveShadow = !!sh; g.add(m); }
    return { g, pile };
  };
  // 人・雪だるま：全部の駅でまとめて描く
  const cnt = 40, all = Array.from({ length: cnt }, (_, i) => i); // 同時に見える駅は2つまで、1駅20人まで
  const inst = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, cnt); m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; };
  const cloth = new THREE.MeshLambertMaterial({ vertexColors: true }), coats = inst(PERSON.coat(), cloth), arms = inst(PERSON.arm(), cloth), rests = inst(PERSON.rest(), cloth), men = inst(PERSON.snowman(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#1c2436' }));
  const CO = ['#8c2f39', '#2f5d8c', '#c98a2b', '#3f6b4f', '#6a4a7d', '#b6b9bf', '#a4532f', '#26526b']; all.forEach((_, i) => { const c = new THREE.Color(CO[i % CO.length]); coats.setColorAt(i, c); arms.setColorAt(i, c); });
  const eul = new THREE.Euler(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
  function people(s, keep) {
    all.forEach((i) => {
      const st = shown.find((o) => o.type === 'station' && o.n % 2 === (i / 20 | 0)), o = st && st.people[i % 20], near = o && o.s > Math.min(s - 45, keep) && o.s < s + 200;
      if (!near) { for (const m of [coats, arms, rests, men]) m.setMatrixAt(i, hide); return; }
      const sd = Math.sign(o.x), h = .92 + rnd(i * 3.7) * .14, since = time - (o.at ?? time), freed = o.hit && o.shake && time > o.shake, man = o.hit && !freed;
      const glad = freed || (o.passed && !o.hit), face = glad || man ? sd * .35 : sd * Math.PI / 2 * .8;           // 通過後は列車のほうへ向き直る
      const hop = glad ? Math.abs(Math.sin(time * 7 + i)) * .07 : 0, cold = glad || man ? 0 : Math.sin(time * 2.2 + i * 1.7) * .025;
      p3.set(o.x, TOP + .02 + hop, -o.s); q.setFromEuler(eul.set(0, face, cold)); s3.setScalar(h); mA.compose(p3, q, s3);
      coats.setMatrixAt(i, man ? hide : mA); rests.setMatrixAt(i, man ? hide : mA);
      const wave = glad ? .35 + Math.sin(time * 11 + i * 2) * .45 : 2.98; // 手を振る／下ろす
      p3.set(.25, 1.36, -.02); q.setFromEuler(eul.set(0, 0, -wave)); s3.setScalar(1); arms.setMatrixAt(i, man ? hide : mB.compose(p3, q, s3).premultiply(mA));
      if (man) { const b = Math.exp(-since * 5) * Math.cos(since * 22) * .35, tr = o.shake && o.shake - time < .35 ? Math.sin(time * 60) * .05 : 0; p3.set(o.x + tr, TOP, -o.s); q.setFromEuler(eul.set(0, face, tr)); s3.set(h * (1 + b * .5), h * (1 - b), h * (1 + b * .5)); men.setMatrixAt(i, mA.compose(p3, q, s3)); } else men.setMatrixAt(i, hide);
    });
    for (const m of [coats, arms, rests, men]) m.instanceMatrix.needsUpdate = true;
  }
  // ---- 使い回し ---- 同じ形の物は作り直さず、視界の外へ出た物を先へ回す
  const free = new Map(), views = new Map(); let shown = [], ptr = 0, scenery = [];
  const keyOf = (o) => `${o.type}|${o.depth}|${o.length}|${Math.sign(o.angle || 0)}|${Math.sign(o.grade || 0)}`, make = (o) => { const v = (o.type === 'wall' ? makeWall : o.type === 'station' ? makeStation : o.type === 'curve' ? makeCurve : o.type === 'slope' ? makeSlope : makeMark)(o); v.g.traverse((m) => { m.frustumCulled = false; }); scene.add(v.g); v.g.visible = false; return v; };
  const release = (o) => { const v = views.get(o); v.g.visible = false; const k = keyOf(o); (free.get(k) || free.set(k, []).get(k)).push(v); views.delete(o); };
  function gather(from, s) {
    const all = scenery; while (ptr < all.length && all[ptr].end < from - 45) ptr++;
    shown = []; for (let i = ptr; i < all.length && all[i].start < s + 330; i++) shown.push(all[i]);
    for (const o of views.keys()) if (!shown.includes(o)) release(o);
    for (const o of shown) if (!views.has(o)) { const v = free.get(keyOf(o))?.pop() || make(o); v.g.position.z = -o.start; v.g.visible = true; views.set(o, v); }
  }
  // 置く物の一覧。坂は入口の標識だけを置く
  const listUp = () => { scenery = [...run.order, ...run.slopes.map((o) => ({ ...o, end: o.start + 1, length: 1 }))].sort((a, b) => a.start - b.start); };
  // 走行中に作って引っかからないよう、そのステージで使う形を先に全部作る。前のステージの形は捨てる
  let built = null;
  function prepare() {
    listUp(); if (built === run.n) return; built = run.n;
    for (const l of free.values()) for (const v of l) { scene.remove(v.g); v.g.traverse((m) => { if (m.geometry && m.geometry !== ball) m.geometry.dispose(); }); }
    free.clear(); for (const g of land) g.dispose(); land = [side(-1), side(1)]; for (const t of tiles) t.children.forEach((m, i) => { m.geometry = land[i]; });
    for (const o of scenery) { const k = keyOf(o); if (!free.has(k)) free.set(k, [make(o)]); }
  }
  const col = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new THREE.Color(v)]));
  const C0 = col({ fog: FOG, sky: '#a8c0ee', gnd: '#5b6885', sun: '#ffe3d0' }), C1 = col({ fog: X.FOG_DAWN, sky: '#d6c8dc', gnd: '#a58c88', sun: '#ffb377' });
  let dawn = 0, heading = 0, dark = 1; const tint = new THREE.Color();
  scene.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
  return {
    train, sun, lamp, sky, around, first: first1, TOP,
    get time() { return time; },
    hit(o) { o.at = time; },
    // 雪だるまになった人は、すぐ雪を払って手を振る
    shakeOff(st) { st.people.forEach((o, k) => { if (o.hit) o.shake = time + 1.7 + (k * .37 % 1) * .7; }); },
    setRun(r) {
      for (const o of [...views.keys()]) release(o);
      run = r; look = r.R.look; ptr = 0; shown = []; tint.set(look.tint || '#ffffff');
      wet.visible = !!look.water; const ice = look.water === 'ice'; wet.position.y = ice ? -1.3 : -2; wetMat.color.set(ice ? '#8fb2cc' : '#23405c'); wetMat.roughness = ice ? .5 : .3; wetMat.normalScale.setScalar(ice ? .25 : .6); veil.visible = !!look.aurora;
      prepare();
    },
    // 見る中心を決め、そこから前後の線路を曲げる
    bend(s) {
      const h = heading = setBend(run, s); night.offset.x = dawnTex.offset.x = h * 520 / 480;
      sun.position.set(-22 * Math.cos(h) - 9 * Math.sin(h), 17, -9 * Math.cos(h) + 22 * Math.sin(h)); disc.position.x = -46 - 520 * h;
      const drop = 480 * C.slope.look * gradeAt(run, s); sky.position.y = 113 - drop; around.position.y = -drop; veil.position.y = 140 - drop; disc.userData.drop = drop; // 坂では地平線が上下する
    },
    get dark() { return dark; },
    setDawn(v) { dawn = v; },
    trees(k) { for (const im of treeMeshes) im.count = Math.round(per * k); },
    update(s, far, dt, keep = s) { // keep: ここより後ろの景色も残す
      time += dt;
      train.position.z = follow.position.z = -s; cover.position.z = -far - 1.2;
      train.userData.setFold(run.fold); train.userData.beacon.scale.setScalar(.5 + .9 * Math.max(0, Math.sin(time * 7)));
      for (const [t, tile, off] of scrolls) t.offset.y = (((off() < 0 ? s + off() : far + off()) / tile) % 1);
      const from = Math.min(s, keep), b0 = Math.floor((from - 45) / P); tiles.forEach((t, i) => { t.position.z = -(b0 + i) * P; });
      for (const f of props) f(from);
      gather(from, s);
      const on = Math.sin(time * 9) > 0; let k = 0; for (const f of flat.value) f.set(1e5, 1, 0, 3);
      for (const o of shown) {
        const v = views.get(o), mid = -(o.start + o.end) / 2;
        if (o.type === 'wall') { const left = (o.end - o.front) / o.length; v.core.visible = left > .002; v.core.scale.z = Math.max(.002, left); continue; }
        if (o.type === 'curve' || o.type === 'slope') continue;
        if (k < 4) o.type === 'bridge' ? flat.value[k++].set(mid, o.length / 2 - 4, -7.4, 7) : flat.value[k++].set(mid, o.length / 2 + (o.type === 'station' ? 1 : .6), .36, 3);
        if (o.type === 'station') { const left = Math.min(1, (o.end - Math.max(o.start, far)) / o.length); v.pile.visible = left > .002; v.pile.scale.z = Math.max(.002, left); continue; }
        v.strip.visible = o.end > s;
        for (const [a, b] of v.reds) { a.material = on ? RED : DARK; b.material = on ? DARK : RED; }
      }
      const seen = shown.some((o) => o.type === 'station' && o.start < s + 200);
      coats.visible = arms.visible = rests.visible = men.visible = seen; if (seen) people(s, keep);
      // 朝焼け
      const e = dawn, L = (a, b) => a + (b - a) * e; uDawn.value = e;
      scene.fog.color.lerpColors(C0.fog, C1.fog, e).multiply(tint); scene.background.copy(scene.fog.color);
      hemi.color.lerpColors(C0.sky, C1.sky, e); hemi.groundColor.lerpColors(C0.gnd, C1.gnd, e); hemi.intensity = L(1.55, 1.5);
      sun.color.lerpColors(C0.sun, C1.sun, e); sun.intensity = L(2.1, 3.1); lamp.intensity = L(90, 25);
      // 吹雪と夜。朝が来ると晴れて明るくなる
      const n = (look.night || 0) * (1 - e * .9), fg = look.fog || 1, f = L(fg, 1 - (1 - fg) * .3); dark = 1 - .84 * n; uHaze.value = Math.min(.85, (1 - f) * 1.5);
      hemi.intensity *= 1 - .6 * n; sun.intensity *= 1 - .8 * n; lamp.intensity *= 1 + 1.5 * n; scene.fog.color.multiplyScalar(dark); scene.background.copy(scene.fog.color); skyMat.color.copy(tint).multiplyScalar(dark); veil.material.opacity = (.8 + .2 * Math.sin(time * .4)) * Math.max(0, 1 - e * 1.4); veil.material.map.offset.x = Math.sin(time * .05) * .03;
      if (look.water === 'sea') wetMat.normalMap.offset.set(time * .02, -run.s / 14 + time * .05); else wetMat.normalMap.offset.set(0, -run.s / 14);
      scene.fog.near = 35 * f; scene.fog.far = 330 * f;
      disc.visible = e > .55; disc.position.set(-46 - 520 * heading, -52 + 118 * Math.max(0, (e - .55) / .45) - (disc.userData.drop || 0), -512);
      stripMat.opacity = .62 + .3 * Math.sin(time * 6);
    },
  };
}
const STEEL2 = '#777e88';
