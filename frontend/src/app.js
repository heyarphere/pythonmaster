import {report} from './report.js';
import './tutor.js';
import {lessonTime} from './dashboard.js';
import {repos} from './repo-index.js';
import {channel} from './sync.js';
import './labs.js';
import './guide.js';
import {challenges} from './challenges.js';
import {showDiagram} from './hub.js';
import {configured, getClient, pages, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY} from './supabase-client.js';

import {AUTH_RETURN, SITE_ROOT, PUBLIC_ROOT, CLEAN_URLS} from './config.js';
// History navigation must not change the root used by workers and relative links.
if(!document.querySelector('base')){
  const base=document.createElement('base');
  base.href=new URL('./',import.meta.url).href;
  document.head.prepend(base);
}
const $ = selector => document.querySelector(selector);
const make = (tag, text, cls) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
function status(selector, message = '', error = false) {
  const node = $(selector);
  node.textContent = message;
  node.classList.toggle('error', error);
}
let db, sessionUser = null, catalog = [], completed = new Set(), filter = 'All';
let reads=new Set(), legacy=new Set(), certificates=[];
let activeLesson = null, cloudCatalog = false, progressReady = false, marking = false;
let userEpoch = 0, refreshEpoch = 0, mode = 'login';
const sorted = (a,b) => a.position - b.position || a.id.localeCompare(b.id);


// The snapshot contains public learning material only. Live edits win by ID.
const baseline = await fetch('./course.json?v=upgrade20').then(r=>r.json()).catch(()=>[]);
const library=await fetch('./library.json?v=course5').then(r=>r.json()).catch(()=>[]);
function resourceLink(item){
  const link=make('a',item.title+' →','inline');
  link.href=item.slug?'resources/'+item.slug+'.html':'resources/detail.html?id='+encodeURIComponent(item.id);
  return link;
}
let published = new Set(), eligible = false;
function mergeLessons(rows) {
  const map = new Map(baseline.map(row=>[row.id,row]));
  published = new Set(rows.map(row=>row.id));
  for (const row of rows) {
    const original = map.get(row.id);
    const merged = {...original,...row};
    if(original?.assessment){
      // The versioned lesson, questions and task must match the server rubric.
      for(const key of ['body','practice','starter_code','hinglish','quiz_question','quiz_options','correct_answer'])merged[key]=original[key];
    }else if(original?.originalBody && row.body===original.originalBody){
      for(const key of ['body','practice','starter_code','hinglish'])merged[key]=original[key];
    }
    for(const key of ['starter_code','diagram_mermaid','easy_explanation','body'])
      if(!merged[key] && original?.[key]) merged[key]=original[key];
    map.set(row.id,merged);
  }
  return [...map.values()];
}
const normalize = value=>value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
let directory = library;
function drawResources(){
  const term=normalize($('#search-resource').value), category=$('#category').value;
  const list=$('#resources-list');
  if(!directory.length)return;
  list.replaceChildren();
  for(const item of directory){
    if(category!=='All' && category!==item.category)continue;
    if(!normalize([item.title,item.description,item.category].join(' ')).includes(term))continue;
    const card=make('article',undefined,'glass resource');
    card.append(make('small',item.category),resourceLink(item),make('p',item.description));
    list.append(card);
  }
  if(!list.children.length)list.append(make('p','No matches. Try a shorter search or select All.'));
}
async function syncResources(){
  try{
    const live=await pages(()=>db.from('resources').select('*').order('id'));
    directory=[...live.map(item=>({...library.find(x=>x.url===item.url&&normalize(x.title)===normalize(item.title)),...item})),...library.filter(x=>!live.some(y=>x.url===y.url || normalize(x.title)===normalize(y.title)))];
    drawResources();
  }catch{ /* Keep the bundled library available. */ }
}
$('#find-topic').oninput=renderCatalog;
$('#search-resource').oninput=drawResources;
$('#category').onchange=drawResources;
// Only course marks sync. Activity dates stay local to this browser and account.
function localKey(name){return 'pypath.'+name+'.'+(sessionUser?.id||'guest');}
function cached(key,fallback){
  try{return JSON.parse(localStorage.getItem(localKey(key)))??fallback;}catch{return fallback;}
}
function remember(key,data){localStorage.setItem(localKey(key),JSON.stringify(data));}
function dateKey(d){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-');}
function recordStudy(){
  const dates=new Set(cached('days',[]));
  dates.add(dateKey(new Date()));remember('days',[...dates]);celebrate(viewer.open?viewer:document.body);
}
function celebrate(host){
  if(!reduced.matches){
    for(let i=0;i<18;i++){
      const bit=make('i',undefined,'celebrate');host.append(bit);
      bit.style.left=(20+Math.random()*60)+'%';
      bit.style.background=i%2?'var(--emerald)':'var(--cyan)';
      bit.animate([{transform:'translateY(0) rotate(0)'},{transform:'translateY(-'+(80+Math.random()*160)+'px) rotate(300deg)',opacity:0}],{duration:750}).finished.finally(()=>bit.remove());
    }
  }
}
function rewards(lessons){
  if(!sessionUser)reads=new Set(cached('marks',[]));
  const count=lessons.filter(row=>completed.has(row.id)).length;
  const percent=Math.floor(100*count/Math.max(1,lessons.length));
  eligible=Boolean(sessionUser && progressReady && count && count===lessons.length && lessons.every(l=>published.has(l.id)));
  const days=new Set(cached('days',[])),d=new Date();
  if(!days.has(dateKey(d)))d.setDate(d.getDate()-1);
  let streak=0;
  while(days.has(dateKey(d))){streak++;d.setDate(d.getDate()-1);}
  const badges=[[1,'First step'],[10,'Builder'],[40,'Problem solver'],[lessons.length,'Finisher']].filter(([n])=>n&&count>=n).map(x=>x[1]);
  $('#milestones').textContent='Level '+(1+Math.floor(count/10))+' · '+streak+' day streak on this device'+(badges.length?' · '+badges.join(' · '):'');
  $('#meter').value=percent;
  $('#percent').textContent=percent+'% complete';
  $('#heroXP').textContent=$('#xp').textContent=count*10+' XP';
  $('#heroBar').value=percent;
  if ($('#heroPercent')) $('#heroPercent').textContent=percent+'%';
  $('#heroLessons').textContent=count+' of '+lessons.length+' lessons passed';
  $('#heroDays').textContent=streak+(streak===1?' day':' days');
  $('#earned').textContent=count+' of '+lessons.length+' lessons · 10 XP per assessed lesson. Reading earns no XP. '+(eligible?'Certificate unlocked!':'Sign in and pass each quiz (80%+) or graded exercise.');
  $('#history').replaceChildren();
  for(const award of certificates){
    const entry=make('button','View certificate · '+award.basis,'secondary');
    entry.onclick=()=>showCertificate(award);
    $('#history').append(entry);
  }
  $('#claim').textContent=eligible?'🎓 Claim Certificate':'🎓 Preview Certificate';
}
function showCertificate(award){
    $('#recipient').textContent=award?.recipient || sessionUser?.user_metadata?.full_name || sessionUser?.user_metadata?.name || 'Your name';
    $('#seal').textContent=award?'PYPATH • COURSE COMPLETED':'PREVIEW • NOT ISSUED';
    $('#issue').textContent=award?'Awarded on '+award.issued:'Pass each required lesson assessment to qualify for a completion certificate.';
    $('#serial').textContent=award?'Verification ID · '+award.id+' · '+SITE_ROOT+'#account':'Sample certificate';
    $('#print-award').hidden=!award;
    $('#award').showModal();if(award)celebrate($('#award'));
    $('#basis').textContent=award?.basis==='legacy self-reported'
      ? 'legacy self-reported · Based on a reading checklist without assessed passes.'
      : 'Requires a quiz score of at least 80% or a passing exercise for each lesson. Answers are checked by PyPath. No proctoring or identity verification.';
}
$('#claim').onclick=async()=>{
  const owner=sessionUser?.id;
  const button=$('#claim');
  button.disabled=true;
  status('#claim-status');
  try{
    let award;
    if(eligible){
      const {data,error}=await db.rpc('pypath_claim');
      if(error || !data)throw Error();
      if(sessionUser?.id!==owner || !eligible)return;
      award=data;
    }
    showCertificate(award);
  }catch{status('#claim-status','Could not confirm completion. Check your profile name and refresh your progress.',true)}
  finally{button.disabled=false}
};
$('#verify').onsubmit=async e=>{
  e.preventDefault();
  const fields=e.currentTarget.elements;
  const lookup={award_id:fields.serial.value,holder:fields.holder.value};
  status('#verified','Checking…');
  try{
    const {data,error}=await db.rpc('pypath_verify',lookup);
    if(error)throw error;
    if(!data)return status('#verified','Certificate private or unavailable. Check the ID and name with the holder.',true);
    const basis=await db.rpc('pypath_basis',lookup);
    if(basis.error)throw basis.error;
    if(!basis.data)throw Error();
    status('#verified','Verified · '+basis.data+' · awarded '+data);
  }catch(error){status('#verified',error?.code==='PT429'?'Verification limit reached. Try again next minute.':'Verification unavailable. Please retry.',true)}
};
$('#print-award').onclick=()=>window.print();
$('#dismiss-award').onclick=()=>$('#award').close();
const updateTop=()=>{ $('#to-top').hidden=window.scrollY<450; };
window.addEventListener('scroll',updateTop,{passive:true});
updateTop();
$('#to-top').onclick=()=>window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});

// Each record has a stable UUID. Reordering or renaming a lesson keeps its progress.
function renderCatalog() {
  if(!catalog.length)return;
  const term=normalize($('#find-topic').value);
  const focusId=document.activeElement?.closest('.phase')?.dataset.id;
  const focusHref=document.activeElement?.getAttribute('href');
  const opened = new Set([...document.querySelectorAll('.phase[open]')].map(el => el.dataset.id));
  const phases = catalog.filter(row => row.kind === 'phase').sort(sorted);
  const lessons = catalog.filter(row => row.kind === 'lesson');
  rewards(lessons); resumeLesson(); shelf();
  $('#overview-counts').textContent = phases.length + ' phases  /  ' + lessons.length + ' lessons  /  ' + '@@projects@@ projects';
  $('#progress-summary').textContent = sessionUser && progressReady ? completed.size + ' / ' + lessons.length + ' completed' : '';
  const fragment = document.createDocumentFragment();
  for (const [index,phase] of phases.entries()) {
    if (filter !== 'All' && filter !== phase.level) continue;
    const whole = normalize(phase.title+' '+phase.level).includes(term);
    const children = lessons.filter(l => l.parent_id === phase.id && (whole || normalize(l.title).includes(term))).sort(sorted);
    if(term && !whole && !children.length) continue;
    const card = make('details', undefined, 'phase');
    card.dataset.id = phase.id;
    card.style.setProperty('--done',100*children.filter(x=>completed.has(x.id)).length/Math.max(1,children.length)+'%');
    card.open = Boolean(term) || opened.has(phase.id);
    const summary = make('summary');
    const heading = make('span');
    heading.append(make('strong',phase.title),make('small',phase.level + ' · ' + children.length + ' lessons'));
    summary.append(make('span',String(index+1).padStart(2,'0'),'phase-num'),heading);
    const content = make('div',undefined,'phase-content');
    if (phase.body) content.append(make('p',phase.body));
    if (phase.project) content.append(make('p','Project · ' + phase.project));
    const list = make('div',undefined,'lessons');
    for (const lesson of children) {
      const row = lessonLink(lesson,''); row.className='lesson-row';
      row.append(make('span',lesson.title),make('small',completed.has(lesson.id) ? 'Passed' : legacy.has(lesson.id)?'legacy self-reported':reads.has(lesson.id)?'Read':'Open',completed.has(lesson.id) ? 'checked' : ''));

      list.append(row);
    }
    if (!children.length) list.append(make('p','Lessons will appear here as they are published.'));
    content.append(list); card.append(summary,content); fragment.append(card);
  }
  if (!fragment.childNodes.length) fragment.append(make('p','No matches. Try a different search or level.'));
  $('#phases').replaceChildren(fragment);
  if(focusId){
    const phase=[...document.querySelectorAll('.phase')].find(x=>x.dataset.id===focusId);
    const link=phase&&[...phase.querySelectorAll('a')].find(x=>x.getAttribute('href')===focusHref);
    (link||phase?.querySelector('summary'))?.focus({preventScroll:true});
  }
}
$('#levels').addEventListener('click', event => {
  const button = event.target.closest('button[data-level]');
  if (!button) return;
  filter = button.dataset.level;
  $('#levels').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  renderCatalog();
});
function markLabel() {
  $('#mark').disabled = marking || Boolean(sessionUser && (!cloudCatalog || !progressReady || !published.has(activeLesson?.id)));
  $('#mark').textContent=reads.has(activeLesson?.id)?'Mark unread':'Mark as read';
}
function renderBuildMap(lesson) {
  const container=$('#build-map'), steps=$('#build-steps');
  container.open=false;
  steps.replaceChildren();
  const phase=baseline.find(row=>row.id===lesson?.parent_id && row.kind==='phase');
  container.hidden=!phase?.project||!lesson?.practice;
  if(container.hidden)return;
  const branches=[
    ['Feature',lesson.practice],
    ['Test', 'Use the editor below. Predict the result for one normal input and one boundary case. Run the example and explain any difference.'],
    ['Portfolio','Save the working function and two tests in your project. Add a README example showing how the feature supports the project. Use fictional data.']
  ];
  steps.append(make('h3',phase.project));
  for(const [label,description] of branches){
    const node=document.createElement('details');
    node.append(make('summary',label),make('p',description));
    steps.append(node);
  }
  const download=make('button','Save build brief (.txt)','secondary');
  download.type='button';
  download.onclick=()=>{
    const result=[phase.project,lesson.title,...branches.map(([label,text])=>label+' — '+text)].join('\\n\\n');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([result],{type:'text/plain'}));
    link.download='pypath-'+lesson.slug+'.txt';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  steps.append(download,make('p','Optional portfolio practice. No certificate credit.'));
}

function openLesson(lesson) {
  const phaseName=catalog.find(p=>p.id===lesson.parent_id)?.title;
  lessonTime(phaseName);
  if (studio.open){studio.close();closeStudio();}
  if (!viewer.open || activeLesson?.id!==lesson.id || activeLesson?.version!==lesson.version) {
    if(activeLesson && activeLesson.id!==lesson.id)stashDraft();
    setupPractice(lesson);
  }
  activeLesson = lesson;
  decorateLesson(lesson); notebook(lesson);
  const guides=[
    'Pehle input ka type dekho. Phir har line ke baad value kya hogi, likho.',
    'Browser kya bhejta hai aur server kya jawab deta hai? Method aur status code pe dhyan do.',
    'Route request ko function tak laata hai. Data validate karke response banao.',
    'Socho data kis table mein hai aur sahi row kaise milegi. Query ka result pehle predict karo.',
    'User kaun hai aur usko kya karne ki permission hai? Dono checks alag hain.',
    'Jab ek kaam wait kar raha hai, tab doosra kaam kab chal sakta hai?',
    'Local code ko server tak le jaane ke steps samjho. Agar deploy fail ho to rollback kaise karoge?',
    'Ek normal case aur ek failure case test karo. Logs se problem kaise pakdoge?'
  ];
  function language(on){
    $('#language').setAttribute('aria-pressed',String(on));
    $('#language').textContent=on?'English only':'Hinglish summary';
    $('#bilingual').hidden=!on;
    $('#bilingual').textContent=lesson.title+' — '+(lesson.hinglish||guides[catalog.find(p=>p.id===lesson.parent_id)?.position-1]||'Example chalao aur result samjho.');
  }
  language(window.pyLanguage.active);
  $('#language').onclick=()=>{
    const on=$('#bilingual').hidden;
    window.pyLanguage.set(on);language(on);
  };
  $('#lesson-phase').textContent = catalog.find(p => p.id === lesson.parent_id)?.title || '';
  $('#lesson-title').textContent = lesson.title;
  const published=baseline.find(row=>row.id===lesson.id && row.slug);
  renderBuildMap(published);
  const exampleBox=window.PyPathGuide?.($('#lesson-body'),published?.title,'before');
  report($('#lesson-body'),'lesson',published?.slug||'custom',published?.title||'Additional lesson',published?'lessons/'+published.slug+'.html':'');
  $('#lesson-body').textContent = [lesson.easy_explanation,lesson.body].filter(Boolean).join('\n\n');
  if(lesson.assessment){
    $('#lesson-body').textContent='Learning objectives\n'+lesson.assessment.goal+'\n\n'+lesson.body;
  }
  showDiagram(lesson);
  const reading=$('#reading');
  reading.replaceChildren();
  const docs=/*verifiedDocs*/[];
  if(published && docs.includes(published.doc_url)){
    const link=make('a','Documentation ↗','inline');
    link.href=published.doc_url;
    link.target='_blank';
    link.rel='noopener noreferrer';
    reading.append(make('h3','Optional further learning'),link);
  }
  const video=exampleBox?.querySelector('a.tech-link');
  if(video){
    if(!reading.children.length)reading.append(make('h3','Optional further learning'));
    video.className='inline';
    reading.append(document.createTextNode(' '),video);
  }
  reading.hidden=!reading.children.length;
  $('#lesson-code').hidden = Boolean(lesson.assessment)||!lesson.code_sample;
  $('#lesson-code').textContent = lesson.code_sample;
  $('#exercise').hidden = !lesson.practice;
  $('#lesson-exercise').textContent = lesson.practice;
  status('#mark-status'); markLabel();
  if (!$('#lesson-dialog').open) $('#lesson-dialog').showModal();
}
$('#lesson-close').onclick = () => $('#lesson-dialog').close();
$('#mark').onclick=async()=>{
  if(marking||!activeLesson)return;
  const id=activeLesson.id,epoch=userEpoch,wasRead=reads.has(id);
  marking=true;markLabel();
  try{
    if(sessionUser){
      const user=sessionUser.id,table=db.from('user_progress');
      const result=wasRead?await table.delete().eq('user_id',user).eq('lesson_id',id)
        :await table.upsert({user_id:user,lesson_id:id},{onConflict:'user_id,lesson_id',ignoreDuplicates:true});
      if(result.error)throw result.error;
    }
    if(epoch!==userEpoch)return;
    if(wasRead)reads.delete(id);else reads.add(id);
    if(!sessionUser)remember('marks',[...reads]);
    renderCatalog();
    if(activeLesson?.id===id)status('#mark-status','Reading saved separately. Pass the quiz or exercise for XP.');
  }catch{if(epoch===userEpoch)status('#mark-status','Could not save reading status. Try again.',true);}
  finally{marking=false;markLabel();}
};

function highlightCredit(feedback){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const compact=matchMedia('(pointer:coarse),(max-width:760px)').matches;
  for(const el of [feedback,$('#heroXP'),$('#xp'),$('#heroBar'),$('#meter')]){
    el.animate?.([
      {boxShadow:'0 0 0 0 transparent'},
      {boxShadow:'0 0 0 3px var(--mint)',offset:.32},
      {boxShadow:'0 0 0 0 transparent'}
    ],{duration:compact?220:440,easing:'ease-out',id:'lesson-credit'});
  }
}

async function grade(id,method,answers,localPass,epoch,prefix=''){
  if(epoch!==userEpoch)return;
  const feedback=method==='quiz'?'#feedback':'#score';
  const show=(text,success=false)=>{
    if(epoch!==userEpoch||activeLesson?.id!==id)return;
    $(feedback).textContent=prefix+text;$(feedback).className=success?'correct':'status';
  };
  if(!sessionUser)return show(localPass?'Practice passed. Sign in and retry for credit.':'Try again.',localPass);
  show('Checking your answers…');
  try{
    const {data,error}=await db.rpc('pypath_grade',{topic:id,method,answers});
    if(epoch!==userEpoch)return;
    if(error)throw error;
    if(data!==true)return show('Try again. No credit awarded.');
    const firstPass=!completed.has(id);
    const previousXP=parseInt($('#heroXP').textContent,10);
    if(firstPass){completed.add(id);recordStudy();}
    renderCatalog();
    const gained=parseInt($('#heroXP').textContent,10)-previousXP;
    const message=method==='quiz'?'Quiz passed · Lesson complete.':'Exercise passed · Lesson complete.';
    if(!firstPass||!(gained>0))return show(message,true);
    show(message+' +'+gained+' XP',true);
  }catch{return show('Could not confirm your result. Reconnect and retry.');}
  if(activeLesson?.id===id&&$('#lesson-dialog').open)highlightCredit($(feedback));
}

async function refreshCloud() {
  if (!db || marking) return;
  const current = ++refreshEpoch, user = sessionUser;
  try {
    const [items,marks,results] = await Promise.all([
      pages(() => db.from('lessons').select('*').order('id')),
      user ? pages(() => db.from('user_progress').select('lesson_id').eq('user_id',user.id).order('lesson_id')) : [],
      user ? db.rpc('pypath_results') : null,
    ]);
    if(results?.error)throw results.error;
    if (current !== refreshEpoch) return;
    catalog = mergeLessons(items); cloudCatalog = true; progressReady = Boolean(user);
    reads = new Set(marks.map(row => row.lesson_id));
    completed = new Set(results?.data?.passed||[]);
    legacy = new Set(results?.data?.legacy||[]);
    certificates=results?.data?.certificates||[];
    status('#course-status'); renderCatalog();
    if (!$('#lesson-dialog').open) routeLesson();
    if ($('#lesson-dialog').open) {
      const fresh = catalog.find(x => x.id === activeLesson?.id);
      if (fresh) openLesson(fresh); else $('#lesson-dialog').close();
    }
  } catch {
    if (current !== refreshEpoch) return;
    progressReady = false; markLabel(); renderCatalog();
    status('#course-status','Could not refresh the database. Showing the last loaded curriculum. Reopen this tab to retry.',true);
  }
}
let notebookSync;
function attachNotebook(user){
  notebookSync?.close();notebookSync=null;
  if(!user)return;
  const original=cached('shelf',{});
  notebookSync=channel(db,user.id,events=>{
    const data=cached('shelf',{});
    for(const {item,value} of events){
      const [category,id,field]=item.split('/');
      if(category!=='lesson'||!/^[-a-f0-9]{36}$/.test(id)||!['note','review','star'].includes(field))continue;
      const entry=data[id]??={};
      if(field==='review'){entry.due=value.due;entry.interval=value.interval;}
      else entry[field]=value;
    }
    remember('shelf',data);shelf();
    if(viewer.open&&activeLesson&&document.activeElement!==$('#memo'))notebook(activeLesson);
  });
  const flag=localKey('shelfImported');
  if(!localStorage.getItem(flag)){
    for(const [id,r] of Object.entries(original)){
      if(r.note)notebookSync.put('lesson/'+id+'/note',r.note,1);
      if(r.due)notebookSync.put('lesson/'+id+'/review',{due:r.due,interval:r.interval},1);
    }
    localStorage.setItem(flag,'1');
  }
}
async function applySession(user) {
  const epoch = ++userEpoch;
  if(sessionUser?.id!==user?.id){
    drafts.clear();
    if(activeLesson && viewer.open)setupPractice(activeLesson);
    $('#award').close(); status('#claim-status');
    $('#recipient').textContent=''; $('#serial').textContent='';
  }
  ++refreshEpoch; sessionUser = user; window.pyLanguage.account(user?.id); reads=new Set();legacy=new Set();certificates=[];completed = new Set(); progressReady = false;
  attachNotebook(user);
  $('#signed-in').hidden = !user;
  $('#share-tools').hidden=!user;
  $('#share-result').replaceChildren();
  if (!restartReset.hidden) {
    restartReset.disabled = false;
    restartReset.textContent = user ? 'Go to account to sign out' : 'Request another reset link';
  }
  if (user) { hideResend(); ++resetRequest; resetForm.hidden = true; }
  $('#auth-form').hidden = !configured || !db || Boolean(user) || !resetForm.hidden;
  $('#admin-link').hidden = true;
  $('#account-link').textContent = user ? 'Account' : 'Sign in';
  $('#account-link').href=$('#heroSign').href=user?'#account':'#signinPanel';
  $('#heroSign').textContent=user?'Open workspace':'Sign in to sync lessons';
  $('#signOptions').textContent=user?'Manage lessons, notes and certificates':'Continue with Google or email';
  $('#student-name').textContent = user?.user_metadata?.full_name || user?.user_metadata?.name || 'Student workspace';
  $('#student-email').textContent = user?.email || '';
  markLabel(); renderCatalog();
  if(activeLesson && viewer.open)notebook(activeLesson);
  await refreshCloud();
  if (!user || epoch !== userEpoch) return;
  if (new URLSearchParams(location.search).get('next')==='planner') return location.replace('PyPath.html?student=1');
  const {data,error} = await db.rpc('pypath_is_admin');
  if (epoch !== userEpoch) return;
  $('#admin-link').hidden = error || data !== true;
  if (data === true && new URLSearchParams(location.search).get('next') === 'admin') location.replace('admin.html');
}
// Supabase handles Google's consent screen and returns to the published app.
const google = $('#google-login');
const pendingGoogle = 'pypath.google.started';
google.onclick = async () => {
  if (google.disabled || !db) return;
  google.disabled = true;
  status('#auth-status','Connecting to Google…');
  try {
    const response = await fetch(SUPABASE_URL+'/auth/v1/settings',{
      headers:{apikey:SUPABASE_PUBLISHABLE_KEY},cache:'no-store'
    });
    if (response.ok && (await response.json()).external?.google === false) {
      status('#auth-status','Google sign-in is awaiting activation. Please continue with email.',true);
      return;
    }
    sessionStorage.setItem(pendingGoogle,String(Date.now()));
    const {error} = await db.auth.signInWithOAuth({
      provider:'google',options:{redirectTo:AUTH_RETURN}
    });
    if(error) throw error;
  } catch {
    sessionStorage.removeItem(pendingGoogle);
    status('#auth-status','Could not start Google sign-in. Please retry or use email.',true);
  } finally { google.disabled=false; }
};
window.addEventListener('pageshow',e=>{if(e.persisted){google.disabled=false;status('#auth-status');}});
const passwordField = $('#account-password');
const passwordToggle = $('#password-toggle');
function setPasswordVisible(visible) {
  passwordField.type = visible ? 'text' : 'password';
  passwordToggle.setAttribute('aria-label', visible ? 'Conceal password' : 'Reveal password');
}
passwordToggle.onclick = () => {
  setPasswordVisible(passwordField.type === 'password');
  passwordField.focus({preventScroll:true});
};
window.addEventListener('pagehide', () => setPasswordVisible(false));
const orbit = document.querySelector('.login-orbit');
if (orbit && window.IntersectionObserver) {
  const observer = new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) return;
    orbit.classList.add('entered');
    observer.disconnect();
  },{threshold:.25});
  observer.observe(orbit);
}
$('#auth-modes').onclick = event => {
  const button = event.target.closest('button[data-mode]'); if (!button) return;
  hideResend();
  mode = button.dataset.mode;
  $('#forgot-password').hidden = mode !== 'login';
  setPasswordVisible(false);
  const signup = mode === 'signup', form = $('#auth-form');
  $('#auth-modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  $('#name-label').hidden = !signup; form.elements.full_name.required = signup;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.elements.password.minLength = signup ? 8 : 1;
  $('#auth-submit').textContent = signup ? 'Create account' : 'Sign in';
  status('#auth-status');
};
// Provider messages can contain internal details. Only display approved copy.
function accountFailure(error, signup) {
  const code = error?.code, http = error?.status;
  if (code === 'over_email_send_rate_limit')
    return 'Too many emails requested. Wait a few minutes before requesting another email.';
  if (http === 429 || /rate_limit/.test(code || ''))
    return 'Too many attempts. Wait a few minutes and retry.';
  if (code === 'email_not_confirmed')
    return 'Open the confirmation link in your email before signing in. Check your spam folder too.';
  if (code === 'invalid_credentials') return 'Email or password is incorrect.';
  if (code === 'email_address_invalid') return 'Enter a valid email address.';
  if (code === 'weak_password') return 'Choose a stronger password with at least 8 characters.';
  if (signup && /sending (?:a )?confirmation email|smtp|email delivery/i.test(error?.message || ''))
    return 'We could not send the confirmation email. Wait a few minutes and try again.';
  if (http === 0 || error?.name === 'TypeError' || error?.name === 'AuthRetryableFetchError')
    return 'Could not reach the account service. Check your connection and try again.';
  if (signup && http >= 500)
    return 'We could not confirm signup. Check your inbox before trying again later.';
  return signup ? 'Could not create your account. Check your details and try again.'
    : 'Could not sign in. Please try again later.';
}
// Keep only a timestamp in tab storage. Never persist the recipient.
const resend = $('#resend-confirmation');
const accountEmail = $('#auth-form').elements.email;
const resendStamp = 'pypath.confirmation.sent';
let resendTimer, sendingConfirmation = false;
function hideResend() {
  clearTimeout(resendTimer);
  resend.hidden = true;
}
accountEmail.addEventListener('input',hideResend);
function refreshResend() {
  clearTimeout(resendTimer);
  const remaining = Math.ceil((Number(sessionStorage.getItem(resendStamp)) + 60000 - Date.now()) / 1000);
  resend.disabled = sendingConfirmation || remaining > 0;
  resend.setAttribute('aria-busy',String(sendingConfirmation));
  $('#resend-wait').textContent = remaining > 0 ? ' (' + remaining + 's)' : '';
  if (!resend.hidden && remaining > 0) resendTimer = setTimeout(refreshResend,1000);
}
function offerResend(email, sent) {
  if (sent) sessionStorage.setItem(resendStamp,String(Date.now()));
  if (accountEmail.value.trim() !== email || sessionUser) return;
  resend.hidden = false;
  refreshResend();
}
resend.onclick = async () => {
  refreshResend();
  if (resend.hidden || resend.disabled || !db || sessionUser || !accountEmail.reportValidity()) return;
  const email = accountEmail.value.trim();
  sendingConfirmation = true;
  refreshResend();
  status('#auth-status','Requesting confirmation email…');
  try {
    const {error} = await db.auth.resend({type:'signup',email,options:{emailRedirectTo:AUTH_RETURN}});
    if (error) throw error;
    sessionStorage.setItem(resendStamp,String(Date.now()));
    if (!resend.hidden) status('#auth-status','If confirmation is needed, you may receive an email shortly. Check your inbox and spam folder.');
  } catch (error) {
    const limited = error?.status === 429 || /rate_limit/.test(error?.code || '');
    if (limited) sessionStorage.setItem(resendStamp,String(Date.now()));
    if (!resend.hidden) status('#auth-status',limited ? accountFailure(error,true)
      : 'Could not request a confirmation email. Check your connection and try again later.',true);
  } finally {
    sendingConfirmation = false;
    refreshResend();
  }
};
$('#auth-form').onsubmit = async event => {
  event.preventDefault();
  setPasswordVisible(false);
  if (!db) return;
  const form = event.currentTarget, email = form.elements.email.value.trim(), password = form.elements.password.value;
  const signup = mode === 'signup', name = form.elements.full_name.value.trim();
  if (signup && !name) { status('#auth-status','Enter your full name.',true); return; }
  hideResend();
  $('#auth-submit').disabled = true; status('#auth-status','Connecting…');
  try {
    const result = signup ? await db.auth.signUp({email,password,options:{data:{full_name:name},
      emailRedirectTo:AUTH_RETURN}}) : await db.auth.signInWithPassword({email,password});
    if (result.error) throw result.error;
    form.elements.password.value='';
    if (!signup && result.data?.session?.user && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const panel = $('#signinPanel');
      panel.classList.add('login-success');
      setTimeout(()=>panel.classList.remove('login-success'),850);
    }
    if (signup && !result.data.session && mode === 'signup') offerResend(email,true);
    status('#auth-status',signup && !result.data.session ? 'Check your email for the confirmation link, then sign in.' : 'Signed in.');
  } catch (error) {
    if (error?.code === 'email_not_confirmed' && mode === 'login') offerResend(email,false);
    status('#auth-status',accountFailure(error, signup),true);
  }
  finally { $('#auth-submit').disabled=false; }
};
$('#logout').onclick = async () => {
  $('#logout').disabled=true;
  try {
    const {error}=await db.auth.signOut({scope:'local'});
    if(error) throw error;
    status('#auth-status','Signed out on this device.');
  } catch { status('#auth-status','Sign out failed. Check your connection and try again.',true); }
  finally { $('#logout').disabled=false; }
};


// Capture the recovery hint before Supabase consumes the URL fragment.
// A fragment alone must never authorize an update to a pre-existing session.
const recoveryURL = AUTH_RETURN;
const resetForm = $('#reset-form'), resetEmail = $('#reset-email'), login = $('#auth-form');
const recoveryDialog = $('#recovery-dialog'), recoveryForm = $('#recovery-form');
const recoveryResult = $('#recovery-result'), cancelRecovery = $('#cancel-recovery');
const nextPassword = $('#new-password'), repeatedPassword = $('#confirm-password');
const sendReset = $('#send-reset'), updatePassword = $('#update-password');
let resetRequest = 0, recoveryUser = null;
function busy(button, value, label) {
  if (!button.dataset.idle) button.dataset.idle = button.textContent;
  button.disabled = value;
  button.setAttribute('aria-busy', String(value));
  button.textContent = value ? label : button.dataset.idle;
}
function resetView(open) {
  hideResend();
  ++resetRequest;
  resetForm.hidden = !open;
  login.hidden = open || Boolean(sessionUser) || !db;
  $('#reset-notice').hidden = true;
  status('#reset-error'); status('#auth-status');
  busy(sendReset,false);
  resetEmail.disabled = false;
  setPasswordVisible(false);
  passwordField.value = '';
  if (open) {
    resetEmail.value = login.elements.email.value.trim();
    resetEmail.focus();
  } else if (!sessionUser) {
    login.elements.email.value = resetEmail.value.trim();
    login.elements.email.focus();
  }
}
$('#forgot-password').onclick = () => {
  if (mode === 'login' && !$('#auth-submit').disabled) resetView(true);
};
$('#back-login').onclick = () => resetView(false);

function recoveryMessage(error, updating) {
  if (error?.status === 429 || /rate_limit/.test(error?.code || ''))
    return 'Too many attempts. Wait a few minutes before trying again.';
  if (error?.code === 'same_password') return 'Choose a password different from your current one.';
  if (error?.code === 'weak_password') return error.message || 'Choose a stronger password.';
  if (/email_address_invalid|validation_failed/.test(error?.code || '') && !updating)
    return 'Enter a valid email address.';
  if (error?.status >= 500 && !updating) return 'Email delivery is unavailable. Please try again later or contact support.';
  if (updating && error?.status === 422) return error.message || 'Choose a stronger password.';
  return updating ? 'Could not update your password. Check your connection and try again.'
    : 'Could not send the reset link. Check your connection or contact support.';
}
resetForm.onsubmit = async event => {
  event.preventDefault();
  if (sendReset.disabled || !resetForm.reportValidity()) return;
  if(Date.now() - Number(sessionStorage.getItem('pypath.reset.sent')) < 60000)
    return status('#reset-error','Wait one minute before requesting another link.',true);
  const request = ++resetRequest;
  status('#reset-error');
  busy(sendReset,true,'Sending…');
  resetEmail.disabled = true;
  try {
    const {error} = await db.auth.resetPasswordForEmail(resetEmail.value.trim(), {redirectTo:recoveryURL});
    if (error) throw error;
    if (request !== resetRequest) return;
    sessionStorage.setItem('pypath.reset.sent',String(Date.now()));
    $('#reset-notice').hidden = false;
  } catch (error) {
    if (request === resetRequest) status('#reset-error',recoveryMessage(error,false),true);
  } finally {
    if (request === resetRequest) {
      busy(sendReset,false);
      sendReset.disabled = !$('#reset-notice').hidden;
      resetEmail.disabled = false;
    }
  }
};
resetEmail.oninput = () => {
  $('#reset-notice').hidden = true;
  sendReset.disabled = false;
  status('#reset-error');
};
function concealRecovery() {
  recoveryForm.reset();
  for (const button of recoveryForm.querySelectorAll('.recovery-eye')) {
    const field = document.getElementById(button.getAttribute('aria-controls'));
    const name = field === nextPassword ? 'new password' : 'confirmation password';
    function reveal(show) {
      field.type = show ? 'text' : 'password';
      button.setAttribute('aria-label',(show ? 'Conceal ' : 'Reveal ') + name);
    }
    reveal(false);
    button.onclick = () => { reveal(field.type === 'password'); field.focus({preventScroll:true}); };
  }
}
window.addEventListener('pagehide',concealRecovery);
function showRecovery(user) {
  restartReset.hidden = true;
  if (!user) sessionStorage.removeItem(resetPending);
  recoveryUser = user?.id || null;
  concealRecovery();
  $('#recovery-title').textContent=recoveryUser?'Set New Password':'Reset link unavailable';
  recoveryForm.hidden = !recoveryUser;
  busy(updatePassword,false);
  cancelRecovery.disabled = false;
  cancelRecovery.textContent = recoveryUser ? 'Cancel and sign out' : 'Close';
  recoveryResult.classList.remove('recovery-success');
  status('#recovery-result', recoveryUser ? '' : 'Your recovery session is unavailable or the account changed. Request a new link from Sign in.', !recoveryUser);
  if (!recoveryDialog.open) recoveryDialog.showModal();
  if (recoveryUser) nextPassword.focus();
}
cancelRecovery.onclick = async () => {
  if (updatePassword.disabled || cancelRecovery.disabled) return;
  if (recoveryUser) {
    cancelRecovery.disabled = true;
    try {
      const {data,error} = await db.auth.getSession();
      if (error) throw error;
      if (data.session?.user.id === recoveryUser) {
        const result = await db.auth.signOut({scope:'local'});
        if (result.error) throw result.error;
      }
    } catch {
      status('#recovery-result','Could not sign out. Check your connection and retry.',true);
      return;
    } finally { cancelRecovery.disabled = false; }
  }
  recoveryUser = null;
  concealRecovery();
  sessionStorage.removeItem(resetPending);
  recoveryDialog.close();
  showAccountPanel();
};
recoveryDialog.addEventListener('cancel', event => { event.preventDefault(); cancelRecovery.click(); });
recoveryForm.onsubmit = async event => {
  event.preventDefault();
  if (!recoveryUser || updatePassword.disabled) return;
  const userId = recoveryUser;
  const password = nextPassword.value;
  if (password.length < 8 || repeatedPassword.value.length < 8 || password !== repeatedPassword.value) {
    status('#recovery-result','Both passwords must match and contain at least 8 characters.',true);
    repeatedPassword.focus();
    return;
  }
  busy(updatePassword,true,'Updating…');
  cancelRecovery.disabled = true;
  status('#recovery-result');
  try {
    const {data,error} = await db.auth.getUser();
    if (error) throw error;
    if (!data.user || data.user.id !== userId || recoveryUser !== userId) return showRecovery(null);
    const result = await db.auth.updateUser({password});
    if (result.error) throw result.error;
    if (result.data.user?.id !== userId || recoveryUser !== userId) return showRecovery(null);
    sessionStorage.removeItem(resetPending);
    recoveryUser = null;
    concealRecovery();
    recoveryForm.hidden = true;
    recoveryResult.classList.add('recovery-success');
    status('#recovery-result','Password updated. You’re signed in!');
    // Supabase already established the session when it verified the recovery link.
    await sleep(1300);
    recoveryDialog.close();
    showAccountPanel();
  } catch (error) {
    if ([401,403].includes(error?.status) || /session_not_found|bad_jwt|otp_expired/.test(error?.code || ''))
      return showRecovery(null);
    status('#recovery-result',recoveryMessage(error,true),true);
  } finally {
    busy(updatePassword,false);
    cancelRecovery.disabled = false;
  }
};

// Read the callback synchronously, before any feature creates the shared client.
// Claim ?code here so detectSessionInUrl cannot redeem the same one-time code.
// Leave implicit tokens in the fragment for the SDK to validate and remove.
// This tab marker is only a notice. Never authorize a password change from it.
const resetPending = 'pypath.reset.incomplete';
function recoveryFailure(error) {
  if (error?.code === 'flow_state_expired')
    return 'Your verification session expired. Start again and open the newest link promptly.';
  if (error?.code === 'otp_expired')
    return 'This email link expired or was already used. Request a fresh link.';
  if (error?.status === 429 || /rate_limit/.test(error?.code || ''))
    return recoveryMessage(error, false);
  // Older SDK versions may report a missing verifier only in the message.
  if (['bad_code_verifier','code_verifier_not_found','pkce_code_verifier_not_found'].includes(error?.code) ||
      /code[ _-]?verifier/i.test(error?.message || ''))
    return 'We could not match this link to your request. Request a new link and open it on the same device in the same browser and profile.';
  if (error?.code === 'flow_state_not_found')
    return 'The verification session is no longer available. Request a new link and open it in the same browser and profile.';
  if (error?.status === 400 || ['bad_oauth_callback','bad_oauth_state','validation_failed'].includes(error?.code))
    return 'We could not validate this link. Open the complete link from your newest email or request a fresh link.';
  if ([401,403].includes(error?.status))
    return 'Your session is unavailable. Request a new link from Sign in.';
  return 'Could not verify the email link. Check your connection and request a fresh link.';
}
// One startup promise per document. A retry always starts a fresh request.
const verificationProgress = $('#verification-progress');
const restartReset = $('#restart-reset');
function showAccountPanel(){
  // Returning from a recovery dialog can land on the bare home route.
  if(document.body.classList.contains('home-view')){
    history.replaceState(history.state,'',location.pathname+'#account');
    document.body.classList.remove('home-view');
  }
  $('#account').scrollIntoView();
}
let recoveryTask;
function watchRecovery() {
  return recoveryTask ??= initializeRecovery();
}
restartReset.onclick = () => {
  cancelRecovery.click();
  if (db && !sessionUser) resetView(true);
};
function recoveryProblem(message, title = 'Reset link unavailable') {
  showRecovery(null);
  $('#recovery-title').textContent = title;
  status('#recovery-result',message,true);
  // applySession enables the appropriate action once account state is known.
  restartReset.hidden = false;
  restartReset.disabled = true;
}
async function initializeRecovery() {
  const query = new URLSearchParams(window.location.search);
  const code = query.get('code');
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const type = fragment.get('type') || query.get('type');
  // An explicit email failure takes priority over an earlier Google attempt.
  const errorCode = fragment.get('error_code') || query.get('error_code');
  const expiry = ['otp_expired','flow_state_expired'].includes(errorCode);
  const explicitError = expiry || (type === 'recovery' &&
    (errorCode || fragment.has('error') || query.has('error')));
  const recentGoogle = Date.now()-Number(sessionStorage.getItem(pendingGoogle)) < 900000;
  if (explicitError) {
    sessionStorage.removeItem(pendingGoogle);
    sessionStorage.removeItem(resetPending);
    history.replaceState(null,'',location.pathname+'#account');
    const message = recoveryFailure({code:errorCode});
    if (type === 'recovery') return recoveryProblem(message);
    status('#auth-status',message,true);
    showAccountPanel();
    return;
  }
  if (!type && (fragment.has('provider_token') || (!code && recentGoogle &&
      (fragment.has('access_token') || fragment.has('error') || query.has('error'))))) {
    sessionStorage.removeItem(pendingGoogle);
    if(fragment.has('error') || query.has('error')){
      history.replaceState(null,'',location.pathname+'#account');
      status('#auth-status','Google sign-in was cancelled or could not be completed.',true);
    }
    return;
  }
  const token = fragment.get('access_token');
  if (!code && type !== 'recovery') {
    if (!type && !fragment.has('access_token') && sessionStorage.getItem(resetPending)) {
      sessionStorage.removeItem(resetPending);
      const message = 'Email verification was interrupted. For a password reset, request a new link. If signed in, sign out first.';
      status('#auth-status',message,true);
      recoveryProblem(message,'Verification interrupted');
    }
    return;
  }
  sessionStorage.setItem(resetPending, type === 'recovery' ? 'reset' : 'email');
  if (code) {
    query.delete('code');
    // Strip the consumed hint too, so reload cannot start a second callback.
    let hash = location.hash;
    if (type === 'recovery') {
      query.delete('type');
      if (fragment.has('type')) {
        fragment.delete('type');
        hash = fragment.toString() ? '#' + fragment : '';
      }
    }
    const search = query.toString();
    history.replaceState(history.state, '', location.pathname + (search ? '?' + search : '') + hash);
  }
  const clean = () => history.replaceState(history.state, '', location.pathname + '#account');
  const fail = message => {
    verificationProgress.close();
    clean();
    recoveryProblem(message);
  };
  try {
    $('#verification-label').textContent = type === 'recovery'
      ? 'Verifying your reset link…' : 'Verifying your email link…';
    $('#verification-hint').textContent='Keep this page open. If the connection stalls, close this notice and start again from Sign in.';
    verificationProgress.showModal();
    db = await getClient();
    let initialReady, recoveryReady;
    const initialized = new Promise(resolve => { initialReady = resolve; });
    const recovered = new Promise(resolve => { recoveryReady = resolve; });
    let eventUser = null, listening = true;
    // Keep callbacks synchronous. Supabase serializes Auth calls under a lock.
    db.auth.onAuthStateChange((event, session) => {
      if (recoveryUser && event !== 'INITIAL_SESSION' && session?.user?.id !== recoveryUser)
        showRecovery(null);
      if (!listening) return;
      if (event === 'INITIAL_SESSION') initialReady();
      if (event === 'PASSWORD_RECOVERY' && session?.user &&
          (!token || token === session.access_token)) {
        eventUser = session.user;
        recoveryReady();
        initialReady();
      }
    });

    let exchanged = null, exchangeError = null, recoveryExchange = false;
    if (code) {
      const result = await db.auth.exchangeCodeForSession(code);
      exchanged = result.data?.session;
      exchangeError = result.error;
      recoveryExchange = result.data?.redirectType?.toLowerCase() === 'recovery';
    }
    // INITIAL_SESSION may be empty or describe the previous user. Wait for
    // the SDK to settle and read the stored session after any code exchange.
    let current = await db.auth.getSession();
    await initialized;
    const matches = session => Boolean(session?.user && (
      code ? exchanged?.user?.id === session.user.id :
      (token && session.access_token === token) || eventUser?.id === session.user.id
    ));
    // A URL hint indicates intent only. Allow the SDK to deliver a delayed
    // recovery event for the exchanged account without redeeming the code again.
    const possibleReset = code && !exchangeError && !recoveryExchange &&
      (type === 'recovery' || (!type && !recentGoogle && !exchanged?.provider_token));
    const needsEvent = possibleReset ? !eventUser : !code && !matches(current.data?.session);
    if (!current.error && needsEvent) {
      // Older SDKs dispatch recovery on the next task after initialization.
      // The timer bounds only the extra event wait, never the network request.
      let timer;
      await Promise.race([recovered, new Promise(resolve => { timer = setTimeout(resolve, 1500); })]);
      clearTimeout(timer);
      current = await db.auth.getSession();
    }
    listening = false;
    if (exchangeError || current.error) {
      const message = recoveryFailure(exchangeError || current.error);
      if (type === 'recovery' || recoveryExchange || eventUser) return fail(message);
      sessionStorage.removeItem(resetPending);
      clean();
      status('#auth-status',message,true);
      return;
    }
    if (code && eventUser && eventUser.id !== exchanged?.user?.id)
      return fail('The account changed. Request a new password reset link.');
    if (!eventUser && !recoveryExchange && (code || type !== 'recovery')) {
      sessionStorage.removeItem(resetPending);
      clean();
      if (possibleReset) {
        const message = type === 'recovery'
          ? 'We could not confirm this link was for a password reset.'
          : 'Email link processed. No password was changed.';
        status('#auth-status', message + ' If you need a reset, sign out if signed in, then choose Forgot password? to request a new link.');
        const notice = $('#auth-status');
        notice.tabIndex = -1;
        notice.focus();
      }
      return;
    }
    const session = current.data?.session;
    if (!matches(session))
      return fail('Could not verify this reset link. Open the complete link from your latest email or request a new one.');
    // Retry only the read-only identity check, never the email code exchange.
    let verified = await db.auth.getUser();
    if (verified.error && (!verified.error.status || verified.error.status >= 500)) {
      await new Promise(resolve => setTimeout(resolve, 400));
      verified = await db.auth.getUser();
    }
    if (verified.error) return fail(recoveryFailure(verified.error));
    if (verified.data.user?.id !== session.user.id)
      return fail('The account changed. Request a new password reset link.');
    clean();
    verificationProgress.close();
    showRecovery(verified.data.user);
  } catch {
    fail('Could not complete recovery. Check your connection and request a fresh link.');
  } finally {
    verificationProgress.close();
  }
}
const recoveryStartup = watchRecovery();

// The terminal simulates a health response. The request lab steps through a worked example.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
async function runTerminal() {
  const button = $('#run'), out = $('#terminal-result');
  if (button.disabled) return;
  button.disabled = true; out.textContent = 'GET /health\nAwaiting response…';
  try {
    const status=200,data={status:'ready'}; // Teaching simulation, no network request.
    if (!reduced.matches) await sleep(350);
    const response='HTTP ' + status + ' OK\n' + JSON.stringify(data);
    for(let n=1;n<response.length && !reduced.matches;n+=2){
      out.textContent=response.slice(0,n);
      await sleep(22);
    }
    out.textContent=response;
  } catch {
    out.textContent = 'Request failed. Check your connection and try again.';
  }
  out.classList.remove('reveal'); void out.offsetWidth; out.classList.add('reveal');
  button.disabled = false;
}
$('#run').onclick = runTerminal; runTerminal();
const trace = [
  ['01 · Client','GET /lessons/1','The browser requests the first lesson.'],
  ['02 · Server','lesson = lessons.get(1)','The server looks up the lesson by ID.'],
  ['03 · Response','200 OK  {"title": "Variables and data types"}','The browser reads the JSON and displays the lesson title.'],
];
let step = 0;
function traceStep() {
  $('#trace-stage').textContent=trace[step][0]; $('#trace-code').textContent=trace[step][1]; $('#trace-info').textContent=trace[step][2];
  $('.flow').dataset.step=String(step); $('#trace-next').textContent=step===2?'Replay request ↺':'Next step →';
  $('.trace').classList.remove('reveal'); void $('.trace').offsetWidth; $('.trace').classList.add('reveal');
}
$('#trace-next').onclick=()=>{step=(step+1)%trace.length;traceStep();}; traceStep();

async function start() {
  catalog=baseline; renderCatalog(); drawResources(); routeLesson();
  try {
    await recoveryStartup;
    db=await getClient();
    syncResources();
    // Do not await database calls inside the SDK's auth callback.
    let seen;
    db.auth.onAuthStateChange((_event,session)=>{
      const id=session?.user?.id || null;
      if (id===seen && _event!=='USER_UPDATED') return; seen=id;
      setTimeout(()=>{ if (seen===id) applySession(session?.user || null).catch(()=>status('#auth-status','Unable to read account permissions.',true)); },0);
    });
    window.addEventListener('focus',refreshCloud);
    window.addEventListener('focus',syncResources);
    window.addEventListener('online',refreshCloud);
  } catch {
    if (!restartReset.hidden && restartReset.disabled) {
      restartReset.hidden = true;
      status('#recovery-result', recoveryResult.textContent + ' Reconnect and reload to request a new link.', true);
    }
    status('#auth-status','Unable to connect to Supabase. Reload to retry.',true);
  }
}
// Shared lazy editor engine. Keep the lesson and scratch buffers independent.
let engine;
function loadEngine(){
  if(engine)return engine;
  engine=(async()=>{
    const base='https://cdn.jsdelivr.net/npm/codemirror@5.65.16/';
    const sheet=document.createElement('link');
    sheet.rel='stylesheet';sheet.href=base+'lib/codemirror.css';
    document.head.prepend(sheet);
    for(const path of ['lib/codemirror','mode/python/python','addon/edit/closebrackets','addon/selection/active-line']){
      await new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=base+path+'.js';script.onload=resolve;script.onerror=reject;
        document.head.append(script);
      });
    }
  })();
  return engine;
}
function createWorkspace(dialog, input, run, output, reset, clear, cursor) {
  const note=make('small','Browser Python · 60s limit · no server or interactive input. Run only trusted code. Ctrl + M releases Tab.','fine');
  output.after(note);
  let cm, worker, timer, pendingCheck, tabMoves=false;
  const busy=value=>output.setAttribute('aria-busy',String(value));
  let original=input.value;
  function stop(reason='Check stopped. Select Check solution to retry.'){
    const interrupted=pendingCheck;
    pendingCheck=null;
    interrupted?.(reason);
    busy(false);clearTimeout(timer);
    worker?.terminate();
    worker=null;
    run.textContent='\u25b6 Run Code';
  }
  function value(){return cm ? cm.getValue() : input.value;}
  function setValue(code){
    input.value=code;
    if(cm){cm.setValue(code);cm.clearHistory();}
  }
  function execute(extra,onResult,onFailure){
    if(worker){
      stop();
      if(!onFailure){output.textContent='Stopped.';return;}
    }
    pendingCheck=onFailure;
    busy(true);output.textContent='Loading Python...';
    const finish=(text,reason)=>{output.textContent=text;stop(reason);};
    try {
      const task=new Worker('./python-worker.js?v=assessed');
      worker=task;
      run.textContent='Stop';
      task.onmessage=event=>{
        if(task!==worker)return;
        const {done,text}=event.data;
        if(done){
          const returned=event.data.result!==undefined;
          if(returned)pendingCheck=null;
          finish(text,'No check result. Review the Python output, then select Check solution to retry.');
          if(returned&&typeof onResult==='function')onResult(event.data.result);
        }
        else output.textContent=text;
        output.scrollTop=output.scrollHeight;
      };
      task.onerror=()=>{if(task===worker)finish('Python could not load. Please retry.','Python could not load. Reconnect and select Check solution to retry.');};
      timer=setTimeout(()=>{if(task===worker)finish('Execution timed out.','Checks timed out after 60 seconds. Check your connection or code, then select Check solution to retry.')},60000);
      task.postMessage(value()+(typeof extra==='string'?extra:''));
    }catch{finish('Could not start Python. Please retry.','Python could not start. Select Check solution to retry.');}
  }
  async function mount(){
    if(!cm){
      input.classList.add('loading-editor');
      try{await loadEngine();}catch{note.textContent='Plain editor · 60s limit · only run trusted code.';return;}
      finally{input.classList.remove('loading-editor');}
    }
    if(!input.closest('dialog')?.open)return;
    if(!cm && window.CodeMirror){
      cm=CodeMirror.fromTextArea(input,{
        mode:'python',theme:'pypath',lineNumbers:true,styleActiveLine:true,
        autoCloseBrackets:true,indentUnit:4,tabSize:4,smartIndent:true,indentWithTabs:false,
        ariaLabel:'Python editor', extraKeys:{
          'Ctrl-Enter':execute,'Cmd-Enter':execute,
          'Ctrl-M':()=>{tabMoves=!tabMoves;note.textContent=tabMoves?'Tab moves focus. Ctrl + M restores indentation.':'Tab indents. Ctrl + M releases Tab.';},
          Tab:view=>tabMoves?CodeMirror.Pass:view.somethingSelected()?view.indentSelection('add'):view.execCommand('insertSoftTab'),
          'Shift-Tab':view=>tabMoves?CodeMirror.Pass:view.indentSelection('subtract'),
          Esc:()=>input.closest('dialog').close()
        }
      });
      if(cursor)cm.on('cursorActivity',view=>{
        const pos=view.getCursor();
        cursor.textContent='Ln '+(pos.line+1)+', Col '+(pos.ch+1);
      });
    }
    cm?.refresh();
    if(studio.open)cm?.focus();
  }
  run.onclick=execute;
  reset.onclick=()=>{stop();setValue(original);};
  clear.onclick=()=>{output.textContent='';};
  dialog.addEventListener('close',()=>{
    if(worker)output.textContent='Stopped.';
    stop();
  });
  window.addEventListener('load',()=>{if(dialog.open)mount();});
  return {mount,value,execute,stop,load(code,draft){
    stop();
    original=code;
    setValue(draft??code);
    requestAnimationFrame(mount);
  }};
}
// One physical editor and worker, moved between the lesson and scratch dialog.
const studio=$('#studio'),panel=$('.play'),dock=panel.parentElement;
const practice=createWorkspace($('#lesson-dialog'),$('#python'),$('#execute'),$('#output'),$('#reset-code'),$('#clear-output'),$('#cursor'));
const scratchDefault='def greet(name):\n    return f"Hello, {name}!"\n\nprint(greet("PyPath"))';
let scratchText=scratchDefault;
function closeStudio(){
  if(panel.parentElement!==studio)return;
  scratchText=practice.value();
  practice.stop();dock.append(panel);
  $('#filename').textContent='practice.py';
}
studio.addEventListener('close',closeStudio);
function openStudio(){
  if(studio.open)return;
  studio.append(panel);$('#filename').textContent='main.py';
  $('#challenge').hidden=true;
  studio.showModal();
  practice.load(scratchDefault,scratchText);
  $('#output').textContent='Ready · Ctrl / Cmd + Enter to run';
}
document.querySelectorAll('[data-studio]').forEach(button=>button.onclick=openStudio);
$('#studio-close').onclick=()=>studio.close();
$('#studio-copy').onclick=async event=>{
  const button=event.currentTarget;
  try{await navigator.clipboard.writeText(practice.value());button.textContent='Copied';}
  catch{button.textContent='Copy failed';}
  setTimeout(()=>button.textContent='Copy',1600);
};
if(new URLSearchParams(location.search).get('editor')==='1')openStudio();

function setupBatch(lesson){
  const {quiz,hints,sample}=lesson.assessment;
  $('#challenge').hidden=false;
  $('#challenge').open=false;
  $('#task').textContent='Add def solve(n): below the example. '+lesson.practice+' Example input '+JSON.stringify(sample[0])+' → '+JSON.stringify(sample[1]);
  let level=0;
  const hint=$('#hint'),clue=$('#clue');
  clue.hidden=true;
  hint.textContent='Hint 1 of 3';
  hint.onclick=()=>{
    level=level%3+1;
    clue.hidden=false;
    clue.textContent=hints.slice(0,level).join(' · ');
    hint.textContent=level===3?'Restart hints':'Hint '+(level+1)+' of 3';
  };
  const score=$('#score');
  score.textContent='Sign in for hidden checks. Guests can run the example case.';
  $('#grade').onclick=async()=>{
    const epoch=userEpoch;
    let inputs=[sample[0]];
    if(sessionUser){
      score.textContent='Loading cases…';
      try{
        const {data,error}=await db.rpc('pypath_inputs',{topic:lesson.id});
        if(error||!Array.isArray(data)||data.length<4)throw Error();
        inputs=data;
      }catch{score.textContent='Cannot load checks. Reconnect and retry.';return;}
    }
    if(epoch!==userEpoch||activeLesson?.id!==lesson.id)return;
    practice.stop();
    score.textContent='Running checks…';
    // Data is encoded twice so quotes and escapes cannot change the Python program.
    practice.execute(`
import json
_batch_inputs=json.loads(${JSON.stringify(JSON.stringify(inputs))})
_batch_results=[solve(x) for x in _batch_inputs]
json.dumps(_batch_results,allow_nan=False)
`,result=>{
      if(epoch!==userEpoch||activeLesson?.id!==lesson.id)return;
      try{
        const values=JSON.parse(result);
        if(!sessionUser){
          const normalize=x=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort()):x;
          score.textContent=JSON.stringify(normalize(values[0]))===JSON.stringify(normalize(sample[1]))?'Example passed. Sign in for hidden checks.':'Example failed. Check the hints.';
          return;
        }
        grade(lesson.id,'exercise',values,false,epoch);
      }catch{score.textContent='Return a JSON-compatible value from solve(n).';}
    },message=>{
      if(epoch===userEpoch&&activeLesson?.id===lesson.id)score.textContent=message;
    });
  };
  $('#quiz').hidden=false;
  $('#question').textContent='Lesson quiz · Pass with 4 of 5';
  $('#feedback').textContent='';
  const box=$('#options');
  box.replaceChildren();
  const publicLesson=baseline.find(row=>row.id===lesson.id && row.slug);
  const answers=Array(5).fill(null);
  const notes=[];
  const submit=make('button','Check answers','primary');
  submit.type='button';
  quiz.forEach((q,i)=>{
    const group=make('fieldset',undefined,'batch-question');
    group.append(make('legend',(i+1)+'. '+q.prompt));
    q.options.forEach((option,j)=>{
      const label=make('label'),radio=make('input');
      radio.type='radio';radio.name='question-'+i;radio.value=j;
      radio.onchange=()=>{
        answers[i]=j;
        notes.forEach(note=>{note.textContent='';delete note.dataset.result});
        $('#feedback').textContent='';
      };
      label.append(radio,document.createTextNode(option));group.append(label);
    });
    notes[i]=make('p');
    group.append(notes[i]);box.append(group);
    if(publicLesson) report(notes[i],'question',publicLesson.slug+'-q'+(i+1),
      publicLesson.title+' - Question '+(i+1),'lessons/'+publicLesson.slug+'.html');
  });
  submit.onclick=()=>{
    if(answers.includes(null)){$('#feedback').textContent='Answer every question first.';return;}
    let hits=0;
    quiz.forEach((q,i)=>{
      const right=q.key===answers[i];
      if(right)hits++;
      notes[i].dataset.result=right?'correct':'review';
      notes[i].textContent=(right?'Correct. ':'Answer: '+q.options[q.key]+'. ')+q.why;
    });
    grade(lesson.id,'quiz',[...answers],hits>=4,userEpoch,hits*20+'% · ');
  };
  box.append(submit);
}

function setupPractice(lesson){
  $('#score').textContent='';
  $('#hint').textContent='Show hint';
  $('#challenge summary').textContent=lesson.assessment?'Graded lesson exercise':'Graded phase exercise';
  if(lesson.assessment){
    practice.load(lesson.starter_code,drafts.get(localKey(lesson.id)));
    $('#output').textContent='Output will appear here.';
    setupBatch(lesson);
    return;
  }
  const challenge=challenges[catalog.find(x=>x.id===lesson.parent_id)?.position-1];
  $('#challenge').hidden=!challenge;
  $('#challenge').open=false;
  if(challenge){
    const [task,hint,cases]=challenge;
    $('#task').textContent='Add def solve(n): to the editor. '+task;
    $('#clue').hidden=true;
    $('#hint').onclick=()=>{ $('#clue').textContent=hint;$('#clue').hidden=false; };
    $('#grade').onclick=()=>{
      const epoch=userEpoch;
      practice.execute(`
import json
_cases=json.loads('${JSON.stringify(cases)}')
_passed=0
_answers=[]
for _n, _want in _cases:
    _got=solve(_n)
    _answers.append(_got if type(_got)==type(_want) else {'invalid':True})
    if type(_got)==type(_want) and _got==_want:
        _passed+=1
    else:
        print('For', _n, 'expected', repr(_want), 'received', repr(_got))
print(f'{_passed}/{len(_cases)} passed')
json.dumps(_answers,allow_nan=False)
`,result=>{
        try{
          const values=JSON.parse(result);
          grade(lesson.id,'exercise',values,JSON.stringify(values)===JSON.stringify(cases.map(c=>c[1])),epoch);
        }catch{status('#mark-status','Exercise did not return valid answers.',true);}
      });
    };
  }
  const start=lesson.starter_code || 'print("Hello, Python!")';
  practice.load(start,drafts.get(localKey(lesson.id)));
  $('#output').textContent='Output will appear here.';
  $('#quiz').hidden=!lesson.quiz_question;
  $('#question').textContent=lesson.quiz_question || '';
  $('#options').replaceChildren();
  $('#feedback').textContent='';
  for(const choice of lesson.quiz_options || []){
    const button=make('button',choice,'secondary');
    button.type='button';
    button.onclick=()=>{
      const correct=choice===lesson.correct_answer;
      grade(lesson.id,'quiz',[choice],correct,userEpoch);
    };
    $('#options').append(button);
  }
}
function notebook(item){
  const id=item.id, memo=$('#memo');
  const get=()=>cached('shelf',{})[id]||{};
  function change(patch){
    remember('shelf',{...cached('shelf',{}),[id]:{...get(),...patch}});
    if('due' in patch)notebookSync?.put('lesson/'+id+'/review',patch);
    else for(const [key,value] of Object.entries(patch))notebookSync?.put('lesson/'+id+'/'+key,value);
    shelf();label();
  }
  function label(){
    $('#bookmark').textContent=get().star?'Remove bookmark':'Bookmark';
    $('#card-add').disabled=Boolean(get().due);
    $('#card-status').textContent=get().due?'Review on '+new Date(get().due).toLocaleDateString():'';
  }
  label();
  memo.value=get().note||'';
  memo.oninput=()=>change({note:memo.value});
  $('#bookmark').onclick=()=>change({star:!get().star});
  $('#card-add').onclick=()=>change({due:Date.now(),interval:0});
}
function shelf(){
  const items=cached('shelf',{}),saved=$('#saved'),due=$('#due');
  $('#local-plan').hidden=Boolean(sessionUser);
  $('#planner-nav').replaceChildren('Study planner');
  if(!sessionUser)$('#planner-nav').append(make('small','saved on this device only'));
  $('#guest-offer').hidden=!sessionUser || Boolean(localStorage.getItem(localKey('imported'))) ||
    !(localStorage.getItem('pypath1')||JSON.parse(localStorage.getItem('pypath.marks.guest')||'[]').length);
  $('#planner-nav').href='PyPath.html?'+(sessionUser?'student':'guest')+'=1#planner';
  document.querySelectorAll('[data-plan]').forEach(link=>{
    link.href='PyPath.html?'+(sessionUser?'student':'guest')+'=1#'+link.dataset.plan;
  });
  $('#plan-day').href='PyPath.html?'+(sessionUser?'student':'guest')+'=1#planner';
  saved.replaceChildren();due.replaceChildren();
  for(const item of catalog.filter(x=>x.kind==='lesson')){
    const record=items[item.id];if(!record)continue;
    if(record.star||record.note)saved.append(lessonLink(item),make('p',record.note||''));
    if(!record.due||record.due>Date.now())continue;
    const card=make('details');
    card.append(make('summary',item.quiz_question||item.title),make('p',item.correct_answer||item.body));
    for(const [text,days] of [['Again · tomorrow',1],['Remembered',Math.min(90,(record.interval||1)*2)]]){
      const btn=make('button',text,'secondary');
      btn.onclick=()=>{
        record.interval=days;record.due=Date.now()+days*86400000;
        notebookSync?.put('lesson/'+item.id+'/review',{due:record.due,interval:days});
        remember('shelf',items);shelf();
      };
      card.append(btn);
    }
    due.append(card);
  }
  if(!saved.children.length)saved.textContent='Bookmark a lesson or add a note to find it here. ';
  if(!due.children.length)due.textContent='No cards due. Create one in any lesson.';
}
const homeTitle='PyPath — Python Backend Developer Hub';
const description=document.querySelector('meta[name=description]');
const homeDescription='Learn Python backend development from fundamentals to deployment with @@lessons@@ lessons, exercises and guided projects.';
function updateSocial(){
  for(const name of ['og:title','twitter:title','og:description','twitter:description','og:url']){
    const tag=document.querySelector('meta[property="'+name+'"],meta[name="'+name+'"]');
    if(tag)tag.content=name.endsWith('title')?document.title:name.endsWith('url')?document.querySelector('link[rel=canonical]').href:description.content;
  }
}
function homeMeta(){
  document.title=homeTitle;
  description.content=homeDescription;
  document.querySelector('link[rel=canonical]').href=PUBLIC_ROOT;
  updateSocial();
}
const paths=new Map(baseline.filter(x=>x.kind==='lesson').map(x=>{
  const slug=x.slug||x.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  return [x.id,'lessons/'+slug+(CLEAN_URLS?'':'.html')];
}));
const lessonURL=id=>paths.get(id)||'./?lesson='+encodeURIComponent(id);
const routeId=()=>[...paths].find(([,path])=>location.pathname.replace(/\.html$/,'')===new URL(path,SITE_ROOT).pathname.replace(/\.html$/,''))?.[0]||new URLSearchParams(location.search).get('lesson');
const lastKey=()=> 'pypath.last.'+(sessionUser?.id||'guest');
const viewer=$('#lesson-dialog');
const drafts=new Map();
function stashDraft(){
  if(activeLesson && panel.parentElement===dock)drafts.set(localKey(activeLesson.id),practice.value());
}
viewer.addEventListener('close',stashDraft);
function resumeLesson(){
  const last=catalog.find(x=>x.id===localStorage.getItem(lastKey()));
  $('#resume').hidden=!last;
  if(last) $('#resume').href=lessonURL(last.id);
}
function lessonLink(item,label=item.title){
  const link=make('a',label,'inline');
  link.href=lessonURL(item.id);
  link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    $('#lookup').close();studio.close();closeStudio();$('#award').close();
    history.pushState(null,'',link.href);
    routeLesson();
  };
  return link;
}
function routeLesson(){
  const item=catalog.find(x=>x.kind==='lesson'&&x.id===routeId());
  if(!item){
    if(viewer.open)viewer.close();
    homeMeta();
    if(routeId())status('#course-status','Lesson unavailable. Try the roadmap or reconnect.',true);
    return;
  }
  openLesson(item);
  viewer.scrollTop=0;
  $('#lesson-title').focus({preventScroll:true});
}
function decorateLesson(item){
  document.title=item.title+' · PyPath';
  document.querySelector('link[rel=canonical]').href=new URL(lessonURL(item.id),PUBLIC_ROOT).href;
  document.querySelector('meta[name=description]').content=item.body;updateSocial();
  localStorage.setItem(lastKey(),item.id);
  resumeLesson();
  const phase=catalog.find(x=>x.id===item.parent_id);
  const home=make('a','Home','inline'),back=make('button',phase?.title||'Roadmap','secondary');
  home.href='./';
  back.onclick=()=>{
    document.dispatchEvent(new CustomEvent('pypath:study-panel',{detail:'Backend'}));
    filter='All';$('#find-topic').value='';$('#levels button').click();
    viewer.close();
    const target=[...document.querySelectorAll('.phase')].find(x=>x.dataset.id===item.parent_id);
    if(target){target.open=true;target.querySelector('summary').focus();}
  };
  $('#crumbs').replaceChildren(home,' › ',back,' › ',item.title);
  const list=catalog.filter(x=>x.kind==='lesson'&&x.parent_id===item.parent_id).sort(sorted);
  const i=list.indexOf(item);
  $('#adjacent').replaceChildren();
  for(const [name,file,slug] of repos)if(slug&&slug===item.slug){
    const a=make('a','Related repo · '+name,'secondary');
    a.href='repos/'+file;
    $('#adjacent').append(a);
  }
  if(item.assessment){
    const related=catalog.find(x=>x.slug===item.assessment.related);
    if(related)$('#adjacent').append(lessonLink(related,'Related · '+related.title));
    return;
  }
  if(i>0)$('#adjacent').append(lessonLink(list[i-1],'← '+list[i-1].title));
  if(list[i+1])$('#adjacent').append(lessonLink(list[i+1],list[i+1].title+' →'));
}
viewer.addEventListener('close',()=>{
  if(!viewer.open && routeId()){
    history.replaceState(null,'','./'+(location.hash||'#roadmap'));
    document.querySelector('link[rel=canonical]').href=PUBLIC_ROOT;
    homeMeta();
  }
});
window.addEventListener('popstate',routeLesson);
const lookup=$('#lookup'), search=$('#lookup-input');
function results(){
  const box=$('#matches'),term=normalize(search.value);
  box.replaceChildren();
  for(const hub of document.querySelectorAll('#technology-search a')){
    if((term||!hub.dataset.topic)&&normalize(hub.textContent).includes(term))box.append(hub.cloneNode(true));
  }
  for(const x of [...catalog,...directory]){
    if(!normalize([x.title,x.description,x.body,x.category].join(' ')).includes(term))continue;
    const link=x.kind==='lesson'?lessonLink(x):x.kind==='phase'?make('button',x.title,'secondary'):resourceLink(x);
    if(x.kind==='lesson'||x.kind==='phase'){
      const type=x.kind==='phase'?'Phase':'Lesson';
      link.append(make('small',' · Backend · '+type,'search-kind'));
    }
    if(x.kind==='phase')link.onclick=()=>{
      lookup.close();viewer.close();$('#find-topic').value=x.title;$('#levels button').click();location.hash='roadmap';
    };
    box.append(link);
  }
  for(const [name,file,slug,topic] of repos){
    if(!normalize([name,topic,slug,'repo'].join(' ')).includes(term))continue;
    const a=make('a',name+' · '+(slug?'Learning repo':'Library source'),'secondary');
    a.href='repos/'+file;
    box.append(a);
  }
  for(const entry of document.querySelectorAll('nav [data-guide],#reference details,#visual article,[data-plan],#guide a[href="projects/"],#labs article')){
    if(!normalize(entry.textContent+" "+(entry.dataset.guide||"")).includes(term))continue;
    if(entry.matches('a')){box.append(entry.cloneNode(true));continue;}
    const label=entry.querySelector('summary,h3').textContent;
    const jump=make('button',label,'secondary');
    jump.onclick=()=>{
      lookup.close(); viewer.close(); studio.close();
      if(document.body.classList.contains('home-view'))location.hash=entry.closest('section[id]')?.id||'guide';
      if(entry.matches('details'))entry.open=true;
      entry.scrollIntoView({block:'center'});entry.querySelector('summary,button')?.focus({preventScroll:true});
    };
    box.append(jump);
  }
  if(!box.children.length)box.textContent='No matches.';
}
search.addEventListener('keydown',event=>{
  if(event.key==='Escape'){event.preventDefault();lookup.close();}
});
search.oninput=results;
$('#lookup-close').onclick=()=>lookup.close();
$('#search-all').onclick=()=>{results();lookup.showModal();search.focus();search.select();};
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!recoveryDialog.open){
    e.preventDefault();$('#search-all').click();
  }
});
window.pyLanguage.refresh();
start();
if(new URLSearchParams(location.search).get('search')==='1')$('#search-all').click();

// Observe dynamically generated cards without hiding content when motion is reduced.
if(!reduced.matches && 'IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      entry.target.classList.add('arrive');
      reveal.unobserve(entry.target);
    }
  });
  for(const list of [$('#phases'),$('#resources-list')]){
    const watch=()=>Array.from(list.children).forEach(card=>reveal.observe(card));
    new MutationObserver(watch).observe(list,{childList:true});
    watch();
  }
}

async function shareAward(enabled){
  const owner=sessionUser?.id;
  if(!owner)return;
  const box=$('#share-result');
  box.textContent='Saving…';
  try{
    const {data,error}=await db.rpc('pypath_share',{enabled});
    if(owner!==sessionUser?.id)return;
    if(error)throw error;
    if(!data){box.textContent='Claim your certificate first.';return;}
    if(!enabled){box.textContent='Your public profile is disabled.';return;}
    const url=new URL(CLEAN_URLS ? 'profile' : 'profile.html', SITE_ROOT);
    url.searchParams.set('id',data);
    const link=make('a',url.href,'inline');link.href=url.href;
    box.replaceChildren(link);
  }catch{box.textContent='Unable to change sharing. Please retry.';}
}
$('#publish').onclick=()=>shareAward(true);
$('#unpublish').onclick=()=>shareAward(false);

if('serviceWorker' in navigator){
  navigator.serviceWorker.register(new URL('sw.js',SITE_ROOT),{scope:SITE_ROOT,updateViaCache:'none'}).catch(()=>console.warn('Offline reading unavailable.'));
}

if(location.hash==='#verification')$('#verification').open=true;
