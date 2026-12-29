// Use the published roadmap as the only source for nodes and destinations.
(()=>{
 const road=document.getElementById('roadmap');
 if(!road)return;
 const hasStages=road.querySelector('.py-stage,.stop');
 const phases=[...road.querySelectorAll('details')].map(group=>{
   const title=group.querySelector(':scope > summary');
   if(!title)return null;
   let name,items;
   if(group.matches('.stop')){
     name=title.querySelector('span').firstChild.textContent;
     items=group.querySelectorAll('[data-open]');
   }else if(group.matches('.py-stage')){
     name=title.querySelector('strong').textContent;
     items=group.querySelectorAll('.py-step > a:first-child,.py-step > .py-note > summary');
   }else{
     if(hasStages)return null;
     name=title.textContent;
     items=group.querySelectorAll(':scope > ol > li > a[href*="lessons/"]');
   }
   return items.length?{name,items,group}:null;
 }).filter(Boolean);
 if(!phases.length)return;
 function node(tag,label,cls){
   const el=document.createElement(tag);el.textContent=label;
   if(cls)el.className=cls;
   return el;
 }
 const map=node('details','','topic-map');
 const path=node('div','','map-path');
 const roots=node('div','','map-roots'),leaves=node('div','','topic-leaves');
 leaves.setAttribute('aria-live','polite');
 map.append(node('summary','Explore the topic map · '+phases.length+' phases'),path);
 map.open=true;
 const explore=window.PyPathExplorer?.(map,phases.flatMap(p=>[...p.items]));
 path.append(roots,leaves);
 function visit({group},item){
   if(group.hidden||item.closest('[hidden]')){
     const search=group.closest('.py-path')?.querySelector('input[type=search]');
     if(search){search.value='';search.dispatchEvent(new Event('input'))}
     road.querySelector('.levels button')?.click();
     group.closest('.py-path')?.querySelector('[data-band-filter="All phases"]')?.click();
   }
   group.open=true;
   if(item.matches('a')){item.click();return}
   item.parentElement.open=true;
   item.focus({preventScroll:true});
   item.scrollIntoView({block:'center'});
 }
 phases.forEach((phase,i)=>{
   const root=node('button',(i+1)+' · '+phase.name);
   root.type='button';root.setAttribute('aria-pressed','false');
   roots.append(root);
   root.onclick=()=>{
     explore?.(phase.items[0]);
     for(const b of roots.children)b.setAttribute('aria-pressed',String(b===root));
     leaves.replaceChildren(node('strong',phase.name));
     for(const item of phase.items){
       const leaf=node('button',item.textContent.trim().replace(/ →$/,'')+' ↗');
       leaf.type='button';leaf.onclick=()=>visit(phase,item);leaves.append(leaf);
     }
     leaves.style.alignSelf=i<phases.length/2?'start':'end';
   };
 });
 roots.firstChild.click();
 const slug=location.pathname.split('/technologies/')[1]?.split('/')[0];
 if(slug){
  const link=node('a','Open visual classroom →','secondary');
  link.href='../../classroom/#'+slug+'/1';
  road.prepend(link,map);
 }else road.prepend(map);
})();
