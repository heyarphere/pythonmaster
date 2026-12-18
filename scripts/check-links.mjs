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
