import {readLocal,trackSubject} from './activity.js';
const get=id=>document.getElementById(id);
const paths=[...document.querySelectorAll('.py-path')];
const home=get('python-study');
const root=new URL('./',import.meta.url);
for(const path of paths){
const subject=path.dataset.study.toLowerCase();
const ns=subject==='python'?'py':subject;
const stages=[...path.querySelectorAll('.py-stage')];
let band='All phases';
function filter(){
 const q=get(ns+'-search').value.trim().toLowerCase();
 for(const stage of stages){
   const whole=stage.querySelector('summary').textContent.toLowerCase().includes(q);
   let found=false;
   for(const item of stage.querySelectorAll('.py-step')){
     item.hidden=!whole&&!item.textContent.toLowerCase().includes(q);
     const note=item.querySelector('.py-note');
     if(note)note.open=!!q&&!whole&&!item.hidden;
     if(!item.hidden)found=true;
   }
   stage.hidden=!found||(band!=='All phases'&&band!==stage.dataset.band);
   stage.open=!!q&&!stage.hidden;
 }
 get(ns+'-empty').hidden=stages.some(stage=>!stage.hidden);
}
get(ns+'-search').oninput=filter;
for(const b of path.querySelectorAll('[data-band-filter]'))b.onclick=()=>{
 band=b.dataset.bandFilter;
 for(const item of path.querySelectorAll('[data-band-filter]'))item.setAttribute('aria-pressed',String(item===b));
 filter();
};
const marks=[...path.querySelectorAll('[data-read]')];
function meter(){
 const value=marks.filter(x=>x.checked).length;
 path.querySelector('progress').value=value;
 path.querySelector('.py-meter span').textContent=value+' / '+marks.length+' reviewed';
}
for(const mark of marks){
 const key='pypath.'+subject+'.review.v1.'+mark.dataset.read;
 mark.checked=readLocal(key,false)===true;
 mark.onchange=()=>{try{localStorage.setItem(key,JSON.stringify(mark.checked))}catch{}meter()};
}
meter();
}
function show(id){
 const el=get(id);
 if(!el)return;
 const subject=el.closest('[data-study]')?.dataset.study;
 if(home&&subject){
   if(active()!==subject)document.dispatchEvent(new CustomEvent('pypath:study-panel',{detail:subject}));
 }
 if(document.body.classList.contains('progress-only') && el.closest('[data-study],#roadmap'))location.hash=id;
 if(el.tagName==='DETAILS')el.open=true;
 el.scrollIntoView({block:'start'});
}
const sections={'projects/':'projects','repos/':'repos','resources/interview.html':'interview'};
function active(){return get('trackName')?.textContent||paths[0]?.dataset.study||'Backend'}
function isStudy(id){return /^(python-study|sql-study|(py|sql|backend|html|css|javascript)-(projects|repos|interview|videos))$/.test(id)}
function deepLink(){
 const id=location.hash.slice(1);
 if(isStudy(id))show(id);
}
window.addEventListener('hashchange',deepLink);
if(location.hash)requestAnimationFrame(deepLink);

async function launch(name,track,example,explanation){
 const box=get('py-'+name);
 for(const el of document.querySelectorAll('.py-window[open],#lookup[open]'))el.close();
 box.dataset.track=track;
 box.showModal();
 box.scrollTop=0;
 const status=box.querySelector('.py-toolbar strong');
 const title=name==='arena'?'Coding challenges':'Practice bank';
 status.textContent='Loading '+title.toLowerCase()+'…';
 try{
   if(name==='arena')await import('./resources/arena.js');
   else await import('./resources/practice.js');
   const select=get(name==='arena'?'subject':'track');
   if(select.value!==track){
     select.value=track; select.dispatchEvent(new Event('change'));
   }
   trackSubject(track);
   status.textContent=title;
   if(name==='practice'){
     const practice=await import('./resources/practice.js');
     await practice.ready;
     if(!box.open)return;
     practice.setExample(example);
   }
   if(example){
     box.dataset.explanation=explanation||track+' coding exercise';
     status.textContent=track+' lesson editor';
     get('sandbox').open=true;
     get('source').focus();
     get('sandbox').scrollIntoView({block:'center'});
   }
 }catch{status.textContent='Could not load exercises. Reconnect and reload.'}
}
for(const box of document.querySelectorAll('.py-window')){
 box.querySelector('[data-dismiss]').onclick=()=>box.close();
 box.addEventListener('close',()=>trackSubject(active()));
}
document.addEventListener('click',event=>{
 if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
 const button=event.target.closest('[data-example]');
 if(button)return launch('practice',button.closest('[data-study]').dataset.study,button.parentElement.querySelector('pre').textContent,button.parentElement.querySelector('p').textContent);
 const a=event.target.closest('a[href]');
 if(!a||a.target==='_blank'||a.origin!==location.origin)return;
 const url=new URL(a.href),route=url.pathname.slice(root.pathname.length);
 const track=url.searchParams.get('track')||active();
 if(/^resources\/(challenges|practice)(\.html)?$/.test(route)){
   if(!['Python','SQL','Backend'].includes(track))return;
   event.preventDefault();
   launch(route.includes('challenges')?'arena':'practice',track);
 }else if(home&&active()==='Backend'&&sections[route]&&a.closest('#topbar')){
   event.preventDefault();show('backend-'+sections[route]);
 }else if(home&&['Python','SQL'].includes(active())&&sections[route]&&a.closest('#topbar')){
   event.preventDefault();show((active()==='SQL'?'sql-':'py-')+sections[route]);
 }else if(isStudy(url.hash.slice(1)) && url.pathname===location.pathname){
   event.preventDefault();
   if(location.hash!==url.hash)history.pushState(null,'',url.hash);
   document.body.classList.remove('progress-only');
   show(url.hash.slice(1));
 }else if(a.closest('.py-window')&&url.pathname===location.pathname){
   a.closest('dialog').close();
 }
});
