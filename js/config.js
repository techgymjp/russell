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

  // ---- コース ----  手前から順に並ぶ。行を足し引きすれば数も変わる
  //  type: wall=雪の壁 crossing=踏切 switch=ポイント station=駅
  //  gap: 前の物からの距離(m)  depth: 雪の深さ(m) 0.3〜3  length: 奥行き(m)  people: 駅で待つ人数
  course: [
    { type: 'wall',     gap: 130, depth: 0.6, length: 6 },   // 浅い雪で慣れる
    { type: 'wall',     gap: 110, depth: 0.9, length: 7 },
    { type: 'crossing', gap: 180, length: 7 },               // はじめての踏切
    { type: 'wall',     gap: 120, depth: 1.2, length: 8 },
    { type: 'switch',   gap: 160, length: 16 },              // はじめてのポイント（長くたたむ）
    { type: 'wall',     gap: 120, depth: 2.0, length: 11 },  // 壁で速度を落として駅へ
    { type: 'station',  gap: 110, depth: 0.9, length: 60, people: 12 },
    { type: 'crossing', gap: 130, length: 7 },
    { type: 'wall',     gap: 80,  depth: 1.5, length: 16 },  // 長い吹きだまり
    { type: 'crossing', gap: 120, length: 7 },
    { type: 'switch',   gap: 75,  length: 16 },              // 続けて2回
    { type: 'wall',     gap: 120, depth: 2.4, length: 11 },
    { type: 'station',  gap: 100, depth: 1.1, length: 60, people: 16 },
    { type: 'switch',   gap: 110, length: 16 },
    { type: 'wall',     gap: 70,  depth: 1.5, length: 6 },
    { type: 'wall',     gap: 45,  depth: 1.7, length: 6 },
    { type: 'crossing', gap: 95,  length: 7 },
    { type: 'wall',     gap: 60,  depth: 2.4, length: 11 },
    { type: 'crossing', gap: 120, length: 7 },
    { type: 'switch',   gap: 65,  length: 16 },
    { type: 'wall',     gap: 210, depth: 3.0, length: 18 },  // 最後の大壁
  ],
  goalAfter: 130,       // 最後の壁からゴールまで (m)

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
    replay: true,       // 通過後に、ホームの様子を小さな画面で見せる
  },

  // ---- 後ろから来る始発 ----  追いつかれたら終わり
  firstTrain: {
    start: 330,         // はじめの距離 (m)
    delay: 6,           // 走り出すまで (秒)
    speed: 110,         // 速さ (km/h)。大きいほど厳しい
    warn: 130,          // 警告を出す距離 (m)
    clock: 5 * 3600 + 28 * 60, // 出発時刻（5時28分。5時30分より前に着くくらいの長さ）
  },

  // ---- 結果の評価 ---- この得点以上で S・A・B（それ未満は C）
  rank: { S: 3800, A: 2800, B: 1500 },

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
    poff: 0.6, clang: 0.9, chime: 0.6, bell: 0.35, fold: 0.4,
  },

  // 雪の中の音のこもり方 (Hz)。小さいほどこもる
  muffle: 900,

  // ---- カメラ ----
  camera: { back: 15, height: 6.6, side: 0, fov: 62 },

  // ---- 画質 ---- もたつくときは自動で解像度を下げ、それでも重ければ影を消す
  quality: {
    phone: { pixelRatio: 1.25, minPixelRatio: 0.7, particles: 560, chunks: 36, snowfall: 120, trees: 54, shadow: 1024 },
    pc:    { pixelRatio: 1.75, minPixelRatio: 1.0, particles: 1400, chunks: 90, snowfall: 300, trees: 120, shadow: 2048 },
  },
};
