'use strict';
// Deliberately cache only the generic offline screen, never accounts, posts, messages, API responses, or auth tokens.
const cacheName='azad-offline-v2';
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.add(new URL('./offline.html',self.registration.scope).href)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('azad-offline-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||event.request.mode!=='navigate'||url.origin!==self.location.origin||!url.href.startsWith(self.registration.scope))return;event.respondWith(fetch(event.request,{cache:'no-cache'}).catch(async()=>await caches.match(new URL('./offline.html',self.registration.scope).href)||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));});

self.addEventListener('push',event=>{event.waitUntil(self.registration.showNotification('آزاد اندیشان',{body:'اعلان جدیدی در حساب شما وجود دارد.',tag:'azad-activity',icon:'./icon.svg',data:{kind:'activity'}}));});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const target=new URL('./',self.registration.scope);for(const client of await self.clients.matchAll({type:'window',includeUncontrolled:true})){if(client.url.startsWith(self.registration.scope)){await client.focus();return;}}await self.clients.openWindow(target.href);})());});
