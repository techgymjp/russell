// 雪煙・雪のかたまり・降る雪
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG as C } from './config.js';
const R = (a, b) => a + Math.random() * (b - a);

export function createFx(scene, Q) {
  // ---- 雪煙 ---- 飛び方は画面側(GPU)で計算し、出す瞬間だけ書き込む
  const N = Q.particles;
  const start = new Float32Array(N * 3), vel = new Float32Array(N * 3), info = new Float32Array(N * 4).fill(-99);
  const geo = new THREE.BufferGeometry();
  const A = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const bufs = [A('position', start, 3), A('vel', vel, 3), A('info', info, 4)]; // info: 生まれた時刻, 寿命, 大きさ, 重さ
  const U = { uTime: { value: 0 }, uScale: { value: 500 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 vel; attribute vec4 info; uniform float uTime, uScale; varying float vA; varying float vS;
      void main(){
        float t = uTime - info.x, k = t / info.y;
        if (t < 0. || k > 1.) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vA = 0.; vS = 0.; return; }
        float drag = 1.5; vec3 p = position + vel * (1. - exp(-drag * t)) / drag;
        p.y = max(.3, p.y - .5 * info.w * t * t);
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(info.z * (1. + 2.2 * k) * uScale / max(.5, -mv.z), uScale * .34);
        vA = (1. - k) * min(1., t * 30. + .3) * smoothstep(1.5, 6., -mv.z); vS = fract(info.x * 91.7);
      }`,
    fragmentShader: `
      varying float vA; varying float vS;
      void main(){
        vec2 c = gl_PointCoord - .5; float d = dot(c, c) * 4.;
        if (d > 1. || vA < .01) discard;
        float lit = clamp(.62 - c.y * .7 + vS * .22, 0., 1.);
        gl_FragColor = vec4(mix(vec3(.55,.67,.9), vec3(1.), lit), (1. - d) * vA * .85);
        #include <colorspace_fragment>
      }`,
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  let head = 0, dirty = 0;
  function puff(x, y, z, vx, vy, vz, life, size, weight) {
    const i = head; head = (head + 1) % N; dirty++;
    start.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3);
    info.set([U.uTime.value, life, size * C.spray.size, weight], i * 4);
  }

  // ---- 雪のかたまり ----
  const M = Q.chunks, chunks = [];
  const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: '#f7faff', flatShading: true }), M);
  im.frustumCulled = false; scene.add(im);
  for (let i = 0; i < M; i++) chunks.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), e: new THREE.Euler(), w: 0, k: new THREE.Vector3() });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < M; i++) im.setMatrixAt(i, zero);
  let ch = 0;
  function chunk(x, y, z, vx, vy, vz, size) {
    const c = chunks[ch]; ch = (ch + 1) % M;
    c.on = true; c.p.set(x, y, z); c.v.set(vx, vy, vz); c.w = R(-9, 9); c.e.set(R(0, 6), R(0, 6), 0);
    c.k.set(size * R(.7, 1.4), size * R(.4, .8), size * R(.7, 1.3)); // 板のように平たい
  }

  // ---- 降る雪 ----
  const F = Q.snowfall, fall = new Float32Array(F * 3);
  for (let i = 0; i < F * 3; i++) fall[i] = Math.random();
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fall, 3));
  const FU = { uT: { value: 0 }, uS: { value: 0 }, uScale: U.uScale };
  const flakes = new THREE.Points(fgeo, new THREE.ShaderMaterial({
    uniforms: FU, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT, uS, uScale; varying float a;
      void main(){ vec3 p = position;
        p.x = fract(p.x + uT * .02) * 34. - 17.; p.y = fract(p.y - uT * .13) * 17.; p.z = -fract(p.z - uS / 60.) * 60. + 12.;
        p.z -= uS; vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(.075 * uScale / max(1., -mv.z), 1.5, 14.); a = smoothstep(1., 5., -mv.z); }`,
    fragmentShader: `varying float a; void main(){ vec2 c = gl_PointCoord - .5; float d = dot(c,c)*4.; if (d > 1.) discard; gl_FragColor = vec4(1.,1.,1.,(1.-d)*.7*a); }`,
  }));
  flakes.frustumCulled = false; scene.add(flakes);

  const S = C.spray;
  let carry = 0, carryC = 0;
  // 左右へ噴き上がる雪。power: 雪の深さ、v: 速さ(m/s)
  function jet(z, v, depth, spread = 1) {
    const side = Math.random() < .5 ? -1 : 1, f = .35 + v / 36;
    const d = Math.min(1.5, .5 + depth * .36);
    puff(side * R(.7, 2.1), R(.3, .6 + depth * .7), z + R(.5, 3),
      side * R(3, 12) * f * S.spread * spread, R(8, 27) * f * d * S.height, -v * R(.35, .95),
      R(.7, 1.5), R(.6, 1.4) * (.6 + depth * .28), R(9, 15));
  }
  function lump(z, v, depth) {
    const side = Math.random() < .5 ? -1 : 1, f = .4 + v / 36;
    chunk(side * R(.2, 1.8), R(.4, .4 + depth), z - R(0, 1.5),
      side * R(3, 12) * f * S.spread, R(7, 17) * f * S.height, -v * R(.6, 1.25), R(.18, .34 + depth * .17));
  }

  return {
    U,
    // ぶつかった瞬間・抜けた瞬間のひと噴き
    burst(s, v, depth, big) {
      const n = Math.round((big ? .24 : .14) * N * S.amount * Math.min(1.2, .35 + depth * .3));
      for (let i = 0; i < n; i++) jet(-s, v, depth, 1.25);
      const m = Math.round(M * .5 * S.chunks * Math.min(1, .25 + depth * .27));
      for (let i = 0; i < m; i++) lump(-s, v, depth);
    },
    // 走っている間ずっと出る雪
    stream(s, v, depth, inWall, dt) {
      const flow = Math.min(1, v / 30);
      carry += dt * flow * S.amount * (inWall ? N * .75 : N * .13);
      while (carry > 1) { carry--; jet(-s, v, inWall ? depth : depth * .8); }
      if (inWall) { carryC += dt * flow * S.chunks * M * 1.1; while (carryC > 1) { carryC--; lump(-s, v, depth); } }
    },
    update(dt, s) {
      U.uTime.value += dt; FU.uT.value += dt; FU.uS.value = s;
      if (dirty) { for (const b of bufs) b.needsUpdate = true; dirty = 0; }
      let any = false;
      for (let i = 0; i < M; i++) {
        const c = chunks[i]; if (!c.on) continue; any = true;
        c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); c.e.x += c.w * dt; c.e.z += c.w * .7 * dt;
        if (c.p.y < .5 && c.v.y < 0) { // 雪原に落ちたら少し跳ねて止まる
          if (Math.abs(c.p.x) < 1.9 || c.v.y > -4) { c.v.set(0, 0, 0); c.w = 0; c.p.y = .45; if (Math.abs(c.p.x) < 1.9) c.on = false; }
          else { c.v.y *= -.25; c.v.x *= .5; c.v.z *= .5; c.w *= .4; c.p.y = .5; }
        }
        if (c.p.z > -s + 25) c.on = false;
        im.setMatrixAt(i, c.on ? m4.compose(c.p, q.setFromEuler(c.e), c.k) : zero);
      }
      if (any) im.instanceMatrix.needsUpdate = true;
    },
    clear() { info.fill(-99); dirty = 1; for (let i = 0; i < M; i++) { chunks[i].on = false; im.setMatrixAt(i, zero); } im.instanceMatrix.needsUpdate = true; },
  };
}
