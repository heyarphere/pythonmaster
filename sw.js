// Cache only the public course. Never cache auth callbacks, profiles or API traffic.
const version='pypath-course-v12';
const files=['./','i18n/en.json','i18n/hinglish.json','sync.js','index.html','reader.js','app.js','style.css','theme.js','guide.js','labs.js','challenges.js','course.json','library.json','hub.js','supabase-client.js','config.js','manifest.webmanifest','icon.svg'];
const local=path=>new URL(path,self.registration.scope).href;
const allowed=new Set(files.map(local));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  // Populate the offline shell from a single release, including versioned JSON.
  await Promise.all(files.map(async path=>{
    const url=local(path);
    const response=await fetch(url+'?v=upgrade20',{cache:'reload'});
    if(!response.ok)throw Error('Course asset unavailable');
    await cache.put(url,response);
  }));
  // Build offline entries from the same public shell, with subdirectory-safe assets.
  const html=await (await cache.match(local('index.html'))).text();
  const embedded=html.replace('<head>','<head><base href="'+local('./')+'">');
  await cache.put(local('offline-reader'),new Response(embedded,{headers:{'Content-Type':'text/html;charset=utf-8'}}));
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
  const lesson=/\/lessons\/[a-z0-9-]+\.html$/.test(url.pathname)&&!url.pathname.endsWith('/login.html');
  if(!lesson&&!allowed.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    try{
      const response=await fetch(request);
      if(response.ok&&!response.redirected)await cache.put(url.href,response.clone());
      return response;
    }catch{
      return await cache.match(url.href)||await cache.match(local(lesson?'offline-reader':'./'))||Response.error();
    }
  })());
});
