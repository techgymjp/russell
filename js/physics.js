// 走りと雪の壁の計算だけ（描画なし）
export const KMH = 3.6;
const HALF_WIDTH = 1.8, SNOW_DENSITY = 0.3; // 雪をかく幅の半分(m)、雪の重さ(トン/m³)

export const TAIL = 18; // 先頭から最後尾まで (m)
const SAFE = 0.6; // これ以上たたんでいれば引っかからない

export function createRun(C, route = 'sato') {
  const R = C.routes[route];
  const r = blank(C, R); r.route = route; r.R = R;
  if (R.endless) extend(r); else { for (const c of R.course) add(r, c); r.goal = r.at + R.goalAfter; }
  return r;
}
// コースの最後に1つ足す
function add(r, c) {
  const i = r.order.length, start = r.at + c.gap;
  r.at = start + c.length;
  // front: まだ残っている雪の手前の端（途中で止まると、掘った分だけ奥へ進む）
  const o = { i, type: c.type, start, end: r.at, front: start, depth: c.depth || 0, length: c.length, from: start - c.gap, done: false };
  r.order.push(o); (c.type === 'wall' ? r.walls : c.type === 'station' ? r.stations : r.marks).push(o);
  if (c.type === 'station') {
    o.n = r.stations.length - 1; o.hits = 0; o.people = [];
    for (let k = 0; k < c.people; k++) { // s:場所 x:線路からの距離（左右交互） hit:雪だるまになったか
      const j = (k * 0.618 + i * 0.37) % 1;
      o.people.push({ s: start + 5 + (c.length - 10) * (k + 0.3 + j * 0.4) / c.people, x: (k % 2 ? 1 : -1) * (5 + j * 2.2), hit: false, passed: false });
    }
  }
}
// 果ての線：いつも700m先まで作っておく。同じ組は続けて出さない
function extend(r) {
  while (r.at < r.s + 700) {
    const G = r.R.groups, can = G.filter((g) => g.from * 1000 <= r.at && g !== r.lastGroup);
    const g = r.order.length ? can[Math.floor(Math.random() * can.length)] : G[0];
    r.lastGroup = g; for (const c of g.items) add(r, c);
  }
}
function blank(C, R) {
  return {
    s: 0, far: 0, v: C.run.startSpeed / KMH, top: 0, broken: 0, retries: 0,
    tons: 0, left: 0, score: 0, combo: 1, perfect: 0, passed: 0,   // 飛ばした雪、残雪、得点、倍率
    fold: 0, wasHeld: false, pressS: -1e9, pressV: 1, pressT: 9, late: null,
    stationAt: 0, snowmen: 0, time: 0, chase: -R.train.start, gap: R.train.start,
    walls: [], marks: [], stations: [], order: [], at: 0, goal: Infinity, inWall: null, state: 'run', timer: 0, backTo: 0,
  };
}

// 1コマ進める。input = { go: 加速, fold: たたむ }。起きたことは on.～ で知らせる
// state: run=走行中 stuck=壁で停止 back=自動で後退中 goal=ゴール後 over=始発に追いつかれた
export function step(r, C, input, dt, on) {
  const F = C.fold;
  if (r.state === 'over') { r.v = Math.max(0, r.v - 9 * dt); r.s += r.v * dt; return; }
  if (r.state !== 'goal') {
    r.time += dt;
    const T = r.R.train;
    if (r.time > T.delay) r.chase += (T.speed + (T.speedUp || 0) * r.s / 1000) / KMH * dt;
    if (T.maxLead) r.chase = Math.max(r.chase, r.s - TAIL - T.maxLead);
    if (r.R.endless) extend(r);
    r.gap = r.s - TAIL - r.chase;
    if (r.gap <= 3) { r.gap = 0; r.state = 'over'; r.v = Math.max(0, r.v); r.inWall = null; on.over(); return; }
  }
  if (input.fold !== r.wasHeld) {
    r.wasHeld = input.fold; on.fold(input.fold);
    if (input.fold) {
      r.pressS = r.s; r.pressV = Math.max(1, r.v); r.pressT = 0;
      if (r.late) { on.late(r.late.o, r.late.t + SAFE * F.time); r.late = null; }
    }
  }
  r.pressT += dt;
  if (r.late && (r.late.t += dt) > 1.5) r.late = null;
  r.fold = Math.min(1, Math.max(0, r.fold + (input.fold ? dt : -dt) / F.time));
  const open = r.fold < 0.5;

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
  if (input.go) r.v += Math.max(0, C.run.accel * (1 - C.run.accelFade * r.v / vmax)) * dt;
  else r.v = Math.max(0, r.v - C.run.coastDrag * dt);
  r.v = Math.min(r.v, vmax);

  const next = r.walls[r.broken];
  if (next && !r.inWall && r.v > 0 && r.s + r.v * dt >= next.front) {
    const before = r.v;
    r.inWall = next;
    r.v *= Math.max(0.2, 1 - C.snow.hitLoss * next.depth);
    on.hit(next, before);
  }
  // 駅：線路に雪がたまっている。先頭が通った瞬間に、人へ雪が届くかを決める
  const st = r.stations[r.stationAt], inSt = st && r.s >= st.start ? st : null;
  r.inStation = inSt;
  if (inSt && open) r.v = Math.max(Math.min(r.v, 4), r.v - C.station.drag * C.snow.resist * inSt.depth * dt);
  let dx = r.v * dt;
  const w = r.inWall;
  if (w) {
    // 「勢い（速さの2乗）」を雪の重さぶん削る。遅いほど急に止まる
    dx = Math.min(dx, w.end - r.s);
    r.v = Math.sqrt(Math.max(0, r.v * r.v - 2 * C.snow.resist * (open ? 1 : F.wallResist) * w.depth * dx));
  }
  r.s += dx;
  r.top = Math.max(r.top, r.v);

  if (inSt) {
    for (const p of inSt.people) {
      if (p.passed || r.s < p.s) continue;
      p.passed = true;
      if (open && r.v * KMH > C.station.safeSpeed + (Math.abs(p.x) - 5) * C.station.reach) {
        p.hit = true; inSt.hits++; r.snowmen++; r.score = Math.max(0, r.score - C.station.penalty); on.snowman(inSt, p);
      }
    }
    if (!open) inSt.folded = true;
    if (r.s >= inSt.end) {
      inSt.done = true; r.stationAt++;
      const quiet = !inSt.hits && !inSt.folded; // 雪をかきながら、だれにもかけなかった
      if (quiet) r.combo = Math.min(F.maxCombo, r.combo + 1);
      on.station(inSt, quiet);
    }
  }

  // 踏切・ポイント
  const m = r.marks[r.passed];
  const inside = m && r.s >= m.start;
  if (inside) {
    if (!m.caught && r.fold < SAFE) {
      m.caught = true; r.combo = 1; r.v *= F.caughtSpeed;
      const kind = m.entered ? 'open' : 'late';
      on.caught(m, kind);
      if (kind === 'late') {
        if (input.fold) on.late(m, Math.max(0.01, SAFE * F.time - r.pressT));
        else r.late = { o: m, t: 0 };
      }
    }
    m.entered = true;
    if (r.s >= m.end) {
      m.done = true; r.passed++;
      if (!m.caught) {
        const early = m.start - r.pressS - F.window;
        if (early <= 1) { r.perfect++; r.combo = Math.min(F.maxCombo, r.combo + 1); on.perfect(m); }
        else on.early(m, early / r.pressV);
      }
    }
  }

  if (r.s > r.far) { // 初めて通る所の雪だけ数える。踏切とポイントの上は数えない
    const t = (w ? w.depth : inSt ? inSt.depth : C.snow.trackDepth) * HALF_WIDTH * 2 * SNOW_DENSITY * (r.s - r.far);
    if (!inside) { if (open) { r.tons += t; r.score += t * r.combo; } else r.left += t; }
    r.far = r.s;
  }
  if (w) {
    w.front = Math.max(w.front, r.s);
    if (r.s >= w.end - 1e-6) { w.done = true; r.broken++; r.inWall = null; on.breakout(w); }
    else if (r.v * KMH <= C.snow.stuckSpeed) {
      r.v = 0; r.inWall = null; r.state = 'stuck'; r.timer = C.retry.wait; on.stuck(w);
    }
  }
  if (r.state === 'run' && r.s >= r.goal) { r.state = 'goal'; on.goal(); }
}
