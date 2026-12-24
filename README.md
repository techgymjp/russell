# 豪雪ラッセル（仮）

雪の壁を勢いで割って進む、縦画面の3Dゲーム。坂やカーブのある10ステージを、後ろから来る始発に追いつかれずに走り切ります。失敗は即ゲームオーバー。ウェブ版とAndroidアプリがあります（[企画書](docs/企画書.md)の段階5）。

- 遊ぶ：https://techgymjp.github.io/russell/
- Androidアプリ（動作確認用APK）：[Releases の android-latest](https://github.com/techgymjp/russell/releases/tag/android-latest)
- 調整する：コースは `js/stages.js`、それ以外（雪の重さ・加速・坂・カーブ・駅・得点・揺れ・雪煙・音量・画質）は `js/config.js`
- 全ステージを開いて確かめる：`?stage=10`（指定した番号まで選べるようになります）
- 言語を指定して開く：`?lang=en` など（20言語）
- 画質を指定して開く：`?q=high`・`?q=mid`・`?q=low`（ふだんは端末の速さに合わせて自動で選ばれます）

ビルドは不要です。手元で動かすには `python3 -m http.server 8000` を実行し、http://localhost:8000/ を開きます。

| ファイル | 内容 |
| --- | --- |
| `js/stages.js` | 10ステージのコースと景色 |
| `js/config.js` | そのほかの調整値 |
| `js/physics.js` | 走りと雪の抵抗の計算 |
| `js/world.js` | 景色・雪の壁・踏切・ポイント・駅と人 |
| `js/train.js` | 車両・始発・人・雪だるま |
| `js/textures.js` | 質感・空・木（すべて計算で生成） |
| `js/bend.js` | 線路と景色をカーブと坂に沿って曲げる仕組み |
| `js/fx.js` | 雪煙・雪のかたまり・火花 |
| `js/audio.js`・`js/music.js` | 音とBGM（すべて計算で生成） |
| `js/i18n.js` | 20言語の文言 |
| `js/main.js` | 進行・入力・カメラ |
| `js/native.js` | アプリのときだけの処理（戻るボタン・共有） |
| `js/ads.js` | アプリのときだけの広告（AdMob）。ウェブ版では何もしない |
| `sw.js`・`manifest.webmanifest` | オフラインで遊ぶ・ホーム画面に置くための設定 |
| `android/`・`scripts/build-web.js` | Androidアプリ |
| `assets/` | アプリのアイコンの元画像 |
| `docs/store/` | Google Play に載せる文章（`listing.md`）と画像 |

## Androidアプリ

techgymjp/jet-fighter と同じ構成です（Capacitor 8、パッケージ名 `jp.techgym.russell`）。`main` に push すると GitHub Actions が動作確認用のAPK（テスト広告）を作ります。

- リリース画面：https://github.com/techgymjp/russell/releases/tag/android-latest
- APK：https://github.com/techgymjp/russell/releases/latest/download/gosetsu-russell.apk

<img src="docs/apk-qr.png" width="200" alt="リリース画面のQRコード">

### 広告

| 種類 | 出す場面 |
| --- | --- |
| バナー | タイトル・遊び方・一時停止・結果の画面の下。遊んでいる間は出さない |
| 全画面 | 遊び始める、もう一度、次のステージへ、一時停止からの再開、タイトルに戻る、のたび |
| 動画（見るかどうかは選べる） | 失敗したとき、見ると少し手前から続けられる（1回の挑戦で3回まで） |

回数と間隔は `js/config.js` の `ads` で変えられます。本番のIDは `js/ads.js` の `production` と `android/app/src/main/res/values/strings.xml` の `admob_app_id` に入っています。確認用APKはテスト広告、Google Play 用のAABだけが本番の広告です。本番の広告は自分でタップしないでください。

### Google Play 用のAAB

次の Secrets を登録すると、本番の広告に切り替えた署名付きのAABが Actions の Artifacts（`gosetsu-russell-release-aab`）にできます。鍵とパスワードはリポジトリに入れないでください。

`ANDROID_KEYSTORE_BASE64`・`ANDROID_KEYSTORE_PASSWORD`・`ANDROID_KEY_ALIAS`・`ANDROID_KEY_PASSWORD`

### 手元で動かす

`npm ci` のあと `npm run android:sync`、`npm run android:open`（Android Studio が開きます）。

## ライセンス

著作権はテックジム株式会社に帰属します。許可なく複製・改変・再配布、ウェブサイトやアプリとして公開・販売することはできません。テックジムの受講生が学習目的で使うことは許可します（商用利用は禁止）。くわしくは [LICENSE](LICENSE) を見てください。three.js は MIT ライセンスです。
