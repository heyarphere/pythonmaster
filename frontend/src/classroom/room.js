const $=s=>document.querySelector(s);
const make=(tag,text)=>{const e=document.createElement(tag);e.textContent=text;return e};
const names=['Start','Action','Result'];
const mobile=matchMedia('(max-width:760px)');
const speech=window.speechSynthesis;
let rows=[],index=0,step=0,subject='',request=0,session=0,timer,playing=false,utter;
const cache=new Map();
function stop(){
 session++;clearTimeout(timer);playing=false;
 if(utter)speech.cancel();
 utter=null;$('#play').textContent='▶ Play';$('#listen').textContent='Listen';
}
function list(){
 const nav=$('#list');nav.replaceChildren();let phase='';
 rows.forEach((r,i)=>{
  if(!r.title.toLowerCase().includes($('#find').value.toLowerCase().trim()))return;
  if(phase!==r.phase){phase=r.phase;nav.append(make('h3',r.level+' · '+phase))}
  const b=make('button',(i+1)+'. '+r.title);
  b.setAttribute('aria-current',String(i===index));b.onclick=()=>go(i);nav.append(b);
 });
 if(!nav.children.length)nav.append(make('p','No matching topic. Clear the search to see all.'));
}
function go(i){
 if(i===index)show(i);else location.hash=subject+'/'+(i+1);
}
function render(){
 const r=rows[index];
 $('.assembly').dataset.step=step;
 $('#focus').replaceChildren(make('small',names[step]+' · '+(step+1)+'/3'),make('span',r.steps[step]));
 document.querySelectorAll('.tile').forEach((b,i)=>b.classList.toggle('hot',i===step));
 document.querySelectorAll('#steps button').forEach((b,i)=>b.setAttribute('aria-current',String(i===step)));
 document.querySelectorAll('#trace li').forEach((b,i)=>b.classList.toggle('now',i===step));
 $('#record').replaceChildren(...r.steps.slice(0,step+1).map((v,i)=>{
  const p=make('p','');p.append(make('b',names[i]),v);return p;
 }));
}
function show(i){
 stop();index=i;step=0;
 const r=rows[i];list();$('#catalog details').open=!mobile.matches;
 if(!mobile.matches){
  const current=$('#list [aria-current=true]');
  if(current)$('#catalog').scrollTop=Math.max(0,current.offsetTop-160);
 }
 $('h1').textContent=$('#notes h2').textContent=r.title;
 $('#level').textContent=r.level+' · '+r.phase;
 $('#idea').textContent=r.concept||r.task;
 $('#task').textContent=r.concept?r.task:'Cover the result. Predict the next state, then compare it with the trace.';
 $('code').textContent=r.code;
 $('#practice').href=r.target;$('#hub').href='../technologies/'+subject+'/';
 $('#advance').disabled=i===rows.length-1;
 $('#status').textContent='Choose a step or listen in English. The code below may use a different example.';
 $('#trace').replaceChildren(...r.steps.map(v=>make('li',v)));
 $('.assembly').replaceChildren(...r.steps.map((value,j)=>{
  const e=make('div','');e.className='tile';
  const model=make('div','');model.className='model '+subject;
  for(let n=0;n<3;n++)model.append(make('i',''));
  const tag=make('b',value.length<=17?value:names[j]);
  e.append(model,tag);return e;
 }));
 $('#steps').replaceChildren(...names.map((v,j)=>{
  const b=make('button',v);b.onclick=()=>{stop();step=j;render()};return b;
 }));
 render();window.scrollTo(0,0);
}
function run(audio){
 stop();if(step===2)step=0;
 const id=session;
 const voice=audio&&speech?.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));
 if(audio&&!voice){$('#status').textContent='No local English voice available. Use Play with captions.';return}
 playing=true;$('#play').textContent='Pause';$('#listen').textContent=audio?'Stop voice':'Listen';
 function next(){
  if(id!==session)return;
  if(step===2){stop();return}
  step++;tick();
 }
 function tick(){
  render();
  if(!audio){timer=setTimeout(next,4500);return}
  const r=rows[index];
  utter=new SpeechSynthesisUtterance((step===0?r.title+'. ':'')+names[step]+'. '+r.steps[step]);
  utter.voice=voice;utter.lang=voice.lang;
  utter.onend=()=>{if(id===session)timer=setTimeout(next,650)};
  utter.onerror=()=>{if(id===session){stop();$('#status').textContent='Voice unavailable. Use captions.'}};
  speech.speak(utter);
 }
 tick();
}
async function route(){
 stop();const seq=++request;
 const [key,num]=location.hash.slice(1).split('/');
 const slug=[...$('#subject').options].some(o=>o.value===key)?key:'python';
 $('#subject').value=slug;
 try{
  if(!cache.has(slug)){
   $('main').inert=true;
   const response=await fetch(slug+'.json');
   if(!response.ok)throw Error();
   cache.set(slug,await response.json());
  }
  if(seq!==request)return;
  $('main').inert=false;$('main').hidden=false;$('#error').hidden=true;
  if(subject!==slug)$('#find').value='';
  subject=slug;rows=cache.get(slug);$('#count').textContent=rows.length;
  show(rows[Number(num)-1]?Number(num)-1:0);
 }catch{if(seq===request){$('main').hidden=true;$('#error').hidden=false}}
}
$('#subject').onchange=()=>{location.hash=$('#subject').value+'/1'};
$('#find').oninput=list;
$('#advance').onclick=()=>{$('#find').value='';go(index+1)};
$('#play').onclick=()=>playing?stop():run(false);
$('#listen').onclick=()=>utter?stop():run(true);
$('#restart').onclick=()=>{step=0;run(!!utter)};
$('#save').onclick=()=>{
 const r=rows[index],a=document.createElement('a');
 const notes=[r.title,r.phase,r.concept,...r.steps.map((x,j)=>names[j]+': '+x),'Related code',r.code,'Practice',r.task].filter(Boolean).join('\n\n');
 a.href=URL.createObjectURL(new Blob([notes],{type:'text/plain'}));a.download=subject+'-'+(index+1)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
window.addEventListener('hashchange',route);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('pagehide',stop);
mobile.onchange=()=>$('#catalog details').open=!mobile.matches;
route();