import {setupTiming} from './timing.js';
import {selectDraft} from './workbench.js';
import {exportKit} from './export.js';
import {finishFlight,orbitBoard} from './depth.js';
import {deviceCheck} from './practice.js';
import {scene,execute,fortress} from './runners.js';
const $=id=>document.getElementById(id);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const useDeviceType=()=>innerWidth<768?'phone':innerWidth<=1024?'tablet':'desktop';
let library,game,level,index,controller,score={},streak=0,audio,sound=false,started=0;
try{const data=JSON.parse(localStorage.getItem('code-arcade-v1'));if(data&&typeof data==='object'&&!Array.isArray(data))score=data}catch{}
const ids=()=>library.flatMap(g=>g.levels.map((l,i)=>g.id+i));
const wins=()=>ids().filter(id=>score[id]==='won').length;
function stats(){
 $('xp').textContent=wins()*100+' XP';
 $('meter').max=ids().length;$('meter').value=wins();
 $('combo').textContent='Combo ×'+streak+' · '+(index+1)+' / '+game.levels.length;
 $('review').textContent='Review queue · '+(game.levels.filter((l,i)=>score[game.id+i]==='retry').map(l=>l.name).join(', ')||'Clear for this subject');
}
const art=[
 '<path d="M58 51h64v49H58zM90 51V33m-25 69v17m49-17v17"/><path d="M73 74h7m20 0h7" stroke-width="8"/>',
 '<path d="M43 110V50h13v14h13V50h12v21h18V50h12v14h13V50h13v60H43ZM79 110V89q11-17 22 0v21"/>',
 '<path d="M36 105h108M45 91l13-26 13 26Zm64 0 13-26 13 26ZM58 57V28m64 29V28M90 28v63"/>',
 '<circle cx="90" cy="74" r="44"/><circle cx="90" cy="74" r="29" stroke-dasharray="9 5"/><path d="M90 57v34m-17-17h34"/>',
 '<ellipse cx="90" cy="44" rx="42" ry="16"/><path d="M48 44v53c0 23 84 23 84 0V44M48 70c0 23 84 23 84 0"/>',
 '<path d="M90 113 45 46q45-29 90 0ZM54 59q36-21 72 0"/><circle cx="84" cy="69" r="5"/><circle cx="100" cy="79" r="4"/>'];
function reviewPlan(){
 const missed=[];
 for(const subject of library)subject.levels.forEach((mission,i)=>{
  const key=subject.id+i;
  if(score[key]==='retry')missed.push({subject,mission,i,tries:Number(score['tries:'+key])||1});
 });
 $('retry-plan').hidden=!missed.length;$('retries').replaceChildren();
 for(const {subject,mission,i,tries} of missed.sort((a,b)=>b.tries-a.tries)){
  const button=document.createElement('button');
  button.textContent=subject.subject+' · '+mission.name+' · '+tries+' missed';
  button.onclick=()=>{location.hash=subject.id+'/'+(i+1)};
  $('retries').append(button);
 }
}
function cards(){
 reviewPlan();
 $('cards').replaceChildren();
 library.forEach((g,i)=>{
  const link=document.createElement('a');link.className='card';link.id=g.id;link.href='#'+g.id;
  link.innerHTML='<small></small><svg class="art" aria-hidden="true" viewBox="0 0 180 150" fill="none" stroke="currentColor" style="color:var(--tone)" stroke-width="4" stroke-linejoin="round"><path opacity=".25" d="M8 104 90 64 172 104 90 144Z"/>'+art[i]+'</svg><strong></strong><p></p><b></b>';
  link.querySelector('small').textContent='0'+(i+1)+' / '+g.subject;
  link.querySelector('strong').textContent=g.title;
  link.querySelector('p').textContent=g.skill+' · Beginner → Challenge';
  link.querySelector('b').textContent=g.levels.filter((_,j)=>score[g.id+j]==='won').length+' / '+g.levels.length+' complete →';
  $('cards').append(link);
 });
 $('loading').textContent='';$('xp').textContent=wins()*100+' XP';$('meter').value=wins();
}
function stop(){
 controller?.abort();$('explore').disabled=false;$('run').disabled=false;$('demo').disabled=false;
}
function openLevel(i){
 stop();selectDraft(game.id+'-'+i);index=i;level=game.levels[i];$('practice').open=false;$('script').value='';$('levels').value=String(i);
 $('step').textContent='Choose a step above for guidance.';$('clock').textContent='';
 $('mission-brief').firstElementChild.textContent=game.subject+' · '+level.name;
 $('mission-brief').lastElementChild.textContent=level.goal;
 $('goal').textContent=level.goal;$('hint').textContent=level.hint;$('solution').textContent=level.solution;
 $('editor').value=level.starter;$('feedback').textContent='Edit the starter, then run your code.';$('feedback').className='';
 $('tips').open=$('answer').open=false;$('next').hidden=true;$('badge').textContent='';
 $('stage-status').textContent='';started=Date.now();scene(game.id,level.rule);stats();
}
function route(){
 stop();const [slug,retry]=location.hash.slice(1).split('/');
 game=library.find(g=>g.id===slug);$('room').hidden=!game;$('lobby').hidden=!!game;
 window.scrollTo(0,0);compact(false);
 if(!game){cards();return}
 $('practice').hidden=false;$('python-studio').hidden=game.id!=='python';
 $('world').dataset.game=game.id;
 $('track').textContent=game.subject+' / '+game.skill;$('title').textContent=game.title;
 $('concept').textContent=game.skill;$('guide').textContent=game.guide;
 $('hub').href='../../technologies/'+game.id+'/';
 $('levels').replaceChildren(...game.levels.map((l,i)=>new Option((i+1)+' · '+l.name,i)));
 $('explore').hidden=game.id!=='sql';
 $('lesson').open=true;
 const target=Number(retry)-1;
 openLevel(Number.isInteger(target)&&game.levels[target]?target:0);
 if(!retry)$('title').focus({preventScroll:true});
 if(retry){$('tips').open=true;$('goal').setAttribute('tabindex','-1');$('goal').focus()}
}
const explain={
 python:['A loop runs its indented lines once per turn. A condition checks the current tile.','Follow the robot from A1. Count the spaces between the hero, key and exit.','The hero must reach the door before open(). Check the last tile in the log.'],
 html:['HTML elements make a tree. A control belongs inside its parent before the closing tag.','Write matching opening and closing tags. The preview rebuilds as you type.','Look for the lit part and a visible button label. Password inputs are disabled for this demo.'],
 css:['The main axis runs across the screen. The cross axis runs down.','Set display to flex, then change one alignment property at a time.','The target stays still. When each turret offset is zero, all lanes are covered.'],
 javascript:['A selector finds an element. A property changes its state. An event handler waits for an action.','Edit the expression. In the final level, press the switch after connecting it.','Look for the changed button or filtered numbers. The timer never takes away points.'],
 sql:['SELECT chooses columns. WHERE tests rows. JOIN connects records using matching IDs.','Look at the evidence and try one table before combining them.','Read the returned rows. Avoid hard-coding names because the second dataset changes.'],
 backend:['A method and path select a handler. Status and JSON explain the result to the client.','Match the request verb, path and response. No actual order will be sent.','Compare the simulated code and JSON types with the requested response.']
};
['learn','try','inspect'].forEach((id,i)=>$(id).onclick=()=>{
 $('step').textContent=explain[game.id][i];
});
setInterval(()=>{
 if(game?.id==='javascript'&&$('next').hidden&&!document.hidden)$('clock').textContent=Math.floor((Date.now()-started)/1000)+' s';
},1000);
function celebrate(ok){
 if(sound&&audio){
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.connect(gain).connect(audio.destination);gain.gain.value=.035;
  osc.frequency.value=ok?680:180;osc.frequency.exponentialRampToValueAtTime(ok?1050:95,audio.currentTime+.13);
  gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.17);osc.start();osc.stop(audio.currentTime+.18);
 }
 if(reduced.matches)return;
 if(useDeviceType()==='phone'&&navigator.userActivation.isActive)navigator.vibrate?.(ok?28:12);
 const stage=$('stage');
 if(!ok){stage.animate([{transform:'translateX(-4px)',backgroundColor:'#70243c'},{transform:'translateX(4px)'},{transform:'none'}],230);return}
 for(let i=0;i<(useDeviceType()==='desktop'?32:14);i++){
  const bit=document.createElement('i');stage.append(bit);
  bit.style.cssText='position:absolute;width:7px;height:9px;pointer-events:none;background:'+['#86ffda','#bb8fff','#ffe680'][i%3];
  bit.animate([{transform:'none'},{transform:'translate('+Math.cos(i*4)*170+'px,'+Math.sin(i*4)*170+'px) rotate(300deg)',opacity:0}],750).onfinish=()=>bit.remove();
 }
}
async function run(demo,explore=false){
 stop();$('stage-status').textContent='';controller=new AbortController();const signal=controller.signal;
 const wait=async ms=>{if(!reduced.matches)await new Promise(resolve=>setTimeout(resolve,ms));signal.throwIfAborted()};
 if(useDeviceType()==='phone'){
   compact(false);$('editor').blur();
   if(demo) $('world').scrollIntoView({block:'start',behavior:'instant'});
   else alignEditor();
 }
 $('explore').disabled=$('run').disabled=$('demo').disabled=true;$('feedback').textContent='Running…';$('feedback').className='';
 $('next').hidden=true;const key=game.id+index;
 try{
  if(demo){$('answer').open=true;$('feedback').textContent='Example only · your code stays unchanged.';await wait(400)}
  const result=await execute(game.id,demo?level.solution:$('editor').value,explore?{...level,rule:'explore'}:level,signal,wait);
  signal.throwIfAborted();
  if(explore){$('feedback').textContent=result;return}
  $('stage').className='win';finishFlight();
  if(demo){$('feedback').textContent='Demo complete. Edit your starter to try it yourself.';return}
  const first=score[key]!=='won';
  if(first)streak++;
  score[key]='won';delete score['tries:'+key];$('feedback').className='good';
  $('feedback').textContent=result+(first?' +100 XP':' Replay complete.')+(game.id==='javascript'?' · '+Math.floor((Date.now()-started)/1000)+'s':'');
  $('next').hidden=false;celebrate(true);
 }catch(e){
  if(signal.aborted)return;
  if(!demo&&!explore){if(score[key]!=='won'){score[key]='retry';score['tries:'+key]=(Number(score['tries:'+key])||0)+1}streak=0}
  $('feedback').textContent=e.message;$('feedback').className='bad';celebrate(false);
 }finally{
  if(!signal.aborted){
   $('stage-status').textContent=$('feedback').textContent;
   stats();$('explore').disabled=$('run').disabled=$('demo').disabled=false;
   try{localStorage.setItem('code-arcade-v1',JSON.stringify(score))}catch{$('review').textContent+=' · Session only'}
  }
 }
}
$('sound').onclick=()=>{try{audio??=new AudioContext();audio.resume();sound=!sound;$('sound').textContent=sound?'Mute':'Sound off'}catch{$('sound').textContent='Sound unavailable'}};
$('levels').onchange=e=>openLevel(+e.target.value);
$('next').onclick=()=>{if(index+1===game.levels.length)location.hash='';else{openLevel(index+1);$('levels').focus()}};
$('explore').onclick=()=>run(false,true);
$('reset').onclick=()=>openLevel(index);$('run').onclick=()=>run(false);$('demo').onclick=()=>run(true);
$('editor').oninput=()=>{
 $('stage-status').textContent='';
 stop();$('next').hidden=true;$('feedback').className='';if($('feedback').textContent!=='Edited · run to check.')$('feedback').textContent='Edited · run to check.';
 scene(game.id,level.rule);
 if(game.id==='html')try{fortress($('editor').value,level.rule)}catch{}
};
for(const key of ['Tab','()','{}',':','""']){
 const b=document.createElement('button');b.textContent=key;b.setAttribute('aria-label',key==='Tab'?'Tab · insert four spaces':'Insert '+key);b.onclick=()=>{
  $('practice').open=false;const e=$('editor');e.setRangeText(key==='Tab'?'    ':key,e.selectionStart,e.selectionEnd,'end');
  if(key.length===2)e.setSelectionRange(e.selectionStart-1,e.selectionStart-1);e.focus();e.oninput();
 };$('tools').append(b);
}
$('share').onclick=async()=>{
 const text='I solved '+wins()+' of '+ids().length+' missions in PyPath Code Arcade. '+wins()*100+' practice XP.';
 $('badge').textContent=text;if(navigator.share)try{await navigator.share({text})}catch{}
};
$('resize').oninput=e=>$('split').style.setProperty('--width',e.target.value+'%');
function compact(hide){
 document.body.classList.toggle('compact',hide);
 $('drawer').setAttribute('aria-expanded',String(!hide));
 $('drawer').textContent=hide?'Show stage':'Hide stage';
}
$('drawer').onclick=()=>compact(!document.body.classList.contains('compact'));
function rotate(deg){if(!reduced.matches)$('stage').style.setProperty('--angle',deg+'deg')}
$('stage').onpointermove=e=>{
 if(useDeviceType()==='desktop'){const r=$('stage').getBoundingClientRect();rotate(-24+((e.clientX-r.left)/r.width-.5)*24);if(!reduced.matches)$('stage').style.setProperty('--light',Math.round(100*(e.clientX-r.left)/r.width)+'%')}
};
$('stage').onpointerleave=()=>{$('stage').style.removeProperty('--angle');$('stage').style.removeProperty('--light')};
$('stage').ontouchmove=e=>{
 if(e.touches.length===2&&useDeviceType()==='tablet'){
  const [a,b]=e.touches;
  const degrees=Math.atan2(a.clientY-b.clientY,a.clientX-b.clientX)*180/Math.PI;
  rotate(degrees);orbitBoard(degrees);
 }
};

$('tilt').hidden=useDeviceType()!=='phone'||reduced.matches||!window.DeviceOrientationEvent;
$('tilt').onclick=async()=>{
 try{
  if(DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted')return;
  const turn=e=>rotate(-12+Math.max(-12,Math.min(12,e.gamma||0)));
  addEventListener('deviceorientation',turn);$('tilt').textContent='Stop tilt';
  const start=$('tilt').onclick;$('tilt').onclick=()=>{removeEventListener('deviceorientation',turn);$('tilt').textContent='Enable tilt';$('tilt').onclick=start};
 }catch{$('tilt').textContent='Unavailable'}
};
fetch('levels.json').then(r=>r.json()).then(data=>{library=data;addEventListener('hashchange',route);route()}).catch(()=>{$('loading').textContent='Missions unavailable. Reload to retry.'});


deviceCheck();
setupTiming();
$('practice').ontoggle=()=>{if(game&&$('practice').open)refreshExport()};
$('editor').addEventListener('input',()=>{$('practice').open=false});
$('prepare').onclick=()=>{
 const [,code]=refreshExport();
 $('script').value=code;$('script').focus();$('script').select();
};
$('save').onclick=()=>{
 const [name,source]=refreshExport();
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([source],{type:'text/plain'}));
 link.download=name;link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};

function refreshExport(){
 const kit=exportKit(game.id,level.rule,$('editor').value);
 $('save').textContent='Download '+kit[0];
 $('script').value=kit[1];$('instructions').textContent=kit[2];
 return kit;
}

$('back-editor').onclick=()=>{
 $('editor').focus({preventScroll:true});
 alignEditor();
};

/* Share the renderer's state without starting another WebGL context. */
const phoneMap=matchMedia('(max-width:767px)');
function paintMap(){
 if(!phoneMap.matches)return;
 const scene=$('stage').querySelector('.board,.keep,.lanes,.vault,.clues,.belt');
 if(!scene)return;
 const copy=scene.cloneNode(true);
 copy.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
 $('mini-scene').replaceChildren(copy);
 $('mini-goal').textContent=scene.matches('.board')
   ? $('output').textContent.split('\n')[0] : $('goal').textContent;
}
const mapObserver=new MutationObserver(paintMap);
function watchMap(){
 mapObserver.disconnect();
 if(!phoneMap.matches){$('mini-scene').replaceChildren();return}
 for(const id of ['stage','output','goal']){
  mapObserver.observe($(id),{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','disabled']});
 }
 paintMap();
}
phoneMap.addEventListener('change',watchMap);
watchMap();

function alignEditor(){
 if(!phoneMap.matches)return;
 const top=$('live-map').offsetHeight+8+(window.visualViewport?.offsetTop||0);
 window.scrollBy({top:$('editor').getBoundingClientRect().top-top,behavior:'instant'});
}
function sizeMap(){
 if(!phoneMap.matches)return;
 const view=window.visualViewport;
 const height=view?.height||innerHeight;
 $('desk').style.setProperty('--map-size',Math.min(155,Math.max(78,height*.28))+'px');
 $('desk').style.setProperty('--map-top',(view?.offsetTop||0)+'px');
 if(document.activeElement===$('editor'))requestAnimationFrame(()=>{
  if(document.activeElement===$('editor'))alignEditor();
 });
}
window.addEventListener('resize',sizeMap);
window.visualViewport?.addEventListener('resize',sizeMap);
window.visualViewport?.addEventListener('scroll',()=>{
 if(phoneMap.matches)$('desk').style.setProperty('--map-top',window.visualViewport.offsetTop+'px');
});
phoneMap.addEventListener('change',sizeMap);
$('editor').addEventListener('focus',sizeMap);
sizeMap();
