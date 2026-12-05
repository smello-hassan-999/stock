const V='v2.1-2026-12-06';
const C='stock-'+V;
const PAGE='./index.html';

self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(C);
  const r=await fetch(new Request(PAGE+'?_v='+V+'&_t='+Date.now(),{cache:'reload'}));
  if(r&&r.ok){await c.put(PAGE,r.clone());await c.put('./',r.clone())}
  await Promise.all(['./manifest.json','./icon.svg'].map(async u=>{
    try{const x=await fetch(new Request(u,{cache:'reload'}));if(x&&x.ok)await c.put(u,x)}catch(_){}
  }));
  await self.skipWaiting();
})())});

self.addEventListener('activate',e=>{e.waitUntil((async()=>{
  const keys=await caches.keys();
  const old=keys.filter(k=>k.indexOf('stock-')===0&&k!==C);
  await Promise.all(old.map(k=>caches.delete(k)));
  await self.clients.claim();
  if(old.length){
    const cs=await self.clients.matchAll({type:'window'});
    for(const cl of cs){try{cl.navigate(cl.url)}catch(_){}}
  }
})())});

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  let u;try{u=new URL(req.url)}catch(_){return}
  if(u.origin!==self.location.origin)return;
  const nav=req.mode==='navigate'||(req.headers.get('accept')||'').indexOf('text/html')>-1;
  if(nav){
    e.respondWith((async()=>{
      const f=new URL(req.url);f.searchParams.set('_v',V);f.searchParams.set('_t',String(Date.now()));
      try{
        const r=await fetch(new Request(f.href,{cache:'reload',credentials:'same-origin'}));
        if(r&&r.ok){const c=await caches.open(C);c.put(PAGE,r.clone());c.put('./',r.clone());return r}
        throw new Error('bad response');
      }catch(_){
        const m=await caches.match(PAGE,{cacheName:C})||await caches.match(PAGE);
        if(m)return m;
        return fetch(req);
      }
    })());
    return;
  }
  e.respondWith((async()=>{
    try{
      const r=await fetch(req,{cache:'no-cache'});
      if(r&&r.ok){const c=await caches.open(C);c.put(req,r.clone())}
      return r;
    }catch(_){
      const m=await caches.match(req,{cacheName:C});
      return m||Response.error();
    }
  })());
});
