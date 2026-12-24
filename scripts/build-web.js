// アプリに載せるファイルだけを www/ に集める
//   ADMOB_MODE=production … 本番の広告（Google Play 用）。書かなければテスト広告
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
for (const item of ['index.html', 'css', 'js', 'vendor']) fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
const edit = (file, fn) => { const f = path.join(out, file), a = fs.readFileSync(f, 'utf8'), b = fn(a); if (a === b) throw new Error(`${file} に、取り除くはずの部分がありません`); fs.writeFileSync(f, b); };
// ウェブ版だけの部分（検索や共有のための情報、オフライン対応、確認用の機能）を取り除く
edit('index.html', (s) => s.replace(/[ \t]*<!-- web-only -->[\s\S]*?<!-- \/web-only -->[ \t]*\n?/g, ''));
edit('js/main.js', (s) => s.split('\n').filter((l) => !l.includes('@web-only')).join('\n'));
if (/web-only|manifest|serviceWorker/.test(fs.readFileSync(path.join(out, 'index.html'), 'utf8'))) throw new Error('ウェブ版だけの部分が残っています');
// 広告の種類と、タイトルに出す版の番号
const mode = process.env.ADMOB_MODE === 'production' ? 'production' : 'test';
const version = `v${process.env.VERSION_NAME || require('../package.json').version} (build ${process.env.VERSION_CODE || 'dev'})`;
fs.writeFileSync(path.join(out, 'js/ads-config.js'), `export const AD_MODE = '${mode}';\n`);
fs.writeFileSync(path.join(out, 'js/build-info.js'), `export const APP_VERSION = '${version}';\n`);
console.log(`www/ を作りました（広告: ${mode}、版: ${version}）`);
