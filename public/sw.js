/* デコモジコ：ホーム画面アプリ用の Service Worker
   ・ページと本体（index.html／decotext.js／book.html）は「ネット優先」：つながっていれば常に最新、
     オフラインのときだけ前回保存した分を使う（GitHub で差し替えればそのまま反映される）
   ・アイコンや Web フォントは「保存優先」：一度読み込んだら次からはすぐ表示
   ・/api/（使用中の人数・共有シールブック）は保存しない */
const V = 'dm-v10', CORE = ['./', 'decotext.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png', 'favicon-64.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && k !== V + '-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const FONT = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|use\.typekit\.net|p\.typekit\.net)\//;
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (u.pathname.startsWith('/api/') || u.pathname.startsWith('/v9/') || u.pathname === '/beta' || u.pathname.startsWith('/beta/')) return; // /v9/（旧バージョン）と /beta/（β版）はふつうに読み込む
    const img = /\.(png|ico)$/.test(u.pathname);
    if (img) { e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; }))); return; }
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r, { ignoreSearch: true }).then(h => h || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
    return;
  }
  if (FONT.test(r.url)) {
    e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => { if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(V + '-fonts').then(x => x.put(r, c)); } return res; })));
  }
});
