/* 레지오 활동보고 — 웹 호스팅용 오프라인 캐시 (선택 파일)
   인터넷에 올려 홈 화면에 추가했을 때, 비행기 모드나 전파가 약한 성당에서도 열리게 합니다.
   파일 하나만 카톡으로 주고받을 때는 이 파일이 없어도 앱이 그대로 동작합니다. */
var CACHE_NAME = 'legion-report-v1';
var ASSETS = ['./', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(ASSETS).catch(function () {});
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE_NAME; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  /* 네트워크 우선: 온라인이면 항상 새 파일을 받고, 끊기면 캐시를 씁니다. */
  event.respondWith(
    fetch(event.request).then(function (response) {
      try {
        var url = new URL(event.request.url);
        if (response && response.ok && url.origin === self.location.origin) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(event.request, copy); }).catch(function () {});
        }
      } catch (e) {}
      return response;
    }).catch(function () {
      return caches.match(event.request).then(function (hit) {
        if (hit) return hit;
        if (event.request.mode === 'navigate') return caches.match('./index.html');
        return new Response('오프라인 상태입니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      });
    })
  );
});
