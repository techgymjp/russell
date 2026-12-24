// 走りと雪の壁の計算だけ（描画なし）
export const KMH = 3.6;
const HALF_WIDTH = 1.8, SNOW_DENSITY = 0.3; // 雪をかく幅の半分(m)、雪の重さ(トン/m³)

export function createRun(C) {
  let at = 0;
  const walls = C.walls.map((w, i) => {
    const start = at + w.gap;
    at = start + w.length;
    // front: まだ残っている雪の手前の端（途中で止まると、掘った分だけ奥へ進む）
    return { i, start, end: at, front: start, depth: w.depth, length: w.length };
  });
  return {
    s: 0, far: 0, v: C.run.startSpeed / KMH, top: 0, broken: 0, tons: 0, retries: 0,
    walls, goal: at + C.goalAfter, inWall: null, state: 'run', timer: 0, backTo: 0,
  };
}

// 1コマ進める。起きたことは on.hit / on.breakout / on.stuck / on.retry / on.goal で知らせる
// state: run=走行中 stuck=壁で停止 back=自動で後退中 goal=ゴール後
export function step(r, C, throttle, dt, on) {
  if (r.state === 'stuck') {
    if ((r.timer -= dt) <= 0) { r.state = 'back'; r.backTo = Math.max(0, r.s - C.retry.distance); }
    return;
  }
  if (r.state === 'back') {
    // 終わりぎわは、なめらかに止まる
    const want = -Math.min(C.retry.speed / KMH, Math.sqrt(2 * 4 * Math.max(0, r.s - r.backTo)) + 0.3);
    r.v = Math.max(want, r.v - 4 * dt);
    r.s += r.v * dt;
    if (r.s <= r.backTo) { r.v = 0; r.state = 'run'; r.retries++; on.retry(); }
    return;
  }

  const vmax = C.run.maxSpeed / KMH;
  if (throttle) r.v += Math.max(0, C.run.accel * (1 - C.run.accelFade * r.v / vmax)) * dt;
  else r.v = Math.max(0, r.v - C.run.coastDrag * dt);
  r.v = Math.min(r.v, vmax);

  const next = r.walls[r.broken];
  if (next && !r.inWall && r.v > 0 && r.s + r.v * dt >= next.front) {
    const before = r.v;
    r.inWall = next;
    r.v *= Math.max(0.2, 1 - C.snow.hitLoss * next.depth);
    on.hit(next, before);
  }
  let dx = r.v * dt;
  const w = r.inWall;
  if (w) {
    // 「勢い（速さの2乗）」を雪の重さぶん削る。遅いほど急に止まる
    dx = Math.min(dx, w.end - r.s);
    r.v = Math.sqrt(Math.max(0, r.v * r.v - 2 * C.snow.resist * w.depth * dx));
  }
  r.s += dx;
  r.top = Math.max(r.top, r.v);
  if (r.s > r.far) { // 初めて通る所の雪だけ数える
    r.tons += (w ? w.depth : C.snow.trackDepth) * HALF_WIDTH * 2 * SNOW_DENSITY * (r.s - r.far);
    r.far = r.s;
  }
  if (w) {
    w.front = Math.max(w.front, r.s);
    if (r.s >= w.end - 1e-6) { r.broken++; r.inWall = null; on.breakout(w); }
    else if (r.v * KMH <= C.snow.stuckSpeed) {
      r.v = 0; r.inWall = null; r.state = 'stuck'; r.timer = C.retry.wait; on.stuck(w);
    }
  }
  if (r.state === 'run' && r.s >= r.goal) { r.state = 'goal'; on.goal(); }
}
