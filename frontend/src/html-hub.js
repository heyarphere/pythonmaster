import {readLocal,trackSubject} from './activity.js';

const get=id=>document.getElementById(id);
const hub=document.querySelector('.html-hub');
const stages=JSON.parse(get('html-data').content.textContent);
const tabs=[...hub.querySelectorAll('.tech-options a')];
const stops=[...hub.querySelectorAll('.stop')];
const marks=[...hub.querySelectorAll('[data-read]')];
const editor=get('markup');
const output=get('result').attachShadow({mode:'open'});
const drafts=new Map();
const names=marks.map(m=>m.dataset.read);
let current='', task, build, timer;
trackSubject('HTML');
// Keep subject-specific header navigation in the same learning context.
for(const a of document.querySelectorAll('.mast nav a')){
 if(a.hash==='#roadmap')a.href='#roadmap';
 if(a.getAttribute('href')==='../../projects/')a.href='#html-projects';
}

function meter(){
 const count=marks.filter(m=>m.checked).length;
 get('review-bar').value=count;
 get('review-count').textContent=count+' / '+marks.length+' reviewed';
 for(const stop of stops)stop.classList.toggle('complete',!stop.querySelector('input:not(:checked)'));
}
for(const mark of marks){
 const key='pypath.html.review.v1.'+mark.dataset.read;
 mark.checked=readLocal(key,false)===true;
 mark.onchange=()=>{
  meter();
  try{localStorage.setItem(key,JSON.stringify(mark.checked))}
  catch{get('review-count').textContent+=' · Storage unavailable, changes last until reload.'}
 };
}
meter();

const filters=[...hub.querySelectorAll('.levels button')];
function filter(active){
 for(const b of filters)b.setAttribute('aria-pressed',String(b===active));
 for(const stop of stops)stop.hidden=active!==filters[0]&&stop.dataset.level!==active.dataset.level;
}
for(const button of filters){
 button.onclick=()=>filter(button);
}
for(const stop of stops)stop.ontoggle=()=>{
 if(stop.open)for(const other of stops)if(other!==stop)other.open=false;
};

// Parse into inert template content. Only construct known elements with passive
// attributes in the preview. Never adopt student nodes or load their URLs.
const allowed=new Set(('h1 h2 h3 h4 h5 h6 p div span strong em b i code pre ul ol li '+
 'header footer main nav article aside section time figure figcaption table tbody thead tfoot caption tr th td '+
 'label input button fieldset legend details summary output br hr small blockquote mark').split(' '));
function preview(){
 const source=document.createElement('template');
 source.innerHTML=editor.value;
 const root=source.content;
 const style=document.createElement('style');
 style.textContent=':host{display:block;color:#182433;font:16px/1.5 system-ui;overflow-wrap:anywhere} h1,h2,h3{line-height:1.15;margin:.5em 0} input,button{max-width:100%;box-sizing:border-box} td,th{padding:4px;border:1px solid #aaa} pre{white-space:pre-wrap} [data-link]{color:#0754af;text-decoration:underline}';
 output.replaceChildren(style);
 let budget=700;
 function paint(node,parent,depth){
  if(--budget<0||depth>36)return;
  if(node.nodeType===3){parent.append(node.data);return}
  if(node.nodeType!==1)return;
  const tag=node.localName;
  if(['script','style','iframe','template','object','svg','math','noscript'].includes(tag))return;
  const safe=document.createElement(allowed.has(tag)?tag:'span');
  if(tag==='title')safe.append('Tab title · ');
  if(tag==='source')safe.append('Source · '+(node.getAttribute('srcset')||'file')+' ');
  if(tag==='track')safe.append('Track · '+(node.getAttribute('kind')||'text')+' ');
  if(tag==='a')safe.dataset.link='';
  if(tag==='img')safe.append('▧ '+(node.getAttribute('alt')||'Image'));
  if(tag==='video'||tag==='audio')safe.append('▷ '+tag+' · playback disabled');
  if(tag==='dialog')safe.append('Dialog · ');
  if(tag==='input'){
   const type=node.getAttribute('type');
   safe.type=['checkbox','radio','email','text','number','date'].includes(type)?type:'text';
   safe.value=node.getAttribute('value')||'';
   safe.placeholder=node.getAttribute('placeholder')||'';
  }
  for(const attr of ['lang','dir','aria-label','scope','required','open','for','id']){
   if(node.hasAttribute(attr))safe.setAttribute(attr,node.getAttribute(attr));
  }
  parent.append(safe);
  for(const child of node.childNodes)paint(child,safe,depth+1);
  if(tag==='title')safe.append(document.createElement('hr'));
 }
 for(const node of root.childNodes)paint(node,output,0);
 return root;
}
function run(){
 clearTimeout(timer);
 const root=preview();
 get('feedback').textContent='Result updated. Check work to review your challenge.';
 return root;
}
function check(){
 const root=run();
 const feedback=get('feedback');
 if(build){
  const [, , goals, checks]=build;
  const remaining=goals.filter((_,i)=>!root.querySelector(checks[i]));
  feedback.textContent=remaining.length?
   (checks.length-remaining.length)+' / '+checks.length+' structural milestones. Next · '+remaining.join(' · '):
   'All structural milestones found. Test the full brief, keyboard order and links in a browser.';
  return;
 }
 const hit=root.querySelector(task.check);
 const valid=hit&&
  (!hit.matches('h1,h2,p,a,li,legend,summary,figcaption,th,button')||hit.textContent.trim()||hit.getAttribute('aria-label'))&&
  (current!=='1-4'||root.querySelector('#items'))&&
  (current!=='2-2'||root.querySelector('a[href="#time"]')&&root.querySelectorAll('#time').length===1)&&
  (current!=='4-2'||root.querySelector('label[for="city"]')&&hit.value==='Delhi')&&
  (current!=='5-4'||root.querySelector('#error'))&&
  (current!=='8-2'||hit.getAttribute('src').trim())&&
  (current!=='8-3'||root.querySelector('main#guide'))&&(current!=='2-4'||/schedule/i.test(hit.textContent))&&
  (current!=='3-3'||hit.getAttribute('alt').trim())&&
  (current!=='1-1'||hit.textContent.trim().toLowerCase()==='welcome')&&
  (current!=='4-3'||/drinks/i.test(hit.textContent))&&
  (current!=='7-3'||!root.querySelector('[tabindex]'))&&
  (current!=='8-1'||/enroll/i.test(hit.textContent));
 feedback.textContent=valid?'Structure matched. '+task.concept:'Try again. '+task.hint;
}
editor.oninput=()=>{
 drafts.set(current,editor.value);
 clearTimeout(timer);
 timer=setTimeout(run,220);
};
get('run-html').onclick=run;
get('check-html').onclick=check;
function edit(code){
 editor.value=code;
 drafts.set(current,code);
 run();
 editor.focus();
}
get('reset-html').onclick=()=>edit(build?build[1]:task.start);
get('try-example').onclick=()=>{
 const original=editor.value;
 editor.value=task.example;
 preview();
 editor.value=original;
 get('feedback').textContent='Showing the worked example. Run to see your own code again.';
};

function openWork(key,project){
 const [i,j]=key.split('-').map(Number);
 const stage=stages[i-1];
 current=project?'build-'+i:key;
 build=project?stage.build:null;
 task=project?null:stage.steps[j-1];
 get('work-title').textContent=project?build[0]:task.title;
 get('concept').textContent=project?stage.project:task.concept;
 get('worked').hidden=project;
 get('sample').textContent=project?'':task.example;
 get('assignment').textContent=project?'Project milestones':'Your challenge';
 get('challenge').textContent=project?build[2].join(' · '):task.challenge;
 get('hint').open=false;
 get('hint').querySelector('p').textContent=project?'Start with the structure from stop '+i+'. Check one milestone at a time.':task.hint;
 get('extension').querySelector('p').textContent=project?
  'Review your build against the brief. Check keyboard access, meaningful labels and paths. Save your files outside the preview.':task.goal;
 get('return-path').href=project?'#html-projects':'#stop-'+i;
 get('return-path').textContent=project?'← Projects':'← '+stage.stage;
 editor.value=drafts.get(current)??(project?build[1]:task.start);
 const nav=get('next-links');
 nav.replaceChildren();
 function link(id,label){
  const a=document.createElement('a');
  a.href='#'+id;a.textContent=label;nav.append(a);
 }
 const pos=names.indexOf(key);
 if(!project&&pos>0)link('lesson-'+names[pos-1],'← Previous');
 link(project?'lesson-'+i+'-1':'build-'+i,project?'Review lessons':'Phase project');
 if(!project&&pos+1<names.length)link('lesson-'+names[pos+1],'Next lesson →');
 get('lesson-report').replaceChildren(...(project?[]:[get('report-'+key).content.cloneNode(true)]));
 run();
}

const aliases={videos:'youtube','html-videos':'youtube',projects:'html-projects',
 'html-study':'roadmap',starter:'lesson-1-1',practice:'lesson-1-1',miniAsk:'lesson-1-1'};
function route(focus=false){
 const raw=location.hash.slice(1);
 const id=Object.hasOwn(aliases,raw)?aliases[raw]:raw;
 const lesson=id.startsWith('lesson-')&&names.includes(id.slice(7));
 const project=/^build-[1-8]$/.test(id);
 const requested=project||id==='html-repos'?'html-projects':id;
 const active=tabs.find(a=>a.hash==='#'+requested)||tabs[0];
 for(const a of tabs){
  const selected=a===active;
  a.setAttribute('aria-selected',String(selected));
  a.tabIndex=selected?0:-1;
  get(a.hash.slice(1)).hidden=!selected;
 }
 clearTimeout(timer);
 const work=get('practice');
 work.hidden=!(lesson||project);
 const panel=get(active.hash.slice(1));
 panel.append(work);
 for(const child of panel.children)if(child!==work)child.hidden=!work.hidden;
 if(!work.hidden){
  openWork(id.slice(project?6:7),project);
  if(focus||raw){
   get('work-title').focus({preventScroll:true});
   get('work-title').scrollIntoView({block:'start'});
  }
 }else{

  const target=get(id);
  if(target&&(stops.includes(target)||id==='html-interview'||id==='html-repos')){
   filter(filters[0]);
   target.open=true;
   target.querySelector('summary').focus();
  }else if(focus){
   active.focus({preventScroll:true});
   active.parentElement.scrollIntoView({block:'start'});
  }
 }
}
tabs[0].parentElement.setAttribute('role','tablist');
tabs.forEach((tab,index)=>{
 const panel=get(tab.hash.slice(1));
 tab.setAttribute('role','tab');
 tab.setAttribute('aria-controls',panel.id);
 panel.setAttribute('role','tabpanel');
 panel.setAttribute('aria-labelledby',tab.id);
 tab.onkeydown=event=>{
  const offsets={ArrowRight:index+1,ArrowLeft:index-1,Home:0,End:tabs.length-1};
  if(!Object.hasOwn(offsets,event.key))return;
  event.preventDefault();
  const next=tabs[(offsets[event.key]+tabs.length)%tabs.length];
  next.focus();
  next.click();
 };
});
hub.addEventListener('click',event=>{
 const a=event.target.closest('a[href^="#"]');
 if(!a||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(a.hash!==location.hash)history.pushState(null,'',a.hash);
 route(true);
});
window.addEventListener('popstate',()=>route(true));
window.addEventListener('hashchange',()=>route(true));
route();
