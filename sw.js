// Only application assets, never recipe data, user files or arbitrary responses.
const scope = self.registration.scope
const prefix = 'recipe-shell:' + scope + ':'
const version = prefix + '0792736e342cbab9'
const urls = ['index.html','app.webmanifest','icon-180.png','icon-192.png','icon-512.png'].map(p=>new URL(p,scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache = await caches.open(version)
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload',credentials:'omit'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys()
  await Promise.all(keys.filter(k=>k.startsWith(prefix) && k!==version).map(k=>caches.delete(k)))
  await self.clients.claim()
})()))
self.addEventListener('message',event=>{
  if (event.data!=='offline-ready' || !event.ports.length) return
  event.waitUntil((async()=>{
    try {
      const cache=await caches.open(version)
      const entries=await Promise.all(urls.map(url=>cache.match(url)))
      event.ports[0].postMessage(entries.every(r=>r?.ok))
    } catch { event.ports[0].postMessage(false) }
  })())
})
self.addEventListener('fetch',event=>{
  const request=event.request
  if (request.method!=='GET') return
  const url=new URL(request.url)
  url.search=''; url.hash=''
  const key=url.href===scope ? urls[0] : url.href
  if (!urls.includes(key)) return
  event.respondWith((async()=>{
    const cache=await caches.open(version)
    const cached=await cache.match(key)
    if (cached) return cached
    return fetch(request)
  })())
})
