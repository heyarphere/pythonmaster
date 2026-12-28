// Visual models read only the lab's validated state. They never grade a submission.
const navy=[.09,.13,.3],blue=[.22,.34,.71],violet=[.59,.39,.98];
const mint=[.35,1,.83],rose=[1,.24,.47],amber=[1,.74,.22],snow=[.85,.96,1];
function base(box){
 box(0,-1.36,0,6.1,.4,4.8,navy);
 box(0,-1.12,0,6,.09,4.72,violet);
 box(0,-1.04,0,5.94,.09,4.66,navy);
 for(let n=-2;n<=2;n++){
  box(n,-.98,0,.025,.02,4.6,blue);
  box(0,-.98,n,5.9,.02,.025,blue);
 }
}
function fortress(box,state,t){
 const [roof,gate,core]=state.parts;
 for(const x of [-1.95,1.95]){
  box(x,.16,0,1.28,2.3,1.25,blue);
  for(let i=0;i<3;i++)box(x,.25+i*.65,.65,.28,.34,.06,core?mint:navy);
  for(const side of [-1,1])box(x+side*.45,1.48,0,.33,.42,1.26,violet);
  if(roof){
   for(let i=0;i<5;i++)box(x,1.7+i*.21+(1-t)*.8,0,1.38-.25*i,.22,1.38-.25*i,rose);
   box(x,2.87,0,.06,.65,.06,snow);box(x+.28,3.06,0,.53,.24,.04,amber);
  }
 }
 box(0,1,0,2.8,.64,1.12,blue);
 for(const side of [-1,1]){
  box(side*1.11,-.15,0,.59,1.7,1.12,violet);
  box(side*.43,-.17,0,.82,1.64,.18,gate?amber:navy);
 }
 if(core)box(0,1,.6,.46,.46,.12,mint);
 if(t<1&&state.parts.some(Boolean))box(0,-.9+t*3.8,0,5.56,.045,1.6,mint);
}
function lanes(box,state,t){
 const {guns,targets,win}=state;
 for(let i=0;i<3;i++){
  const [x,z]=guns[i], [a,b]=targets[i];
  const gx=(i-1)*1.07*(1-t)+x*t;
  box(a,-.9,b,.99,.045,.95,rose);
  box(a,-.85,b,.89,.04,.86,navy);
  if(!win||t<.83){
   box(a,.98,b,.51,.44,.51,rose);
   for(const side of [-1,1]){
    box(a+side*.33,1.16,b,.12,.27,.16,rose);
    box(a+side*.13,1,b+.26,.11,.1,.05,snow);
   }
  }
  box(gx,-.68,z,.73,.4,.72,blue);
  box(gx,-.39,z,.52,.18,.49,mint);
  box(gx,-.13,z,.19,.44,.19,snow);
  if(win&&t>.65)box(x,.47,z,.07,1.13,.07,mint);
 }
}
function safe(box,{win},t){
 box(0,.45,-.3,4.2,3.05,1.36,blue);
 for(const side of [-1,1]){
  box(side*1.58,.45,.46,.88,2.93,.33,navy);
  for(let j=0;j<4;j++)box(side*1.6,-.52+j*.65,.66,.41,.11,.1,win?mint:rose);
 }
 for(let ring=0;ring<3;ring++){
  const radius=1.45-ring*.33;
  for(let i=0;i<32;i++){
   const theta=i*Math.PI/16+(ring%2?-1:1)*t*1.32;
   const x=radius*Math.cos(theta),y=.57+radius*Math.sin(theta);
   box(x+(win?Math.sign(x)*t*.75:0),y,.52+.17*ring,.23,.22,.21,i%4===0?amber:win?mint:violet);
  }
 }
}
function evidence(box,{parts},t){
 for(let i=0;i<3;i++){
  const x=(i-1)*1.87,z=i===1?-.69:.24,y=parts[i]?t*.54:0;
  const color=parts[i]?mint:violet;
  box(x,y+.26,z,1.44,2.17,.16,color);
  box(x,y+.26,z+.1,1.34,2.07,.06,navy);
  box(x,y+.8,z+.18,.42,.42,.11,color);
  box(x,y+.42,z+.18,.72,.21,.11,color);
  for(let j=0;j<3;j++)box(x,y+.05-j*.24,z+.15,.96-j*.14,.08,.06,snow);
  box(x,-.94,.94,.1,.1,1.52,color);
  if(parts[i])box(x/2,-.9,1.65,Math.abs(x)+.1,.07,.07,mint);
 }
 box(0,-.75,1.65,.38,.25,.38,amber);
}
function kitchen(box,{win},t){
 box(0,-.52,0,5.7,.7,2.04,blue);
 for(let i=0;i<14;i++)box(-2.6+i*.4,-.09,0,.32,.15,2,navy);
 const x=win?-1.55+3.15*t:-1.55;
 const y=win?t*t*.78:0;
 box(x,y+.04,0,1.46,.17,1.43,snow);
 box(x,y+.19,0,1.23,.16,1.23,amber);
 for(const s of [-1,1])for(const u of [-1,1]){
  box(x+s*.27,y+.29,u*.27,.24,.06,.24,rose);
  box(x+s*.66,y+1.32,u*.53,.63,.07,.22,mint);
  box(x+s*.51,y+.76,u*.52,.045,.96,.045,snow);
 }
 box(x,y+1.27,0,1.05,.31,.94,violet);
 box(x,y+1.27,.49,.54,.13,.08,win?mint:amber);
}
const worlds={html:fortress,css:lanes,javascript:safe,sql:evidence,backend:kitchen};
export function model(box,state,t){
 base(box);worlds[state.id](box,state,t);
}
export function snapshot(stage,id){
 const list=selector=>[...stage.querySelectorAll(selector)];
 const state={id,win:stage.classList.contains('win'),parts:list('.brick,.clues b').map(el=>el.classList.contains('on'))};
 if(id==='css'){
  const points=selector=>list(selector).map(el=>{
   const p=el.parentElement;
   return [5.55*((el.offsetLeft+el.offsetWidth/2)/Math.max(1,p.clientWidth)-.5),
           4.1*((el.offsetTop+el.offsetHeight/2)/Math.max(1,p.clientHeight)-.5)];
  });
  state.guns=points('#guns i');state.targets=points('#targets i');
 }
 return state;
}
