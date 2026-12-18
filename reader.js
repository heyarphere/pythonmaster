// Upgrade the static lesson to the same interactive shell as the roadmap.
const response=await fetch('./index.html');
if(response.ok){
  const page=new DOMParser().parseFromString(await response.text(),'text/html');
  const fallback=document.body;
  if(page.getElementById('lesson-dialog')){
    fallback.replaceWith(document.adoptNode(page.body));
    try{
      document.querySelectorAll('[data-theme-switch]').forEach(b=>{
        b.textContent=document.documentElement.dataset.theme==='light'?'☾':'☀';
      });
      await import('./app.js?v=review2');
    }catch(error){document.body.replaceWith(fallback);console.warn(error);}
  }
}
