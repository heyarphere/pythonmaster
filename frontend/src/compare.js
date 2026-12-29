// Preview only. Keep the choice in the URL, never in account preferences.
(()=>{
 const root=document.documentElement;
 const names=['Orchid','Glacier','Ember','Matcha','Graphite'];
 const box=document.createElement('details');
 box.id='palette-review';
 const label=document.createElement('summary');
 const group=document.createElement('div');
 const pages=document.createElement('nav');
 pages.setAttribute('aria-label','Compare pages');
 box.append(label,group,pages);
 document.body.append(box);
 const tabs=names.map((name,i)=>{
  const button=document.createElement('button');
  button.type='button';
  button.textContent=(i+1)+' '+name;
  button.onclick=()=>{
   const url=new URL(location.href);
   url.searchParams.set('sample',i+1);
   history.replaceState(history.state,'',url);
   apply(i+1);
   box.open=false;
   label.focus({preventScroll:true});
  };
  group.append(button);
  return button;
 });
 function apply(n){
  root.dataset.look=n;
  root.classList.add('review-colours');
  label.textContent='Colours · '+n+' '+names[n-1];
  tabs.forEach((button,i)=>button.setAttribute('aria-pressed',String(i+1===n)));
  pages.replaceChildren();
  for(const [title,path,hash] of [['Home','/',''],['Dashboard','/','#dashboard'],['Python hub','/technologies/python/',''],['Games','/games/code/',''],['Play','/games/code/','#python']]){
   const a=document.createElement('a');
   a.href=path+'?sample='+n+hash;
   a.textContent=title;
   pages.append(a);
  }
 }
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){box.open=false;label.focus()}});
 apply(Number(new URLSearchParams(location.search).get('sample')?.match(/^[1-5]$/)?.[0]||1));
})();