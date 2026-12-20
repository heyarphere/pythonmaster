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
// These contexts follow the existing 40 stable Python pattern IDs.
const sqlContexts=[
 'Finance flags orders strictly above the audit cutoff. Count the rows that qualify, excluding an order exactly on the boundary.',
 'A small-order rebate includes both ends of the amount range. Add the qualifying amounts. The report must show zero if no order qualifies.',
 'A shop wants to simplify its price list. How many different amounts have customers actually paid, ignoring repeated prices?',
 'Two teams split orders by ID parity. Calculate the total amount assigned to the team handling odd IDs.',
 'An analyst tracks the price spread between the largest and smallest purchases. What is the size of the gap?',
 'Find the second order by descending amount. Equal prices occupy separate positions, so the answer may match the highest price.',
 'The warehouse needs the ID of the cheapest order. If costs tie, the earliest ID gets the discount.',
 'A packing station spends two minutes on orders meeting a minimum amount and one minute on every other order. How many minutes are needed?',
 'A legacy import uses one amount as a missing-value marker. Count the rows that remain after that marker becomes NULL.',
 'A manager wants the number of orders above the overall mean. Amounts exactly equal to the average do not qualify.',
 'Each cheaper order can be paired with a more expensive order. Count qualifying pairs of distinct rows without pairing equal amounts.',
 'Read orders in ascending ID order. What is the cumulative amount at the third order, before any subsequent orders are included?'
];
const contexts=[
 'The help desk already has a tickets. Three shifts each add b new tickets. How many need processing?',
 'A coach has a players and needs exactly b people per team. How many full teams can start?',
 'A shop packs a books in boxes of b. How many books remain outside the full boxes?',
 'A ledger splits a negative adjustment across b units using floor division. Which signed whole value is recorded?',
 'A square garden grows by b metres along each side from its old side length a. What is its new area?',
 'Three classrooms each requested b seats. How far is that total from the available a seats, regardless of direction?',
 'A classroom divides a counters into groups of b. A scoring rule adds the full group count to the leftover count.',
 'Two feature masks represent enabled settings. Which integer describes just the settings enabled in both masks?',
 'A ticket printer repeats the decimal label a exactly b times without separators. How many characters does it print?',
 'A puzzle reverses the digits of a, drops leading zeros during numeric conversion and then awards b extra points.',
 'A scanning device joins two decimal labels in order, without adding a separator. Which number does the parser receive?',
 'The display pads code a to at least b characters. It cannot truncate a longer code. How wide is the result?',
 'A sampler combines the opening measurement with the one immediately before the final reading.',
 'A review team handles the second, fourth and following alternate entries. Find their total workload.',
 'Read the inventory backwards from the last shelf, taking every other shelf. Total the selected counts.',
 'A judge orders the scores from lowest to highest. Which score is second when repeated scores keep separate places?',
 'Report the size of the gap between the busiest and quietest intervals.',
 'A rotating preview uses the remainder of b divided by five as its length. What is the total of the visible prefix?',
 'The chart highlights the earliest occurrence of the largest reading. Which zero-based position is highlighted?',
 'Repeated badge scans count once per visitor. How many visitors were present?',
 'A route begins at checkpoint b, advances three at a time and stops before a. Add the visited checkpoint numbers.',
 'A countdown starts at a and drops by b. How many positive values appear before it ends?',
 'Odd readings contribute their squares to a checksum. Even readings contribute nothing.',
 'A sensor triggers only when a value is strictly above b. Count how often the alert fires.',
 'Each score is multiplied by its zero-based position. What is the total weighted score?',
 'A signal processor multiplies neighboring samples and adds the products. The last sample has no following partner.',
 'Each branch packs its own inventory into bundles of b. Add all loose items without combining them into new bundles.',
 'The first two codes are blocked everywhere in the list. Add the remaining codes, keeping repeats.',
 'Each sample receives a sequential ID starting at zero. Look up the sample whose ID is b modulo five.',
 'Duplicate product codes overwrite earlier map entries. Sum the distinct numeric keys that survive.',
 'The remainder modulo b selects a storage slot. Later writes overwrite earlier ones. Total the final stored values.',
 'Count distinct submitted IDs that are valid zero-based positions in a table with b slots.',
 'A helper scales its single argument using a default multiplier. The caller supplies the combined subtotal.',
 'Three corrections can be positive or negative. A report needs their combined magnitude without cancellations.',
 'Only quantities divisible by three qualify for shipment. What is the total quantity dispatched?',
 'A search stops at the first sample above b. If none qualify, a sentinel value is returned.',
 'A routing rule uses the original amount when division leaves a remainder. Otherwise it takes the divisor.',
 'A fallback expression chooses the remainder when truthy. Otherwise it keeps the original ticket number.',
 'A reading is valid only when strictly between zero and the upper bound. Count the valid readings.',
 'A quality check passes only if no reading is divisible by b. The final Boolean is converted to a numeric flag.'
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
let lessonCode;
export function setExample(example){
 const box=$('py-practice');
 box.classList.toggle('lesson-example',!!example);
 if(example){
   lessonCode=example;
   $('work').hidden=$('sandbox').hidden=false;
   $('restore').click();
 }else if(lessonCode){
   lessonCode=null;
   draw(active);
 }
}
$('restore').onclick=()=>{stop();$('source').value=lessonCode??active?.code??'';$('output').textContent=''};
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
   rows.push({level,code,title,value,hint,prompt,id:rows.length,key:name+'-'+j+'-'+i,ask:sql?sqlContexts[j]+' Trace the query and enter its numeric result.':backend?scenarios[j]:contexts[j]+' Predict the printed number before running the code.',solution:backend?expr+' → '+value:String(value)});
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
