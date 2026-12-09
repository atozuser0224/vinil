/* VINIL — 앱 셸 캐시 서비스 워커 (PWA / iPad 홈 화면)
 *
 * 전략
 *  - 셸(index.html, 매니페스트, 아이콘)은 캐시 우선 → 오프라인에서도 UI가 뜬다.
 *  - 유튜브 iframe/스크립트는 절대 캐시하지 않는다(재생 정책·토큰 문제 방지).
 *  - HTML은 network-first로 두되 실패 시 캐시로 폴백해 자동 업데이트와 오프라인을 모두 만족.
 */
const VERSION = 'vinil-v1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION).then((cache) =>
      Promise.all(
        SHELL.map((url) =>
          cache.add(url).catch(() => {
            /* 아이콘 일부가 없어도 설치를 막지 않는다 */
          })
        )
      )
    ).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // 유튜브 등 외부 요청은 건드리지 않는다

  const isShell = SHELL.some((p) => url.pathname.endsWith(p.replace('./', ''))) ||
    req.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('/index.html');

  if (isShell) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req))
  );
});
