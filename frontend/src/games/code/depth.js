import {model,snapshot} from './worlds.js';
// A single reusable scene, driven by the exact same board state as the text view.
const canvas=document.createElement('canvas');
canvas.className='dungeon-view';
canvas.setAttribute('aria-hidden','true');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let gl,program,buffer,frame,current,angle=-.46,tilt=.84,lastPos,previous,started,zoom=1;
let failed=false,meshKey='',vertices=0,serial=0,benchmark=null;
export function sampleWorld(){
 if(benchmark||!canvas.isConnected||!canvas.clientWidth||failed||reduced.matches)return null;
 const start=performance.now(),times=[];
 return new Promise(resolve=>{
  function end(cancelled){
   clearTimeout(timer);document.removeEventListener('visibilitychange',cancel);
   benchmark=null;angle=-.46;schedule();resolve(cancelled?null:times);
  }
  function cancel(){if(benchmark)end(true)}
  document.addEventListener('visibilitychange',cancel);
  const timer=setTimeout(cancel,14000);
  benchmark=now=>{
   times.push(now);
   if(now-start>=10000){end(false);return}
   angle=-.46+Math.sin((now-start)*.002)*.35;schedule();
  };
  schedule();
 });
}
const vertex=`
attribute vec3 point, paint, normal;
uniform vec4 view;
uniform vec2 lens;
varying mediump vec3 world;
varying mediump vec3 tint;
void main(){
  world=point;
  float c=cos(view.x),s=sin(view.x),ct=cos(view.y),st=sin(view.y);
  float x=point.x*c-point.z*s,z=point.x*s+point.z*c;
  float y=point.y*ct-z*st,d=point.y*st+z*ct;
  gl_Position=vec4(vec2(x,y)*lens/(1.0-d*.025),-d*.09,1.);
  vec3 direction=normalize(vec3(2.0+view.z,6.0,3.0)-point);
  vec3 eye=normalize(vec3(s*ct,st,c*ct));
  float rim=pow(max(0.,1.0-abs(dot(normal,eye))),3.);
  float glint=pow(max(dot(normal,normalize(direction+eye)),0.),24.);
  float light=.48+.52*max(0.,dot(direction,normal))+.28*rim;
  tint=vec3(.33,.62,.8)*glint+vec3(.05,.12,.2)*rim+paint*(light+view.w*.15)+vec3(.025,.04,.09)*max(0.,-d*.18);
}`;
// One pass over the visible surface. The advancing ring follows the board in world space.
const fragment=`
precision mediump float;
varying vec3 tint;
varying vec3 world;
uniform float wave;
void main(){
 vec3 colour=tint;
 if(wave>0. && wave<1.){
   float distanceToRing=abs(length(world.xz)-5.6*wave);
   float edge=1.-smoothstep(.02,.15,distanceToRing);
   float halo=1.-smoothstep(.0,.82,distanceToRing);
   float tail=1.-smoothstep(.0,.09,abs(length(world.xz)-5.6*wave+.7));
   colour+=vec3(.38,.23,.86)*tail*(1.-wave);
   colour+=vec3(.22,1.,.78)*(.58*edge+.24*halo)*(1.-smoothstep(.64,1.,wave));
 }
 gl_FragColor=vec4(colour,1.);
}`;
let pulseStart=-Infinity;
const uniforms={};
function init(){
 gl=canvas.getContext('webgl',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!gl)throw Error('No WebGL');
 program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error('Shader unavailable');
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Link unavailable');
 for(const name of ['lens','view','wave'])uniforms[name]=gl.getUniformLocation(program,name);
 gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 ['point','paint','normal'].forEach((name,i)=>{
  const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,i*12);
 });
 canvas.onwebglcontextlost=()=>{failed=true;canvas.remove()};
 canvas.onpointermove=e=>{
  if(reduced.matches||e.pointerType!=='mouse')return;
  const rect=canvas.getBoundingClientRect();
  angle=-.46+.42*((e.clientX-rect.left)/rect.width-.5);
  tilt=.84+.28*((e.clientY-rect.top)/rect.height-.5);schedule();
 };
 canvas.onpointerleave=()=>{angle=-.46;tilt=.84;schedule()};
 new ResizeObserver(schedule).observe(canvas);
}
const ink=[.08,.1,.24],cyan=[.28,1,.96],gold=[1,.76,.23],red=[1,.16,.35];
function schedule(){if(frame==null)frame=requestAnimationFrame(draw)}
function draw(now){
 frame=null;
 try{paintFrame(now)}catch{failed=true;canvas.remove()}
}
function paintFrame(now){
 if(!canvas.isConnected||!current||!canvas.clientWidth||!canvas.clientHeight)return;
 const {rule,pos,key}=current;
 const duration=reduced.matches?1:current.id?790:260;
 const t=reduced.matches?1:Math.max(0,Math.min(1,(now-started)/duration));
 const win=canvas.parentElement.classList.contains('win');
 zoom=reduced.matches?1:zoom+((win?1.09:1)-zoom)*.16;
 // Limit fill work on high-density displays to about 1.5 megapixels.
 const scale=Math.min(devicePixelRatio||1,1.6,Math.sqrt(1500000/(canvas.clientWidth*canvas.clientHeight)));
 const width=Math.floor(canvas.clientWidth*scale),height=Math.floor(canvas.clientHeight*scale);
 if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
 gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const nextKey=[serial,(current.id||previous!==pos)?t:1,win].join(':');
 if(meshKey!==nextKey){
 const data=[];
 function box(x,y,z,w,h,d,color){
  const size=[w,h,d],origin=[x,y,z];
  for(let a=0;a<3;a++)for(const sign of [-1,1]){
   const normal=[0,0,0];normal[a]=sign;
   for(const corner of [0,1,2,2,1,3]){
    const v=origin.slice();v[a]+=sign*size[a]/2;
    for(let i=1;i<=2;i++){const j=(a+i)%3;v[j]+=(corner&i?1:-1)*size[j]/2}
    data.push(...v,...color,...normal);
   }
  }
 }
 if(current.id){
  model(box,snapshot(canvas.parentElement,current.id),t);
 }else{
 for(let i=0;i<36;i++){
  const x=i%6-2.5,z=Math.floor(i/6)-2.5;
  box(x,-.28,z,.93,.46,.93,ink);
  box(x,-.03,z,.93,.06,.93,(i+Math.floor(i/6))%2?[.25,.32,.58]:[.32,.39,.69]);
  if(rule.walls.includes(i)){
   box(x,.34,z,.86,.68,.86,[.13,.14,.34]);box(x,.69,z,.87,.04,.87,[.58,.45,.99]);
  }else if(rule.spikes.includes(i)){
   for(const dx of [-.22,0,.22])for(let j=0;j<4;j++)box(x+dx,.06+j*.11,z,.2-j*.045,.11,.35-j*.06,red);
  }else if(i===rule.exit){
   for(const dx of [-.37,.37])box(x+dx,.5,z,.12,1,.14,cyan);
   box(x,1,z,.86,.12,.14,cyan);
   if(!win)box(x,.47,z,.59,.91,.08,[.25,.17,.55]);
  }else if(!key&&rule.key===i){
   box(x,.6,z,.32,.29,.16,gold);box(x,.32,z,.09,.36,.12,gold);box(x+.08,.16,z,.22,.09,.12,gold);
  }
 }
 const lerp=(a,b)=>a+(b-a)*t;
 const x=lerp(previous%6,pos%6)-2.5,z=lerp(Math.floor(previous/6),Math.floor(pos/6))-2.5;
 const y=previous===pos?0:Math.sin(t*Math.PI)*.36;
 box(x,.018,z,.59,.025,.39,ink);
 box(x,.34+y,z,.39,.45,.32,cyan);box(x,.76+y,z,.64,.47,.48,[.93,.94,1]);
 box(x,.76+y,z+.244,.52,.25,.05,ink);
 for(const dx of [-.12,.12]){
  box(x+dx,.77+y,z+.28,.08,.11,.04,cyan);
  box(x+dx,.1+y,z,.15,.16,.28,ink);box(x+dx*2.6,.37+y,z,.13,.32,.23,gold);
 }
 }
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.DYNAMIC_DRAW);
 vertices=data.length/9;meshKey=nextKey;
 }
 const k=(current.id ? .212 : .207)*zoom*Math.min(width,height);
 gl.uniform2f(uniforms.lens,k/width,k/height);
 const look=current.id&&current.id!=='css';

 const wave=win&&!reduced.matches&&!benchmark?Math.min(1,Math.max(0,(now-pulseStart)/1100)):1;
 // Ease into a short orbit, returning to the student's exact view.
 const arc=wave===1?0:Math.sin(Math.PI*wave)**2;
 gl.uniform4f(uniforms.view,(look?angle*.55:angle)+arc*.18,(look?tilt*.54:tilt)+arc*.065,angle*4+arc*2,win?1:0);
 gl.uniform1f(uniforms.wave,wave);
 gl.drawArrays(gl.TRIANGLES,0,vertices);
 if(benchmark)benchmark(now);
 canvas.dataset.ready='true';canvas.dataset.world=current.id||'python';
 if(wave<1||t<1||Math.abs(zoom-(win&&!reduced.matches?1.09:1))>.002)schedule();
}
export function renderDungeon(stage,rule,pos,key){
 if(failed||innerWidth<768||navigator.connection?.saveData||navigator.deviceMemory<4)return;
 try{
  if(!gl)init();
  previous=current?.rule===rule&&pos!==0?lastPos:pos;
  lastPos=pos;current={rule,pos,key};started=performance.now();
  serial++;canvas.removeAttribute('data-ready');if(!canvas.isConnected)stage.append(canvas);
  schedule();
 }catch{failed=true;canvas.remove()}
}
export function renderWorld(stage,id){
 if(failed||innerWidth<768||navigator.connection?.saveData||navigator.deviceMemory<4)return;
 try{
  if(!gl)init();
  current={id};started=performance.now();serial++;canvas.removeAttribute('data-ready');
  if(!canvas.isConnected)stage.append(canvas);
  schedule();
 }catch{failed=true;canvas.remove()}
}
export function finishFlight(){
 if(canvas.isConnected){serial++;pulseStart=performance.now();if(current.id)started=pulseStart;schedule()}
}
export function orbitBoard(degrees){
 if(!reduced.matches&&canvas.isConnected){angle=degrees*Math.PI/180;schedule()}
}
