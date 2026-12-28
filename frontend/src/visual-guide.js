// Text-only examples, with external navigation only on explicit clicks.
(()=>{
 const mounted=new WeakMap();
 const make=(tag,text,cls)=>{
   const el=document.createElement(tag);
   el.textContent=text;
   if(cls)el.className=cls;
   return el;
 };
 let source,rows=[];
 function topics(){
   const data=document.getElementById('visual-data');
   if(data && data!==source){
     rows=JSON.parse(data.content.textContent);
     source=data;
   }
   return rows;
 }
 function draw(host,row){
   let steps=make('ol','','trace-steps');
   row.steps.forEach((text,i)=>{
     const card=make('li','');
     card.append(make('b',['01 · Start','02 · Action','03 · Result'][i]),make('span',text));
     steps.append(card);
   });
   const replay=make('button','↻ Replay steps');
   replay.type='button';
   replay.onclick=()=>steps.replaceWith(steps=steps.cloneNode(true));
   const link=make('a',(row.time?'Related chapter · '+row.time:'Related course')+' · YouTube ↗','tech-link');
   link.target='_blank';
   link.rel='noopener noreferrer';
   link.href=row.url;
   if(row.time)link.href+='&t='+row.time.split(':').reduce((s,n)=>60*s+Number(n),0)+'s';
   const actions=make('div','','trace-actions');
   actions.append(replay,link);
   host.replaceChildren(steps,actions);
 }
 window.PyPathGuide=(anchor,title,where)=>{
   if(!anchor)return;
   mounted.get(anchor)?.remove();
   const row=topics().find(x=>x.title===title);
   if(!row)return;
   const box=make('div','','trace-box');
   anchor[where](box);
   mounted.set(anchor,box);
   draw(box,row);
   return box;
 };
 window.PyPathExplorer=(map,items)=>{
   const rows=topics();
   if(!rows.length)return;
   const box=make('div','','trace-box');
   const label=make('label','Mind map · Choose a worked example');
   const select=make('select','');
   for(const row of rows)select.add(new Option(row.title,row.title));
   const host=make('div','');
   host.setAttribute('aria-live','polite');
   label.append(select);
   box.append(label,host);
   map.querySelector('summary').after(box);
   select.onchange=()=>draw(host,rows[select.selectedIndex]);
   items.forEach((item,i)=>{
     if(item.matches('summary')&&rows[i]){
       const note=item.parentElement;
       const show=()=>{if(note.open&&!mounted.has(item))window.PyPathGuide(item,rows[i].title,'after')};
       note.addEventListener('toggle',show);
       show();
     }
   });
   return item=>{
     const i=items.indexOf(item);
     select.selectedIndex=rows[i]?i:0;
     select.onchange();
   };
 };
})();
