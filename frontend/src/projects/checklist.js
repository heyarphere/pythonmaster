import {channel} from '../sync.js';
import {getClient} from '../supabase-client.js';
const checks=[...document.querySelectorAll('[data-key]')];
let owner='',store;
function describe(card){
 const steps=[...card.querySelectorAll('[data-key]')];
 const count=steps.filter(box=>box.checked).length;
 const next=steps.find(box=>!box.checked);
 card.querySelector('progress').value=count;
 card.querySelector('.build-status').textContent=count+' / '+steps.length;
 card.querySelector('.next-build').textContent=next?'Next milestone · '+next.parentElement.textContent.trim():'Milestones marked. Check both rubric tests before publishing.';
}
const projects=[...document.querySelectorAll('.project')].filter(c=>c.querySelector('.portfolio'));
for(const card of projects){
 card.querySelector('.export-brief').onclick=()=>{
  const lines=['# '+card.querySelector('h2').textContent,'',card.querySelector('p').textContent,'','## Milestones'];
  for(const box of card.querySelectorAll('[data-key]'))lines.push('- ['+(box.checked?'x':' ')+'] '+box.parentElement.textContent.trim());
  lines.push('','## How to run','Add dependencies, setup commands and a sample request.','','## Test evidence');
  for(const li of card.querySelectorAll('ul:first-of-type > li'))lines.push('- '+li.textContent.trim());
  lines.push('','## What I changed','Describe one failed test, your fix and what you learned.');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([lines.join('\\n')],{type:'text/markdown'}));
  a.download=card.id+'-README.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 };
}
function update(){
 projects.forEach(describe);
 document.querySelector('#project-count').textContent=checks.filter(c=>c.checked).length+' of '+checks.length+' milestones completed';
}
function start(db,user){
 store?.close();store=null;
 owner=user?.id||'';
 const prefix='pypath.project.'+(owner?owner+'.':'');
 for(const box of checks){
   const key=prefix+box.dataset.key;
   box.checked=localStorage.getItem(key)==='1';
   box.onchange=()=>{localStorage.setItem(key,box.checked?'1':'0');store?.put('project/'+box.dataset.key,box.checked);update()};
 }
 update();
 if(owner)store=channel(db,owner,events=>{
   for(const event of events){
     const box=checks.find(x=>'project/'+x.dataset.key===event.item);
     if(box){box.checked=event.value===true;localStorage.setItem(prefix+box.dataset.key,box.checked?'1':'0')}
   }
   update();
 });
}
start();
getClient().then(db=>db.auth.onAuthStateChange((_,session)=>{
 if((session?.user.id||'')!==owner)start(db,session?.user);
})).catch(()=>{});
