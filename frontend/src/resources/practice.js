import {trackSubject} from '../activity.js';
const $=id=>document.getElementById('studio-'+id)||document.getElementById(id);
const track=$('track'),topic=$('topic'),queue=$('queue'),answer=$('answer');
async function concepts(){
 const response=await fetch(new URL('../course.json',import.meta.url));
 if(!response.ok)throw Error();
 const lessons=(await response.json()).filter(x=>x.assessment);
 return {default:Array.from({length:5},(_,i)=>lessons.map(l=>{
   const q=l.assessment.quiz[i];
   return {slug:l.slug,title:l.title,prompt:q.prompt+'\n\n'+q.options.map((v,k)=>(k+1)+'. '+v).join('\n'),key:'lesson-'+l.slug+'-'+i,
    ask:'Enter the correct option number',value:q.key+1,hint:q.why,solution:q.options[q.key]};
 })).flat()};
}
const modules={Concepts:concepts,Python:()=>import('./python-drills.js'),Backend:()=>import('./backend-drills.js'),SQL:()=>import('./sql-drills.js')};
const scenarios=[
 'How many pages hold a records at b per page?',
 'What is the offset of page b (one-based) with a rows per page?',
 'After skipping 20 of a rows, how many fit on a page of size b?',
 'With a requests spread evenly across three windows, how many exceed a limit of b per window?',
 'A bucket starts at 5, gains b twice and holds a. How many credits remain?',
 'How many milliseconds do b waits take, starting at a milliseconds and doubling?',
 'How many attempts for a requests using all b retries each?',
 'How many requests in v hit a fixed cache containing IDs 1, 2 and 3?',
 'How many hits if every miss in v adds its ID to an empty unlimited cache?',
 'How many seconds for a jobs of 3 seconds each on b parallel workers?',
 'How many of a jobs remain after four workers process up to b each?',
 'How many requests succeed if each x in v maps to status 100 × (x % 5 + 1)?',
 'How many UTF-8 bytes are in the query string id=<a>&page=<b> after substituting both integers?',
 'How many distinct string values result from normalizing the header values in v?',
 'What is the median latency in v?',
 'How many latencies in v exceed a milliseconds if one unit equals 10 ms?'
];
let rows=[],active,version=0;
const prefix='pypath.practice.v1.';
let state={};
try{state=JSON.parse(localStorage.getItem(prefix+'scores')||'{}')}catch{}
const record=r=>state[r.key]||{};
function persist(){
 try{localStorage.setItem(prefix+'scores',JSON.stringify(state));localStorage.setItem(prefix+'last',active.key)}
 catch{$('score').textContent='Storage unavailable. Progress is temporary.'}
}
function list(){
 const day=Math.floor(Date.now()/86400000);
 const pool=rows.filter(r=>(!topic.value||r.title===topic.value)&&($('difficulty').value==='Any'||$('difficulty').value===r.level));
 if(queue.value==='Daily 10')return Array.from({length:Math.min(10,pool.length)},(_,i)=>pool[(day*11+i*41)%pool.length]);
 return pool.filter(r=>queue.value==='All'||(queue.value==='Solved'&&record(r).done)||(queue.value==='Saved'?record(r).saved:queue.value==='Unsolved'?!record(r).done:queue.value==='Retry mistakes'&&record(r).miss));
}
function score(){
 const n=rows.filter(r=>record(r).done).length;
 $('score').textContent=n+' / '+rows.length+' solved · '+rows.filter(r=>record(r).miss).length+' to review';
 $('bar').value=100*n/rows.length;
}
let worker,timer;
function stop(){
 clearTimeout(timer);worker?.terminate();worker=null;$('run').disabled=false;
}
$('run').onclick=()=>{
 stop();
 const sql=track.value==='SQL';
 $('output').textContent='Loading runtime…';
 $('run').disabled=true;
 function finish(text){stop();$('output').textContent=text}
 try{
   worker=new Worker(new URL(sql?'../sql-worker.js':'../python-worker.js',import.meta.url));
   timer=setTimeout(()=>finish('Time limit reached.'),45000);
   worker.onmessage=({data})=>{
     if(sql||data.done)finish(sql?data:data.text);
     else $('output').textContent=data.text;
   };
   worker.onerror=()=>finish('Check your connection and retry.');
   worker.postMessage($('source').value);
 }catch{finish('Runtime unavailable.')}
};
$('restore').onclick=()=>{stop();$('source').value=active.code;$('output').textContent=''};
function draw(r){
 stop();
 active=r;score();$('work').hidden=!r;
 if(!r){$('position').textContent='No questions here. Try another queue.';return}
 $('sandbox').hidden=!!r.slug;$('sandbox').open=false;
 $('reviewLesson').hidden=!r.slug;
 if(r.slug)$('reviewLesson').href=new URL('../lessons/'+r.slug+'.html',import.meta.url);
 else $('restore').click();
 $('position').textContent=(r.level?r.level+' · ':'')+r.title+' · #'+(r.id+1)+' · '+list().length+' in queue';
 $('ask').textContent=r.ask;
 $('snippet').textContent=r.prompt;
 $('tip').textContent=track.value==='Concepts'?'Review '+r.title+' and rule out each incorrect option.':r.hint;
 $('clue').open=false;answer.value='';$('result').textContent='';
 $('save').textContent=record(r).saved?'Unsave':'Save';
 $('save').setAttribute('aria-pressed',!!record(r).saved);
 persist();
}
async function load(){
 const id=++version,name=track.value;trackSubject(name);
 stop();$('difficulty').disabled=name==='Concepts';
 rows=[];active=null;$('work').hidden=true;$('position').textContent='Loading drills…';
 const {default:data}=await modules[name]();
 if(id!==version)return;
 topic.replaceChildren(new Option('All topics',''),...[...new Set(data.map(d=>d[0]))].map(t=>new Option(t,t)));
 // Interleave patterns before repeating any with new inputs.
 if(name==="Concepts")rows=data.map((r,id)=>({...r,id}));
 else for(let i=0;i<100;i++)data.forEach(([title,expr,hint,cases],j)=>{
   const [a,b,v,value]=cases[i],sql=name==='SQL',backend=name==='Backend';
   const vars=[['a',a],['b',b],['v',JSON.stringify(v)]].filter(([k])=>new RegExp('\\b'+k+'\\b').test(expr)).map(([k,x])=>k+' = '+x).join('\n');
   const prompt=sql?'orders (id, amount)\n'+v.map((x,k)=>'  '+(k+1)+'   '+x).join('\n')+'\n\n'+expr.replace(/\bB\b/g,b)+';':vars+(backend?'':'\nprint('+expr+')');
   const level=['Joins','Windows','Subqueries','Functions','Mappings','Workers','Retries'].includes(title)?'Hard':['Arithmetic','Strings','Filtering','Pagination','HTTP'].includes(title)?'Easy':'Medium';
   const code=sql?'CREATE TABLE orders(id INTEGER PRIMARY KEY, amount INTEGER);\nINSERT INTO orders VALUES '+v.map((x,k)=>'('+(k+1)+','+x+')').join(',')+';\n'+expr.replace(/\bB\b/g,b)+';':vars+'\nprint('+expr+')';
   rows.push({level,code,title,value,hint,prompt,id:rows.length,key:name+'-'+j+'-'+i,ask:sql?'Which number does SQLite return?':backend?scenarios[j]:'Trace this '+title.toLowerCase()+' example. Work through the values in order and enter the single number printed by the final expression. Use the scratchpad below to test your reasoning.',solution:backend?expr+' → '+value:String(value)});
 });
 draw(list().find(r=>r.key===last)||list()[0]);last='';
}
let last='';
try{last=localStorage.getItem(prefix+'last')||''}catch{}
if(Object.hasOwn(modules,last.split('-')[0]))track.value=last.split('-')[0];
const requested=document.getElementById('py-practice')?.dataset.track||new URLSearchParams(location.search).get('track');
if(Object.hasOwn(modules,requested)){track.value=requested;last=''}
export let ready;
function start(){ready=load().catch(()=>{$('position').textContent='Drills unavailable. Reconnect and reload.'})}
track.onchange=()=>{queue.selectedIndex=0;$('difficulty').selectedIndex=0;start()};
$('difficulty').onchange=topic.onchange=queue.onchange=()=>draw(list()[0]);
document.getElementById('py-practice')?.addEventListener('close',stop);
$('attempt').onsubmit=e=>{
 e.preventDefault();
 const r=active,ok=answer.valueAsNumber===r.value;
 const s=state[r.key]??={};s.miss=!ok;
 if(ok)s.done=true;
 $('result').textContent=ok?'Correct! '+r.hint:'Try again. '+$('tip').textContent;
 score();persist();
};
$('save').onclick=()=>{
 const s=state[active.key]??={};s.saved=!s.saved;
 $('save').textContent=s.saved?'Unsave':'Save';$('save').setAttribute('aria-pressed',s.saved);persist();
};
$('reveal').onclick=()=>{
 $('result').textContent=active.solution+' · '+active.hint;
 const s=state[active.key]??={};if(!s.done)s.miss=true;
 score();persist();
};
$('next').onclick=()=>{
 const pool=list(),index=pool.indexOf(active);
 draw(index<0?pool.find(r=>r.id>active.id)||pool[0]:pool[index+1]||pool[0]);
 if(active)answer.focus();
};
start();
