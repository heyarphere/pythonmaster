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
const $=id=>document.getElementById(id), select=$('problem'), editor=$('program');
const key='pypath.arena.v1.';
let current,worker,timer,stats={};
try{stats=JSON.parse(localStorage.getItem(key+'stats')||'{}')}catch{}
function save(k,v){try{localStorage.setItem(key+k,v)}catch{$('metrics').textContent='Storage unavailable. Changes are temporary.'}}
function metrics(){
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
function openTask(){
 stop();current=tasks.find(t=>t[0]===select.value);
 const [id,level,title,brief,hint,[[input,expected]]]=current;
 $('badge').textContent=level;$('task').textContent=title;$('brief').textContent=brief;
 $('hint').textContent=hint;$('hintbox').open=false;
 const [subject,inputs,outputs,reason]=specs[id],isSQL=subject==='SQL';
 $('inputs').textContent=inputs;$('outputs').textContent=outputs;$('reason').textContent=reason;
 $('contract').textContent=isSQL?'Write one SQLite SELECT or WITH query. Return columns in the specified order. Column aliases are ignored.':'Implement solve(data) in Python. Return the result instead of printing it.';
 document.querySelector('label[for=program]').textContent=isSQL?'solution.sql':'solution.py';
 $('sample').textContent=isSQL?input+'\nRows: '+JSON.stringify(expected):'solve('+literal(input)+')\n→ '+literal(expected);
 const [second,output]=current[5][1];
 $('second').textContent=isSQL?second+'\nRows: '+JSON.stringify(output):'solve('+literal(second)+')\n→ '+literal(output);
 $('verdict').textContent='Ctrl or Cmd + Enter runs the example.';
 editor.value=isSQL?'SELECT ':'def solve(data):\n    pass';
 try{editor.value=localStorage.getItem(key+id)??editor.value}catch{}
 metrics();
}
function filter(){
 select.replaceChildren(...tasks.filter(t=>specs[t[0]][0]===$('subject').value).filter(t=>$('tier').selectedIndex===0||t[1]===$('tier').value).map(t=>new Option(t[2],t[0])));
 openTask();
}
$('subject').onchange=$('tier').onchange=filter;select.onchange=openTask;
$('advance').onclick=()=>{select.selectedIndex=(select.selectedIndex+1)%select.length;openTask()};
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
  const w=worker=new Worker(isSQL?'sql-check.js':'../python-worker.js');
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
  if(isSQL)return w.postMessage({source:editor.value,fixtures:datasets.slice(0,cases.length),reference:current[6],schema});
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
filter();
