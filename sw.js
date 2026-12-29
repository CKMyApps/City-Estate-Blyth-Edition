'use strict';
const root=new URL(self.registration.scope).pathname;
const prefix='blyth-pwa-'+encodeURIComponent(root)+'-';
const CACHE=prefix+'0.1.17';
const SHELL=['/','/manifest.webmanifest','/menu-bg.webp','/menu.mp3','/donate.webp','/ckmyapps.png','/icon-192.png','/icon-512.png','/icon-maskable.png','/apple-touch-icon.png'].map(p=>root+p.slice(1));
const ASSETS=new Set(SHELL.slice(1));
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(SHELL.map(path=>new Request(path,{cache:'reload'})));
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||url.pathname.startsWith('/api/'))return;
  if(req.mode==='navigate'&&(url.pathname===root||url.pathname===root+'index.html')){
    event.respondWith((async()=>{
      try{const fresh=await fetch(req);if(fresh.ok){try{const cache=await caches.open(CACHE);await cache.put(root,fresh.clone())}catch{}}return fresh}
      catch{const saved=await caches.match(root,{cacheName:CACHE});return saved||new Response('City Estate is not cached yet. Connect to the internet and try again.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}
    })());
    return;
  }
  if(!ASSETS.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const saved=await cache.match(url.pathname);
    if(saved){
      const range=req.headers.get('range');
      if(range&&url.pathname===root+'menu.mp3'){
        const audio=await saved.arrayBuffer(), total=audio.byteLength;
        const m=/^bytes=(\d*)-(\d*)$/.exec(range);
        if(m&&(m[1]||m[2])){
          let start=m[1]?Number(m[1]):Math.max(0,total-Number(m[2]));
          let end=m[1]&&m[2]?Math.min(total-1,Number(m[2])):total-1;
          if(start<total&&start<=end)return new Response(audio.slice(start,end+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+start+'-'+end+'/'+total,'Content-Length':String(end-start+1),'Accept-Ranges':'bytes'}});
        }
        return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}});
      }
      return saved;
    }
    const response=await fetch(req);
    if(response.ok&&response.status===200)try{await cache.put(url.pathname,response.clone())}catch{}
    return response;
  })());
});
