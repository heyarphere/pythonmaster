import {channel} from '../sync.js';
import {getClient} from '../supabase-client.js';
const checks=[...document.querySelectorAll('[data-key]')];
let owner='',store;
function update(){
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
