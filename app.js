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
  if (user) { ++resetRequest; resetForm.hidden = true; }
  $('#auth-form').hidden = !configured || !db || Boolean(user) || !resetForm.hidden;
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


// Capture the recovery hint before Supabase consumes the URL fragment.
// A fragment alone must never authorize an update to a pre-existing session.
const recoveryURL = 'https://heyarphere.github.io/pythonmaster/index.html';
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
  const request = ++resetRequest;
  status('#reset-error');
  busy(sendReset,true,'Sending…');
  resetEmail.disabled = true;
  try {
    const {error} = await db.auth.resetPasswordForEmail(resetEmail.value.trim(), {redirectTo:recoveryURL});
    if (error) throw error;
    if (request !== resetRequest) return;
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
  recoveryUser = user?.id || null;
  concealRecovery();
  recoveryForm.hidden = !recoveryUser;
  busy(updatePassword,false);
  cancelRecovery.disabled = false;
  cancelRecovery.textContent = recoveryUser ? 'Cancel and sign out' : 'Close';
  recoveryResult.classList.remove('recovery-success');
  status('#recovery-result', recoveryUser ? '' : 'This link is invalid or has expired. Request a new link from Sign in.', !recoveryUser);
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
  recoveryDialog.close();
  $('#account').scrollIntoView();
};
recoveryDialog.addEventListener('cancel', event => { event.preventDefault(); cancelRecovery.click(); });
recoveryForm.onsubmit = async event => {
  event.preventDefault();
  if (!recoveryUser || updatePassword.disabled) return;
  const userId = recoveryUser;
  const password = nextPassword.value;
  if (password.length < 6 || repeatedPassword.value.length < 6 || password !== repeatedPassword.value) {
    status('#recovery-result','Both passwords must match and contain at least 6 characters.',true);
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
    recoveryUser = null;
    concealRecovery();
    recoveryForm.hidden = true;
    recoveryResult.classList.add('recovery-success');
    status('#recovery-result','Password updated. You’re signed in!');
    // Supabase already established the session when it verified the recovery link.
    await sleep(1300);
    recoveryDialog.close();
    $('#account').scrollIntoView();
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
async function watchRecovery() {
  const query = new URLSearchParams(window.location.search);
  const code = query.get('code');
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const type = fragment.get('type') || query.get('type');
  const token = fragment.get('access_token');
  const errorCode = fragment.get('error_code') || query.get('error_code');
  const explicitError = errorCode === 'otp_expired' || (type === 'recovery' &&
    (errorCode || fragment.has('error') || query.has('error')));
  if (!code && !token && type !== 'recovery' && !explicitError) return;
  if (code) {
    query.delete('code');
    const search = query.toString();
    history.replaceState(history.state, '', location.pathname + (search ? '?' + search : '') + location.hash);
  }
  // Sign-up confirmations have their own flow. Never infer recovery from a
  // previously signed-in user, even when the URL contains #type=recovery.
  if (!code && type && type !== 'recovery' && !explicitError) return;
  const clean = () => history.replaceState(history.state, '', location.pathname + '#account');
  const fail = message => {
    clean();
    showRecovery(null);
    if (message) status('#recovery-result', message, true);
  };
  try {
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

    let exchanged = null, exchangeError = null;
    if (code) {
      const result = await db.auth.exchangeCodeForSession(code);
      exchanged = result.data?.session;
      exchangeError = result.error;
    }
    // INITIAL_SESSION may be empty or describe the previous user. Wait for
    // the SDK to settle and read the stored session after any code exchange.
    let current = await db.auth.getSession();
    await initialized;
    const matches = session => Boolean(session?.user && (
      code ? exchanged?.user?.id === session.user.id :
      (token && session.access_token === token) || eventUser?.id === session.user.id
    ));
    if (!code && !explicitError && !current.error && !matches(current.data?.session)) {
      // Older SDKs dispatch recovery on the next task after initialization.
      // The timer bounds only the extra event wait, never the network request.
      let timer;
      await Promise.race([recovered, new Promise(resolve => { timer = setTimeout(resolve, 1500); })]);
      clearTimeout(timer);
      current = await db.auth.getSession();
    }
    listening = false;
    if (type && type !== 'recovery' && !explicitError) return;
    if (explicitError) return fail();
    if (exchangeError || current.error) {
      const error = exchangeError || current.error;
      if (error.code === 'otp_expired' || error.code === 'flow_state_expired') return fail();
      if (code && error.status >= 400 && error.status < 500 && error.status !== 429)
        return fail('Open the newest link in the same browser and on the same device where you requested it. Otherwise, request a new link here.');
      return fail('Could not verify this link. Check your connection and reopen the latest email.');
    }
    const session = current.data?.session;
    if (!matches(session))
      return fail('Could not verify this reset link. Open the complete link from your latest email or request a new one.');
    clean();
    showRecovery(session.user);
  } catch {
    fail('Could not complete recovery. Check your connection and reopen the latest email.');
  }
}
const recoveryStartup = watchRecovery();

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
  try { const r=await fetch('./curriculum.json'); if(!r.ok) throw Error(); catalog=await r.json();renderCatalog(); }
  catch {status('#course-status','Could not open the bundled curriculum. Reload to try again.',true);}

  try {
    await recoveryStartup;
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
// One isolated worker and one independent document per editor.
function createWorkspace(dialog, input, run, output, reset, clear, cursor) {
  let cm, worker, timer;
  let original=input.value;
  function stop(){
    clearTimeout(timer);
    worker?.terminate();
    worker=null;
    run.textContent='\u25b6 Run Code';
  }
  function value(){return cm ? cm.getValue() : input.value;}
  function setValue(code){
    input.value=code;
    if(cm){cm.setValue(code);cm.clearHistory();}
  }
  function execute(){
    if(worker){stop();output.textContent='Stopped.';return;}
    output.textContent='Loading Python...';
    const finish=text=>{output.textContent=text;stop();};
    try {
      const task=new Worker('./python-worker.js?v=hub1');
      worker=task;
      run.textContent='Stop';
      task.onmessage=event=>{
        if(task!==worker)return;
        const {done,text}=event.data;
        if(done)finish(text);
        else output.textContent=text;
        output.scrollTop=output.scrollHeight;
      };
      task.onerror=()=>{if(task===worker)finish('Python could not load. Please retry.');};
      timer=setTimeout(()=>finish('Execution timed out.'),60000);
      task.postMessage(value());
    }catch{finish('Could not start Python. Please retry.');}
  }
  function mount(){
    if(!cm && window.CodeMirror){
      cm=CodeMirror.fromTextArea(input,{
        mode:'python',theme:'pypath',lineNumbers:true,styleActiveLine:true,
        autoCloseBrackets:true,indentUnit:4,tabSize:4,smartIndent:true,indentWithTabs:false,
        ariaLabel:'Python editor', extraKeys:{
          'Ctrl-Enter':execute,'Cmd-Enter':execute,
          Tab:view=>view.somethingSelected()?view.indentSelection('add'):view.execCommand('insertSoftTab'),
          'Shift-Tab':view=>view.indentSelection('subtract'),
          Esc:()=>dialog.close()
        }
      });
      if(cursor)cm.on('cursorActivity',view=>{
        const pos=view.getCursor();
        cursor.textContent='Ln '+(pos.line+1)+', Col '+(pos.ch+1);
      });
    }
    cm?.refresh();
    if(cursor)cm?.focus();
  }
  run.onclick=execute;
  reset.onclick=()=>{stop();setValue(original);};
  clear.onclick=()=>{output.textContent='';};
  dialog.addEventListener('close',()=>{
    if(worker)output.textContent='Stopped.';
    stop();
  });
  window.addEventListener('load',()=>{if(dialog.open)mount();});
  return {mount,value,load(code){
    stop();
    original=code;
    setValue(code);
    requestAnimationFrame(mount);
  }};
}
const practice=createWorkspace($('#lesson-dialog'),$('#python'),$('#execute'),$('#output'),$('#reset-code'),$('#clear-output'));
const studio=$('#studio');
const scratch=createWorkspace(studio,$('#scratch'),$('#studio-run'),$('#studio-output'),$('#studio-reset'),$('#studio-clear'),$('#cursor'));
function openStudio(){
  if(!studio.open)studio.showModal();
  requestAnimationFrame(scratch.mount);
}
document.querySelectorAll('[data-studio]').forEach(button=>button.onclick=openStudio);
$('#studio-close').onclick=()=>studio.close();
$('#studio-copy').onclick=async event=>{
  const button=event.currentTarget;
  try{await navigator.clipboard.writeText(scratch.value());button.textContent='Copied';}
  catch{button.textContent='Copy failed';}
  setTimeout(()=>button.textContent='Copy',1600);
};
if(new URLSearchParams(location.search).get('editor')==='1')openStudio();

function setupPractice(lesson){
  practice.load(lesson.starter_code || 'print("Hello, Python!")');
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
