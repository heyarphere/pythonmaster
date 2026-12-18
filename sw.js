// Cache only the public course. Never cache auth callbacks, profiles or API traffic.
const version='pypath-course-v1';
const files=['./','index.html','reader.js','app.js','style.css','theme.js','guide.js','labs.js','challenges.js','course.json','hub.js','supabase-client.js','config.js','manifest.webmanifest','icon.svg'];
const local=path=>new URL(path,self.registration.scope).href;
const allowed=new Set(files.map(local));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  await cache.addAll(files);
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('pypath-course-')&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  if([...url.searchParams.keys()].some(k=>k!=='v'))return;
  url.search='';
  const lesson=/^learn-[a-f0-9-]{36}\.html$/.test(url.pathname.split('/').pop());
  if(!lesson&&!allowed.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    try{
      const response=await fetch(request);
      if(response.ok&&!response.redirected)await cache.put(url.href,response.clone());
      return response;
    }catch{
      return await cache.match(url.href)||await cache.match(local(lesson?'index.html':'./'))||Response.error();
    }
  })());
});
