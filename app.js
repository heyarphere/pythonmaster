import {external,loadResources,showDiagram} from './hub.js';
import {configured, getClient, pages} from './supabase-client.js';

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
let activeLesson = null, cloudCatalog = false, progressReady = false, marking = false;
let userEpoch = 0, refreshEpoch = 0, mode = 'login';
const sorted = (a,b) => a.position - b.position || a.id.localeCompare(b.id);

// Each record has a stable UUID. Reordering or renaming a lesson keeps its progress.
function renderCatalog() {
  const opened = new Set([...document.querySelectorAll('.phase[open]')].map(el => el.dataset.id));
  const phases = catalog.filter(row => row.kind === 'phase').sort(sorted);
  const lessons = catalog.filter(row => row.kind === 'lesson');
  $('#overview-counts').textContent = phases.length + ' phases  /  ' + lessons.length + ' lessons  /  ' + phases.filter(p => p.project).length + ' projects';
  $('#progress-summary').textContent = sessionUser && progressReady ? completed.size + ' / ' + lessons.length + ' completed' : '';
  const fragment = document.createDocumentFragment();
  for (const [index,phase] of phases.entries()) {
    if (filter !== 'All' && filter !== phase.level) continue;
    const children = lessons.filter(l => l.parent_id === phase.id).sort(sorted);
    const card = make('details', undefined, 'phase');
    card.dataset.id = phase.id;
    card.open = opened.has(phase.id);
    const summary = make('summary');
    const heading = make('span');
    heading.append(make('strong',phase.title),make('small',phase.level + ' · ' + children.length + ' lessons'));
    summary.append(make('span',String(index+1).padStart(2,'0'),'phase-num'),heading);
    const content = make('div',undefined,'phase-content');
    if (phase.body) content.append(make('p',phase.body));
    if (phase.project) content.append(make('p','Project · ' + phase.project));
    const list = make('div',undefined,'lessons');
    for (const lesson of children) {
      const row = make('button',undefined,'lesson-row');
      row.type = 'button';
      row.append(make('span',lesson.title),make('small',completed.has(lesson.id) ? '✓ Complete' : 'Open →',completed.has(lesson.id) ? 'checked' : ''));
      row.addEventListener('click',() => openLesson(lesson));
      list.append(row);
    }
    if (!children.length) list.append(make('p','Lessons will appear here as they are published.'));
    content.append(list); card.append(summary,content); fragment.append(card);
  }
  if (!fragment.childNodes.length) fragment.append(make('p','No phases are published at this level yet.'));
  $('#phases').replaceChildren(fragment);
}
$('#levels').addEventListener('click', event => {
  const button = event.target.closest('button[data-level]');
  if (!button) return;
  filter = button.dataset.level;
  $('#levels').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  renderCatalog();
});
function markLabel() {
  $('#mark').disabled = marking || Boolean(sessionUser && (!cloudCatalog || !progressReady));
  $('#mark').textContent = !sessionUser ? 'Sign in to track this lesson' :
    completed.has(activeLesson?.id) ? '✓ Completed · Mark incomplete' : 'Mark lesson complete';
}
function openLesson(lesson) {
  if (!$('#lesson-dialog').open || activeLesson?.id!==lesson.id || activeLesson?.version!==lesson.version) setupPractice(lesson);
  activeLesson = lesson;
  $('#lesson-phase').textContent = catalog.find(p => p.id === lesson.parent_id)?.title || '';
  $('#lesson-title').textContent = lesson.title;
  $('#lesson-body').textContent = [lesson.easy_explanation,lesson.body].filter(Boolean).join('\n\n');
  showDiagram(lesson);
  $('#reading').replaceChildren();
  for (const [label,url] of [['YouTube',lesson.youtube_url],['Documentation',lesson.doc_url]]) {
    if (url?.startsWith('https://')) $('#reading').append(external(label,url));
  }
  $('#lesson-code').hidden = !lesson.code_sample;
  $('#lesson-code').textContent = lesson.code_sample;
  $('#exercise').hidden = !lesson.practice;
  $('#lesson-exercise').textContent = lesson.practice;
  status('#mark-status'); markLabel();
  if (!$('#lesson-dialog').open) $('#lesson-dialog').showModal();
}
$('#lesson-close').onclick = () => $('#lesson-dialog').close();
$('#mark').onclick = () => saveCompletion(false);
async function saveCompletion(quiz) {
  if (!sessionUser) { $('#lesson-dialog').close(); location.hash = 'account'; $('#account').scrollIntoView(); return; }
  if (marking || !progressReady || !cloudCatalog || !activeLesson) return;
  const lesson = activeLesson.id, user = sessionUser.id, epoch = userEpoch;
  marking = true; ++refreshEpoch; markLabel();
  try {
    const wasComplete = completed.has(lesson);
    if (quiz && wasComplete) return;
    const table = db.from('user_progress');
    const result = wasComplete ? await table.delete().eq('user_id',user).eq('lesson_id',lesson)
      : await table.upsert({user_id:user,lesson_id:lesson},{onConflict:'user_id,lesson_id',ignoreDuplicates:true});
    if (result.error) throw result.error;
    if (epoch !== userEpoch) return;
    if (wasComplete) completed.delete(lesson); else completed.add(lesson);
    renderCatalog(); status('#mark-status','Saved to your account.');
  } catch { if (epoch === userEpoch) status('#mark-status','Could not save this change. Check your connection and try again.',true); }
  finally { marking = false; markLabel(); }
};

async function refreshCloud() {
  if (!db || marking) return;
  const current = ++refreshEpoch, user = sessionUser;
  try {
    const [items,marks] = await Promise.all([
      pages(() => db.from('lessons').select('*').order('id')),
      user ? pages(() => db.from('user_progress').select('lesson_id').eq('user_id',user.id).order('lesson_id')) : [],
    ]);
    if (current !== refreshEpoch) return;
    catalog = items; cloudCatalog = true; progressReady = Boolean(user);
    completed = new Set(marks.map(row => row.lesson_id));
    status('#course-status'); renderCatalog();
    if ($('#lesson-dialog').open) {
      const fresh = items.find(x => x.id === activeLesson?.id);
      if (fresh) openLesson(fresh); else $('#lesson-dialog').close();
    }
  } catch {
    if (current !== refreshEpoch) return;
    progressReady = false; markLabel();
    status('#course-status','Could not refresh the database. Showing the last loaded curriculum. Reopen this tab to retry.',true);
  }
}
async function applySession(user) {
  const epoch = ++userEpoch;
  ++refreshEpoch; sessionUser = user; completed = new Set(); progressReady = false;
  $('#signed-in').hidden = !user;
  $('#auth-form').hidden = !configured || !db || Boolean(user);
  $('#admin-link').hidden = true;
  $('#account-link').textContent = user ? 'My account' : 'Student login';
  $('#student-name').textContent = user?.user_metadata?.full_name || 'Student workspace';
  $('#student-email').textContent = user?.email || '';
  markLabel(); renderCatalog();
  await refreshCloud();
  if (!user || epoch !== userEpoch) return;
  if (new URLSearchParams(location.search).get('next')==='planner') return location.replace('PyPath.html?student=1');
  const {data,error} = await db.rpc('pypath_is_admin');
  if (epoch !== userEpoch) return;
  $('#admin-link').hidden = error || data !== true;
  if (data === true && new URLSearchParams(location.search).get('next') === 'admin') location.replace('admin.html');
}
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
$('#auth-modes').onclick = event => {
  const button = event.target.closest('button[data-mode]'); if (!button) return;
  mode = button.dataset.mode;
  setPasswordVisible(false);
  const signup = mode === 'signup', form = $('#auth-form');
  $('#auth-modes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b === button)));
  $('#name-label').hidden = !signup; form.elements.full_name.required = signup;
  form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
  form.elements.password.minLength = signup ? 8 : 1;
  $('#auth-submit').textContent = signup ? 'Create account' : 'Sign in';
  status('#auth-status');
};
$('#auth-form').onsubmit = async event => {
  event.preventDefault();
  setPasswordVisible(false);
  if (!db) return;
  const form = event.currentTarget, email = form.elements.email.value.trim(), password = form.elements.password.value;
  const signup = mode === 'signup', name = form.elements.full_name.value.trim();
  if (signup && !name) { status('#auth-status','Enter your full name.',true); return; }
  $('#auth-submit').disabled = true; status('#auth-status','Connecting…');
  try {
    const result = signup ? await db.auth.signUp({email,password,options:{data:{full_name:name},
      emailRedirectTo:new URL('index.html',location.href).href}}) : await db.auth.signInWithPassword({email,password});
    if (result.error) throw result.error;
    form.elements.password.value='';
    status('#auth-status',signup && !result.data.session ? 'Check your email for the confirmation link, then sign in.' : 'Signed in.');
  } catch (error) {status('#auth-status',error.message || 'Sign-in failed. Please try again.',true);}
  finally { $('#auth-submit').disabled=false; }
};
$('#logout').onclick = async () => {
  const {error} = await db.auth.signOut({scope:'local'});
  status('#auth-status',error ? error.message : 'Signed out on this device.',Boolean(error));
};

// The terminal checks the live database. The request lab steps through a worked example.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
async function runTerminal() {
  const button = $('#run'), out = $('#terminal-result');
  if (button.disabled) return;
  button.disabled = true; out.textContent = 'GET /health\nAwaiting response…';
  try {
    const client = await getClient();
    const {data,error,status} = await client.rpc('pypath_health', {}, {get:true});
    if (error) throw error;
    if (!reduced.matches) await sleep(350);
    out.textContent = 'HTTP ' + status + ' OK\n' + JSON.stringify(data);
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
  try { const r=await fetch('./curriculum.json'); if(!r.ok) throw Error(); catalog=await r.json();renderCatalog(); }
  catch {status('#course-status','Could not open the bundled curriculum. Reload to try again.',true);}

  try {
    db=await getClient();
    loadResources(db);
    // Do not await database calls inside the SDK's auth callback.
    let seen;
    db.auth.onAuthStateChange((_event,session)=>{
      const id=session?.user?.id || null;
      if (id===seen && _event!=='USER_UPDATED') return; seen=id;
      setTimeout(()=>{ if (seen===id) applySession(session?.user || null).catch(()=>status('#auth-status','Unable to read account permissions.',true)); },0);
    });
    window.addEventListener('focus',refreshCloud);
    window.addEventListener('online',refreshCloud);
  } catch {status('#auth-status','Unable to connect to Supabase. Reload to retry.',true);}
}
// Each run uses a fresh worker. Terminating it also stops infinite loops.
let runner, timer;
function stopPython(){
  clearTimeout(timer);
  runner?.terminate();
  runner=null;
  $('#execute').textContent='\u25b6 Run Code';
}
$('#lesson-dialog').addEventListener('close',stopPython);
$('#execute').onclick=()=>{
  const output=$('#output');
  if(runner){stopPython();output.textContent='Stopped.';return;}
  output.textContent='Loading Python...';
  runner=new Worker('./python-worker.js?v=hub1');
  $('#execute').textContent='Stop';
  const finish=text=>{output.textContent=text;stopPython();};
  runner.onmessage=event=>{
    if(event.currentTarget!==runner)return;
    const {done,text}=event.data;
    if(done)finish(text);
    else output.textContent=text;
    output.scrollTop=output.scrollHeight;
  };
  runner.onerror=()=>finish('Python could not load. Check your connection and retry.');
  timer=setTimeout(()=>finish('Execution timed out.'),60000);
  runner.postMessage(editor ? editor.getValue() : $('#python').value);
};
function setupPractice(lesson){
  stopPython();
  $('#python').value=lesson.starter_code || 'print("Hello, Python!")';
  if(editor) editor.setValue($('#python').value);
  requestAnimationFrame(initEditor);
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
      $('#feedback').className=correct?'correct':'';
      $('#feedback').textContent=correct?'Correct!'+(sessionUser?'':' Sign in and answer again to save progress.'):'Try again.';
      if(correct && sessionUser) saveCompletion(true);
    };
    $('#options').append(button);
  }
}
start();

// The textarea remains usable if the syntax highlighting CDN is unavailable.
let editor;
function initEditor(){
  if(!editor && window.CodeMirror){
    editor=CodeMirror.fromTextArea($('#python'),{
      mode:'python',theme:'pypath',lineNumbers:true,indentUnit:4,
      ariaLabel:'Python editor',extraKeys:{'Ctrl-Enter':()=>$('#execute').click()}
    });
  }
  editor?.refresh();
}
$('#reset-code').onclick=()=>{
  stopPython();
  const source=activeLesson.starter_code || 'print("Hello, Python!")';
  if(editor)editor.setValue(source);
  else $('#python').value=source;
};
$('#clear-output').onclick=()=>{$('#output').textContent='';};
