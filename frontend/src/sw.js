// Cache only the public course. Never cache auth callbacks, profiles or API traffic.
const prefix='pypath-course:'+new URL(self.registration.scope).pathname+':';
const version=prefix+'v21';
const files=['./','tutor.js','cloud-tutor.js','python-path.js','python-path.css','subject-hub.js','subject-hub.css','graphite.css','home-hubs.css','home-water.js','motion.css','topic-map.js','visual-guide.js','technologies.css','technologies/','assets/crystal.png','i18n/en.json','i18n/hinglish.json','dashboard.js','report.js','activity.js','repo-index.js','sync.js','index.html','reader.js','app.js','style.css','theme.js','guide.js','labs.js','challenges.js','course.json','library.json','hub.js','supabase-client.js','config.js','manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','games/skyline.html','games/skyline.css','games/skyline.js','games/arcade.css'];
const local=path=>new URL(path,self.registration.scope).href;
const allowed=new Set([...files.map(local),local('games/skyline')]);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(version);
  // Populate the offline shell from a single release, including versioned JSON.
  await Promise.all(files.map(async path=>{
    const url=local(path);
    const response=await fetch(url+'?v=upgrade21',{cache:'reload'});
    if(!response.ok)throw Error('Course asset unavailable');
    await cache.put(url,response);
  }));
  // Pages serves HTML at clean URLs, while static hosts retain .html.
  await cache.put(local('games/skyline'),await cache.match(local('games/skyline.html')));
  // Build offline entries from the same public shell, with subdirectory-safe assets.
  const shell=await cache.match(local('./'));
  const html=await shell.text();
  const embedded=html.replace('<head>','<head><base href="'+local('./')+'">');
  const headers=new Headers({'Content-Type':'text/html;charset=utf-8'});
  const policy=shell.headers.get('Content-Security-Policy');
  if(policy)headers.set('Content-Security-Policy',policy);
  await cache.put(local('offline-reader'),new Response(embedded,{headers}));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if((/^pypath-course-v\d+$/.test(key)||key.startsWith(prefix))&&key!==version)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  if([...url.searchParams.keys()].some(k=>k!=='v'))return;
  url.search='';
  const lesson=/^lessons\/(?!login(?:\.html)?$)[a-z0-9-]+(?:\.html)?$/.test(url.href.slice(self.registration.scope.length));
  const hub=/^technologies\/(python|sql|backend|html|css|javascript|certificates)\/$/.test(url.href.slice(self.registration.scope.length));
  if(!lesson&&!hub&&!allowed.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(version);
    try{
      const response=await fetch(request);
      if(response.ok&&!response.redirected)await cache.put(url.href,response.clone());
      return response;
    }catch{
      return await cache.match(url.href)||(lesson?await cache.match(local('offline-reader')):null)||Response.error();
    }
  })());
});
