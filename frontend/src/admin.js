import {clearResources,loadResources} from './hub.js';
import {configured,getClient,pages} from './supabase-client.js';
const $ = selector => document.querySelector(selector);
const editor = $('#editor'), field = name => editor.elements.namedItem(name);
const node = (tag,text,cls) => {
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  if(cls) el.className=cls;
  return el;
};
let db, owner=null, entries=[], sessionEpoch=0, listEpoch=0, draft=null, working=false;
const sequence=(a,b)=>a.position-b.position || a.id.localeCompare(b.id);
function report(selector,message,error=false) {
  const el=$(selector); el.textContent=message; el.classList.toggle('error',error);
}
// Clear private DOM content immediately when SDK identity changes.
let channel, poll, debounce;
function lock(message) {
  clearInterval(poll);
  clearTimeout(debounce);
  if (channel) db.removeChannel(channel);
  channel = null;
  $('#student-filter').value='';
  clearResources();
  owner=null; entries=[]; draft=null; ++sessionEpoch; ++listEpoch;
  $('#admin-work').hidden=true; $('#edit').close(); editor.reset();
  $('#students').replaceChildren(); $('#items').replaceChildren();
  report('#gate',message); $('#sign-link').hidden=false;
}
function action(label,handler,danger=false) {
  const el=node('button',label,'manage-btn'+(danger?' danger':''));
  el.type='button'; el.onclick=handler; return el;
}
function manageRow(item) {
  const row=node('div',undefined,'manage-row');
  row.append(node('span',item.title),action('Edit',()=>openEditor(item)),action('Delete',()=>removeItem(item),true));
  return row;
}
function renderItems() {
  const list=$('#items'), opened=new Set([...list.querySelectorAll('details[open]')].map(n=>n.dataset.id));
  list.replaceChildren();
  const phases=entries.filter(x=>x.kind==='phase').sort(sequence);
  for(const phase of phases) {
    const detail=node('details',undefined,'phase'); detail.dataset.id=phase.id;detail.open=opened.has(phase.id);
    const summary=node('summary'); summary.append(node('span',String(phase.position),'phase-num'),node('strong',phase.title));
    const body=node('div',undefined,'phase-content');body.append(manageRow(phase));
    for(const lesson of entries.filter(x=>x.parent_id===phase.id).sort(sequence))body.append(manageRow(lesson));
    detail.append(summary,body);list.append(detail);
  }
  if(!phases.length)list.append(node('p','Add your first phase to start the curriculum.'));
  $('#new-lesson').disabled=!phases.length;
}
// Retain the active search as new registrations arrive.
function filterStudents(){
  const query=$('#student-filter').value.trim().toLowerCase();
  for(const row of $('#students').rows){
    row.hidden=![row.cells[0],row.cells[1]].some(cell=>cell.textContent.toLowerCase().includes(query));
  }
}
$('#student-filter').oninput=filterStudents;
async function refresh() {
  if(!owner) return;
  const version=++listEpoch;
  try {
    const [students,items]=await Promise.all([
      pages(()=>db.from('profiles').select('id,email,full_name,created_at,last_login').order('last_login',{ascending:false,nullsFirst:false}).order('id')),
      pages(()=>db.from('lessons').select('*').order('id')),
    ]);
    if(version!==listEpoch || !owner)return;
    const rows=students.map(s=>{
      const tr=node('tr');
      [s.full_name || '—',s.email,new Date(s.created_at).toLocaleString(),s.last_login?new Date(s.last_login).toLocaleString():'No sign-in yet'].forEach(v=>tr.append(node('td',v)));
      return tr;
    });
    $('#students').replaceChildren(...rows);
    filterStudents();
    entries=items;renderItems(); report('#admin-status','');
  } catch {if(version===listEpoch)report('#admin-status','Could not load the latest records. Use Refresh to retry.',true);}
}
async function authorize(user) {
  lock(user?'Verifying administrator access…':'Sign in with the platform owner account.');
  const epoch=sessionEpoch; if(!user)return;
  try {
    // Server-side policies repeat this authorization for every query and mutation.
    const {data,error}=await db.rpc('pypath_is_admin'); if(error) throw error;
    if(epoch!==sessionEpoch)return;
    if(data!==true){report('#gate','This account does not have administrator access.');return;}
    loadResources(db,true);
    owner=user.id; $('#admin-work').hidden=false; $('#sign-link').hidden=true;report('#gate','');
    // Only the verified owner can subscribe. Events carry no student details.
    const reload = () => {
      if (epoch !== sessionEpoch) return;
      clearTimeout(debounce);
      debounce = setTimeout(refresh, 250);
    };
    poll = setInterval(reload, 30000);
    await refresh();
    if (epoch !== sessionEpoch) return;
    await db.realtime.setAuth();
    if (epoch !== sessionEpoch) return;
    channel = db.channel('pypath-roster', {config:{private:true}})
      .on('broadcast',{event:'refresh'},reload)
      .subscribe(state => {
        if (epoch !== sessionEpoch) return;
        report('#live-status',state==='SUBSCRIBED'?'Live updates on':'Refreshing every 30 seconds');
        if (state==='SUBSCRIBED') reload();
      });
  } catch {if(epoch===sessionEpoch)lock('Could not verify access. Sign in again or reload to retry.');}
}
function openEditor(item,kind=item?.kind) {
  if(!owner||working)return;
  const phases=entries.filter(x=>x.kind==='phase').sort(sequence), lesson=kind==='lesson';
  if(lesson && !phases.length)return;
  draft={id:item?.id,version:item?.version,kind,epoch:sessionEpoch};
  editor.reset(); $('#edit-title').textContent=(item?'Edit ':'Add ')+kind;
  $('#parent-label').hidden=!lesson;$('#level-label').hidden=lesson;$('#project-label').hidden=lesson;
  $('#quiz-editor').hidden=!lesson;
  for(const key of ['easy_explanation','diagram_mermaid','youtube_url','doc_url','starter_code','quiz_question','correct_answer']) field(key).value=item?.[key] || '';
  field('quiz_options').value=(item?.quiz_options || []).join('\n');
  $('#code-label').hidden=!lesson;$('#practice-label').hidden=!lesson;
  field('parent_id').replaceChildren(...phases.map(p=>new Option(p.title,p.id)));
  field('parent_id').value=item?.parent_id || phases[0]?.id || '';
  field('level').value=item?.level || 'Beginner';
  const siblings=entries.filter(x=>x.kind===kind && (!lesson||x.parent_id===field('parent_id').value));
  field('position').value=item?.position ?? Math.min(1000000,Math.max(0,...siblings.map(x=>x.position))+1);
  for(const key of ['title','body','practice','code_sample','project'])field(key).value=item?.[key]||'';
  report('#edit-status','');$('#edit').showModal();
}
$('#cancel').onclick=()=>$('#edit').close();$('#refresh').onclick=refresh;
$('#new-phase').onclick=()=>openEditor(null,'phase');$('#new-lesson').onclick=()=>openEditor(null,'lesson');
editor.onsubmit=async event=>{
  event.preventDefault(); if(!owner || !draft || working || draft.epoch!==sessionEpoch)return;
  const {id,version,kind,epoch}=draft, lesson=kind==='lesson';
  const payload={title:field('title').value.trim(),body:field('body').value,position:Number(field('position').value),
    level:lesson?entries.find(x=>x.id===field('parent_id').value)?.level:field('level').value,
    parent_id:lesson?field('parent_id').value:null,code_sample:lesson?field('code_sample').value:'',
    practice:lesson?field('practice').value:'',project:lesson?'':field('project').value.trim()};
  if(!payload.title){report('#edit-status','Enter a title.',true);return;}
  if(lesson){
    const choices=field('quiz_options').value.split('\n').map(x=>x.trim()).filter(Boolean);
    for(const key of ['easy_explanation','diagram_mermaid','youtube_url','doc_url']) payload[key]=field(key).value.trim();
    payload.starter_code=field('starter_code').value;
    payload.quiz_question=field('quiz_question').value.trim();
    payload.quiz_options=choices;
    payload.correct_answer=field('correct_answer').value.trim();
    if(!payload.quiz_question || choices.length<2 || new Set(choices).size!==choices.length || !choices.includes(payload.correct_answer)){
      report('#edit-status','Enter a question, at least two distinct choices and a matching answer.',true);
      return;
    }
  }
  working=true;editor.querySelector('[type=submit]').disabled=true;
  try {
    const q=id?db.from('lessons').update(payload).eq('id',id).eq('version',version):db.from('lessons').insert({...payload,kind});
    const {data,error}=await q.select('id').maybeSingle(); if(error)throw error;
    if(epoch!==sessionEpoch)return;
    if(!data)throw Error('This record changed in another session. Close the form and refresh.');
    $('#edit').close();await refresh();
  } catch(error){if(epoch===sessionEpoch)report('#edit-status',error.message || 'Could not save changes.',true);}
  finally{working=false;editor.querySelector('[type=submit]').disabled=false;}
};
async function removeItem(item) {
  if(!owner||working)return;
  const n=entries.filter(x=>x.parent_id===item.id).length;
  const scope=item.kind==='phase'?'this phase and its '+n+' lessons':'this lesson';
  if(!confirm('Permanently delete '+scope+' (“'+item.title+'”) and the associated completion records?'))return;
  const epoch=sessionEpoch;
  working=true;
  try {
    const {data,error}=await db.from('lessons').delete().eq('id',item.id).eq('version',item.version).select('id').maybeSingle();
    if(error)throw error; if(epoch!==sessionEpoch)return;
    if(!data)throw Error('This record changed. Refresh before deleting.');
    await refresh();
  } catch(error){if(epoch===sessionEpoch)report('#admin-status',error.message || 'Delete failed.',true);}
  finally{working=false;}
}
async function start() {
  if(!configured){lock('The owner database is awaiting connection.');return;}
  try {
    db=await getClient();
    let currentId;
    db.auth.onAuthStateChange((event,session)=>{
      const id=session?.user?.id || null;
      if(id===currentId && event!=='USER_UPDATED')return;
      currentId=id;
      lock('Checking access…');
      const epoch=sessionEpoch;
      setTimeout(()=>{if(epoch===sessionEpoch)authorize(session?.user);},0);
    });
  } catch {lock('Unable to connect to Supabase. Reload to retry.');}
}
start();
