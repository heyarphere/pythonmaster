// A small scheduling probe. Never treat rAF timestamps as presented game frames.
export function summarize(times){
 const gaps=times.slice(1).map((time,i)=>time-times[i]).sort((a,b)=>a-b);
 const elapsed=times.at(-1)-times[0];
 if(!gaps.length||elapsed<=0)return null;
 return {rate:1000*gaps.length/elapsed,p95:gaps[Math.ceil(gaps.length*.95)-1],
   long:gaps.filter(g=>g>25).length};
}
export function setupTiming(){
 const get=id=>document.getElementById(id);
 const start=get('timing'),length=get('duration'),result=get('timing-result');
 const track=get('timing-track'),light=track.firstElementChild;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active=false,frame,watchdog;
 function finish(message){
   if(!active)return;
   active=false;
   cancelAnimationFrame(frame);
   clearTimeout(watchdog);
   light.style.removeProperty('transform');
   start.textContent='Start sample';
   length.disabled=get('measure').disabled=false;
   result.textContent=message;
 }
 function interrupt(){finish('Sample interrupted. Keep the track visible and start again.')}
 document.addEventListener('visibilitychange',interrupt);
 window.addEventListener('pagehide',interrupt);
 window.addEventListener('hashchange',interrupt);
 reduce.addEventListener('change',interrupt);
 get('device-check').addEventListener('toggle',e=>{if(!e.target.open)interrupt()});
 if('IntersectionObserver' in window){
   new IntersectionObserver(entries=>{
     if(entries.at(-1).intersectionRatio<.5)interrupt();
   },{threshold:.5}).observe(track);
 }
 start.onclick=()=>{
   if(active){finish('Sample stopped.');return}
   if(reduce.matches){result.textContent='Sample unavailable with reduced motion.';return}
   if(get('measure').disabled){result.textContent='Wait for the WebGL sample to finish.';return}
   const times=[],seconds=Number(length.value);
   track.scrollIntoView({block:'center',behavior:'instant'});
   active=true;
   start.textContent='Stop sample';
   length.disabled=get('measure').disabled=true;
   result.textContent='Sampling for '+seconds+' seconds. Keep this tab visible.';
   watchdog=setTimeout(interrupt,seconds*1000+4000);
   function tick(now){
     if(!active)return;
     times.push(now);
     const elapsed=now-times[0];
     light.style.transform='translateX('+(450-450*Math.cos(elapsed*Math.PI/1000))+'%)';
     if(elapsed<seconds*1000){frame=requestAnimationFrame(tick);return}
     const s=summarize(times);
     finish(seconds+' s · '+s.rate.toFixed(1)+' callbacks/s · 95th percentile gap '+s.p95.toFixed(1)+' ms · '+s.long+' gaps over 25 ms.');
   }
   frame=requestAnimationFrame(tick);
 };
}
