// 账本 Service Worker：让网页可安装、可离线打开
const CACHE = 'jizhang-v1';
const ASSETS = ['./', './index.html', './icon.svg', './icon-192.png', './icon-512.png', './manifest.webmanifest'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 只处理本站资源；Supabase 数据、CDN 脚本直接联网，不缓存（保证数据实时）
  if (url.origin !== self.location.origin) return;

  // 页面本身：网络优先，拿不到再回退缓存（保证更新后能加载到最新版）
  if (e.request.mode === 'navigate') {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone));
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // 其他本站静态资源：缓存优先
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
