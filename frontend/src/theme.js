// Temporary visual review, no saved preference.
document.documentElement.dataset.look = new URLSearchParams(location.search).get('sample')?.match(/^[1-5]$/)?.[0] || '1';
// Apply before paint. A visitor can change the preference in any PyPath header.
(() => {
  // This file runs synchronously in the head, before the workspace can paint.
  if(document.documentElement.dataset.course==='5'){
    const query=new URLSearchParams(location.search);
    if((!location.hash||location.hash==='#main')&&
      !['track','editor','lesson','type','code','error','error_code'].some(k=>query.has(k))&&
      !location.pathname.includes('/lessons/')){
      document.documentElement.dataset.initialHome='';
    }
  }
  const key = 'pypath.theme';
  function apply(value) {
    const light = value === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    document.querySelectorAll('[data-theme-switch]').forEach(button => {
      button.textContent = light ? '☾' : '☀';
      button.title = button.ariaLabel = light ? 'Switch to dark mode' : 'Switch to light mode';
    });
  }
  const siteRoot=new URL('./',document.currentScript.src);
  // Secondary pages keep their form state when launching course search.
  document.addEventListener('keydown',event=>{
    if(document.getElementById('lookup')||!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='k')return;
    event.preventDefault();
    const url=new URL('?search=1',siteRoot);
    window.open(url,'_blank','noopener');
  });
  let preference;
  try { preference = localStorage.getItem(key); } catch {}
  apply(preference);
  document.addEventListener('DOMContentLoaded', () => apply(document.documentElement.dataset.theme));
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-theme-switch]')) return;
    const value = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(value);
    try { localStorage.setItem(key,value); } catch {}
  });
  window.addEventListener('storage', event => { if (event.key === key) apply(event.newValue); });
})();

// Shared by the static catalog, planner and the dynamically mounted lesson shell.
(() => {
  const root=new URL('.',document.currentScript.src);
  function storedUser(){try{return JSON.parse(localStorage.getItem('pypath.supabase.auth'))?.user?.id}catch{return null}}
  let owner=storedUser()||'guest', en={}, hi={}, enabled=false;
  const key=()=> 'pypath.language.'+owner;
  const original=new WeakMap();
  const skip='script,style,textarea,pre,code,svg,[contenteditable],.CodeMirror,#lesson-body,#lesson-title,#options,#question,.taskName,.noteTile h3,.noteTile p,.entry,#recipient,#holder,#memo,#saved,#language,#ui-language,[data-verbatim],option:not([value])';
  function translate(node,attr){
    const value=attr?node.getAttribute(attr):node.data;
    if(!value?.trim())return;
    const state=original.get(node)||{};
    const source=state[attr]?.last===value?state[attr].source:value;
    const term=source.trim();
    let key=term, numbers=[];
    if(!Object.hasOwn(en,key)){
      if(!/\d/.test(term))return;
      key=term.replace(/\s+/g,' ').replace(/\d+/g,n=>'{'+(numbers.push(n)-1)+'}');
      if(!Object.hasOwn(en,key))return;
    }
    const label=(hi[key]??en[key]).replace(/\{(\d+)\}/g,(_,i)=>numbers[i]??_);
    const last=enabled?source.replace(term,label):source;
    state[attr]={source,last};
    original.set(node,state);
    if(last!==value){
      if(attr)node.setAttribute(attr,last);
      else node.data=last;
    }
  }
  const attributes=['aria-label','title','placeholder','alt'];
  function scan(node){
    if(node.nodeType===3){
      if(node.parentElement&&!node.parentElement.closest(skip))translate(node,'');
    }else if(node.nodeType===1&&!node.closest(skip)){
      for(const name of attributes)if(node.hasAttribute(name))translate(node,name);
      node.childNodes.forEach(scan);
    }
  }
  function paint(){
    if(!document.body)return;
    document.documentElement.lang=enabled?'hi-Latn':'en';
    const button=document.querySelector('#ui-language');
    if(button){
      button.textContent=enabled?'English':'Hinglish';
      button.onclick=()=>set(!enabled);
    }
    scan(document.body);
  }
  function set(on){
    enabled=on;
    try{localStorage.setItem(key(),on?'hi':'en')}catch{}
    paint();
    window.dispatchEvent(new CustomEvent('languagechange-pypath',{detail:on}));
  }
  function account(id){
    owner=id||'guest';
    try{enabled=(localStorage.getItem(key())??(owner==='guest'&&localStorage.getItem('pypath.hi')==='1'?'hi':'en'))==='hi';}catch{enabled=false}
    paint();
  }
  window.pyLanguage={refresh:paint,account,set,get active(){return enabled}};
  account(owner);
  const load=lang=>fetch(new URL('i18n/'+lang+'.json',root)).then(r=>r.json()).catch(()=>({}));
  Promise.all([load('en'),load('hinglish')]).then(values=>{[en,hi]=values;paint()});
  document.addEventListener('DOMContentLoaded',()=>{
    if(!document.querySelector('#ui-language')&&!document.querySelector('script[src*="reader.js"]')){
      const button=document.createElement('button');
      button.id='ui-language';button.type='button';button.className='secondary';
      const parent=document.querySelector('.workspace-top,.navrow,main,.brand')||document.body;
      parent.prepend(button);
    }
    paint();
    new MutationObserver(records=>{
      for(const r of records){
        if(r.type==='attributes'){if(!r.target.closest(skip))translate(r.target,r.attributeName);}
        else if(r.type==='characterData')scan(r.target);
        else r.addedNodes.forEach(scan);
      }
    }).observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attributes});
  });
  addEventListener('storage',event=>{
    if(event.key===key()||event.key==='pypath.supabase.auth')account(storedUser());
  });
})();
