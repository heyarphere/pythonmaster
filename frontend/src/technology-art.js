// Small perspective illustrations. Each surface is projected and depth sorted.
const tau=Math.PI*2;
const {cos,sin}=Math;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const small=matchMedia('(max-width:760px), (pointer:coarse)');
const colors={
 python:['#469aff','#ffca45'],sql:['#41d8f7','#567bff'],
 html:['#ff764b','#ffbd70'],css:['#ac8bff','#53dfff'],
 javascript:['#ffcf28','#ff8838'],backend:['#37edc9','#548fff']
};

function render(canvas,kind,time,tilt){
 const ctx=canvas.getContext('2d');
 const size=canvas.width/240;
 ctx.setTransform(size,0,0,size,120*size,76*size);
 ctx.clearRect(-120,-76,240,152);
 const [a,b]=colors[kind];
 const halo=ctx.createRadialGradient(0,0,4,0,0,82);
 halo.addColorStop(0,a+'49');halo.addColorStop(1,a+'00');
 ctx.fillStyle=halo;ctx.fillRect(-120,-76,240,152);
 const wave=sin(time*tau);
 const yaw=tilt+.19*wave;
 const surfaces=[];
 function project([x,y,z]){
  const depth=z*cos(yaw)-x*sin(yaw), k=340/(340-depth);
  return [(x*cos(yaw)+z*sin(yaw))*k,y*k,depth,k];
 }
 function face(points,color,shade=0,stroke='#ffffff7a',closed=true,width=.8){
  const pts=points.map(project);
  const depth=pts.reduce((s,p)=>s+p[2],0)/pts.length;
  surfaces.push([depth,()=>{
   ctx.beginPath();
   pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
   if(closed){
    ctx.closePath();
    const grad=ctx.createLinearGradient(pts[0][0],pts[0][1],pts[2][0],pts[2][1]);
    grad.addColorStop(0,color);grad.addColorStop(1,color+'bf');
    ctx.fillStyle=grad;ctx.fill();
    if(shade){ctx.fillStyle='rgba(5,10,45,'+shade+')';ctx.fill()}
   }
   ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();
  }]);
 }
 function line(points,color,width=1){face(points,null,0,color,false,width)}
 function pearl(point,r,color){
  const [x,y,z,k]=project(point);
  surfaces.push([z,()=>{
   const g=ctx.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r*k);
   g.addColorStop(0,'#fff');g.addColorStop(.27,color);g.addColorStop(1,'#142250');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r*k,0,tau);ctx.fill();
  }]);
 }
 function box(x,y,z,w,h,d,color){
  const square=depth=>[[x,y,depth],[x+w,y,depth],[x+w,y+h,depth],[x,y+h,depth]];
  const front=square(z),back=square(z-d);
  for(let i=0;i<4;i++){
   const j=(i+1)%4;
   face([front[i],front[j],back[j],back[i]],color,.4);
  }
  face(front,color,.08);
 }
 const arc=(x,y,z,r)=>Array.from({length:49},(_,i)=>{
  const t=i*tau/48;
  return [x+r*cos(t),y+sin(t)*r*.32,z+sin(t)*r];
 });
 // A faint orbital path ties the six scenes together.
 const orbit=arc(0,0,0,86).map(([x,y,z])=>[x,y-x*.24,z]);
 line(orbit,a+'66');
 for(let i=0;i<3;i++)pearl(orbit[(Math.floor(time*48)+i*16)%48],2.6,i===1?b:a);
 if(kind==='python'){
  for(let i=0;i<=48;i++){
   const t=i/48,angle=t*tau*1.25+time*tau;
   const pair=[1,-1].map(side=>[(t-.5)*128,side*24*cos(angle)-(t-.5)*34,side*26*sin(angle)]);
   if(i%6===0)line(pair,'#b4dafa99',2);
   pair.forEach((p,j)=>pearl(p,8,j?a:b));
  }
 }else if(kind==='sql'){
  for(let i=0;i<3;i++){
   const y=-40+i*28+(i-1)*wave*5;
   const top=arc(0,y,0,41),bottom=arc(0,y+19,0,41);
   const rim=top.slice(0,25).concat(bottom.slice(0,25).reverse());
   face(rim,b,.3);
   face(top.map(([x,v,z])=>[x,v,z+30]),a,.12);
   pearl([19,y+16,48],2.6,'#92ffcf');
  }
 }else if(kind==='html'){
  box(-53,-40,0,106,80,9,'#4d3158');
  const lift=9+wave*6;
  box(-47,-34,lift,94,14,3,a);
  for(let i=0;i<3;i++)pearl([-40+i*7,-27,lift+2],2.1,'#fff1b8');
  box(-47,-14,12,26,46,4,b);
  box(-16,-14,17+wave*8,62,20,4,a);
  for(let i=0;i<3;i++)box(-16,12+i*8,12,58-i*8,3,1,'#ffcfad');
 }else if(kind==='css'){
  for(let i=0;i<3;i++){
   const y=(i-1)*(26+wave*6);
   const angle=.68+(i-1)*.14+wave*.14;
   const layer=[[-45,-40],[45,-40],[45,40],[-45,40]].map(([x,z])=>{
    const depth=x*sin(angle)+z*cos(angle);
    return [x*cos(angle)-z*sin(angle),y+depth*.41,depth];
   });
   const color=[b,a,'#486cff'][i];
   for(let j=0;j<4;j++){
    const p=layer[j],q=layer[(j+1)%4];
    face([p,q,[q[0],q[1]+6,q[2]],[p[0],p[1]+6,p[2]]],color,.44);
   }
   face(layer,color,.08);
  }
 }else if(kind==='javascript'){
  const bolt=[[-4,-51],[31,-51],[6,-9],[33,-9],[-24,54],[-7,8],[-34,8]];
  const shape=z=>bolt.map(([x,y])=>[x,y+wave*4,z]);
  const front=shape(10),back=shape(-10);
  front.forEach((p,i)=>{
   const j=(i+1)%front.length;
   face([p,front[j],back[j],back[i]],b,.18);
  });
  face(front,a);
  for(let i=0;i<12;i++){
   const t=tau*i/12+time*tau,r=50+sin(t*4)*6;
   pearl([r*cos(t),r*sin(t),24*sin(t*2)],i%3?1.8:3.5,b);
  }
 }else{
  const nodes=[[0,-34,-20],[-53,24,0],[53,24,0]];
  for(const [x,y,z] of nodes){
   line([[0,4,-30],[x,y,z]],a,2);
   const t=(time*2)%1;
   pearl([x*t,4+(y-4)*t,z],3.8,a);
   for(let i=0;i<3;i++){
    box(x-19,y-16+i*12,z,38,10,11,b);
    pearl([x-12,y-11+i*12,z+2],2.5,a);
    line([[x-4,y-11+i*12,z+2],[x+12,y-11+i*12,z+2]],'#bcffef',1.5);
   }
  }
  pearl([0,4,5],9,a);
 }
 surfaces.sort((p,q)=>p[0]-q[0]).forEach(([,paint])=>paint());
}

function mount(container,kind){
 if(!container || !Object.hasOwn(colors,kind))return;
 const canvas=document.createElement('canvas');
 if(!canvas.getContext('2d'))return;
 canvas.className='tech-art';
 canvas.dataset.scene=kind;
 canvas.setAttribute('aria-hidden','true');
 canvas.width=480;canvas.height=304;
 container.prepend(canvas);
 let visible=false,frame=0,start=0,last=0,tilt=0;
 function wake(){
  if(visible && !document.hidden && !frame)frame=requestAnimationFrame(draw);
 }
 function draw(now){
  frame=0;
  if(!visible || document.hidden || document.querySelector('dialog[open]'))return;
  if(!start)start=now;
  const t=reduced.matches?1:Math.min(1,(now-start)/(small.matches?1800:3600));
  if(t===1 || now-last>=(small.matches?30:15)){
   render(canvas,kind,t,reduced.matches?0:tilt);
   last=now;
  }
  if(t<1)wake();
 }
 new IntersectionObserver(([entry])=>{
  visible=entry.isIntersecting;
  if(!visible)start=0;
  wake();
 }).observe(canvas);
 canvas.onpointermove=e=>{
  if(!reduced.matches && e.pointerType==='mouse'){tilt=(e.offsetX/canvas.clientWidth-.5)*.8;wake()}
 };
 canvas.onpointerleave=()=>{tilt=0;wake()};
 canvas.onclick=()=>{start=0;wake()};
 reduced.addEventListener('change',wake);
 document.addEventListener('visibilitychange',wake);
}
if(window.IntersectionObserver){
 const hub=document.querySelector('.tech-options');
 if(hub)mount(document.querySelector('main.catalog'),location.pathname.split('/').filter(Boolean).at(-1));
 else{
  for(const section of document.querySelectorAll('#main > section[id$="-study"]')){
   mount(section.querySelector('.py-path'),section.id.replace('-study',''));
  }
  mount(document.querySelector('#roadmap > .wrap'),'backend');
 }
}
