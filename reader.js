// Upgrade the static lesson to the same interactive shell as the roadmap.
const response=await fetch(new URL('./index.html',import.meta.url));
if(response.ok){
  const page=new DOMParser().parseFromString(await response.text(),'text/html');
  const fallback=document.body;
  if(page.getElementById('lesson-dialog')){
    const base=document.createElement("base");base.href=new URL("./",import.meta.url).href;document.head.prepend(base);
    fallback.replaceWith(document.adoptNode(page.body));
    try{
      document.querySelectorAll('[data-theme-switch]').forEach(b=>{
        b.textContent=document.documentElement.dataset.theme==='light'?'☾':'☀';
      });
      await import('./app.js?v=course3');
    }catch(error){base.remove();document.body.replaceWith(fallback);console.warn(error);}
  }
}
