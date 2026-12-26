// Avval tarmoq, internet bo'lmasa keshdan
const V='cubix-v5',FILES=['./','index.html','style.css','app.js','blocks.js','world.js','items.js','mobs.js','player.js','model.js','net.js','drops.js','cart.js','fx.js','config.js','sound.js','arrows.js','models.js','models3d.js','icons.js','preview.js','physics.js','nature.js','lib/three.module.js','lib/peerjs.min.js','manifest.json','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.includes('/api/'))return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
