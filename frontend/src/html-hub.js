// Keep navigation and editing independent of optional module/storage access.
(()=>{
'use strict';
function readLocal(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}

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
import('./activity.js').then(m=>m.trackSubject('HTML')).catch(()=>{});
const exampleOutput=get('example-result').attachShadow({mode:'open'});
const reviewed=get('work-review').querySelector('input');
let traceIndex=0;
function highlight(index){
 const items=[...get('trace').children];
 traceIndex=index;
 items.forEach((item,i)=>{
  if(i===index)item.setAttribute('aria-current','step');
  else item.removeAttribute('aria-current');
 });
 get('trace-back').disabled=index===0;
 get('trace-next').disabled=index===items.length-1;
 get('trace-status').textContent='Step '+(index+1)+' of '+items.length+' · '+task.trace[index].join(' — ');
}
get('trace-back').onclick=()=>highlight(traceIndex-1);
get('trace-next').onclick=()=>highlight(traceIndex+1);
function explain(){
 const trace=get('trace');
 trace.replaceChildren();
 for(const [label,meaning] of task.trace){
  const li=document.createElement('li');
  const term=document.createElement('b');
  term.textContent=label;
  li.append(term,document.createTextNode(meaning));
  trace.append(li);
 }
 highlight(0);
 get('why').textContent=task.why;
 get('misconception').textContent=task.hint;
 preview(task.example,exampleOutput);
}
function updateMilestones(root){
 const list=get('milestones');
 list.replaceChildren();
 return build[3].filter((sel,i)=>{
  const hit=root.querySelector(sel);
  let ok=!!hit;
  if(hit?.matches('a,li,th,button,summary,figcaption'))ok=!!hit.textContent.trim();
  if(sel==='a[href="#ingredients"]')ok=ok&&!!root.querySelector('#ingredients');
  if(sel==='ul#ingredients')ok=!!hit?.querySelector('li');
  if(sel==='fieldset legend')ok=ok&&!!hit.textContent.trim();
  const line=document.createElement('li');
  line.dataset.done=String(ok);
  line.textContent=(ok?'✓ Found · ':'To do · ')+build[2][i];
  list.append(line);
  return !ok;
 }).length;
}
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
function preview(code=editor.value,destination=output){
 const source=document.createElement('template');
 source.innerHTML=code;
 const root=source.content;
 const style=document.createElement('style');
 style.textContent=':host{display:block;color:#182433;font:16px/1.5 system-ui;overflow-wrap:anywhere} h1,h2,h3{line-height:1.15;margin:.5em 0} input,button{max-width:100%;box-sizing:border-box} td,th{padding:4px;border:1px solid #aaa} pre{white-space:pre-wrap} [data-link]{color:#0754af;text-decoration:underline}';
 destination.replaceChildren(style);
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
 for(const node of root.childNodes)paint(node,destination,0);
 return root;
}
function run(){
 clearTimeout(timer);
 const root=preview();
 if(build)updateMilestones(root);
 get('feedback').textContent='Result updated. Check work to review your challenge.';
 return root;
}
function check(){
 const root=run();
 const feedback=get('feedback');
 if(build){
  const [, , goals, checks]=build;
  const remaining=goals.filter((_,i)=>get('milestones').children[i].dataset.done==='false');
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
 let why=task.hint;
 if(!editor.value.trim())why='The editor is empty. Reset the starter and change just the requested element.';
 else if(current==='1-1'){
  if(hit)why='The heading exists. Keep the word Welcome inside it so visitors see the requested message.';
  else if(root.querySelector('h2,h3'))why='That is a subsection heading. Use h1 for the main page heading.';
  else if(root.querySelector('p'))why='A paragraph displays text but does not identify the main topic. Use h1 for Welcome.';
 }else if(hit?.matches('img')&&!hit.getAttribute('alt')?.trim())why='An empty alt hides a decorative image from screen readers. This gate provides directions, so describe it.';
 else if(current==='4-2'&&root.querySelector('[name="Delhi"]'))why='Delhi is the entered value, not the field name. Use city as the key, so the pair reads city=Delhi.';
 else if(current==='1-4'&&root.querySelector('a[href="items"]'))why='Without # the browser requests a different file. Use #items to reach this heading.';
 else if(current==='2-4'&&hit)why='The link points to the right page, but its visible words should mention the schedule.';
 feedback.textContent=valid?'Structure matched. '+task.concept:'Try again. '+why;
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
get('jump-code').onclick=event=>{
 event.preventDefault();
 editor.focus();
 editor.scrollIntoView({block:'center'});
};

function openWork(key,project){
 const [i,j]=key.split('-').map(Number);
 const stage=stages[i-1];
 current=project?'build-'+i:key;
 build=project?stage.build:null;
 task=project?null:stage.steps[j-1];
 get('work-title').textContent=project?build[0]:task.title;
 window.PyPathGuide?.(get('work-title'),project?null:task.title,'after');
 get('concept').textContent=project?stage.project:task.concept;
 get('worked').hidden=project;
 get('work-review').hidden=project;
 get('milestones').hidden=!project;
 const related=get('related-build');
 related.hidden=true;
 if(project){
  const links={4:['http-inspector','Inspect a request'],5:['cache-backed-product-search','Build a search API'],8:['live-status-board','Build a live status board']};
  if(links[i]){
   related.hidden=false;
   related.href='../../projects/#'+links[i][0];
   related.textContent='Optional backend extension · '+links[i][1]+' · milestones and rubric ↗';
  }
 }else{
  explain();
  const marker=marks[names.indexOf(key)];
  reviewed.checked=marker.checked;
  reviewed.onchange=()=>{marker.checked=reviewed.checked;marker.onchange()};
 }
 get('sample').textContent=project?'':task.example;
 get('assignment').textContent=project?'Project milestones':'Your challenge';
 get('challenge').textContent=project?build[2].join(' · '):task.challenge;
 get('hint').open=false;
 get('hint-more').open=false;
 get('hint').querySelector('p').textContent=project?'Start with the structure from stop '+i+'. Check one milestone at a time.':task.firstHint;
 get('hint-more').querySelector('p').textContent=project?'Look for these structures in order: '+build[3].join(', '):task.hint;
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
function route(focus=false,raw=location.hash.slice(1)){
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
 if(event.defaultPrevented||!a||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 event.preventDefault();
 if(a.hash!==location.hash){
  try{history.pushState(null,'',a.hash)}
  catch{try{location.hash=a.hash}catch{/* Opaque frames can forbid navigation. */}}
 }
 route(true,a.hash.slice(1));
});
window.addEventListener('popstate',()=>route(true));
window.addEventListener('hashchange',()=>route(true));
route();
hub.dataset.ready='true';
})();
