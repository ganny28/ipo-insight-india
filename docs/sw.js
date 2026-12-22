const cacheName='ipo-india-static-1';
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['./','index.html','app.js','reader.js','style.css','data.js','install.js','icon.svg','manifest.webmanifest'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith((async()=>{const c=await caches.open(cacheName);try{
 const r=await fetch(e.request);if(r.ok)await c.put(e.request,r.clone());return r;
 }catch(err){const old=await c.match(e.request);if(!old)throw err;return old}})());
});
