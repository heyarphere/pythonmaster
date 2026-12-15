import {pages} from './supabase-client.js';
const $ = id => document.getElementById(id);
export function external(label,url){
  const link=document.createElement('a');
  link.className='inline';
  link.textContent=label+' ↗';
  if(url?.startsWith('https://')) link.href=url;
  link.target='_blank';
  link.rel='noopener noreferrer';
  return link;
}

// Re-render only when the lesson or theme changes. Ignore stale async renders.
let current, revision=0;
export async function showDiagram(lesson){
  current=lesson;
  const request=++revision;
  const source=lesson.diagram_mermaid || 'flowchart LR\n A[Input] --> B[Process] --> C[Output]';
  const box=$('diagram');
  box.textContent='Drawing diagram…';
  try{
    const {default:mermaid}=await import('https://cdn.jsdelivr.net/npm/mermaid@11.12.2/dist/mermaid.esm.min.mjs');
    if(request!==revision)return;
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,
      theme:document.documentElement.dataset.theme==='light'?'default':'dark'});
    const {svg}=await mermaid.render('diagram'+request,source);
    if(request===revision)box.innerHTML=svg;
  }catch{if(request===revision)box.textContent=source;}
}
new MutationObserver(()=>{
  if(current && $('lesson-dialog')?.open)showDiagram(current);
}).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});

let generation=0;
export function clearResources(){
  generation++;
  $('resources-list').replaceChildren();
  $('resource-form')?.reset();
}
export async function loadResources(db,admin=false){
  const epoch=++generation;
  const list=$('resources-list'), form=$('resource-form');
  let rows=[], editing=null;
  async function refresh(){
    try{
      const data=await pages(()=>db.from('resources').select('*').order('id'));
      if(epoch!==generation)return;
      rows=data;
      draw();
    }catch{if(epoch===generation)list.textContent='Unable to load resources. Please reload.';}
  }
  function draw(){
    list.replaceChildren();
    for(const item of rows){
      if(!admin){
        const category=$('category').value;
        if(category!=='All' && item.category!==category)continue;
        const term=$('search-resource').value.trim().toLowerCase();
        if(!(item.title+' '+item.description).toLowerCase().includes(term))continue;
      }
      const card=document.createElement('article');
      card.className='glass resource';
      const tag=document.createElement('small'),body=document.createElement('p');
      tag.textContent=item.category;
      body.textContent=item.description;
      card.append(tag,external(item.title,item.url),body);
      if(admin){
        const edit=document.createElement('button'),remove=document.createElement('button');
        edit.className='secondary';remove.className='manage-btn danger';
        edit.textContent='Edit';remove.textContent='Delete';
        edit.onclick=()=>{
          editing=item.id;
          for(const key of ['title','category','description','url'])form.elements.namedItem(key).value=item[key]||'';
          form.elements.namedItem('title').focus();
        };
        remove.onclick=async()=>{
          if(epoch!==generation || !confirm('Delete '+item.title+'?'))return;
          const {error}=await db.from('resources').delete().eq('id',item.id);
          if(error){$('resource-status').textContent=error.message;return;}
          if(editing===item.id)form.reset();
          await refresh();
        };
        card.append(edit,remove);
      }
      list.append(card);
    }
    if(!list.children.length)list.textContent='No matching resources.';
  }
  if(admin){
    form.onreset=()=>{editing=null;};
    form.onsubmit=async event=>{
      event.preventDefault();
      if(epoch!==generation)return;
      const data=Object.fromEntries(new FormData(form));
      const table=db.from('resources'),submit=form.querySelector('.primary');
      submit.disabled=true;
      try{
        const result=editing?table.update(data).eq('id',editing):table.insert(data);
        const {error}=await result.select('id').single();
        if(error)throw error;
        if(epoch!==generation)return;
        form.reset();$('resource-status').textContent='Saved.';
        await refresh();
      }catch(error){$('resource-status').textContent=error.message;}
      finally{submit.disabled=false;}
    };
  }else{
    $('search-resource').oninput=draw;
    $('category').onchange=draw;
    window.addEventListener('focus',refresh);
  }
  await refresh();
}
