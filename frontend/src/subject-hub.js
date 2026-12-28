(()=>{
  const hub=document.querySelector('.learning-hub');
  if(!hub)return;
  const get=id=>document.getElementById(id);
  const nav=hub.querySelector('.tech-options');
  const links=[...nav.querySelectorAll('a')];
  const panels=links.map(a=>get(a.hash.slice(1)));
  nav.setAttribute('role','tablist');
  function select(){
    const hash=location.hash.slice(1);
    const target=get(hash==='videos'?'youtube':hash);
    const selected=panels.find(p=>p.contains(target))||panels[0];
    links.forEach((a,i)=>{
      const active=panels[i]===selected;
      a.setAttribute('aria-selected',String(active));
      a.tabIndex=active?0:-1;
      panels[i].hidden=!active;
    });
    if(target && selected.contains(target) && target!==selected){
      for(let node=target;node!==selected;node=node.parentElement){
        if(node.tagName==='DETAILS')node.open=true;
      }
      target.scrollIntoView({block:'start'});
    }
  }
  links.forEach((a,i)=>{
    a.setAttribute('role','tab');
    a.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');
    panels[i].setAttribute('aria-labelledby',a.id);
    panels[i].tabIndex=0;
    a.addEventListener('click',event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      try{history.pushState(null,'',a.hash)}catch{return}
      event.preventDefault();select();
    });
    a.onkeydown=e=>{
      const move={Home:0,End:links.length-1,ArrowLeft:i-1,ArrowRight:i+1}[e.key];
      if(typeof move!=='number')return;
      e.preventDefault();
      const next=links[(move+links.length)%links.length];next.focus();next.click();
    };
  });
  window.addEventListener('hashchange',select);
  window.addEventListener('popstate',select);
  select();
  const input=get('demo-value');
  if(!input)return;
  function run(){
    const raw=input.value.trim(),n=Number(raw),out=get('demo-result');
    if(hub.dataset.track==='backend'){
      out.textContent=!/^\d+$/.test(raw)||!Number.isSafeInteger(n)||n<1?
        '400 · Use a positive numeric ID. The lookup was skipped.':
        n===7?'200 · Book found. Title: Orbit.':'404 · Valid ID, but this book is missing.';
      return;
    }
    const css=hub.dataset.track==='css',grid=get('demo-grid');
    grid.replaceChildren();
    if(!/^\d+$/.test(raw)||n<(css?1:0)||n>(css?4:100)){
      out.textContent=css?'Enter 1 to 4 whole columns.':'Enter a whole percentage from 0 to 100.';
      return;
    }
    if(css){
      grid.className='seats cols-'+n;
      for(let i=1;i<=6;i++){
        const seat=document.createElement('b');seat.textContent=String(i);grid.append(seat);
      }
      hub.querySelector('.experiment pre').textContent='grid-template-columns: repeat('+n+', 1fr);';
      out.textContent='6 seats · '+n+' columns · '+Math.ceil(6/n)+' rows';
    }else{
      const fares=[40,60].map(f=>f*(100-n)/100);
      out.textContent=fares.map(f=>f.toFixed(2)).join(' + ')+' = '+fares.reduce((a,b)=>a+b,0).toFixed(2);
    }
  }
  get('demo-run').onclick=run;
  input.onkeydown=e=>{if(e.key==='Enter')run()};
  run();
})();