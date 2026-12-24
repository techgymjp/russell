// ============================================================
//  10ステージのコース表。数字を変えて保存し、再読み込みすると反映されます。
//  gap: 前の物からの距離(m)  depth: 雪の深さ(m) 0.3〜3  length: 奥行き(m)
//  slope（坂）だけは他の物と重なる。坂の後に書いた物は、坂の上に乗る
// ============================================================
const wall = (gap, depth, length) => ({ type: 'wall', gap, depth, length });                          // 雪の壁
const crossing = (gap) => ({ type: 'crossing', gap, length: 7 });                                     // 踏切
const points = (gap) => ({ type: 'switch', gap, length: 16 });                                        // ポイント
const bridge = (gap, length = 38) => ({ type: 'bridge', gap, length });                               // 鉄橋
const station = (gap, depth, people) => ({ type: 'station', gap, depth, length: 60, people });        // 駅（20人まで）
const curve = (gap, length, angle, limit) => ({ type: 'curve', gap, length, angle, limit });          // カーブ（角度は＋が右、守る速さ km/h）
const slope = (gap, length, grade) => ({ type: 'slope', gap, length, grade });                        // 坂（grade は % 。＋が上り、−が下り）

// window: 黄色い帯の長さ(m)。短いほど難しい   goalAfter: 最後の壁からゴールまで(m)
// train: 始発の はじめの距離(m)・走り出すまで(秒)・速さ(km/h)   rank: この得点以上で S・A・B
// maxSpeed: 最高速度を変えるときだけ書く
// look（景色）… set: 置く物  hills: まわりの山の高さ  bank: 線路わきの雪の壁の高さ(m)  water: 'sea' 右が海 / 'ice' 両側が凍った湖
//   trees: 木 [線路からの近さ(m), 広がり(m), 大きさ, 近くの木を減らす割合]
//   fog: 見通し(1=晴れ)  night: 暗さ(0〜1)  snow: 降る雪の量(1〜3)  dawn: はじめの朝の近さ(0〜1)  tint: 空と霧の色
export const STAGES = [
  { // 1 田んぼの里：基本を1つずつ
    window: 22, goalAfter: 170, train: { start: 330, delay: 6, speed: 133 }, rank: { S: 1930, A: 1740, B: 1420 },
    look: { set: 'farm house', hills: .7, trees: [10, 62, 1, .6] },
    course: [wall(130, .6, 6), wall(100, .9, 7), crossing(130), wall(90, 1.2, 8), crossing(110), curve(50, 110, 26, 105), points(80), wall(90, 1.5, 10),
      station(110, .9, 10), crossing(80), slope(40, 170, 5), wall(90, 1.4, 7), points(90), crossing(70), wall(140, 2.2, 13)],
  },
  { // 2 杉の森：雪の壁が続く
    window: 18, goalAfter: 170, train: { start: 330, delay: 6, speed: 122 }, rank: { S: 2600, A: 2350, B: 1920 },
    look: { set: 'forest', hills: 2.2, trees: [8.5, 30, 1.5, 0], fog: .85, tint: '#cfe0e6' },
    course: [wall(130, 1.2, 8), wall(60, 1.2, 8), crossing(90), wall(70, 1.8, 12), points(80), curve(50, 100, -34, 95), wall(60, 1.5, 6), wall(45, 1.5, 6), wall(45, 1.5, 6),
      crossing(90), slope(20, 230, 6), wall(110, 1.4, 8), points(90), station(110, 1, 10), wall(80, 2.2, 12), crossing(70), wall(60, 1.2, 16), crossing(60), wall(170, 2.7, 15)],
  },
  { // 3 海辺の鉄橋：渡り切るまでたたむ
    window: 19, goalAfter: 170, train: { start: 330, delay: 6, speed: 124 }, rank: { S: 2590, A: 2230, B: 1820 },
    look: { set: 'sea', hills: 1.6, water: 'sea', trees: [12, 60, 1, .5], dawn: .3 },
    course: [wall(130, .9, 7), bridge(110, 30), curve(50, 140, 34, 100), bridge(70), wall(80, 1.6, 8), points(80), bridge(50), curve(40, 120, -38, 92), bridge(60, 60),
      station(110, .9, 12), bridge(60, 30), points(45), wall(80, 2, 12), curve(50, 150, 30, 105), bridge(40), bridge(50), wall(180, 2.6, 15)],
  },
  { // 4 湯けむりの里：駅と人が多い。下り坂の先にも駅
    window: 16, goalAfter: 170, train: { start: 330, delay: 6, speed: 125 }, rank: { S: 2540, A: 2190, B: 1790 },
    look: { set: 'onsen', hills: 3, trees: [16, 60, 1.1, .7], fog: .9, night: .45, tint: '#f0dccf' },
    course: [wall(130, 1, 8), station(110, .9, 12), crossing(70), slope(10, 240, -5), crossing(80), station(120, 1, 16), points(60), curve(45, 100, 30, 92), wall(70, 2, 11),
      station(110, 1.1, 14), crossing(50), crossing(55), slope(0, 230, -6), curve(60, 110, -36, 88), station(100, 1, 20), wall(80, 1.6, 14), points(70), wall(170, 2.6, 15)],
  },
  { // 5 つづら折りの峠：上って下る。カーブの連続
    window: 14, goalAfter: 170, train: { start: 330, delay: 6, speed: 105 }, rank: { S: 2810, A: 2420, B: 1980 },
    look: { set: 'forest', hills: 34, trees: [13, 62, 1.05, .1] },
    course: [slope(80, 600, 7), wall(130, 1, 8), curve(40, 90, 38, 92), wall(50, 1.4, 8), curve(40, 90, -44, 86), crossing(50), curve(35, 80, 40, 88), wall(60, 1.4, 8), points(60),
      slope(60, 700, -7), curve(90, 110, -46, 84), crossing(45), curve(35, 90, 42, 88), points(40), curve(30, 90, -36, 92), bridge(50), curve(40, 110, 48, 82), crossing(40), curve(35, 90, -30, 95), wall(170, 2.6, 15)],
  },
  { // 6 吹雪の原：先が見えない中の踏切
    window: 18, goalAfter: 170, train: { start: 330, delay: 6, speed: 128 }, rank: { S: 2810, A: 2320, B: 1900 },
    look: { set: 'fence', hills: .4, trees: [26, 60, .9, 0], fog: .42, snow: 3 },
    course: [wall(130, 1, 8), crossing(110), crossing(60), wall(70, 1.6, 8), points(70), crossing(50), crossing(45), curve(40, 120, -28, 98), wall(60, 1.5, 16), crossing(80), points(45),
      slope(0, 220, 5), crossing(55), wall(60, 1.5, 8), crossing(60), crossing(40), station(110, 1, 12), crossing(50), points(40), crossing(45), curve(40, 120, 30, 98), crossing(40), crossing(38), wall(170, 2.7, 15)],
  },
  { // 7 夜の操車場：ポイントが次々に来る
    window: 17, goalAfter: 170, train: { start: 330, delay: 6, speed: 129 }, rank: { S: 2660, A: 2140, B: 1750 },
    look: { set: 'yard', hills: .3, trees: [44, 40, .9, 0], night: 1 },
    course: [wall(130, 1, 8), points(90), points(45), wall(80, 1.7, 10), points(60), curve(35, 90, 28, 95), points(45), points(38), station(110, 1, 14), points(50), crossing(40), points(45),
      wall(70, 2, 10), points(60), points(36), curve(35, 90, -32, 92), points(40), bridge(45), points(45), points(34), wall(170, 2.8, 15)],
  },
  { // 8 雪の回廊：深い壁と上り坂
    window: 12.5, goalAfter: 170, train: { start: 330, delay: 6, speed: 107 }, rank: { S: 3460, A: 2890, B: 2370 },
    look: { set: '', hills: 5, bank: 5.2, trees: [15, 60, 1, .3], dawn: .15, tint: '#dbe6ff' },
    course: [wall(130, 1.5, 10), slope(0, 300, 5), wall(90, 1.5, 10), wall(90, 1.5, 8), crossing(70), wall(60, 2, 14), points(85), wall(60, 1.5, 6), wall(40, 1.5, 6), wall(40, 1.5, 6),
      curve(50, 110, 36, 92), wall(60, 2.2, 10), bridge(90), wall(60, 2.4, 13), crossing(100), wall(50, 1.7, 8), points(60), slope(0, 200, -6), wall(60, 2.6, 14), crossing(90), curve(40, 100, -34, 92), wall(200, 3, 17)],
  },
  { // 9 凍る湖：いちばん速い
    window: 17, goalAfter: 190, maxSpeed: 150, train: { start: 330, delay: 6, speed: 140 }, rank: { S: 3500, A: 2830, B: 2320 },
    look: { set: 'lake', hills: 2, water: 'ice', trees: [70, 50, 1, 0], night: .7, aurora: 1 },
    course: [wall(130, .8, 6), bridge(130, 60), points(80), curve(60, 160, 28, 118), wall(60, 1.2, 10), bridge(90), points(55), bridge(50), curve(50, 160, -34, 112), points(50), bridge(55, 60), wall(80, 1.6, 14),
      points(80), bridge(45), points(45), curve(45, 140, 30, 112), bridge(50, 60), points(45), bridge(45), wall(200, 2.8, 16)],
  },
  { // 10 大雪の峠：全部が来る
    window: 14.5, goalAfter: 190, train: { start: 330, delay: 6, speed: 110 }, rank: { S: 4170, A: 3480, B: 2850 },
    look: { set: 'fence', hills: 8, bank: 1.8, trees: [12, 60, 1.2, .2], fog: .5, night: .95, snow: 3 },
    course: [wall(130, 1.2, 8), crossing(90), slope(20, 420, 7), curve(50, 100, -40, 88), wall(60, 1.4, 10), points(70), crossing(40), wall(60, 1.5, 6), station(110, 1, 16), bridge(60),
      slope(0, 450, -7), curve(45, 100, 42, 86), crossing(40), points(45), curve(35, 90, -38, 88), station(100, 1, 20), crossing(45), crossing(40), wall(80, 2.4, 13), bridge(70),
      curve(35, 100, 44, 86), crossing(40), points(45), wall(60, 1.5, 16), crossing(45), crossing(38), curve(35, 100, -26, 100), wall(200, 3, 17)],
  },
];
