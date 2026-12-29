'use strict';
// Only public files fetched at install without cookies. Never cache runtime responses.
const cacheName='azad-offline-v56-occupations';
const absolute=path=>new URL(path,self.registration.scope).href;
const shell=absolute('./index.html'),light=absolute('./light.html');
const studio=absolute('./ai/index.html');
const model=absolute('./ai/fa-core-v1.json');
const assets=[absolute('./icon.svg?v=2')];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.add(new URL('./offline.html',self.registration.scope).href);
 await cache.addAll([shell,light,...assets].map(url=>new Request(url,{credentials:'omit',cache:'reload',redirect:'error'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith('azad-offline-')&&k!==cacheName).map(k=>caches.delete(k)));
 if(self.registration.navigationPreload)await self.registration.navigationPreload.enable().catch(()=>{});
 await self.clients.claim();
 // A missing studio copy must never prevent installation of the home page.
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);
 try{
  const cache=await caches.open(cacheName);
  await Promise.allSettled([studio,model].map(url=>cache.addAll([new Request(url,{credentials:'omit',cache:'reload',redirect:'error',signal:ctrl.signal})])))
 }catch{}finally{clearTimeout(timer)}
})()));
async function cached(key){
 try{return await (await caches.open(cacheName)).match(key)}catch{return null}
}
async function load(event,key){
 const request=event.request;
 const network=(async()=>{
  const early=await event.preloadResponse?.catch(()=>null);
  const response=early||await fetch(request,request.mode==='navigate'?{cache:'no-cache'}:{});
  // A response can stall after its headers. Race the complete small public file.
  if(key&&response.status===200){
   const data=await response.clone().arrayBuffer();
   if(!data.byteLength)throw Error('Empty static response')
  }
  return response
 })();
 let timer;
 try{
  if(key){
   const fallback=cached(key);
   const first=await Promise.race([network,new Promise(resolve=>{timer=setTimeout(resolve,1500)})]);
   if(first&&first.status<500)return first;
   return (await fallback)||first||await network
  }
  return await network
 }catch(err){
  if(key){const copy=await cached(key);if(copy)return copy}
  if(request.mode!=='navigate')throw err;
  return await cached(absolute('./offline.html'))||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})
 }finally{clearTimeout(timer)}
}
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;
 url.hash='';
 if(req.mode==='navigate'){
  const home=url.href===absolute('./')||url.href===shell||url.href===shell+'?retry=1'||url.href===shell+'?start=8';
  const isStudio=url.href===absolute('./ai/')||url.href===studio||url.href===studio+'?open=9'||url.href===studio+'?open=10'||url.href===studio+'?open=12'||url.href===studio+'?open=14'||url.href===studio+'?open=16'||url.href===studio+'?open=17'||url.href===studio+'?open=18'||url.href===studio+'?open=20'||url.href===studio+'?open=21'||url.href===studio+'?open=22'||url.href===studio+'?open=23'||url.href===studio+'?open=24'||url.href===studio+'?open=25';
  event.respondWith(load(event,home?shell:isStudio?studio:url.href===light?light:null))
 }else if(url.href===model)event.respondWith(cached(model).then(copy=>copy||fetch(req)));
 else if(assets.includes(url.href))event.respondWith(load(event,url.href))
});
self.addEventListener('push',event=>{event.waitUntil(self.registration.showNotification('آزاد اندیشان',{body:'اعلان جدیدی در حساب شما وجود دارد.',tag:'azad-activity',icon:'./icon.svg',data:{kind:'activity'}}));});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const target=new URL('./',self.registration.scope);for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){if(client.url.startsWith(self.registration.scope)){await client.focus();return;}}await self.clients.openWindow(target.href);})());});
