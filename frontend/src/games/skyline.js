(()=>{
'use strict';
const $=id=>document.getElementById(id);
const levels=[
 ['First delivery',2,[1],[5,6],'east()\n','Start at A1. Each east() increases the column by one.'],
 ['Market turn',12,[2,7],[5,6,8,11],'for i in range(2):\n    east()\nsouth()','The second parcel is directly south of C1. Continue down the same column.'],
 ['Rooftop relay',24,[6,12,18],[2,5,8,11,14,17,20,23],'for i in range(2):\n    east()\n    south()','Compare the gaps between parcels. Each pair of moves adds one row and one column.'],
 ['Return route',4,[10,12,14],[1,3,6,8,16],'south()\nsouth()\n','Cross row 3, then fly north along column E. Use a loop for the long crossing.'],
 ['Night shift',20,[4,12,24],[5,6,8,13,16,18],'for i in range(4):\n    east()','After E1, return to C1 and descend to C3. Visit E5, then backtrack through C5 to reach A5.']
];
const moves={east:[1,0],south:[0,1],west:[-1,0],north:[0,-1]};
const name=n=>'ABCDE'[n%5]+(1+Math.floor(n/5));
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const xy=n=>[450+79*(n%5-Math.floor(n/5)),124+42*(n%5+Math.floor(n/5))];
let level=0,pos=0,items,timer,path,history={};
try{history=JSON.parse(localStorage.getItem('skyline-v1'))||{};if(typeof history!=='object'||Array.isArray(history))history={}}catch{}
function poly(points,color){
 ctx.fillStyle=color;ctx.beginPath();for(const [x,y] of points)ctx.lineTo(x,y);ctx.closePath();ctx.fill();
}
function block(x,y,w,h,top,left,right){
 const a=w*.52;
 poly([[x-w,y],[x,y+a],[x,y+a+h],[x-w,y+h]],left);
 poly([[x+w,y],[x,y+a],[x,y+a+h],[x+w,y+h]],right);
 poly([[x-w,y],[x,y-a],[x+w,y],[x,y+a]],top);
}
function draw(){
 const sky=ctx.createLinearGradient(0,0,0,670);
 sky.addColorStop(0,'#13163e');sky.addColorStop(.55,'#633b81');sky.addColorStop(1,'#f49378');
 ctx.fillStyle=sky;ctx.fillRect(0,0,900,670);
 for(let i=0;i<90;i++){ctx.fillStyle='#dbcaff';ctx.fillRect(i*179%900,i*31%300,3,3)}
 for(let i=0;i<28;i++){
  const y=280+i*53%180;
  ctx.fillStyle='#29254c';ctx.fillRect(i*34,y,33,450);
  for(let j=y+12;j<665;j+=22){ctx.fillStyle=j%3?'#545080':'#ffbf85';ctx.fillRect(i*34+8,j,6,9)}
 }
 for(let i=0;i<25;i++){
  const [x,y]=xy(i),wall=levels[level][3].includes(i),goal=i===levels[level][1];
  block(x,y,75,100+(i*31%58),goal?'#52e9ba':path.includes(i)?'#467aa2':'#414977','#302e63','#1c214a');
  if(wall)block(x,y-54,43,54,'#fa7888','#a23e66','#622e5c');
  if(items.has(i))block(x,y-28,26,28,'#ffe494','#ffac41','#bc642e');
  ctx.fillStyle=goal?'#103a35':'#fff';ctx.font='bold 21px monospace';ctx.textAlign='center';
  ctx.fillText(goal?'+ '+name(i):wall?'×':name(i),x,y+17);
 }
 const [x,y]=xy(pos);
 ctx.shadowBlur=20;ctx.shadowColor='#80ffff';
 block(x,y-50,33,18,'#fff','#68e9fa','#397edc');
 for(const dx of [-42,42]){ctx.fillStyle='#91ffff';ctx.beginPath();ctx.ellipse(x+dx,y-53,24,7,0,0,7);ctx.fill()}
 ctx.shadowBlur=0;
}
function compile(source){
 const result=[],lines=source.split('\n');let group=null;
 function flush(){
  if(!group)return;
  if(!group.body.length)throw Error('Indent a move under the loop using four spaces.');
  for(let n=0;n<group.count;n++)result.push(...group.body);
  group=null;
 }
 lines.forEach((line,i)=>{
  const s=line.trim();if(!s||s.startsWith('#'))return;
  const indent=line.length-line.trimStart().length;
  if(!indent)flush();
  const loop=/^for i in range\(([1-9])\):$/.exec(s);
  if(!indent&&loop){group={count:Number(loop[1]),body:[]};return}
  const move=/^(east|west|north|south)\(\)$/.exec(s);
  if(!move)throw Error('Line '+(i+1)+' needs a move like east() or a loop with a count from 1 to 9.');
  if(indent&&(!group||!line.startsWith('    ')||indent!==4))throw Error('Line '+(i+1)+' needs exactly four spaces inside a loop or none outside.');
  (group?group.body:result).push([move[1],i+1]);
 });
 flush();if(!result.length||result.length>40)throw Error('Use 1 to 40 moves after expanding loops.');
 return result;
}
function summary(){
 const review=levels.filter((_,i)=>history[i]==='retry').map(l=>l[0]);
 $('revision').textContent=levels.filter((_,i)=>history[i]==='done').length+' / 5 rescued. '+(review.length?'Revisit '+review.join(', '):'Try a shorter program using loops.');
 $('share').hidden=history[level]!=='done';
}
function reset(){
 clearTimeout(timer);pos=0;items=new Set(levels[level][2]);path=[0];$('trace').replaceChildren();
 $('status').textContent='At A1 · Deliver to '+name(levels[level][1]);$('badge').textContent='';draw();
}
function load(){
 const [title,end,boxes,walls,starter,hint]=levels[level];
 $('code').value=starter;$('hint').textContent=hint;
 $('map').textContent='A1 to E5. East goes down-right, south down-left, west up-left and north up-right. Parcels at '+boxes.map(name).join(', ')+'. Towers at '+walls.map(name).join(', ')+'. Land at '+name(end)+'.';
 reset();summary();
}
function finish(message,ok=false){
 $('status').textContent=message;
 history[level]=ok?'done':'retry';summary();
 try{localStorage.setItem('skyline-v1',JSON.stringify(history))}catch{$('revision').textContent+=' Session only. Storage unavailable.'}
}
$('run').onclick=()=>{
 reset();let queue;
 try{queue=compile($('code').value)}catch(e){finish(e.message);return}
 function step(){
  if(!queue.length){
   if(items.size)return finish('Still missing '+[...items].map(name).join(', ')+'. Fly over each gold parcel.');
   if(pos!==levels[level][1])return finish('At '+name(pos)+'. Complete the route to '+name(levels[level][1])+'.');
   return finish('Delivered! '+(path.length-1)+' moves. Choose another mission above.',true);
  }
  const [move,line]=queue.shift(),[dx,dy]=moves[move],x=pos%5+dx,y=Math.floor(pos/5)+dy,next=x+5*y;
  const prefix='Line '+line+' · '+name(pos)+' '+move;
  if(x<0||x>4||y<0||y>4)return finish(prefix+' leaves the grid. Shorten the loop or change direction.');
  if(levels[level][3].includes(next))return finish(prefix+' hits a tower at '+name(next)+'. Route around it.');
  pos=next;path.push(pos);
  const li=document.createElement('li');li.textContent=prefix+' → '+name(pos)+(items.delete(pos)?' · collected':'');
  $('trace').append(li);$('trace').scrollTop=$('trace').scrollHeight;draw();
  $('status').textContent=li.textContent;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)step();else timer=setTimeout(step,360);
 }
 step();
};
for(const move of Object.keys(moves)){
 const button=document.createElement('button');button.textContent=move+'()';
 button.onclick=()=>{reset();const editor=$('code');editor.value=editor.value.trimEnd()+'\n'+move+'()\n';editor.focus()};$('keys').append(button);
}
levels.forEach(([label],i)=>$('sector').add(new Option((i+1)+' · '+label,i)));
$('sector').onchange=()=>{level=Number($('sector').value);load()};
$('code').oninput=reset;$('reset').onclick=load;
$('share').onclick=async()=>{
 const text='I completed '+levels[level][0]+' in PyPath Skyline Rescue. Can you fly it?';
 $('badge').textContent=text;
 if(navigator.share)try{await navigator.share({text})}catch{}
};
load();
})();
