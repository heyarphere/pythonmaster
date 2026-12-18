// Upgrade the static lesson to the same interactive shell as the roadmap.
const response=await fetch(new URL('./index.html?v=assessed1',import.meta.url),{cache:'no-cache'}).catch(()=>null);
if(response?.ok){
  const page=new DOMParser().parseFromString(await response.text(),'text/html');
  const fallback=document.body;
  if(page.documentElement.dataset.course==='5' && page.getElementById('local-plan') && page.getElementById('lesson-dialog')){
    const base=document.createElement("base");base.href=new URL("./",import.meta.url).href;document.head.prepend(base);
    fallback.replaceWith(document.adoptNode(page.body));
    try{
      document.querySelectorAll('[data-theme-switch]').forEach(b=>{
        b.textContent=document.documentElement.dataset.theme==='light'?'☾':'☀';
      });
      await import('./app.js?v=assessed1');
      if(!document.querySelector('#lesson-dialog[open]'))throw Error('Static reader retained');
    }catch(error){base.remove();document.body.replaceWith(fallback);console.warn(error);}
  }
}
