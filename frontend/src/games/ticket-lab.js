// Student HTML is parsed in an inert template. Copy only permitted attributes
// onto fresh controls in a shadow tree. No student node enters the document.
(()=>{
  const el=id=>document.getElementById(id);
  const workshop=el('signal');
  
  workshop.addEventListener('toggle',()=>{
    if(!workshop.open || workshop.dataset.ready)return;
    workshop.dataset.ready='yes';
    const tasks=[
      ['Connect the seat label','Meera taps “Seat” but the cursor stays still. Make the label focus the existing input with id="coach".','coach','seat','B7','<label for="wrong">Seat</label>\n<input id="coach" name="seat" value="B7">\n<button type="button">Preview</button>'],
      ['Recover a missing reservation','Aman can see C4, but the booking desk receives an empty object. Send C4 under the key berth. Keep the input ID spot.','spot','berth','C4','<label for="spot">Seat</label>\n<input id="spot" value="C4">\n<button type="button">Preview</button>'],
      ['Make the last departure','Repair all three controls. Use ID place, send A9 under seat_code and make Preview a button that cannot submit.','place','seat_code','A9','<label>Seat</label>\n<input id="place" value="A9">\n<button>Preview</button>']
    ];
    const topics=['label association','submitted field name and value','button behaviour'];
    const missed=new Set();
    const root=el('pass-host').attachShadow({mode:'open'});
    if('adoptedStyleSheets' in root){
      const sheet=new CSSStyleSheet();
      sheet.replaceSync('label{font-weight:750;cursor:pointer}input,button{box-sizing:border-box;max-width:100%;font:inherit;margin:.4rem 0;padding:.55rem;border-radius:.45rem;border:1px solid #5f6477}input{width:100%;background:white;color:#172334}button{background:#172334;color:white}input:focus-visible,button:focus-visible{outline:3px solid #4124ad}');
      root.adoptedStyleSheets=[sheet];
    }
    const source=el('source'),status=el('verdict');
    let index=0,form,label,input,button,valid,timer,level=0,undo=null;
    function packet(){
      el('packet').textContent=JSON.stringify(Object.fromEntries(new FormData(form)),null,2);
    }
    function clear(){
      workshop.classList.remove('ready');
      el('forward').hidden=el('reward').hidden=true;
      for(const light of el('signal').querySelectorAll('.signals span'))light.className='';
      status.textContent='';
    }
    function render(){
      const tpl=document.createElement('template');
      tpl.innerHTML=source.value;
      const tree=tpl.content;
      form=document.createElement('form');
      form.autocomplete='off';
      form.onsubmit=e=>e.preventDefault();
      valid=true;
      const controls=['label','input','button'].map(tag=>{
        const all=tree.querySelectorAll(tag);
        if(all.length!==1){valid=false;return null}
        const original=all[0],node=document.createElement(tag);
        if(tag==='input'){
          if(original.type!=='text'||original.disabled||original.readOnly)valid=false;
          node.id=original.id;node.name=original.name;node.defaultValue=original.value;
          node.autocomplete='off';node.maxLength=20;
          node.oninput=()=>{clear();packet();status.textContent='Preview only. Run checks uses the value in your HTML.'};
        }else{
          node.textContent=original.textContent.trim();
          if(tag==='label')node.htmlFor=original.htmlFor;
          else{
            node.type=original.type;
            if(original.disabled)valid=false;
            node.onclick=e=>{e.preventDefault();status.textContent=node.type==='button'?'Preview only. Nothing was submitted.':'This button would submit or reset the form. The workshop stopped it.'};
          }
        }
        Element.prototype.append.call(form,node,document.createElement('br'));return node;
      });
      [label,input,button]=controls;
      root.replaceChildren(form);
      packet();
    }
    function inspect(){
      clearTimeout(timer);render();
      const [,,id,key,value]=tasks[index];
      return [
        !!(label && input && label.control===input && input.id===id && label.textContent),
        !!(input && input.name===key && new FormData(form).get(key)===value),
        !!(button && button.type==='button' && button.textContent)
      ];
    }
    function check(hint){
      clear();
      const flags=inspect();
      if(!valid){status.textContent='Include one label, one editable text input and one enabled button. Try Reset to restore the example.';return}
      const [,,id,key,value]=tasks[index];
      const tips=[
        ['The label uses for to find a matching ID.','Set for="'+id+'" on the label and id="'+id+'" on the input.'],
        ['An input ID does not create a submitted field. Look at the form data.','Add name="'+key+'" and value="'+value+'" to the input.'],
        ['Inside a form, a button without a type normally submits.','Use <button type="button">Preview</button>.']
      ];
      const bad=flags.indexOf(false);
      el('signal').querySelectorAll('.signals span').forEach((light,i)=>{
        light.className=flags[i]?'lit':'dim';
        if(!flags[i])missed.add(topics[i]);
      });
      if(bad>=0){
        status.textContent=flags.filter(Boolean).length+'/3 checks. '+tips[bad][hint?Math.min(level++,1):0];
        return;
      }
      workshop.classList.add('ready');
      status.textContent='3/3. The label focuses the field, the desk receives '+key+' = '+value+' and Preview leaves the booking untouched.';
      if(index===2){
        el('reward').hidden=false;
        el('review-list').textContent=missed.size?'Revisit before your project: '+[...missed].join(', ')+'.':'No missed checks in this session. Try a new route from memory.';
      }else el('forward').hidden=false;
    }
    function start(){
      clearTimeout(timer);clear();undo=null;level=0;
      el('revert').textContent='Reset';
      el('chapter').textContent='Station '+(index+1)+' / 3';
      el('objective').textContent=tasks[index][0];el('briefing').textContent=tasks[index][1];
      source.value=tasks[index][5];render();
    }
    source.oninput=()=>{clear();clearTimeout(timer);level=0;timer=setTimeout(render,160)};
    el('test-code').onclick=()=>check(false);
    el('clue').onclick=()=>check(true);
    el('revert').onclick=()=>{
      const previous=source.value;source.value=undo??tasks[index][5];undo=previous;
      el('revert').textContent='Swap drafts';clear();clearTimeout(timer);render();source.focus();
    };
    el('forward').onclick=()=>{index++;start();el('objective').focus()};
    el('repeat').onclick=()=>{index=0;missed.clear();start();el('objective').focus()};
    el('share-ticket').onclick=async()=>{
      const message='I repaired all three ticket forms in PyPath’s Last Train to Delhi HTML lab.';
      try{await navigator.clipboard.writeText(message);status.textContent='Copied the achievement only. Your code is private.'}
      catch{status.textContent=message}
    };
    el('export-ticket').onclick=()=>{
      if(index!==2||!inspect().every(Boolean)||!valid)return;
      // Export only the reconstructed, passive controls, never raw editor text.
      const example=document.createElement('div');
      example.append(...Node.prototype.cloneNode.call(form,true).childNodes);
      const body='<!doctype html><html lang="en"><meta charset="utf-8"><title>Ticket form demo</title><h1>Seat preview</h1><p>Portfolio exercise. No booking service.</p>'+example.outerHTML+'</html>';
      const url=URL.createObjectURL(new Blob([body],{type:'text/html'}));
      const a=document.createElement('a');a.href=url;a.download='my-ticket.html';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    };
    start();
  });
  if(!document.documentElement.hasAttribute("data-offline") && location.hash==="#signal")workshop.open=true;
})();