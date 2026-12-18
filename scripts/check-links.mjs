import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=file=>readFileSync(file,'utf8');
const items=JSON.parse(read('course.json')).filter(x=>x.kind==='lesson');
const expected=new Set(items.map(x=>'lessons/'+x.slug+'.html'));
const roadmap=read('index.html').split('<!-- phases -->')[1]?.split('<!-- /phases -->')[0];
assert(roadmap,'Missing static roadmap');
const links=[...roadmap.matchAll(/<a\b[^>]*>/gi)];
assert.equal(links.length,74);
for(const [tag] of links){
  const path=tag.match(/\shref=["']([^"']+)["']/i)?.[1];
  assert(expected.delete(path)&&existsSync(path)&&!/(?:target|onclick)\s*=/i.test(tag),'Invalid primary lesson link: '+tag);
  const html=read(path);
  assert(!/http-equiv=["']refresh/i.test(html),'Redirect on '+path);
  for(const [a] of html.matchAll(/<a\b[^>]*href="https?:[^>]+>/gi))
    assert(a.includes('target="_blank"')&&a.includes('noopener')&&!/youtube\.com\/(?:@|results)/i.test(a),a);
}
assert.equal(expected.size,0);
console.log('74 local lesson links passed');

// Cover catalog links and navigation, including static assets and fragment IDs.
import {readdirSync,statSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
const folders=['.','lessons','projects','repos','resources'];
const docs=folders.flatMap(dir=>readdirSync(dir).filter(x=>x.endsWith('.html')).map(x=>join(dir,x)));
for(const doc of docs){
  const html=read(doc);
  for(const [,raw] of html.split('<script>const illustration=')[0].matchAll(/<(?:a|script|link|img)\b[^>]*?\s(?:href|src)="([^"]+)"/gi)){
    if(/^(https?:|data:)/.test(raw))continue;
    const [url,hash]=raw.split('#'),file=url.split('?')[0];
    let target=file?resolve(dirname(doc),file):resolve(doc);
    assert(existsSync(target),doc+' → '+raw);
    if(statSync(target).isDirectory())target=join(target,'index.html');
    assert(existsSync(target),doc+' → '+raw);
    if(hash&&!target.endsWith('PyPath.html'))assert(read(target).includes('id="'+hash+'"'),doc+' → '+raw);
  }
}
console.log(docs.length+' static documents checked');
