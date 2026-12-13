// 셀프온보딩 스튜디오 서비스워커 — /studio 아래만 맡는다 (scope: /studio)
// 화면 코드(HTML·JS·CSS·폰트)만 캐시한다. 레슨 내용은 IndexedDB에 있고 여기 안 들어온다.
//   /studio 화면      : 네트워크 먼저, 끊기면 캐시
//   /_next/static/*  : 캐시 먼저 (파일 이름에 해시가 붙어 있어 안 바뀜)
const CACHE = 'studio-v1'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/studio')).catch(() => {}))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('studio-') && k !== CACHE) await caches.delete(k)
    await self.clients.claim()
  })())
})

const put = (req, res) => { if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(req, cp)) } return res }

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin) return

  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => put('/studio', r)).catch(() => caches.match('/studio')))
    return
  }
  if (url.pathname.startsWith('/_next/static/') || /\.(woff2?|png|ico|svg|webmanifest)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => put(req, r))))
    return
  }
  // 그 밖(로그인 확인 같은 API 등)은 그냥 네트워크 — 실패해도 스튜디오는 안 쓴다
})
