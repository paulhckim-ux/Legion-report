/* 레지오 활동보고 — 웹 호스팅용 오프라인 캐시 (선택 파일)
   인터넷에 올려 홈 화면에 추가했을 때, 비행기 모드나 전파가 약한 성당에서도 열리게 합니다.
   파일 하나만 카톡으로 주고받을 때는 이 파일이 없어도 앱이 그대로 동작합니다. */
var CACHE_NAME = 'legion-report-v1.4.2';
var ASSETS = ['./', './index.html', './manifest.json', './icon.svg', './icon-192.png', './icon-512.png'];

/* 캐시 버전이 바뀌면 설치 시 새 파일을 HTTP 캐시까지 건너뛰고 받아 둡니다 */
function freshRequests(list) {
  try {
    return list.map(function (u) { return new Request(u, { cache: 'reload' }); });
  } catch (e) {
    return list;
  }
}

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(freshRequests(ASSETS)).catch(function () {});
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
  /* 네트워크 우선: 온라인이면 항상 새 파일을 받고(HTTP 캐시는 서버에 다시 확인), 끊기면 캐시를 씁니다. */
  var req = event.request;
  var net;
  try {
    if (req.mode === 'navigate') {
      /* 화면 이동 요청은 Request 로 새로 만들 수 없어(WebView 호환 위해 try) URL 로 다시 요청 */
      net = fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
    } else {
      net = fetch(req, { cache: 'no-cache' });
    }
  } catch (e) {
    net = fetch(req);
  }
  event.respondWith(
    net.then(function (response) {
      try {
        var url = new URL(req.url);
        if (response && response.ok && url.origin === self.location.origin) {
          var copy = response.clone();
          caches.open(CACHE_NAME).then(function (cache) { cache.put(req, copy); }).catch(function () {});
        }
      } catch (e) {}
      return response;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('./index.html');
        return new Response('오프라인 상태입니다.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      });
    })
  );
});
