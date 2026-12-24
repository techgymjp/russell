# 豪雪ラッセル（仮）

雪の壁を勢いで割って進む、縦画面の3Dゲーム。いまは[企画書](docs/企画書.md)の**段階2の試作**（雪の壁、たたむ操作、踏切、ポイント）です。

- 遊ぶ：https://techgymjp.github.io/russell/
- 調整する：`js/config.js` にコース・雪の深さ・加速・たたむ猶予・揺れ・雪煙・音量・画質をまとめてあります
- 言語を指定して開く：`?lang=en` など（20言語）

ビルドは不要です。手元で動かすには `python3 -m http.server 8000` を実行し、http://localhost:8000/ を開きます。

| ファイル | 内容 |
| --- | --- |
| `js/config.js` | 調整値 |
| `js/physics.js` | 走りと雪の抵抗の計算 |
| `js/world.js` | 景色・雪の壁・踏切・ポイント |
| `js/train.js` | 車両 |
| `js/textures.js` | 質感・空・木（すべて計算で生成） |
| `js/fx.js` | 雪煙・雪のかたまり・火花 |
| `js/audio.js` | 音（すべて計算で生成） |
| `js/i18n.js` | 20言語の文言 |
| `js/main.js` | 進行・入力・カメラ |
