const VERSION="v1.2.0"; const CACHE="fishcal-"+VERSION;
const A=["./","./index.html","./app.js","./manifest.webmanifest","./icon-192.png","./icon-512.png","./apple-touch-icon.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(A)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{if(e.request.url.startsWith("https://api.open-meteo.com"))return;e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)))});
