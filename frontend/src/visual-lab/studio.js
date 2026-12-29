const el=id=>document.getElementById(id);
let key,story,step,timer;
function stop(){clearInterval(timer);timer=null;el('play').textContent='▶ Play'}
function draw(){
 const ok=el('choice').selectedIndex===1;
 const x=story[8][Number(ok)],result=story[9][Number(ok)];
 el('counter').textContent='SCENE 0'+(step+1)+' / 04';
 document.querySelector('progress').value=step+1;
 el('diagram').innerHTML=scene(key,step,ok,result);
 const svg=el('diagram').firstChild;
 svg.setAttribute('aria-label',story[4][step]+'. '+story[5][step]+(step===3?' '+result:''));
 const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(motion && svg.animate){
  if(key==='css'){
   svg.querySelectorAll('.bike').forEach((bike,j)=>{
    const dx=step===2?[88,224,360][j]-(ok?[88,320,552]:[184,320,456])[j]:0;
    bike.animate([{transform:'translate('+dx+'px,'+(step===3?-38:0)+'px)'},{transform:'translate(0,0)'}],{duration:900,easing:'ease-out'});
   });
  }
  const line=[...svg.querySelectorAll('.flow')].at(-1);
  if(line){
   const pulse=document.createElementNS(svg.namespaceURI,'circle');
   pulse.setAttribute('r','7');pulse.setAttribute('fill','#fff');
   pulse.style.offsetPath='path("'+line.getAttribute('d')+'")';
   svg.append(pulse);
   pulse.animate([{offsetDistance:'0%',opacity:0},{opacity:1,offset:.2},{offsetDistance:'100%',opacity:0}],{duration:1400,iterations:2,fill:'forwards'});
  }
 }
 el('caption').querySelector('h2').textContent=story[4][step];
 el('caption').querySelector('p').textContent=story[5][step]+(step===3?' Output: '+result+'.':'');
 [...el('branches').children].forEach((b,j)=>{
  b.setAttribute('aria-pressed',String(j===step));
  b.querySelector('code').textContent=story[3][j].replace('?',x);
 });
 el('back').disabled=step===0;el('next').disabled=step===3;
 if(step===3)stop();
}
function jump(n){stop();step=n;draw()}
function load(){
 key=Object.hasOwn(stories,location.hash.slice(1))?location.hash.slice(1):'python';
 story=stories[key];
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 document.querySelector('h1').textContent=story[0];el('goal').textContent=story[1];
 el('root').textContent=story[2];el('challenge').textContent=story[6];
 document.querySelector('label').textContent=story[7];
 el('choice').replaceChildren(...story[8].map(x=>new Option(x,x)));
 el('feedback').textContent='';
 el('note').textContent=key==='backend'?'Request and server pseudocode · No live authentication.':key==='sql'?'Logical walkthrough · Not an execution plan.':'Select a line to replay its effect.';
 el('branches').replaceChildren(...story[4].map((title,j)=>{
  const b=document.createElement('button');
  const label=document.createElement('span');label.textContent='0'+(j+1)+'  '+title;
  b.append(label,document.createElement('code'));b.onclick=()=>jump(j);return b;
 }));
 el('practice').href='../games/code/#'+key;
 el('practice').textContent='Write code in '+el(key).textContent+' Arcade ↗';
 el('hub').href='../technologies/'+key+'/';
 jump(0);
}
el('choice').onchange=()=>{el('feedback').textContent='';jump(0)};
el('check').onclick=()=>{
 jump(3);const ok=el('choice').selectedIndex===1;
 el('feedback').textContent=(ok?'Correct. ':'Try again. ')+story[ok?11:10];
};
el('next').onclick=()=>jump(step+1);
el('back').onclick=()=>jump(step-1);
function play(){
 stop();if(step===3)step=0;draw();
 el('play').textContent='Pause';timer=setInterval(()=>{step++;draw()},6500);
}
el('play').onclick=()=>timer?stop():play();
el('reset').onclick=()=>{step=0;play()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('hashchange',load);
load();