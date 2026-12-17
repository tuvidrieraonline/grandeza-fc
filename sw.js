const CACHE='grandeza-fc-v3';
const SHELL=['./','./index.html','./world.js','./seasons-2027.js','./globe.js','./globe.css','./manifest.webmanifest','./icon-192.png','./icon-512.png','./crests.js'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('grandeza-fc-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;e.respondWith((async()=>{const c=await caches.open(CACHE);if(r.mode==='navigate'){try{const res=await fetch(r);if(res.ok)await c.put('./index.html',res.clone());return res}catch{return await c.match('./index.html')||Response.error()}}const old=await c.match(r);if(old)return old;const res=await fetch(r);if(res.ok)await c.put(r,res.clone());return res})())});
