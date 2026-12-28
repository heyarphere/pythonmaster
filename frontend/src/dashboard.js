import {trackSubject,readLocal} from './activity.js';
const get=id=>document.getElementById(id);
const tracks={
 Python:['Build a solid foundation, from your first variable to production APIs.','variables-and-data-types'],
 SQL:['Query real tables, combine rows and turn raw data into useful reports.','sql-queries-and-updates'],
 Backend:['Trace an HTTP request from the browser to the server and build reliable APIs.','anatomy-of-an-http-request']
};
const starters={
 CSS:[
 ['Selectors','A dot targets an element by class. A hash targets a unique ID.','.notice { color: teal; }','What does .notice select?',['An ID','A class'],1],
 ['Spacing','Padding creates space inside the border. Margin separates the element from its neighbours.','article { padding: 12px; margin: 8px; }','How much inner spacing is applied?',['12px','8px'],0],
 ['Layout','A flex row uses gap to separate neighbouring items.','.row { display: flex; gap: 10px; }','How many gaps separate three items on one line?',['Three','Two'],1]],
 JavaScript:[
 ['Variables','A let binding can be updated after its initial assignment.','let total = 4;\ntotal += 3;','What is total now?',['7','43'],0],
 ['Array methods','map creates a new array by transforming each item.','const prices = [2, 4];\nconst result = prices.map(x => x * 2);','What is result?',['[2, 4]','[4, 8]'],1],
 ['JSON responses','Parsing JSON gives you a JavaScript value that you can inspect.','const data = JSON.parse(\'{"count":3}\');\nconsole.log(data.count);','What gets logged?',['3','count'],0]]
};
const initialIds={"Python": ["slug", "ids", "totals", "window", "join", "merge", "single", "rotate", "prefix", "missing", "runs", "target", "nested", "streak", "anagrams", "pivot", "subsum", "change", "lis", "water"], "Backend": ["errors", "page", "retry", "lru", "limit", "deps", "headers", "ttl", "safe", "batch", "redact", "query", "percentile", "dedup", "cursor", "sessions", "connections", "dispatch", "deployment", "circuit"], "SQL": ["paid", "count", "revenue", "inactive", "running", "leaders", "openq", "slow", "high", "active", "buckets", "average", "quiet", "repeat", "backlog", "above", "ranks", "previous", "second", "share"]};
let chosen='Python',step=0;
function update(){
 const drills=readLocal('pypath.practice.v1.scores',{}),arena=readLocal('pypath.arena.v1.stats',{});
 const ids=readLocal('pypath.track.ids.'+chosen,initialIds[chosen]||[]);
 const count=starters[chosen]?starters[chosen].filter((_,i)=>readLocal('pypath.mini.'+chosen+i,false)).length:
 Object.keys(drills).filter(k=>k.startsWith(chosen+'-')&&drills[k].done).length+ids.filter(id=>arena[id]?.passes).length;
 get('doneCount').textContent=count.toLocaleString();
 const seconds=Math.floor(readLocal('pypath.active.'+chosen,0)/1000);
 get('studyClock').textContent=seconds<60?seconds+' sec':Math.floor(seconds/60)+' min';
}
function example(){
 const [title,info,code,ask,options,answer]=starters[chosen][step];
 get('miniTitle').textContent=chosen+' · '+(step+1)+'/3 · '+title;
 get('miniText').textContent=info;get('miniCode').textContent=code;get('miniAsk').textContent=ask;
 get('miniResult').textContent='';get('miniOptions').replaceChildren();
 options.forEach((text,i)=>{
  const b=document.createElement('button');b.className='secondary';b.textContent=text;
  b.onclick=()=>{
   get('miniResult').dataset.result=i===answer?'correct':'review';
   get('miniResult').textContent=i===answer?'Correct! '+info:'Try again. '+info;
   if(i===answer){try{localStorage.setItem('pypath.mini.'+chosen+step,'true')}catch{}update()}
  };
  get('miniOptions').append(b);
 });
}
const subjects=[...document.querySelectorAll('[data-subject]')].map(b=>b.dataset.subject);
const pathId=name=>name==='Backend'?'roadmap':name.toLowerCase()+'-study';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width:760px), (pointer:coarse)');
const tabs=[...document.querySelectorAll('[data-subject]')];
const motions=new Set();
function reveal(el,delay=0,entrance=false){
 if(!el?.animate||reduced.matches)return;
 const mobile=compact.matches;
 const animation=el.animate([
  {opacity:.65,transform:mobile?'none':'translateY(6px)'},
  {opacity:1,transform:'none'}
 ],{duration:mobile?180:entrance?400:280,delay,fill:'backwards',easing:'ease-out'});
 motions.add(animation);
 animation.onfinish=animation.oncancel=()=>motions.delete(animation);
}
function stopMotion(){
 for(const animation of motions)animation.cancel();
 motions.clear();
}
reduced.addEventListener('change',stopMotion);
function welcome(){
 if(location.hash||location.search||scrollY||reduced.matches)return;
 try{
  if(sessionStorage.getItem('pypath.welcome'))return;
  sessionStorage.setItem('pypath.welcome','1');
 }catch{return}
 const parts=[document.querySelector('#topbar .brand'),document.querySelector('#topbar nav'),get('trackName'),...tabs];
 parts.forEach((el,i)=>reveal(el,compact.matches?0:i*55,true));
}
function selectTab(name,changed){
 const next=tabs.find(b=>b.dataset.subject===name);
 const previous=tabs.find(b=>b.matches('[aria-pressed=true]'));
 for(const tab of tabs){
  tab.classList.remove('switching');
  tab.setAttribute('aria-pressed',tab===next);
 }
 if(changed&&previous&&!reduced.matches&&next.offsetWidth){
  const a=previous.getBoundingClientRect(),b=next.getBoundingClientRect();
  next.style.setProperty('--shift',(a.left-b.left+(a.width-b.width)/2)+'px');
  next.style.setProperty('--ratio',a.width/b.width);
  next.classList.add('switching');
 }
 const strip=next.parentElement;
 const box=next.getBoundingClientRect(),bounds=strip.getBoundingClientRect();
 if(box.left<bounds.left||box.right>bounds.right){
  strip.scrollBy({left:box.left-bounds.left+(box.width-bounds.width)/2,behavior:changed&&!reduced.matches?'smooth':'instant'});
 }
}
function openHTML(replace=false){
 const hash=location.hash;
 const fragment=hash.startsWith('#html-')?hash:
  ['#starter','#miniAsk','#practice'].includes(hash)?'#lesson-1-1':
  ['#youtube','#documentation','#certificates','#projects'].includes(hash)?hash:'';
 const target='technologies/html/'+fragment;
 if(replace)location.replace(target);
 else location.assign(target);
}
function choose(name){
 if(name==='HTML'){openHTML(true);return}
 const changed=ready&&chosen!==name;
 stopMotion();
 selectTab(name,changed);
 for(const subject of subjects)get(pathId(subject)).hidden=subject!==name;
 chosen=name;step=0;trackSubject(name);
 try{localStorage.setItem('pypath.dashboard.track',JSON.stringify(name))}catch{}
 if(changed)reveal(get(pathId(name)));
 get('trackName').textContent=name;
 const dash=get('dashboard');
 dash.dataset.track=name;
 if(changed&&!reduced.matches&&dash.offsetWidth){
   get('trackName').animate?.([{opacity:.45,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:300,easing:'ease-out'});
 }
 get('openHub').href='technologies/'+name.toLowerCase()+'/';
 get('openHub').textContent=name+' hub';
 const course=tracks[name];
 get('trackInfo').textContent=course?course[0]:'Explore '+name+' with three short interactive examples. Read the code and check your understanding.';
 get('learnNow').href='#'+pathId(name);
 get('practiceNow').href=course?'resources/practice.html?track='+name:'#miniAsk';
 get('starter').hidden=!!course;if(!course)example();
 update();
}
get('miniNext').onclick=()=>{step=(step+1)%3;example()};
function linkedSubject(){
 const id=location.hash.slice(1);
 if(id.startsWith('backend-'))return 'Backend';
 if(id.startsWith('py-'))return 'Python';
 if(id.startsWith('sql-'))return 'SQL';
 return subjects.find(name=>pathId(name)===id||id.startsWith(name.toLowerCase()+'-'));
}
document.querySelectorAll('[data-subject]').forEach(b=>b.onclick=()=>{
 if(b.dataset.subject==='HTML'){openHTML();return}
 const url=new URL(location.href);
 if(linkedSubject())url.hash='dashboard';
 url.searchParams.delete('track');
 history.replaceState(history.state,'',url);
 choose(b.dataset.subject);
 get(pathId(chosen)).scrollIntoView({block:'start'});
});
document.querySelectorAll('a[href="#roadmap"]').forEach(link=>link.addEventListener('click',()=>choose('Backend')));
window.addEventListener('hashchange',()=>{
 const name=linkedSubject();
 if(!name)return;
 if(chosen!==name)choose(name);
 get(location.hash.slice(1))?.scrollIntoView();
});
const menus=[...document.querySelectorAll('#topbar details')];
function closeMenus(except){for(const m of menus)if(m!==except)m.open=false}
document.addEventListener('click',e=>{closeMenus(e.target.closest('summary')?.parentElement);if(e.target.closest('a[href="#verification"]'))get('verification').open=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()});
// Keep old workspace deep links and auth callbacks in the existing document.
function selectView(){
 const query=new URLSearchParams(location.search);
 const home=(!location.hash||location.hash==='#main')&&
   !['track','editor','lesson','type','code','error','error_code'].some(k=>query.has(k))&&
   !location.pathname.includes('/lessons/');
 const wasHome=document.body.classList.contains('home-view');
 get('home-hubs').hidden=!home;
 document.body.classList.toggle('home-view',home);
 delete document.documentElement.dataset.initialHome;
 if(wasHome&&!home&&location.hash)get(location.hash.slice(1))?.scrollIntoView();
 if(home)trackSubject('');
 else trackSubject(chosen);
}
window.addEventListener('hashchange',selectView);
window.addEventListener('pageshow',selectView);
let ready=false;
const initial=linkedSubject()||new URLSearchParams(location.search).get('track')||readLocal('pypath.dashboard.track','Python');
const explicitHTML=linkedSubject()==='HTML'||(initial==='HTML'&&
 (!location.hash||['#starter','#miniAsk','#roadmap','#practice','#youtube','#documentation','#certificates','#projects'].includes(location.hash))&&
 new URLSearchParams(location.search).get('track')==='HTML'&&
 !new URLSearchParams(location.search).has('code'));
if(explicitHTML)openHTML(true);
else choose(Object.hasOwn(tracks,initial)||Object.hasOwn(starters,initial)?initial:'Python');
ready=true;
selectView();
welcome();
window.addEventListener('pageshow',update);
window.addEventListener('storage',update);
setInterval(update,5000);

export function lessonTime(phase){
 trackSubject(phase==='Core Python & Clean Code'?'Python':phase==='Databases & ORM'?'SQL':'Backend');
}
get('lesson-dialog').addEventListener('close',()=>trackSubject(chosen));
