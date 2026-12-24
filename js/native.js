// Androidアプリ（Capacitor）だけの機能。ウェブ版では何もしない
const cap = window.Capacitor, P = cap?.isNativePlatform?.() ? cap.Plugins : null;
export const isApp = !!P;
export function onBack(fn) { P?.App?.addListener('backButton', fn); }
export function exitApp() { P?.App?.exitApp(); }
// 共有メニューを出したら true
export async function shareApp(text, url) {
  if (!P?.Share) return false;
  try { await P.Share.share({ text, url }); } catch { /* 閉じただけのときもここに来る */ }
  return true;
}
