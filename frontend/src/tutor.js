// Both modes are opt-in. Do not include notebooks, drafts or account fields in prompts.
import {askCloud} from './cloud-tutor.js';
const get=id=>document.getElementById(id);
const tutor=document.createElement('dialog');
tutor.id='study-tutor';
tutor.setAttribute('aria-labelledby','tutor-title');
tutor.innerHTML=`<form method="dialog"><button class="secondary">Close ×</button></form>
<h2 id="tutor-title">✦ Ask AI</h2><p id="tutor-topic"></p>
<p>Cloud AI answers in English only. It sends your question and topic to Cloudflare. Include the study excerpt only if you want to. Approved adult accounts may use Google Gemini first, with Cloudflare as backup. Sign in to use it. Device AI and study hints stay local. Leave out personal details and secrets. AI can make mistakes.</p>
<form id="ask-form"><label>Your question<textarea id="tutor-question" rows="3" maxlength="700" required placeholder="What should I try first?"></textarea></label>
<label><input type="checkbox" id="share-excerpt" style="width:auto"> Include study excerpt with this cloud question</label>
<details><summary>Preview study excerpt</summary><p id="excerpt-preview" style="white-space:pre-wrap;overflow-wrap:anywhere"></p></details>
<div class="actions"><button class="primary" type="button" id="cloud-ask">Ask Cloud AI</button><button class="secondary" type="submit">Device AI</button><button type="button" class="secondary" id="study-hint">Study hint</button></div></form>
<p id="tutor-status" role="status"></p><a class="inline" hidden id="tutor-login">Sign in for Cloud AI →</a><p id="tutor-answer" aria-live="polite"></p><div id="tutor-links"></div>`;
document.body.append(tutor);
const floating=document.createElement('button');
floating.type='button';
floating.className='ask-ai tutor-float';
floating.dataset.tutor='';
floating.textContent='✦ Ask AI';
document.body.append(floating);

function context(button){
 const dialog=button.closest('dialog');
 if(dialog?.id==='lesson-dialog')return [get('lesson-title').textContent,get('lesson-body').textContent];
 if(button.closest('#arena')||dialog?.id==='py-arena'){
   return [(get('studio-task')||get('task')).textContent,get('brief').textContent,(get('studio-hint')||get('hint')).textContent];
 }
 if(button.closest('#drill')||dialog?.id==='py-practice'){
   if(dialog?.classList.contains('lesson-example'))return [dialog.querySelector('strong').textContent,dialog.dataset.explanation];
   return [get('position').textContent,get('ask').textContent+' '+get('snippet').textContent,get('tip').textContent];
 }
 if(dialog?.id==='studio')return ['Python editor','Explain a Python concept step by step.'];
 return [get('trackName')?.textContent||document.querySelector('h1')?.textContent||'PyPath','Explain the topic using a small example.'];
}

const status=get('tutor-status'),answer=get('tutor-answer'),input=get('tutor-question'),ask=get('ask-form').querySelector('button[type=submit]');
const cloud=get('cloud-ask'),login=get('tutor-login');
login.href=new URL('./#signinPanel',import.meta.url).href;
login.onclick=()=>{tutor.close();document.querySelectorAll('dialog[open]').forEach(d=>d.close())};
let request;
let topic,material,hint,session,serial=0;
function stop(){
 serial++;
 request?.abort();request=null;cloud.disabled=false;login.hidden=true;
 session?.destroy();
 session=null;
 ask.disabled=false;
}
tutor.onclose=()=>{stop();input.value='';answer.textContent='';get('tutor-links').replaceChildren()};
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-tutor]');
 if(!button)return;
 [topic,material,hint]=context(button);
 get('tutor-topic').textContent=topic;
 get('share-excerpt').checked=false;
 get('excerpt-preview').textContent=(material||'').slice(0,1600);
 get('excerpt-preview').parentElement.open=false;
 status.textContent='Choose Cloud AI, Device AI or a study hint.';
 tutor.showModal();input.focus();
});

async function help(reason){
 stop();
 const id=serial;
 status.textContent=reason;
 answer.textContent=hint||material?.slice(0,700)||'';
 const links=get('tutor-links');
 links.replaceChildren();
 try{
   const response=await fetch(new URL('course.json',import.meta.url));
   const rows=await response.json();
   if(id!==serial)return;
   const terms=[...new Set((input.value+' '+topic).toLowerCase().match(/[a-z0-9]+/g)||[])].filter(x=>x.length>2&&!['the','how','what','why','does','this','with','and','for','are','can','you','explain'].includes(x));
   const rank=r=>terms.reduce((n,x)=>n+(r.title.toLowerCase().includes(x)?5:(r.body||'').toLowerCase().includes(x)?1:0),0);
   const matches=rows.filter(r=>r.kind==='lesson'&&rank(r)).sort((a,b)=>rank(b)-rank(a)).slice(0,3);
   if(!hint&&matches.length)answer.textContent=(matches[0].easy_explanation||matches[0].body).slice(0,750);
   for(const row of matches){
     const a=document.createElement('a');
     a.href=new URL('lessons/'+row.slug+'.html',import.meta.url);
     a.textContent=row.title+' →';a.className='inline';links.append(a);
   }
   if(!matches.length&&!hint)answer.textContent='Try a specific topic such as FastAPI, joins, Redis or Docker. '+material;
 }catch{if(id===serial&&!answer.textContent)answer.textContent='Reconnect to load study materials.'}
}
get('study-hint').onclick=()=>help('Study hint from PyPath · No AI used');
cloud.onclick=async()=>{
 const question=input.value.trim();
 if(!question){input.focus();status.textContent='Enter your question first.';return}
 stop();
 const id=serial;
 request=new AbortController();
 const timer=setTimeout(()=>{if(id===serial)request?.abort()},30000);
 ask.disabled=cloud.disabled=true;
 status.textContent='Asking Cloud AI…';answer.textContent='';get('tutor-links').replaceChildren();
 try{
   const includeMaterial=get('share-excerpt').checked;
   get('share-excerpt').checked=false;
   const result=await askCloud({question,includeMaterial,topic:(topic||'PyPath').slice(0,140),material:includeMaterial?get('excerpt-preview').textContent:''},request.signal);
   if(id!==serial)return;
   if(result.status===200){
     answer.textContent=result.answer;
     status.textContent=result.provider+' · Check important details.';
   }else if(result.status===401){
     status.textContent='Use a confirmed student account for Cloud AI. You can still use a study hint.';
     login.hidden=false;
   }else if(result.status===422){
     status.textContent='The tutor declined this request. Try a different programming question.';
   }else if(result.reason==='budget'){
     status.textContent=result.status===429?'Cloud AI allowance reached. Use Device AI or a study hint.':'Cloud AI budget unavailable. Use Device AI or a study hint.';
   }else if(result.status===429){
     status.textContent='Too many questions. Try again in a minute or use a study hint.';
   }else{
     const messages=new Map([
       ['configuration','Cloud AI is disabled or missing its binding.'],
       ['account','The account check could not finish. Retry in a moment.'],
       ['auth_service','The sign-in service is unavailable. Retry shortly.'],
       ['auth_network','The tutor could not reach the account service.'],
       ['auth_format','The account service returned an unexpected reply.'],
       ['auth_timeout','The account check timed out. Retry in a moment.'],
       ['model','Cloudflare could not generate a reply. Please retry shortly.'],
       ['gemini','Gemini could not process this request.'],
       ['language','An English reply was unavailable. Please try again.'],
       ['empty','The model returned no text. Try a shorter question.'],
       ['request','The tutor rejected this request. Reload PyPath and try again.']
     ]);
     status.textContent=(messages.get(result.reason)||'Cloud AI is unavailable.')+
       ' ('+result.status+') You can still use Study hint.';
   }
 }catch{
   if(id===serial)status.textContent='Cloud AI could not connect. Try again or use a study hint.';
 }finally{
   clearTimeout(timer);
   if(id===serial)stopAfterRequest();
 }
};
function stopAfterRequest(){
 request=null;ask.disabled=cloud.disabled=false;
}
get('ask-form').onsubmit=async event=>{
 event.preventDefault();
 const question=input.value.trim();
 if(!question){input.focus();return}
 stop();
 const id=serial;
 ask.disabled=true;answer.textContent='';get('tutor-links').replaceChildren();
 status.textContent='Checking on-device AI…';
 try{
   const model=globalThis.LanguageModel;
   if(!model||await model.availability()!=='available'){
     if(id===serial)await help('On-device AI is unavailable. Here is a PyPath study hint instead.');
     return;
   }
   if(id!==serial)return;
   const local=await model.create();
   if(id!==serial){local.destroy();return}
   session=local;
   status.textContent='Thinking on this device…';
   const response=await local.prompt('Tutor a beginner in plain English. Give a concise explanation and one next step, without solving the assessment. Topic: '+topic+'\nMaterial: '+(material||'').slice(0,1600)+'\nQuestion: '+question);
   if(id===serial){answer.textContent=response;status.textContent='On-device AI · Check important details.'}
 }catch{if(id===serial)await help('AI could not answer. Showing a PyPath study hint.')}
 finally{if(id===serial)stop()}
};
