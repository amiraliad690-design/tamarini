// Keeps the app on the phone, so that it opens and logs without internet.
// The next three lines are written by tools/release.mjs. A new version is fetched as a whole and opens the next time.
const VERSION = '33d429736eef'
const MOTIONS = '6b5c2129a643'
const FILES = ['./','app.css','fonts/Lalezar-arabic.woff2','fonts/Lalezar-latin.woff2','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon.svg','index.html','js/app.js','js/catalog.js','js/edit.js','js/exercises.js','js/find.js','js/history.js','js/log.js','js/own.js','js/plans.js','js/player/asset.js','js/player/index.js','js/player/library.js','js/player/paint.js','js/player/skin.js','js/rest.js','js/schedule.js','js/stage.js','js/start.js','js/store.js','js/summary.js','js/today.js','js/ui.js','js/week.js','js/words.js','licences/gym3d.txt','licences/lalezar.txt','licences/talktofit-3d-exercises.txt','licences/three.txt','manifest.webmanifest','motion/index.json','motion/thumbs.webp','vendor/three/OrbitControls.js','vendor/three/three.core.js','vendor/three/three.module.js']

const APP = `tamarini-app-${VERSION}`
const MOTION = `tamarini-motion-${MOTIONS}`

self.addEventListener('install', (event) => {
  // The version in the address gets past older copies on the way.
  const requests = FILES.map((file) => new Request(`${file}?v=${VERSION}`, { cache: 'reload' }))
  event.waitUntil(caches.open(APP).then((cache) => cache.addAll(requests)))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const old = (await caches.keys()).filter((name) => name.startsWith('tamarini-') && name !== APP && name !== MOTION)
      await Promise.all(old.map((name) => caches.delete(name)))
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method === 'GET' && request.url.startsWith(self.registration.scope)) event.respondWith(answer(request))
})

/** The motions are kept as soon as they were played once, or when all are downloaded in the settings. */
async function answer(request) {
  for (const cacheName of [APP, MOTION]) {
    const kept = await caches.match(request, { cacheName, ignoreSearch: true })
    if (kept) return kept
  }
  const response = await fetch(request)
  if (response.ok && new URL(request.url).pathname.includes('/motion/')) {
    const cache = await caches.open(MOTION)
    await cache.put(request, response.clone())
  }
  return response
}
