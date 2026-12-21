import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
if(process.argv[2])process.chdir(process.argv[2]);
const read=file=>readFileSync(file,'utf8');
const verified=JSON.parse(read('verified-links.json'));
const canonical=read('robots.txt').match(/Sitemap: (.*)sitemap.xml/)[1];
const defaults=JSON.parse(readFileSync(new URL('../../hosting.json',import.meta.url),'utf8'));
assert.equal(canonical,(process.env.SITE_ORIGIN||defaults.origin).replace(/\/+$/,'')+'/');
const clean=existsSync('_redirects');
const items=JSON.parse(read('course.json')).filter(x=>x.kind==='lesson');
const expected=new Set(items.map(x=>'lessons/'+x.slug+'.html'));
const roadmap=read('index.html').split('<!-- phases -->')[1]?.split('<!-- /phases -->')[0];
assert(roadmap,'Missing static roadmap');
const links=[...roadmap.matchAll(/<a\b[^>]*>/gi)];
assert.equal(links.length,74);
for(const [tag] of links){
  const href=tag.match(/\shref=["']([^"']+)["']/i)?.[1];
  const path=clean?href+".html":href;
  assert(expected.delete(path)&&existsSync(path)&&!/(?:target|onclick)\s*=/i.test(tag),'Invalid primary lesson link: '+tag);
  const html=read(path);
  assert(html.includes('rel="canonical" href="'+canonical+href.replace(/\.html$/,'')+'"'),href);
  assert(!/http-equiv=["']refresh/i.test(html),'Redirect on '+path);
  for(const [a] of html.matchAll(/<a\b[^>]*href="https?:[^>]+>/gi))
    assert(a.includes('target="_blank"')&&a.includes('noopener')&&!/youtube\.com\/(?:@|results)/i.test(a),a);
}
assert.equal(expected.size,0);
console.log('74 local lesson links passed');

// Cover catalog links and navigation, including static assets and fragment IDs.
import {readdirSync,statSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
const folders=['technologies',...readdirSync('technologies').filter(x=>statSync(join('technologies',x)).isDirectory()).map(x=>join('technologies',x)),'.','lessons','projects','repos','resources'];
const docs=folders.flatMap(dir=>readdirSync(dir).filter(x=>x.endsWith('.html')).map(x=>join(dir,x)));
for(const doc of docs){
  const html=read(doc);
  const path=doc.replaceAll('\\','/').replace(/(^|\/)index\.html$/,'$1').replace(/\.html$/,'');
  if(!path.startsWith('learn-') && path!=='404'){
    assert(html.includes('rel="canonical" href="'+canonical+path+'"'),doc);
    for(const kind of ['og','twitter']){
      assert(html.includes(kind+':url" content="'+canonical+path+'"'),doc);
      assert(html.includes(kind+':image" content="'+canonical+'assets/'),doc);
    }
  }
  for(const [,url] of html.matchAll(/<a\b[^>]*?\shref=["']((?:https?:)?\/\/[^"']+)/gi))
    assert(Object.hasOwn(verified,url.replaceAll('&amp;','&'))||url.startsWith('https://github.com/heyarphere/pythonmaster/issues/new?'),doc+' unexpected external link');
  for(const [,raw] of html.split('<script>const illustration=')[0].matchAll(/<(?:a|script|link|img)\b[^>]*?\s(?:href|src)="([^"]+)"/gi)){
    if(/^(https?:|data:)/.test(raw))continue;
    const [url,hash]=raw.split('#'),file=url.split('?')[0];
    const prefix=new URL(canonical).pathname;
    if(file.startsWith('/'))assert(file.startsWith(prefix),raw);
    let target=file.startsWith('/')?resolve(file.slice(prefix.length)):file?resolve(dirname(doc),file):resolve(doc);
    if(clean&&!existsSync(target)&&existsSync(target+'.html'))target+='.html';
    assert(existsSync(target),doc+' → '+raw);
    if(statSync(target).isDirectory())target=join(target,'index.html');
    if(clean&&!existsSync(target)&&existsSync(target+'.html'))target+='.html';
    assert(existsSync(target),doc+' → '+raw);
    if(hash&&!target.endsWith('PyPath.html'))assert(read(target).includes('id="'+hash+'"'),doc+' → '+raw);
  }
}
if(clean){
  // Evaluate only the generated public routing constants, without loading the SDK.
  const config=read('config.js');
  const routing=config.slice(config.indexOf('export const SITE_ROOT'));
  const {runInNewContext}=await import('node:vm');
  for(const host of [canonical,'https://preview.example.invalid/']){
    const constants=routing.replaceAll('export const ','const ').replaceAll('import.meta.url','moduleURL');
    const result=runInNewContext(constants+'\n;({AUTH_RETURN,SITE_ROOT,PUBLIC_ROOT,CLEAN_URLS})',
      {URL,moduleURL:host+'config.js'},{timeout:1000});
    assert.equal(result.AUTH_RETURN,host);
    assert.equal(result.SITE_ROOT,host);
    assert.equal(result.PUBLIC_ROOT,canonical);
    assert.equal(result.CLEAN_URLS,true);
  }
  const app=read('app.js');
  for(const field of ['redirectTo:AUTH_RETURN','emailRedirectTo:AUTH_RETURN','const recoveryURL = AUTH_RETURN','redirectTo:recoveryURL'])
    assert(app.includes(field),'Unexpected authentication return path');
  assert.equal(app.split('emailRedirectTo:AUTH_RETURN').length-1,2);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  for(const field of ['scope','start_url'])assert.equal(new URL(manifest[field],canonical).href,canonical);
  console.log('Production and preview callback roots and manifest passed');
  const rules=read('_redirects').trim().split('\n');
  assert.equal(rules.length,items.length*2);
  const prefix=new URL(canonical).pathname;
  for(const item of items)for(const suffix of ['', '.html'])
    assert(rules.includes(prefix+'learn-'+item.id+suffix+' '+prefix+'lessons/'+item.slug+' 301'));
}
console.log(docs.length+' static documents checked');

const repoIndex=JSON.parse(read('repo-index.js').slice('export const repos='.length).trim().slice(0,-1));
const learning=repoIndex.filter(row=>row[2]);
assert(learning.length>=40 && repoIndex.length-learning.length===42);
for(const [name,file,lesson] of repoIndex){
  assert(read('repos/index.html').includes('href="'+file+'"') && existsSync('repos/'+file),name);
  assert(read('sitemap.xml').includes('/repos/'+file.slice(0,-5)+'</loc>'),file);
  if(!lesson)continue;
  assert(read('lessons/'+lesson+'.html').includes('../repos/'+file),file);
  assert(read('projects/index.html').includes('../repos/'+file),file);
  const html=read('repos/'+file);
  assert(html.includes(name) && html.includes('href="https://github.com/'+name+'"')===Object.hasOwn(verified,'https://github.com/'+name)&&html.includes('Day 7')&&html.includes('License ·'),file);
}
console.log(learning.length+' learning guides and 42 source guides checked');

// Verify the practice entry point and all lazy-loaded tracks in the checkout and dist.
assert(read('index.html').includes('href="resources/practice.html"'));
assert(read('sitemap.xml').includes('resources/practice'));
for(const [track,size] of [['python',40],['backend',16],['sql',12]]){
 const data=JSON.parse(read('resources/'+track+'-drills.js').trim().slice('export default '.length,-1));
 assert.equal(data.length,size);
 for(const [topic,expression,hint,items] of data){
   assert(topic && expression && hint);
   assert.equal(items.length,100);
   assert(items.every(row=>Number.isSafeInteger(row[3])));
 }
}
console.log('6,800 practice answers checked');
