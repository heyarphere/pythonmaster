// A small perspective renderer for the dashboard. The original mountain is
// retained as the fallback on browsers without canvas or visibility observers.
export function mountCube(card, intro) {
  if (!card || !window.IntersectionObserver || !window.ResizeObserver) return;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.setAttribute('aria-hidden','true');
  canvas.className = 'code-cube';
  card.append(canvas);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width:760px), (pointer:coarse)');
  let visible = false, frame = 0, last = 0, elapsed = 0;
  let pitch =  .46, yaw = -.67, targetX =  .46, targetY = -.67;
  let pointer = null, startX, startY, grabbedX, grabbedY;
  const {sin,cos,PI} = Math;
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  const blocks = [];
  for (let x=-1;x<=1;x++) for (let y=-1;y<=1;y++) for (let z=-1;z<=1;z++) {
    blocks.push([x,y,z]);
  }
  // Chamfered panels and a directional reflection on each visible face.
  const bevel = [[-.8,-1],[.8,-1],[1,-.8],[1,.8],[.8,1],[-.8,1],[-1,.8],[-1,-.8]];
  const inks = [
    ['#86fdf1','#19aebd','#095475','#062342'],
    ['#ecffff','#99f5ff','#43bce7','#15619e'],
    ['#b3caff','#6680ff','#3836be','#181450']
  ];
  function path(points,closed=true) {
    ctx.beginPath();
    points.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    if (closed) ctx.closePath();
  }
  function dot(x,y,r,color) {
    ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fillStyle=color;ctx.fill();
  }
  function draw() {
    const w=canvas.width,h=canvas.height,unit=Math.min(w/6.4,h/5.6);
    const light=document.documentElement.dataset.theme==='light';
    const time=elapsed/1000;
    const opening=intro && !reduced.matches;
    const duration=mobile.matches ? .95 : 1.55;
    const t=opening ? Math.min(1,time/duration) : 1;
    const assemble=1-(1-clamp((t-.3)/.7,0,1))**3;
    const idle=reduced.matches || pointer!==null ? 0 : Math.sin(Math.min(time,4.5)*2*PI/4.5);
    const a=yaw+(1-assemble)*1.35+idle*.09,b=pitch+idle*.025;
    const ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
    function rotate([x,y,z]) {
      const depth=z*ca-x*sa;
      return [x*ca+z*sa,y*cb-depth*sb,y*sb+depth*cb];
    }
    function project(p) {
      const [x,y,z]=rotate(p),s=10/(10-z);
      return [x*s,-y*s,z];
    }
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.setTransform(unit,0,0,unit,w/2,h*.49+idle*unit*.075);
    const haze=ctx.createRadialGradient(0,0,.2,0,0,2.75);
    haze.addColorStop(0,light?'#5479ff55':'#278eff8a');
    haze.addColorStop(1,'#3471ff00');
    ctx.fillStyle=haze;ctx.fillRect(-3,-3,6,6);
    const accent=light?'#146b9e':'#7ef9ff';
    // Particles trace PyPath's mountain mark before settling into two orbits.
    const mark=[[-1.6,.8],[-.6,-1.2],[.2,.2],[.8,-.8],[1.6,.8]];
    const orbit=front=>{
      for(let i=0;i<112;i++){
        const angle=i*2.4+Math.min(time,4.5)*.24;
        if((sin(angle)>0)!==front) continue;
        const u=i/28,j=Math.floor(u),f=u-j;
        const r=i%2 ? 2.82 : 2.56;
        const spread=Math.max(0,1-t*5)**2;
        const mix=(axis,end)=>(mark[j][axis]*(1-f)+mark[j+1][axis]*f+
          spread*2*sin(i*37+axis*11))*(1-assemble)+end*assemble;
        const x=r*cos(angle);
        ctx.globalAlpha=1-assemble*(i%9 ? .74 : .15);
        dot(mix(0,x),mix(1,r*.29*sin(angle)-x*.32),.043-assemble*(i%9 ? .028 : 0),accent);
      }
      ctx.globalAlpha=1;
    };
    orbit(false);
    ctx.save();
    ctx.globalAlpha=clamp((t-.31)*5,0,1);
    ctx.scale(.55+.45*assemble,.55+.45*assemble);
    const spacing=1+(1-assemble)*.85;
    const normals=[rotate([1,0,0])[2],rotate([0,1,0])[2],rotate([0,0,1])[2]];
    const sorted=blocks.map(p=>({p,depth:rotate(p)[2]})).sort((p,q)=>p.depth-q.depth);
    for(const block of sorted){
      const center=block.p.map(v=>v*spacing);
      for(let axis=0;axis<3;axis++){
        const facing=normals[axis]*10-center[axis];
        if(Math.abs(facing)<.466) continue;
        const sign=Math.sign(facing);
        const point=(u,v)=>{
          const p=center.slice();
          p[axis]+=.466*sign;p[(axis+1)%3]+=.466*u;p[(axis+2)%3]+=.466*v;
          return project(p);
        };
        const coords=bevel.map(([u,v])=>point(u,v));
        const [cx,cy]=point(0,0);
        const palette=inks[axis];
        const grad=ctx.createLinearGradient(cx-.24,cy-.54,cx+.19,cy+.51);
        palette.forEach((color,i)=>grad.addColorStop([0,.21,.72,1][i],color));
        path(coords);ctx.fillStyle=grad;ctx.fill();
        ctx.lineWidth=.021;ctx.strokeStyle='#cdffffbf';ctx.stroke();
        path(bevel.map(([u,v])=>point(u*.88,v*.88)));
        ctx.strokeStyle='#ffffff47';ctx.lineWidth=.012;ctx.stroke();
        if(axis===2 && !center[0] && !center[1] && center[2]*sign>0){
          ctx.lineWidth=.084;ctx.strokeStyle='#fff';ctx.lineCap='round';
          for(const line of [[[-.32,.32],[-.62,0],[-.32,-.32]],[[.32,.32],[.62,0],[.32,-.32]],[[-.12,-.46],[.12,.46]]]){
            path(line.map(([u,v])=>point(u*sign,v)),false);ctx.stroke();
          }
        }
      }
    }
    ctx.restore();
    orbit(true);
  }
  const lesson=document.getElementById('lesson-dialog');
  if(lesson)new MutationObserver(wake).observe(lesson,{attributes:true,attributeFilter:['open']});
  function wake(){
    if(visible && !document.hidden && !frame)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!visible || document.hidden || lesson?.open)return;
    if(mobile.matches && last && now-last<30 && !reduced.matches){wake();return}
    const dt=last?Math.min(now-last,60):16;
    last=now;
    if(reduced.matches){intro=false;elapsed=4500;}
    else elapsed+=dt;
    const ease=reduced.matches ? 1 : 1-Math.exp(-dt/80);
    pitch+=(targetX-pitch)*ease;
    yaw+=(targetY-yaw)*ease;
    draw();
    if(elapsed<4500 || Math.abs(targetX-pitch)+Math.abs(targetY-yaw)>.001)wake();
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;last=0;wake();
  }).observe(canvas);
  new ResizeObserver(()=>{
    const scale=Math.min(devicePixelRatio,mobile.matches?1.5:2);
    canvas.width=Math.round(canvas.clientWidth*scale);
    canvas.height=Math.round(canvas.clientHeight*scale);
    wake();
  }).observe(canvas);
  new MutationObserver(wake).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange',wake);
  reduced.addEventListener('change',wake);
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    pointer=e.pointerId;startX=e.clientX;startY=e.clientY;grabbedX=pitch;grabbedY=yaw;
    canvas.setPointerCapture(pointer);
  };
  canvas.onpointermove=e=>{
    if(e.pointerId===pointer){
      targetY=grabbedY+(e.clientX-startX)*.016;
      targetX=clamp(grabbedX+(e.clientY-startY)*.01,-1.15,1.15);
    }else if(e.pointerType==='mouse' && !reduced.matches && pointer===null){
      targetY=-.67+(e.offsetX/canvas.clientWidth-.5)*.76;
      targetX= .46+(e.offsetY/canvas.clientHeight-.5)*.45;
    }else return;
    wake();
  };
  canvas.onlostpointercapture=()=>{pointer=null;wake()};
  canvas.onpointerleave=e=>{
    if(e.pointerType==='mouse' && pointer===null && !reduced.matches){targetX= .46;targetY=-.67;wake()}
  };
}
