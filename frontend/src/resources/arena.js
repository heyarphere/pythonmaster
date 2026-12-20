import {trackSubject} from '../activity.js';
import {specs,sql,datasets,schema} from './problems.js';
// Public training cases only. Never use client results for certificate credit.
const tasks=[
 ['slug','Easy','Route slug','Convert a string to lowercase. Join whitespace-separated words with single hyphens.','split() without an argument handles repeated whitespace.',
 [[' My  API ','my-api'],['',''],['A\tB','a-b'],['X-2','x-2']]],
 ['ids','Easy','Unique request IDs','Return a list of distinct integer IDs in order of first appearance.','Keep a set of IDs you have seen.',
 [[[3,1,3,2],[3,1,2]],[[],[]],[[0,0],[0]],[[-1,4,-1],[-1,4]]]],
 ['errors','Easy','Server errors','Count HTTP status codes from 500 through 599 inclusive.','Use a chained comparison.',
 [[[200,404,503],1],[[499,500,599,600],2],[[],0],[[501,501],2]]],
 ['page','Easy','Page count','Given [item count, positive page size], return the minimum number of pages. Empty results use zero pages.','Add size minus one before floor division.',
 [[[11,5],3],[[0,2],0],[[6,3],2],[[1,10],1]]],
 ['totals','Medium','Aggregate traffic','Given [route, bytes] pairs, return a dictionary of total bytes by route.','Use dict.get with a default of zero.',
 [[[['a',2],['b',1],['a',4]],{a:6,b:1}],[[],{}],[[['/',0]],{'/':0}],[[['x',3],['x',3]],{x:6}]]],
 ['retry','Medium','Retry schedule','Given [initial delay, cap, retries], return the delay before each retry. Double after each wait and cap every delay including the first.','Append the smaller of the delay and cap each time.',
 [[[2,5,4],[2,4,5,5]],[[1,8,0],[]],[[9,2,2],[2,2]],[[1,8,4],[1,2,4,8]]]],
 ['window','Medium','Peak load','Given [counts, k], return the largest sum of k consecutive counts. Return 0 if k is invalid.','Slide a running sum by removing one item and adding the next.',
 [[[[1,4,3,2],2],7],[[[],1],0],[[[3],0],0],[[[3,4],3],0],[[[5,1,2],1],5]]],
 ['join','Medium','Join user records','Given [users, ids], users are [id, name] pairs with unique integer IDs. Return names in requested order, using None for missing IDs.','Build an ID lookup once, then iterate the requested IDs.',
 [[[[[1,'Ada'],[2,'Raj']],[2,3,1]],['Raj',null,'Ada']],[[[],[1]],[null]],[[[[7,'Li']],[7,7]],['Li','Li']],[[[],[]],[]]]],
 ['merge','Hard','Merge outage intervals','Return sorted merged closed intervals from unsorted [start, end] pairs. Overlapping intervals and intervals sharing an endpoint merge.','Sort by start and compare each start with the previous merged end.',
 [[[[5,8],[1,3],[3,6]],[[1,8]]],[[],[]],[[[1,9],[2,3]],[[1,9]]],[[[4,4],[1,3]],[[1,3],[4,4]]]]],
 ['lru','Hard','LRU cache misses','Given [capacity, integer keys], count misses in an initially empty least-recently-used cache. A hit refreshes recency. Capacity may be zero.','An ordered dictionary lets you move hits to the end and remove the oldest entry.',
 [[[2,[1,2,1,3,1]],3],[[0,[1,1]],2],[[1,[]],0],[[2,[1,2,3,1]],4],[[1,[2,2,2]],1]]],
 ['limit','Hard','Rolling rate limit','Given [sorted timestamps, window, limit], return one boolean per arrival. Accept if fewer than limit earlier accepted arrivals fall in (time − window, time]. Process equal timestamps in input order. Window is positive.','Discard expired accepted times from the front of a queue. Rejections never enter it.',
 [[[[0,1,2,5],5,2],[true,true,false,true]],[[[1,1,1],3,1],[true,false,false]],[[[0,2,3],3,1],[true,false,true]],[[[1],1,0],[false]]]],
 ['deps','Hard','Dependency cycles','Given directed edges [service, dependency] as string pairs, return True if deployment is possible without a cycle. An empty graph is valid.','Separate nodes currently being visited from finished nodes.',
 [[[['a','b'],['b','a']],false],[[],true],[[['x','x']],false],[[['a','b'],['a','c'],['c','b']],true],[[['a','b'],['c','d'],['d','e'],['e','c']],false]]]
];
const examples=[[[12,60],[13,60]],[[2]],[[1,'Ada',100],[2,'Raj',60],[3,'Mia',0]],[[3,'Mia']],[[1,10,40],[1,12,100],[2,13,60]],[[1,100]]];
const secondExamples=[[[2,50],[5,50]],[[2]],[[1,'Jo',50],[2,'Jo',50]],[],[[1,2,50],[1,3,50],[2,5,50]],[[1,50],[2,50]]];
const formatTables=([customers,orders])=>'customers: '+JSON.stringify(customers)+'\norders: '+JSON.stringify(orders);
sql.forEach(([id,level,title,brief,hint,out,why,reference],i)=>{
 specs[id]=['SQL',schema+'\nAmounts are nonnegative cents. Status is paid or cancelled. Every order belongs to one customer. Names may repeat. Tables may be empty.',out,why];
 tasks.push([id,level,title,brief,hint,datasets.map((d,j)=>[formatTables(d),j===0?examples[i]:j===1?secondExamples[i]:null]),reference]);
});
import bank from './bank.js';
const [supportSchema,supportData,extra]=bank;
const original=new Set(tasks.map(t=>t[0]));
for(const [id,subject,level,title,brief,inputs,outputs,reason,hint,cases,reference] of extra){
 specs[id]=[subject,inputs,outputs,reason];
 tasks.push([id,level,title,brief,hint,cases,reference]);
}
const stories={
 slug:'A documentation site creates readable URLs from titles entered by different authors. Extra spaces and inconsistent capitalization should never produce different addresses for the same words. Build the part that converts a title into a single path segment.',
 ids:'The same API request may be delivered more than once. A replay tool must show one entry per request, keeping the earliest arrival. Sorting would lose the original timeline, so make one pass through the log.',
 errors:'An alert fires when an API starts failing on the server side. Client errors must not inflate the incident count, and several failures with the same status still represent different requests. Process a complete batch of responses.',
 page:'A library endpoint returns a fixed maximum number of books per request. The mobile app needs the total number of pages before displaying navigation. Avoid allocating a list of records, because the collection may contain a billion items.',
 totals:'A traffic report combines logs from several application instances. Each line describes one transfer, and entries for a route may appear far apart. A zero-byte transfer still proves the route was requested, so retain its key.',
 retry:'An unreliable notification service delays every retry to reduce load on a recovering server. You are building a scheduling preview, so calculate the planned waits without actually sleeping or sending requests. A zero retry budget produces an empty plan.',
 window:'A monitoring chart displays the busiest stretch of a fixed number of consecutive minutes. The readings are already chronological. Selecting the largest individual values would be misleading because the minutes must form one uninterrupted block.',
 join:'An activity feed stores only user IDs. A second service returns profile records in an unrelated order. Rebuild the list of display names without dropping a feed position when a profile has been deleted. Repeated activity should still appear repeatedly.',
 merge:'Several monitors independently recorded service downtime. Before computing the outage duration, combine overlapping reports so the same minutes are never counted twice. One long outage may completely contain a shorter report, and an overlap may connect several intervals.',
 lru:'A read-through cache has a fixed number of slots. Every absent key triggers one database read and is inserted when space permits. If the cache is full, evict the key that has gone the longest without being accessed. Predict how many database reads the trace causes.',
 limit:'An API gateway keeps a separate request budget for a client. Unlike a fixed calendar bucket, the interval moves with each arrival. Requests at the same timestamp compete in their original order. Decide which requests the gateway should forward.',
 deps:'A release pipeline can start a service only after all its dependencies are ready. Even a small isolated cycle prevents a complete release. Decide whether at least one valid deployment order exists without assuming that every service is connected.',
 paid:'A warehouse prioritizes its higher-value shipments. Only confirmed payments are eligible. The export must have a stable order so two operators working from identical data see the same first shipment.',
 count:'The marketing team wants the number of individual customers who completed a purchase. A repeat buyer counts once even when they placed several orders. Cancelled purchases are not evidence of payment.',
 revenue:'Finance wants a reconciliation report that includes every account in the customer directory. Customers can have identical names, so group by identity. Never let a cancelled purchase increase the revenue for a customer.',
 inactive:'The onboarding team sends a reminder to customers who have never completed a payment. A cancelled checkout does not disqualify a customer. A customer with both paid and cancelled purchases should never receive this reminder.',
 running:'A ledger needs to display a historical balance alongside each successful payment. Treat the order ID as a clock. A row must include its own payment and earlier payments from the same customer, but never a later payment.',
 leaders:'A loyalty program rewards every customer sharing the largest paid total. Rank customers by aggregate spend rather than the price of their largest single order. An account with zero paid purchases must never win by default.'
};
import reports from './sql-reports.js';
function tablesFor(id){
 if(id.startsWith('report-'))return reports;
 return original.has(id)?{schema,fixtures:datasets}:{schema:supportSchema,fixtures:supportData};
}
for(const row of reports.tasks){
 const {id,group,level,title,brief,out,hint,query,expected}=row;
 const cases=reports.fixtures.map(([members,receipts],i)=>[
   'members: '+JSON.stringify(members)+'\nreceipts: '+JSON.stringify(receipts), expected[i]
 ]);
 specs[id]=['SQL',reports.schema+'\nDates are YYYY-MM-DD. Amounts are nonnegative cents. State is paid or void. Every receipt belongs to one member. Names can repeat and region may be NULL.',out,hint];
 tasks.push([id,level,group+' · '+title,brief,hint,cases,query]);
}
import basics from './python-basics.js';
for(const row of basics){
 const {id,group,level,title,brief,input,output,hint,cases}=row;
 specs[id]=['Python',input,output,row.why];
 tasks.push([id,level,group+' · '+title,brief,hint,cases]);
}
const $=id=>document.getElementById('studio-'+id)||document.getElementById(id), select=$('problem'), editor=$('program');
const key='pypath.arena.v1.';
let current,worker,timer,stats={};
try{stats=JSON.parse(localStorage.getItem(key+'stats')||'{}')}catch{}
function save(k,v){try{localStorage.setItem(key+k,v)}catch{$('metrics').textContent='Storage unavailable. Changes are temporary.'}}
function directory(){
 $('basicGroup').hidden=$('subject').value==='Backend';
 const query=$('findProblem').value.toLowerCase().trim(),state=$('solveState').value;
 const list=$('problemList');list.replaceChildren();
 for(const option of select.options){
   const id=option.value,t=tasks.find(x=>x[0]===id),s=stats[id]||{};
   if(!$('basicGroup').hidden && $('groupFilter').value && !t[2].startsWith($('groupFilter').value+' ·'))continue;
   const status=s.passes?'Solved':s.attempts?'Attempted':'Unsolved';
   const num=String(tasks.indexOf(t)+1).padStart(2,'0');
   if(state==='Saved'?!s.saved:state!=='Any status'&&state!==status)continue;
   if(![num,t[2],t[3],stories[id]].join(' ').toLowerCase().includes(query))continue;
   const b=document.createElement('button');b.className='problemRow';
   b.dataset.level=t[1];b.setAttribute('aria-current',id===current[0]?'true':'false');
   for(const v of [num,t[2]+(s.saved?' ★':''),t[1],status]){
     const el=document.createElement('span');el.textContent=v;b.append(el);
   }
   b.onclick=()=>{select.value=id;openTask();$('desk').scrollIntoView({block:'start'});$('task').tabIndex=-1;$('task').focus({preventScroll:true})};
   list.append(b);
 }
 $('found').textContent=list.children.length?list.children.length+' problems':'No matches. Try another filter.';
 $('pin').textContent=stats[current[0]]?.saved?'★ Saved':'☆ Save problem';
}
$('groupFilter').onchange=()=>{
 $('tier').selectedIndex=0;
 const group=$('groupFilter').value;
 filter();
 $('groupFilter').value=group;
 if(group)select.value=tasks.find(t=>specs[t[0]][0]===$('subject').value&&t[2].startsWith(group+' ·'))[0];
 openTask();
};
$('findProblem').oninput=$('solveState').onchange=directory;
$('pin').onclick=()=>{
 const s=stats[current[0]]??={attempts:0,best:0,passes:0};s.saved=!s.saved;save('stats',JSON.stringify(stats));directory();
};
function metrics(){
 directory();
 const subjectTasks=tasks.filter(t=>specs[t[0]][0]===$('subject').value);
 const all=subjectTasks.map(([id])=>stats[id]||{}),sum=k=>all.reduce((a,b)=>a+(b[k]||0),0);
 const solved=all.filter(x=>x.passes).length, attempts=sum('attempts');
 $('coverage').max=subjectTasks.length;$('coverage').value=solved;
 $('metrics').textContent=solved+' / '+subjectTasks.length+' solved · '+attempts+' submissions · '+(attempts?Math.round(100*sum('passes')/attempts)+'% accepted':'No submissions yet');
 const s=stats[current[0]]||{};
 $('personal').textContent=(s.attempts||0)+' submissions · Best '+(s.best||0)+' / '+current[5].length+' tests';
 $('levels').replaceChildren(...['Easy','Medium','Hard'].map(t=>{
   const group=subjectTasks.filter(x=>x[1]===t),li=document.createElement('li');
   li.textContent=t+' · '+group.filter(([id])=>stats[id]?.passes).length+' / '+group.length;return li;
 }));
 for(const o of select.options){const t=tasks.find(x=>x[0]===o.value);o.textContent=(stats[t[0]]?.passes?'✓ ':'')+t[2]}
}
function stop(){
 clearTimeout(timer);worker?.terminate();worker=null;
 $('try').disabled=$('submitCode').disabled=false;$('stopCode').hidden=true;
}
const literal=v=>JSON.stringify(v).replace(/\b(true|false|null)\b/g,x=>({true:'True',false:'False',null:'None'}[x]));
// Show the same records used by the worker, with column names and explicit NULLs.
function renderTables(id){
 const host=$('tables');host.replaceChildren();
 if(specs[id][0]!=='SQL')return;
 const {schema:tables,fixtures:[records]}=tablesFor(id);
 tables.split('\n').forEach((description,i)=>{
   const [name,columns]=description.split('('),table=document.createElement('table');
   table.createCaption().textContent=name;
   const head=table.createTHead().insertRow();
   for(const col of columns.split(',')){
     const th=document.createElement('th');th.scope='col';th.textContent=col.trim().split(' ')[0];head.append(th);
   }
   const body=table.createTBody();
   for(const values of records[i]){
     const row=body.insertRow();
     for(const v of values)row.insertCell().textContent=v??'NULL';
   }
   host.append(table);
 });
}
function openTask(){
 document.dispatchEvent(new Event('problem-change'));
 stop();current=tasks.find(t=>t[0]===select.value);
 const [id,level,title,brief,hint,[[input,expected]]]=current;
 $('story').textContent=stories[id]||'';$('story').hidden=!stories[id];
 $('badge').textContent=specs[id][0]+' · '+level+' · '+current[5].length+' tests';$('task').textContent=title;$('brief').textContent=brief;
 $('hint').textContent=hint;$('hintbox').open=false;
 const [subject,inputs,outputs,reason]=specs[id],isSQL=subject==='SQL';
 $('inputs').textContent=inputs;$('outputs').textContent=outputs;$('reason').textContent=reason;
 $('contract').textContent=isSQL?'Write one SQLite SELECT or WITH query. Return columns in the specified order. Column aliases are ignored.':'Implement solve(data) in Python. Return the result instead of printing it.';
 document.querySelector('label[for=program]').textContent=isSQL?'solution.sql':'solution.py';
 renderTables(id);
 $('sample').textContent=isSQL?'Expected rows\n'+JSON.stringify(expected):'solve('+literal(input)+')\n→ '+literal(expected);
 const [second,output]=current[5][1];
 $('second').textContent=isSQL?second+'\nRows: '+JSON.stringify(output):'solve('+literal(second)+')\n→ '+literal(output);
 $('verdict').textContent='Ctrl or Cmd + Enter runs the example.';
 editor.value=isSQL?'SELECT ':'def solve(data):\n    pass';
 try{editor.value=localStorage.getItem(key+id)??editor.value}catch{}
 metrics();
}
function filter(){
 trackSubject($('subject').value);
 try{localStorage.setItem('pypath.track.ids.'+$('subject').value,JSON.stringify(tasks.filter(t=>specs[t[0]][0]===$('subject').value).map(t=>t[0])))}catch{}
 $('groupFilter').value='';$('findProblem').value='';$('solveState').selectedIndex=0;
 select.replaceChildren(...tasks.filter(t=>specs[t[0]][0]===$('subject').value).filter(t=>$('tier').selectedIndex===0||t[1]===$('tier').value).map(t=>new Option(t[2],t[0])));
 openTask();
}
$('subject').onchange=$('tier').onchange=filter;select.onchange=openTask;
$('advance').onclick=()=>{
 const options=[...select.options].filter(o=>!$('groupFilter').value||tasks.find(t=>t[0]===o.value)[2].startsWith($('groupFilter').value+' ·'));
 const index=options.findIndex(o=>o.value===select.value);
 if(options.length){select.value=options[(index+1)%options.length].value;openTask()}
};
editor.oninput=()=>save(current[0],editor.value);
editor.onkeydown=e=>{
 if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();run(false)}
};
$('stopCode').onclick=()=>{stop();$('verdict').textContent='Stopped.'};
$('try').onclick=()=>run(false);$('submitCode').onclick=()=>run(true);
function run(submit){
 if(worker)return;
 const cases=submit?current[5]:current[5].slice(0,1);
 const show=text=>$('verdict').textContent=text;
 function fail(text){stop();show(text)}
 try{
  const isSQL=!!current[6];
  const w=worker=new Worker(new URL(isSQL?'sql-check.js':'../python-worker.js',import.meta.url));
  $('try').disabled=$('submitCode').disabled=true;$('stopCode').hidden=false;
  show(isSQL?'Starting SQLite…':'Starting Python…');
  timer=setTimeout(()=>fail('Time limit reached. Check for infinite loops or a slow connection.'),45000);
  w.onerror=()=>fail('Runtime unavailable. Check your connection.');
  w.onmessage=({data})=>{
   if(w!==worker||!data.done)return;
   if(!data.result)return fail(data.text);
   let results;
   try{results=JSON.parse(data.result)}catch{return fail(data.text)}
   const passed=results.filter(x=>x.ok).length;
   const accepted=passed===cases.length;
   if(submit){
     const s=stats[current[0]]??={attempts:0,best:0,passes:0};
     s.attempts++;s.best=Math.max(s.best,passed);if(accepted)s.passes++;
     save('stats',JSON.stringify(stats));metrics();
   }
   stop();show((submit?(accepted?'Accepted':'Try again'):'Example')+' · '+passed+'/'+cases.length+'\n'+results.map((x,i)=>(x.ok?'✓ ':'✗ ')+(isSQL?cases[i][0]:literal(cases[i][0]))+' → '+x.actual+(x.ok?'':' · expected '+(isSQL?JSON.stringify(x.expected):literal(cases[i][1])))).join('\n'));
  };
  if(isSQL){
   const {fixtures,schema}=tablesFor(current[0]);
   return w.postMessage({source:editor.value,fixtures:fixtures.slice(0,cases.length),reference:current[6],schema});
  }
  w.postMessage(['import json','results=[]','namespace={}',
   'def matches(a,b):',
   '    if type(a) is not type(b): return False',
   '    if isinstance(b,list): return len(a)==len(b) and all(matches(x,y) for x,y in zip(a,b))',
   '    if isinstance(b,dict): return a.keys()==b.keys() and all(matches(a[k],b[k]) for k in b)',
   '    return a==b',
   'exec('+JSON.stringify(editor.value)+',namespace)',
   'for data, expected in '+literal(cases)+':',
   '    try:',
   '        value=namespace["solve"](data)',
   '        ok=matches(value,expected)',
   '        results.append(dict(ok=ok,actual=repr(value)[:180]))',
   '    except Exception as exc:',
   '        results.append(dict(ok=False,actual=str(exc)[:180]))',
   'json.dumps(results)'].join('\n'));
 }catch{fail('Could not start the worker.')}
}
document.getElementById('py-arena')?.addEventListener('close',stop);
// The optional tutor only uses an already-installed, on-device model.
let session, generation=0;
function resetTutor(){
 generation++;
 session?.destroy();session=null;
 $('askTutor').open=false;$('doubt').value='';$('advice').textContent='';$('askLocal').disabled=false;
}
document.addEventListener('problem-change',resetTutor);
document.getElementById('py-arena')?.addEventListener('close',resetTutor);
$('askLocal').onclick=async()=>{
 const question=$('doubt').value.trim(),reply=$('advice');
 if(!question){reply.textContent='Type a question first.';return}
 const run=++generation;
 $('askLocal').disabled=true;
 reply.textContent='Checking this browser…';
 try{
   if(!globalThis.LanguageModel||await LanguageModel.availability()!=='available')throw Error();
   if(run!==generation)return;
   const local=await LanguageModel.create();
   if(run!==generation){local.destroy();return}
   session=local;
   const answer=await local.prompt('Give one short learning hint, without a full solution, for this exercise: '+current[3]+' Student question: '+question);
   if(run===generation)reply.textContent=answer;
 }catch{
   if(run===generation)reply.textContent='Local AI is unavailable. Study hint: '+current[4];
 }finally{
   if(run===generation){session?.destroy();session=null;$('askLocal').disabled=false}
 }
};
const requestedTrack=document.getElementById('py-arena')?.dataset.track||new URLSearchParams(location.search).get('track');
if([...$('subject').options].some(option=>option.value===requestedTrack))$('subject').value=requestedTrack;
filter();
