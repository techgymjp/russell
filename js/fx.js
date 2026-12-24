// 雪煙・雪のかたまり・火花・降る雪
import * as THREE from '../vendor/three.module.min.js';
import { CONFIG as C } from './config.js';
import { BEND, BEND_GLSL } from './bend.js';
import { puffs, noise } from './textures.js';
const R = (a, b) => a + Math.random() * (b - a);

export function createFx(scene, Q) {
  // ---- 雪煙と火花 ---- 飛び方は画面側(GPU)で計算し、出す瞬間だけ書き込む
  const N = Q.particles;
  const start = new Float32Array(N * 3), vel = new Float32Array(N * 3), info = new Float32Array(N * 4).fill(-99), kind = new Float32Array(N);
  const geo = new THREE.BufferGeometry();
  const A = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; };
  const bufs = [A('position', start, 3), A('vel', vel, 3), A('info', info, 4), A('kind', kind, 1)]; // info: 生まれた時刻, 寿命, 大きさ, 重さ  kind: 0=煙 1=粒 2=火花
  const U = { ...BEND, uTime: { value: 0 }, uScale: { value: 500 }, uMap: { value: puffs() }, uS: { value: 0 }, uGale: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
  const pts = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: BEND_GLSL + `
      attribute vec3 vel; attribute vec4 info; attribute float kind; uniform float uTime, uScale, uS;
      varying float vA, vK, vSeed, vWarm;
      void main(){
        float t = uTime - info.x, k = t / info.y; vK = kind; vSeed = fract(info.x * 91.7 + position.x * 3.1);
        if (t < 0. || k > 1.) { gl_Position = vec4(2.,2.,2.,1.); gl_PointSize = 0.; vA = 0.; vWarm = 0.; return; }
        float drag = kind < .5 ? 1.7 : kind < 1.5 ? .9 : .5;
        vec3 p = position + vel * (1. - exp(-drag * t)) / drag; p.y -= .5 * info.w * t * t;
        if (kind < .5) p.xz += vec2(sin(t * 2. + vSeed * 30.), cos(t * 1.6 + vSeed * 20.)) * .3 * t;
        p.y = max(.3, p.y);
        vec4 mv = viewMatrix * bend(modelMatrix * vec4(p, 1.)); gl_Position = projectionMatrix * mv;
        float grow = kind < .5 ? 1. + 2.6 * k : 1.;
        gl_PointSize = min(info.z * grow * uScale / max(.5, -mv.z), uScale * .4);
        if (kind > .5) gl_PointSize = max(gl_PointSize, 1.6);
        vA = (kind < .5 ? pow(1. - k, 1.3) : 1. - k * k) * min(1., t * 30. + .3) * smoothstep(1.5, 7., -mv.z);
        float ahead = -p.z - uS; vWarm = smoothstep(-3., 5., ahead) * smoothstep(4.5 + ahead * .25, .5, abs(p.x)) * smoothstep(7., 2., p.y); // 前照灯に照らされる所
      }`,
    fragmentShader: `
      uniform sampler2D uMap; uniform vec3 uTint; varying float vA, vK, vSeed, vWarm;
      void main(){
        if (vA < .01) discard; vec2 c = gl_PointCoord - .5;
        if (vK > .5) { float d = dot(c, c) * 4.; if (d > 1.) discard;
          gl_FragColor = vK < 1.5 ? vec4(mix(vec3(.82,.88,.98), vec3(1.,.93,.8), vWarm), (1. - d) * vA * .9) : vec4(1., mix(.45, .95, 1. - d), .35 * (1. - d), vA); return; }
        float a = vSeed * 6.28, s = sin(a), o = cos(a); vec2 r = mat2(o, -s, s, o) * c; if (max(abs(r.x), abs(r.y)) > .5) discard;
        vec2 cell = vec2(step(.5, fract(vSeed * 7.)), step(.5, fract(vSeed * 13.)));
        vec4 t = texture2D(uMap, (r * .97 + .5 + cell) * .5);
        float lit = clamp(.55 - c.x * .55 - c.y * .75 + (t.g - .5) * 1.7, 0., 1.);
        vec3 col = mix(vec3(.56,.64,.79), vec3(.98,.99,1.), lit); col = mix(col, vec3(1.,.9,.74) * (.65 + .4 * lit), vWarm * .6);
        gl_FragColor = vec4(col * uTint, t.b * min(1., vA * 1.25));
      }`,
  }));
  pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  let head = 0, dirty = false;
  function emit(k, x, y, z, vx, vy, vz, life, size, weight) {
    const i = head; head = (head + 1) % N; dirty = true;
    start.set([x, y, z], i * 3); vel.set([vx, vy, vz], i * 3); info.set([U.uTime.value, life, size, weight], i * 4); kind[i] = k;
  }

  // ---- 雪のかたまり ---- ごつごつした形
  const M = Q.chunks, chunks = [], rock = new THREE.IcosahedronGeometry(1, 2), P = rock.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = .66 + .7 * noise(x * 1.7 + 9, y * 1.7 + z * 1.3 + 9); P.setXYZ(i, x * k, y * k, z * k); }
  rock.computeVertexNormals();
  const im = new THREE.InstancedMesh(rock, new THREE.MeshLambertMaterial({ color: '#f4f8ff', emissive: '#39445e' }), M); im.frustumCulled = false; scene.add(im);
  for (let i = 0; i < M; i++) chunks.push({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), e: new THREE.Euler(), w: 0, k: new THREE.Vector3() });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < M; i++) im.setMatrixAt(i, zero);
  let ch = 0;
  function lump(z, v, depth) {
    const c = chunks[ch], side = Math.random() < .5 ? -1 : 1, f = .4 + v / 36, size = R(.12, .28 + depth * .15); ch = (ch + 1) % M;
    c.on = true; c.p.set(side * R(.2, 1.8), R(.4, .4 + depth), z - R(0, 1.5)); c.w = R(-9, 9); c.e.set(R(0, 6), R(0, 6), 0);
    c.v.set(side * R(3, 12) * f * S.spread, R(7, 17) * f * S.height, -v * R(.6, 1.25));
    c.k.set(size * R(.8, 1.6), size * R(.45, .9), size * R(.8, 1.5)); // 板のように平たい
  }

  // ---- 降る雪 ----
  let falling = 1; const F = Q.snowfall * 3, fall = new Float32Array(F * 3).map(() => Math.random());
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fall, 3));
  const flakes = new THREE.Points(fgeo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime, uS, uScale, uGale; varying float a;
      void main(){ vec3 p = position;
        p.x = fract(p.x + uTime * (.02 + .5 * uGale) + sin(uTime + p.y * 40.) * .004) * 34. - 17.; p.y = fract(p.y - uTime * (.11 + .3 * uGale)) * 17.; p.z = -fract(p.z - uS / 60.) * 60. + 12. - uS;
        vec4 mv = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((.03 + .05 * position.x) * (1. + 1.1 * uGale) * uScale / max(1., -mv.z), 1.2, 16. + 12. * uGale); a = smoothstep(1., 6., -mv.z) * (.4 + .5 * position.y + .3 * uGale); }`,
    fragmentShader: `varying float a; void main(){ vec2 c = gl_PointCoord - .5; float d = dot(c,c)*4.; if (d > 1.) discard; gl_FragColor = vec4(.93,.96,1.,(1.-d)*a); }`,
  }));
  flakes.frustumCulled = false; scene.add(flakes);

  const S = C.spray;
  let load = 1; // 軽くするときの粒の割合
  let carry = 0, carryC = 0;
  // 左右へ噴き上がる雪。power: 雪の深さ、v: 速さ(m/s)
  function jet(z, v, depth, spread = 1) {
    const side = Math.random() < .5 ? -1 : 1, f = .35 + v / 36, d = Math.min(1.5, .5 + depth * .36), grain = Math.random() < .3;
    emit(grain ? 1 : 0, side * R(.9, 2.2), R(.3, .6 + depth * .7), z + R(.5, 3.5),
      side * R(3, 12) * f * S.spread * spread, R(8, 27) * f * d * S.height, -v * R(.35, .95),
      grain ? R(.8, 1.4) : R(.8, 1.7), grain ? R(.05, .15) : R(1.3, 2.7) * (.62 + depth * .3) * S.size, grain ? R(12, 18) : R(7, 12));
  }
  return {
    U,
    lighten(k) { load = k; flakes.geometry.setDrawRange(0, Math.round(F / 3 * falling * k)); },
    weather(snow = 1) { falling = Math.min(3, snow); U.uGale.value = snow > 1 ? 1 : 0; this.lighten(load); }, // 降る雪の量と風
    boost: 1, // 絶好調のとき雪煙を増やす
    dawn(k, dark = 1) { U.uTint.value.set(1 + .06 * k, 1 - .06 * k, 1 - .17 * k).multiplyScalar(.3 + .7 * dark); },
    // ぶつかった瞬間・抜けた瞬間のひと噴き
    burst(s, v, depth, big) {
      const n = Math.round((big ? .24 : .14) * N * load * S.amount * Math.min(1.2, .35 + depth * .3));
      for (let i = 0; i < n; i++) jet(-s, v, depth, 1.25);
      const m = Math.round(M * .5 * S.chunks * Math.min(1, .25 + depth * .27)); for (let i = 0; i < m; i++) lump(-s, v, depth);
    },
    // 走っている間ずっと出る雪
    stream(s, v, depth, inWall, dt) {
      const flow = Math.min(1, v / 30);
      carry += dt * flow * load * this.boost * S.amount * (inWall ? N * .72 : N * .17);
      while (carry > 1) { carry--; jet(-s, v, inWall ? depth : depth * .8); }
      if (inWall) { carryC += dt * flow * S.chunks * M * 1.1; while (carryC > 1) { carryC--; lump(-s, v, depth); } }
    },
    // 人にかかった雪・払い落とした雪
    poof(x, y, s, big) {
      for (let i = 0; i < (big ? 9 : 6); i++) emit(i % 3 === 2 ? 1 : 0, x + R(-.4, .4), y + R(.2, 1.6), -s + R(-.4, .4), R(-2.2, 2.2), R(.5, 4), R(-2, 2), R(.5, 1), i % 3 === 2 ? .1 : R(.6, 1.1), 5);
    },
    // 引っかかったときの火花
    sparks(s, v, n) {
      for (let i = 0; i < n; i++) { const d = Math.random() < .5 ? -1 : 1; emit(2, d * R(1.2, 3.2), R(.4, 1), -s + R(0, 6), d * R(1, 12), R(3, 15), -v * R(.2, 1), R(.35, .95), R(.09, .22), 22); }
    },
    update(dt, s) {
      U.uTime.value += dt; U.uS.value = s;
      if (dirty) { for (const b of bufs) b.needsUpdate = true; dirty = false; }
      let any = false;
      for (let i = 0; i < M; i++) {
        const c = chunks[i]; if (!c.on) continue; any = true;
        c.v.y -= 20 * dt; c.p.addScaledVector(c.v, dt); c.e.x += c.w * dt; c.e.z += c.w * .7 * dt;
        if (c.p.y < .7 && c.v.y < 0) { // 雪原に落ちたら少し跳ねて止まる
          if (Math.abs(c.p.x) < 1.9) c.on = false;
          else if (c.v.y > -4) { c.v.set(0, 0, 0); c.w = 0; c.p.y = .68; }
          else { c.v.y *= -.25; c.v.x *= .5; c.v.z *= .5; c.w *= .4; c.p.y = .7; }
        }
        if (c.p.z > -s + 25) c.on = false;
        im.setMatrixAt(i, c.on ? m4.compose(c.p, q.setFromEuler(c.e), c.k) : zero);
      }
      if (any) im.instanceMatrix.needsUpdate = true;
    },
    clear() { info.fill(-99); dirty = true; for (let i = 0; i < M; i++) { chunks[i].on = false; im.setMatrixAt(i, zero); } im.instanceMatrix.needsUpdate = true; },
  };
}
