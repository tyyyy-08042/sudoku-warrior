// 旧版浏览器（例如部分安卓手机里的微信）缺少的几个功能，在这里补上。必须最先加载。
(() => {
  if (!Object.hasOwn) Object.hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
  for (const type of [Array, String]) {
    if (!type.prototype.at) Object.defineProperty(type.prototype, 'at', { configurable: true, writable: true,
      value(i) { i = Math.trunc(i) || 0; if (i < 0) i += this.length; return this[i]; } });
  }
  if (!String.prototype.replaceAll) Object.defineProperty(String.prototype, 'replaceAll', { configurable: true, writable: true,
    value(find, to) { return typeof find === 'string' ? this.split(find).join(to) : this.replace(find, to); } });

  // 出错时在屏幕底部显示一行说明，玩家截图发来就能定位。同一条只显示一次，点一下关闭。
  const shown = new Set();
  function report(text) {
    if (shown.has(text) || shown.size > 3) return;
    shown.add(text);
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:6px;right:6px;bottom:6px;z-index:2147483647;padding:8px 10px;' +
      'background:#fff3f0;color:#8b1d12;border:2px solid #8b1d12;border-radius:6px;font:13px/1.4 sans-serif;' +
      'text-align:left;word-break:break-all;white-space:pre-wrap';
    box.textContent = '游戏出错了，请截图发给作者（点一下关闭）\n' + text + '\n' + navigator.userAgent;
    box.onclick = () => box.remove();
    (document.body || document.documentElement).append(box);
  }
  addEventListener('error', e => report((e.message || '加载失败') + ' @ ' + String(e.filename || e.target?.src || '').split('/').pop() + ':' + (e.lineno || '')), true);
  addEventListener('unhandledrejection', e => report('Promise: ' + (e.reason?.message || e.reason)));
})();
