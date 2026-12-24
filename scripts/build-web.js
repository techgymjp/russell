// アプリに載せるファイルだけを www/ に集める
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = path.join(root, 'www');
fs.rmSync(out, { recursive: true, force: true });
for (const item of ['index.html', 'css', 'js', 'vendor']) fs.cpSync(path.join(root, item), path.join(out, item), { recursive: true });
// 目印の間（検索や共有のための情報、オフライン対応）はウェブ版だけで使う
const file = path.join(out, 'index.html');
const html = fs.readFileSync(file, 'utf8').replace(/[ \t]*<!-- web-only -->[\s\S]*?<!-- \/web-only -->[ \t]*\n?/g, '');
if (/web-only|manifest|serviceWorker/.test(html)) { console.error('アプリ用のファイルに、ウェブ版だけの部分が残っています'); process.exit(1); }
fs.writeFileSync(file, html);
console.log('www/ を作りました');
