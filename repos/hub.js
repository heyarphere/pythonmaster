import {channel} from '../sync.js';
import {getClient} from '../supabase-client.js';
const cards=[...document.querySelectorAll('[data-repo]')];
const $=id=>document.getElementById(id);
let owner,store,category='',collection='learn';
function render(){
 let count=0;
 for(const card of cards){
  const {repo,group,level,lang,kind}=card.dataset;
  const saved=localStorage.getItem('pypath.repo.'+owner+'.'+repo)==='1';
  const button=card.querySelector('button');
  button.setAttribute('aria-pressed',saved);
  button.textContent=saved?'Saved ✓':'Save repo';
  card.hidden=kind!==collection||category&&category!==group||
   $('level').value&&level!==$('level').value||$('lang').value&&lang!==$('lang').value||
   $('only').checked&&!saved||!(card.querySelector('h2').textContent+' '+repo+' '+group+' '+card.querySelector('p').textContent).toLowerCase().includes($('term').value.trim().toLowerCase());
  if(!card.hidden)count++;
 }
 $('total').textContent=count?count+' repositories':'No matches. Try another filter.';
}
function choose(kind,group=''){
 collection=kind;category=group;
 for(const btn of document.querySelectorAll('[data-tab]'))btn.setAttribute('aria-pressed',btn.dataset.tab===kind);
 for(const btn of document.querySelectorAll('[data-filter]')){
  btn.hidden=btn.dataset.kind!==kind;
  btn.setAttribute('aria-pressed',btn.dataset.filter===group);
 }
 for(const select of [$('level'),$('lang')]){
  const values=[...new Set(cards.filter(c=>c.dataset.kind===kind).map(c=>c.dataset[select.id]))].sort();
  const old=select.value;
  select.replaceChildren(new Option('All',''),...values.map(x=>new Option(x,x)));
  if(values.includes(old))select.value=old;
 }
 render();
}
function start(db,user){
 store?.close();store=null;owner=user?.id||'guest';
 const save=(key,value)=>localStorage.setItem('pypath.repo.'+owner+'.'+key,value?'1':'0');
 for(const card of cards)card.querySelector('button').onclick=()=>{
   const key=card.dataset.repo;
   const value=card.querySelector('button').getAttribute('aria-pressed')!=='true';
   save(key,value);store?.put('repo/'+key,value);render();
 };
 if(user)store=channel(db,owner,events=>{
  for(const e of events)if(e.item.startsWith('repo/'))save(e.item.slice(5),e.value===true);
  render();
 });
 $('storage').textContent=user?'Saved to your study account':'Guest bookmarks stay on this device.';
 render();
}
for(const b of document.querySelectorAll('[data-tab]'))b.onclick=()=>choose(b.dataset.tab);
for(const b of document.querySelectorAll('[data-filter]'))b.onclick=()=>choose(collection,b.dataset.filter);
$('repo-tools').oninput=render;
choose('learn');start();
getClient().then(db=>db.auth.onAuthStateChange((_,s)=>{
 if((s?.user.id||'guest')!==owner)start(db,s?.user);
})).catch(()=>{});
