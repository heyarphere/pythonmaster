// Device-level active practice timer. Exclude idle intervals and background tabs.
let subject='',last=Date.now(),action=last;
export function readLocal(key,fallback){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function tick(){
 const now=Date.now(),elapsed=now-last;last=now;
 if(!subject||document.hidden||!document.hasFocus()||now-action>60000||elapsed>10000||elapsed<=0)return;
 const key='pypath.active.'+subject;
 try{localStorage.setItem(key,readLocal(key,0)+elapsed)}catch{}
}
export function trackSubject(name){tick();subject=name;last=action=Date.now()}
for(const event of ['pointerdown','keydown','scroll','focus'])window.addEventListener(event,()=>{action=Date.now()},{passive:true});
setInterval(tick,5000);
window.addEventListener('pagehide',tick);
