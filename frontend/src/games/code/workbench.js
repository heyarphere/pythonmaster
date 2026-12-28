// Session memory only. Never persist or execute drafts on restore.
const drafts=new Map();
const byId=id=>document.getElementById(id);
const editor=byId('editor'),panel=byId('versions'),lines=byId('changes');
let mission;
export function selectDraft(key){
 mission=key;
 panel.open=false;
 lines.textContent='';
 byId('draft-status').textContent='';
 byId('swap').disabled=!drafts.has(key);
}
function compare(){
 if(!panel.open)return;
 const saved=drafts.get(mission);
 const limit=12000;
 byId('pin').disabled=editor.value.length>limit;
 byId('swap').disabled=saved===undefined||editor.value.length>limit;
 byId('pin').textContent=saved===undefined?'Save checkpoint':'Replace checkpoint';
 if(editor.value.length>limit){
   lines.textContent='Compare drafts up to 12,000 characters.';
   return;
 }
 if(saved===undefined||saved===editor.value){
   lines.textContent=saved===undefined?'Save your first version to begin.':'No changes since checkpoint.';
   return;
 }
 const a=saved.split('\n'),b=editor.value.split('\n');
 let start=0,end=0;
 while(start<Math.min(a.length,b.length)&&a[start]===b[start])start++;
 while(end<Math.min(a.length,b.length)-start&&a[a.length-end-1]===b[b.length-end-1])end++;
 const block=(rows,sign)=>rows.slice(start,rows.length-end).map((v,i)=>sign+' '+(start+i+1)+'  '+v);
 lines.textContent=['− Checkpoint   + Editor',...block(a,'−'),...block(b,'+')].join('\n');
}
byId('pin').onclick=()=>{
 drafts.set(mission,editor.value);
 byId('draft-status').textContent='Checkpoint saved for this mission.';
 compare();
};
byId('swap').onclick=()=>{
 const saved=drafts.get(mission);
 if(saved===undefined)return;
 drafts.set(mission,editor.value);
 editor.value=saved;
 editor.dispatchEvent(new Event('input'));
 byId('draft-status').textContent='Drafts swapped. Run when ready.';
 editor.focus();
};
panel.ontoggle=compare;
editor.addEventListener('input',compare);
editor.addEventListener('keydown',event=>{
 if(event.key!=='Enter'||event.isComposing||event.repeat||!(event.ctrlKey||event.metaKey))return;
 const action=byId(event.shiftKey?'explore':'run');
 if(action.hidden)return;
 event.preventDefault();
 action.click();
});
