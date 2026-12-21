import {trackSubject,readLocal} from './activity.js';
const get=id=>document.getElementById(id);
const tracks={
 Python:['Build a solid foundation, from your first variable to production APIs.','variables-and-data-types'],
 SQL:['Query real tables, combine rows and turn raw data into useful reports.','sql-queries-and-updates'],
 Backend:['Trace an HTTP request from the browser to the server and build reliable APIs.','anatomy-of-an-http-request']
};
const starters={
 HTML:[
 ['Page structure','A heading identifies the main subject of a page. Paragraphs contain supporting text.','<h1>Orders</h1>\n<p>Ready to ship</p>','Which text is the main heading?',['Orders','Ready to ship'],0],
 ['Links','An anchor uses the href attribute to specify its destination.','<a href="/orders">View orders</a>','Where does this link go?',['/view','/orders'],1],
 ['Forms','A named input supplies a key for form submission.','<input name="city" value="Delhi">','Which key is submitted?',['Delhi','city'],1]],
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
   get('miniResult').textContent=i===answer?'Correct! '+info:'Try again. '+info;
   if(i===answer){try{localStorage.setItem('pypath.mini.'+chosen+step,'true')}catch{}update()}
  };
  get('miniOptions').append(b);
 });
}
const strip=get('subjects'), more=document.querySelector('.strip-forward'), back=document.querySelector('.strip-back');
function hint(){
 more.hidden=strip.scrollWidth-strip.clientWidth-strip.scrollLeft<2;
 back.hidden=strip.scrollLeft<2;
 const box=strip.getBoundingClientRect(), left=box.left+(back.hidden?0:44), limit=box.right-(more.hidden?0:44);
 for(const el of strip.children){
   const r=el.getBoundingClientRect();
   el.classList.toggle('partial',(r.left<left-1 && r.right>box.left) ||
     (r.right>limit+1 && r.left<box.right));
 }
}
function reveal(item){
 const box=strip.getBoundingClientRect(), rect=item.getBoundingClientRect();
 const right=box.right-(more.hidden?0:44);
 const left=box.left+(back.hidden?0:44);
 if(rect.left<left)strip.scrollLeft+=rect.left-left-6;
 else if(rect.right>right)strip.scrollLeft+=rect.right-right+6;
 hint();
}
strip.addEventListener('scroll',hint,{passive:true});
strip.addEventListener('focusin',event=>reveal(event.target));
back.onclick=()=>{
 const edge=strip.getBoundingClientRect().left+44;
 const prev=[...strip.children].reverse().find(el=>el.getBoundingClientRect().left<edge);
 if(prev){strip.scrollLeft-=strip.clientWidth-96;prev.focus({preventScroll:true});reveal(prev)}
};
more.onclick=()=>{
 const edge=strip.getBoundingClientRect().right-44;
 const next=[...strip.children].find(el=>el.getBoundingClientRect().right>edge);
 if(next){strip.scrollLeft+=next.getBoundingClientRect().left-strip.getBoundingClientRect().left-48;next.focus({preventScroll:true});reveal(next)}
};
function alignSubject(){
 hint();
 reveal(strip.querySelector(':focus')||strip.querySelector('[aria-pressed=true]'));
}
window.addEventListener('resize',alignSubject);
document.fonts.ready.then(alignSubject);
function choose(name){
 chosen=name;step=0;trackSubject(name);
 try{localStorage.setItem('pypath.dashboard.track',JSON.stringify(name))}catch{}
 document.querySelectorAll('[data-subject]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.subject===name));
 hint();
 reveal(strip.querySelector('[aria-pressed=true]'));
 get('trackName').textContent=name;
 get('openHub').href='technologies/'+name.toLowerCase()+'/';
 get('openHub').textContent=name+' hub';
 const course=tracks[name];
 get('trackInfo').textContent=course?course[0]:'Starter lessons \u00b7 Explore '+name+' with three short interactive examples. Read the code and check your understanding.';
 get('learnNow').href=course?'lessons/'+course[1]+'.html':'#starter';
 for(const subject of ['Python','SQL']){
   const id=subject.toLowerCase()+'-study';
   if(name===subject)get('learnNow').href='#'+id;
   else get(id).hidden=true;
 }
 if(name==='Backend')get('learnNow').href='#roadmap';
 get('practiceNow').href=course?'resources/practice.html?track='+name:'#miniAsk';
 get('starter').hidden=!!course;if(!course)example();
 update();
}
get('miniNext').onclick=()=>{step=(step+1)%3;example()};
document.querySelectorAll('[data-subject]').forEach(b=>b.onclick=()=>{choose(b.dataset.subject);
 const area=get(['SQL','Python'].includes(chosen)?chosen.toLowerCase()+'-study':chosen==='Backend'?'roadmap':'dashboard');
 area.hidden=false;area.scrollIntoView({block:'start'})});
document.querySelector('[data-backend]').onclick=()=>choose('Backend');
const menus=[...document.querySelectorAll('#topbar details')];
function closeMenus(except){for(const m of menus)if(m!==except)m.open=false}
document.addEventListener('click',e=>{closeMenus(e.target.closest('summary')?.parentElement);if(e.target.closest('a[href="#verification"]'))get('verification').open=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()});
const initial=new URLSearchParams(location.search).get('track')||readLocal('pypath.dashboard.track','Python');
choose(Object.hasOwn(tracks,initial)||Object.hasOwn(starters,initial)?initial:'Python');
window.addEventListener('pageshow',update);
window.addEventListener('storage',update);
setInterval(update,5000);

export function lessonTime(phase){
 trackSubject(phase==='Core Python & Clean Code'?'Python':phase==='Databases & ORM'?'SQL':'Backend');
}
get('lesson-dialog').addEventListener('close',()=>trackSubject(chosen));
