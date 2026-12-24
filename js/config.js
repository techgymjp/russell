// ============================================================
//  調整値はすべてこのファイルにあります。
//  数字を変えて保存し、ページを再読み込みすると反映されます。
// ============================================================
export const CONFIG = {
  // ---- 走り ----
  run: {
    startSpeed: 0,      // 出発時の速さ (km/h)
    maxSpeed: 130,      // 最高速度 (km/h)
    accel: 5.2,         // 加速の強さ (m/s²)。大きいほどすぐ速くなる
    accelFade: 0.75,    // 高速での加速の鈍り (0=鈍らない 1=最高速度でゼロ)
    coastDrag: 1.2,     // ボタンを離したときの減速 (m/s²)
  },

  // ---- 路線 ----
  //  type: wall=雪の壁 crossing=踏切 switch=ポイント bridge=鉄橋 station=駅 curve=カーブ
  //  カーブ → angle: 曲がる角度(度。＋が右、−が左。果ての線では左右を自動で決める)  limit: 守る速さ(km/h)
  //  gap: 前の物からの距離(m)  depth: 雪の深さ(m) 0.3〜3  length: 奥行き(m)  people: 駅で待つ人数（20人まで）
  routes: {
    // 里の線：決まったコース。始発が来る前に走り切る
    sato: {
      course: [
        { type: 'wall',     gap: 130, depth: 0.6, length: 6 },   // 浅い雪で慣れる
        { type: 'wall',     gap: 110, depth: 0.9, length: 7 },
        { type: 'curve',    gap: 45,  length: 110, angle: 26, limit: 115 }, // ゆるいカーブで慣れる
        { type: 'crossing', gap: 75,  length: 7 },               // はじめての踏切
        { type: 'wall',     gap: 120, depth: 1.2, length: 8 },
        { type: 'switch',   gap: 160, length: 16 },              // はじめてのポイント（長くたたむ）
        { type: 'wall',     gap: 120, depth: 2.0, length: 11 },  // 壁で速度を落として駅へ
        { type: 'station',  gap: 110, depth: 0.9, length: 60, people: 12 },
        { type: 'curve',    gap: 45,  length: 110, angle: -40, limit: 92 },
        { type: 'crossing', gap: 65,  length: 7 },
        { type: 'wall',     gap: 80,  depth: 1.5, length: 16 },  // 長い吹きだまり
        { type: 'crossing', gap: 120, length: 7 },
        { type: 'switch',   gap: 75,  length: 16 },              // 続けて2回
        { type: 'wall',     gap: 120, depth: 2.4, length: 11 },
        { type: 'station',  gap: 100, depth: 1.1, length: 60, people: 16 },
        { type: 'curve',    gap: 45,  length: 120, angle: 45, limit: 90 },  // 曲がった先に鉄橋
        { type: 'bridge',   gap: 70,  length: 38 },              // 鉄橋（渡り切るまでたたむ）
        { type: 'wall',     gap: 80,  depth: 1.5, length: 6 },
        { type: 'wall',     gap: 45,  depth: 1.7, length: 6 },
        { type: 'curve',    gap: 40,  length: 100, angle: -31, limit: 100 },
        { type: 'crossing', gap: 65,  length: 7 },
        { type: 'wall',     gap: 60,  depth: 2.4, length: 11 },
        { type: 'crossing', gap: 120, length: 7 },
        { type: 'switch',   gap: 65,  length: 16 },
        { type: 'wall',     gap: 210, depth: 3.0, length: 18 },  // 最後の大壁
      ],
      goalAfter: 170,     // 最後の壁からゴールまで (m)。この間に日が昇る
      train: { start: 330, delay: 6, speed: 107 },  // 始発：はじめの距離(m)、走り出すまで(秒)、速さ(km/h)
      rank: { S: 4400, A: 3300, B: 1700 },          // この得点以上で S・A・B（それ未満は C）
    },
    // 果ての線：終わりなし。下の「組」を順不同で並べ続ける
    hate: {
      endless: true,
      // from: 何km地点から出るか
      groups: [
        { from: 0,   items: [{ type: 'wall', gap: 130, depth: 0.9, length: 7 }, { type: 'crossing', gap: 140, length: 7 }] },
        { from: 0,   items: [{ type: 'wall', gap: 120, depth: 1.2, length: 8 }, { type: 'switch', gap: 130, length: 16 }] },
        { from: 0.2, items: [{ type: 'curve', gap: 110, length: 110, angle: 28, limit: 112 }, { type: 'wall', gap: 60, depth: 1.2, length: 8 }] },
        { from: 0.4, items: [{ type: 'bridge', gap: 150, length: 38 }, { type: 'wall', gap: 90, depth: 1.5, length: 6 }] },
        { from: 0.6, items: [{ type: 'wall', gap: 130, depth: 2.0, length: 11 }, { type: 'station', gap: 110, depth: 0.9, length: 60, people: 14 }] },
        { from: 1,   items: [{ type: 'wall', gap: 120, depth: 1.5, length: 16 }, { type: 'crossing', gap: 100, length: 7 }, { type: 'switch', gap: 75, length: 16 }] },
        { from: 1.2, items: [{ type: 'wall', gap: 120, depth: 1.5, length: 6 }, { type: 'curve', gap: 100, length: 110, angle: 42, limit: 92 }, { type: 'crossing', gap: 70, length: 7 }] },
        { from: 1.5, items: [{ type: 'wall', gap: 130, depth: 1.5, length: 6 }, { type: 'wall', gap: 45, depth: 1.5, length: 6 }, { type: 'crossing', gap: 80, length: 7 }] },
        { from: 2,   items: [{ type: 'crossing', gap: 130, length: 7 }, { type: 'bridge', gap: 60, length: 38 }] },
        { from: 2.5, items: [{ type: 'wall', gap: 130, depth: 2.4, length: 11 }, { type: 'crossing', gap: 65, length: 7 }, { type: 'wall', gap: 60, depth: 1.2, length: 8 }] },
        { from: 2.5, items: [{ type: 'curve', gap: 150, length: 100, angle: 36, limit: 98 }, { type: 'curve', gap: 40, length: 100, angle: 36, limit: 98 }, { type: 'wall', gap: 60, depth: 1.5, length: 6 }] },
        { from: 3,   items: [{ type: 'crossing', gap: 120, length: 7 }, { type: 'crossing', gap: 55, length: 7 }, { type: 'switch', gap: 55, length: 16 }] },
        { from: 3.5, items: [{ type: 'wall', gap: 200, depth: 3.0, length: 18 }, { type: 'bridge', gap: 110, length: 38 }] },
      ],
      // speedUp: 1kmごとに始発が速くなる量(km/h)  maxLead: 引き離せる距離の上限(m)
      train: { start: 330, delay: 6, speed: 101, speedUp: 4.6, maxLead: 380 },
      rank: { S: 9000, A: 5000, B: 2000 },
      dawnKm: 5,          // 何km走ると、すっかり朝になるか
    },
  },

  // ---- 雪の手ごたえ（速度の落ち方）----
  snow: {
    hitLoss: 0.06,      // ぶつかった瞬間に失う速さの割合（深さ1mあたり）
    resist: 8.2,        // 雪をかき分ける重さ。大きいほど中で遅くなる
    stuckSpeed: 2,      // 壁の中でこれ以下 (km/h) になると止まったとみなす
    trackDepth: 0.3,    // 壁のない所で線路をおおう雪の深さ (m)
  },

  // ---- 爪と翼をたたむ ----
  fold: {
    time: 0.18,         // たたみ終わる・開き終わるまで (秒)
    window: 24,         // 「見事」になる黄色い帯の長さ (m)。距離なので、速いほど猶予が短い
    caughtSpeed: 0.5,   // 引っかかったとき、速さを何倍にするか
    wallResist: 1.6,    // たたんだまま壁に入ったときの重さの倍率
    maxCombo: 5,        // 倍率の上限（「見事」ごとに +1、引っかかると ×1）
  },

  // ---- 駅 ----
  station: {
    safeSpeed: 70,      // これ以下 (km/h) なら、雪はだれにもかからない
    reach: 12,          // 線路から1m遠い人ごとに、かかり始める速さがこれだけ上がる (km/h)
    penalty: 30,        // 雪だるま1人ごとの減点
    drag: 0.14,         // 駅の雪の重さ（壁を1としたとき）
  },

  // ---- 後ろから来る始発 ----  速さは路線ごと（上の train）
  firstTrain: {
    warn: 130,          // 警告を出す距離 (m)
    clock: 5 * 3600 + 28 * 60, // 出発時刻（5時28分。5時30分より前に着くくらいの長さ）
  },

  // ---- カーブ ---- 守る速さを超えると傾きがたまり、いっぱいになると脱線して終わり
  curve: {
    tilt: 1.5,          // 傾きのたまりやすさ。大きいほどすぐ脱線する
    recover: 0.9,       // 速さを守ったときの戻りやすさ (1秒あたり)
    scrape: 8,          // 速すぎるとき、加速を離すと車輪がこすれて効く減速 (m/s²)
    hold: 0.45,         // 加速を離している間の、傾きのたまりやすさの倍率
    warn: 1.0,          // 脱線の何秒前に警告するか
    sign: 230,          // 何m手前から、守る速さの標識を画面に出すか
  },

  // ---- 壁で止まったときの、自動の後退 ----  合わせて約8秒の遅れになる
  retry: {
    wait: 1.0,          // 止まってから後退を始めるまで (秒)
    distance: 45,       // 下がる距離 (m)
    speed: 28,          // 下がる速さ (km/h)
  },

  // ---- 雪の噴き上がり ----
  spray: {
    amount: 1.0,        // 全体の量（0.5で半分、2で倍）
    height: 1.0,        // 噴き上がる高さ
    spread: 1.0,        // 左右への広がり
    size: 1.0,          // 雪煙の粒の大きさ
    chunks: 1.0,        // 雪のかたまりの数
    whiteout: 0.55,     // 画面が白くなる強さ (0〜1)
  },

  // ---- 画面の揺れ ----
  shake: {
    power: 1.0,         // 全体の強さ（0で揺れなし）
    hit: 0.55,          // ぶつかった瞬間
    grind: 0.42,        // 雪の中を進む間
    caught: 0.95,       // たたみ遅れで引っかかった瞬間
    run: 0.10,          // ふだんの走行
    decay: 1.7,         // おさまる速さ
    lurch: 1.0,         // カメラが前につんのめる強さ
    hitStop: 0.09,      // ぶつかった瞬間に時間が止まる長さ (秒)
    reducedMotion: 0.35,// 端末で「視差効果を減らす」がオンのときの倍率
    vibrate: true,      // 本体の振動（対応する端末だけ）
  },

  // ---- 音量 ---- 0〜1くらい
  sound: {
    master: 0.9, hit: 1.0, grind: 0.8, breakout: 0.9,
    engine: 0.32, rail: 0.3, wind: 0.2, clack: 0.3, horn: 0.4,
    squeal: 0.4, poff: 0.6, bridge: 0.55, chase: 0.6, bird: 0.25, clang: 0.9, chime: 0.6, bell: 0.35, fold: 0.4,
  },

  // 雪の中の音のこもり方 (Hz)。小さいほどこもる
  muffle: 900,

  // ---- カメラ ----
  camera: { back: 15, height: 6.6, side: 0, fov: 62 },

  // ---- 画質 ---- 起動時に端末の速さを測って段階を選び、走行中にもたつけばさらに下げる
  //  shadow: 影の細かさ（0で影なし）  replay: 駅の小窓
  quality: {
    pc:   { pixelRatio: 1.75, minPixelRatio: 1.0, particles: 1400, chunks: 90, snowfall: 300, trees: 120, shadow: 2048, replay: true },
    high: { pixelRatio: 1.25, minPixelRatio: 0.8, particles: 560, chunks: 36, snowfall: 120, trees: 54, shadow: 1024, replay: true },
    mid:  { pixelRatio: 1.0,  minPixelRatio: 0.7, particles: 440, chunks: 28, snowfall: 90, trees: 42, shadow: 0, replay: true },
    low:  { pixelRatio: 0.75, minPixelRatio: 0.55, particles: 300, chunks: 18, snowfall: 60, trees: 30, shadow: 0, replay: false },
    budget: { mid: 9, low: 17 }, // 1コマの描画がこのミリ秒を超えたら、その段階まで下げる
  },
};
