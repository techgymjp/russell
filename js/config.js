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
    coastDrag: 0.45,    // ボタンを離したときの減速 (m/s²)
  },

  // ---- 雪の壁 ----  手前から順に並ぶ。行を足し引きすれば壁の数も変わる
  //  gap: 前の壁からの距離(m)  depth: 雪の深さ(m) 0.3〜3  length: 壁の厚み(m)
  walls: [
    { gap: 130, depth: 0.6, length: 6 },   // 浅い雪で慣れる
    { gap: 120, depth: 0.8, length: 7 },
    { gap: 150, depth: 1.1, length: 8 },
    { gap: 180, depth: 1.4, length: 9 },
    { gap: 180, depth: 1.1, length: 22 },  // 長い吹きだまり
    { gap: 210, depth: 1.8, length: 10 },
    { gap: 210, depth: 1.2, length: 6 },   // 続けざまの3枚
    { gap: 45,  depth: 1.4, length: 6 },
    { gap: 45,  depth: 1.6, length: 6 },
    { gap: 240, depth: 2.2, length: 11 },
    { gap: 230, depth: 1.6, length: 24 },
    { gap: 250, depth: 2.6, length: 12 },
    { gap: 330, depth: 3.0, length: 18 },  // 最後の大壁
  ],
  goalAfter: 130,       // 最後の壁からゴールまで (m)

  // ---- 雪の手ごたえ（速度の落ち方）----
  snow: {
    hitLoss: 0.06,      // ぶつかった瞬間に失う速さの割合（深さ1mあたり）
    resist: 8.2,        // 雪をかき分ける重さ。大きいほど中で遅くなる
    stuckSpeed: 2,      // 壁の中でこれ以下 (km/h) になると止まったとみなす
    trackDepth: 0.3,    // 壁のない所で線路をおおう雪の深さ (m)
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
  },

  // 雪の中の音のこもり方 (Hz)。小さいほどこもる
  muffle: 900,

  // ---- カメラ ----
  camera: { back: 15, height: 6.6, side: 0, fov: 62 },

  // ---- 画質 ---- もたつくときは自動でさらに解像度を下げる
  quality: {
    phone: { pixelRatio: 1.25, minPixelRatio: 0.7, particles: 520, chunks: 44, snowfall: 110, trees: 40 },
    pc:    { pixelRatio: 1.75, minPixelRatio: 1.0, particles: 1300, chunks: 110, snowfall: 300, trees: 90 },
  },
};
