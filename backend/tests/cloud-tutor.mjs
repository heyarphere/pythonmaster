// Offline function contract tests. Never use an external SDK or service.
import assert from 'node:assert/strict';
import {onRequest} from '../../functions/api/tutor.js';

import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const ledger=new DatabaseSync(':memory:');
ledger.exec(readFileSync(new URL('../tutor-budget.sql',import.meta.url),'utf8'));
const budget={prepare:sql=>({run:async()=>({success:true,meta:ledger.prepare(sql).run()})})};
const totals=()=>ledger.prepare('SELECT * FROM tutor_budget').get();
let sent;
let checks=0, calls=0, account=null;
globalThis.fetch=async (url,options)=>{
  checks++;
  assert.equal(typeof url,'string');
  assert.equal(new URL(url).pathname,'/auth/v1/user');
  assert.equal(options.method,'GET');
  assert.ok(options.signal instanceof AbortSignal);
  assert.equal(options.redirect,'manual');
  return account ? Response.json(account) : new Response(null,{status:401});
};
const env={AI:{async run(model,input){
  calls++;
  assert.ok(model.startsWith('@cf/'));
  assert.equal(input.max_tokens,512);
  const payload=JSON.parse(input.messages[1].content);
  sent=payload;
  assert.deepEqual(Object.keys(payload).sort(),['material','question','topic']);
  return {choices:[{message:{content:'A queue holds pending work.'}}]};
}}};
const origin='https://test.invalid';
const body=JSON.stringify({question:'What is a queue?',topic:'Backend',material:'Tasks',ignored:'omit'});
const headers={origin,'content-type':'application/json',authorization:'Bearer fixture'};
function run(expected,overrides={},bindings=env){
  const request=new Request(origin+'/api/tutor',{method:'POST',body,headers,...overrides});
  return onRequest({request,env:{TUTOR_BUDGET:budget,...bindings}}).then(async response=>{
    assert.equal(response.status,expected);
    assert.match(response.headers.get('cache-control'),/no-store/);
    return response.json();
  });
}
await run(405,{method:'GET',body:undefined});
await run(403,{headers:{...headers,origin:'https://other.invalid'}});
await run(415,{headers:{...headers,'content-type':'text/plain'}});
await run(503,{},{});
await run(503,{},{...env,TUTOR_DISABLED:'1'});
await run(401,{headers:{...headers,authorization:''}});
await run(400,{body:'{'});
await run(400,{body:'a'.repeat(13000)});
await run(400,{body:JSON.stringify({...JSON.parse(body),question:'x'.repeat(701)})});
assert.equal(checks,0);
await run(401);
account={id:'student'};
await run(401);
assert.equal(calls,0);
account.email_confirmed_at='confirmed';
assert.equal((await run(200)).answer,'A queue holds pending work.');
for(let i=0;i<4;i++)await run(200);
await run(429);
assert.equal(calls,5);
account.id='other';
assert.deepEqual(await run(502,{},{AI:{run:async()=>{throw Error('offline')}}}),{error:true,reason:'model'});
assert.equal((await run(502,{},{AI:{run:async()=>({})}})).reason,'empty');
assert.equal((await run(200,{},{AI:{run:async()=>({choices:[{message:{content:''}}],response:'Alternate shape'})}})).answer,'Alternate shape');
const authFetch=globalThis.fetch;
const eligible={...env,GEMINI_API_KEY:'fixture',GEMINI_ADULT_USER_IDS:'allowed'};
let requests=[],response;
globalThis.fetch=async (url,options)=>{
  if (new URL(url).pathname==='/auth/v1/user') return authFetch(url,options);
  requests.push({url,options});
  return response();
};
await run(200,{},eligible);
assert.equal(requests.length,0);
account.id='allowed';
response=()=>Response.json({candidates:[{finishReason:'STOP',content:{parts:[
  {thought:true,text:'omit'},{text:'First in'},{text:', first out'}
]}}]});
assert.deepEqual(await run(200,{},eligible),{answer:'First in, first out',provider:'Gemini'});
const {url,options}=requests[0];
assert.equal(new URL(url).origin,'https://generativelanguage.googleapis.com');
assert.equal(new URL(url).search,'');
assert.equal(options.redirect,'manual');
assert.deepEqual(Object.keys(options.headers).sort(),['Content-Type','x-goog-api-key']);
assert.deepEqual(JSON.parse(JSON.parse(options.body).contents[0].parts[0].text),
  {question:'What is a queue?',topic:'Backend',material:''});
const before=calls;
response=()=>Response.json({promptFeedback:{blockReason:'SAFETY'}});
await run(422,{},eligible);
assert.equal(calls,before);
for(const failure of [429,503,'timeout']){
  response=()=>{if(failure==='timeout')throw Error('timeout');return new Response(null,{status:failure})};
  assert.equal((await run(200,{},eligible)).provider,'Cloudflare');
}
await run(429,{},eligible);
assert.equal(requests.length,5);
assert.equal(calls,before+3);
globalThis.fetch=async()=>{throw Error('private detail')};
assert.deepEqual(await run(502),{error:true,reason:'account'});
globalThis.fetch=async (url,opts)=>{
  assert.equal(opts.redirect,'manual');
  return Response.redirect('https://other.invalid',307);
};
assert.equal((await run(502)).reason,'auth_service');
globalThis.fetch=async()=>new Response(null,{status:503});
assert.equal((await run(502)).reason,'auth_service');
globalThis.fetch=async()=>new Response('invalid');
assert.equal((await run(502)).reason,'auth_format');
globalThis.fetch=async()=>{throw new DOMException('timeout','AbortError')};
assert.equal((await run(504)).reason,'auth_timeout');
globalThis.fetch=authFetch;
account.id='compatibility';
const timeout=AbortSignal.timeout;
try {
  AbortSignal.timeout=undefined;
  assert.equal((await run(200)).provider,'Cloudflare');
} finally { AbortSignal.timeout=timeout; }
assert.match(JSON.parse(options.body).systemInstruction.parts[0].text,/English only/);
account.id='english';
const mixed={headers:{...headers,'cf-connecting-ip':'192.0.2.7'},body:JSON.stringify({...JSON.parse(body),question:'HTML kya hai? Reply in Hinglish.'})};
let attempts=0;
const drift={AI:{run:async (_,input)=>{
  assert.match(input.messages[0].content,/English only/);
  return {response:++attempts===1?'HTML ka matlab hai':'HTML structures web pages.'};
}}};
assert.equal((await run(200,mixed,drift)).answer,'HTML structures web pages.');
assert.equal(attempts,2);
for(const response of ['Yeh ek example hai.', '\u0928\u092e\u0938\u094d\u0924\u0947']){
  const result=await run(502,mixed,{AI:{run:async()=>({response})}});
  assert.deepEqual(result,{error:true,reason:'language'});
}
account.id='allowed-english';
globalThis.fetch=async(url,opts)=>new URL(url).pathname==='/auth/v1/user'
  ? authFetch(url,opts)
  : Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:'Yeh ek example hai.'}]}}]});
assert.equal((await run(200,mixed,{...eligible,GEMINI_ADULT_USER_IDS:account.id})).provider,'Cloudflare');
// No provider call on missing storage or exhausted daily/monthly allowance.
account.id='budget-test';
const beforeBudget=calls;
assert.equal((await run(503,mixed,{...env,TUTOR_BUDGET:undefined})).reason,'budget');
ledger.exec("UPDATE tutor_budget SET day_limit=1,daily=1,monthly=1");
assert.equal((await run(429,mixed)).reason,'budget');
assert.equal(calls,beforeBudget);
ledger.exec("UPDATE tutor_budget SET day=date('now','-1 day'),month_limit=2");
await run(200,mixed);
assert.equal(totals().daily,1);
assert.equal(sent.material,'');
ledger.exec("UPDATE tutor_budget SET day_limit=10,monthly=month_limit");
await run(429,mixed);
ledger.exec("UPDATE tutor_budget SET day='2000-01-01'");
await run(200,{...mixed,body:JSON.stringify({...JSON.parse(body),includeMaterial:true})});
assert.equal(sent.material,'Tasks');
assert.equal(totals().monthly,1);
account.id='quota-retry';
attempts=0;
await run(429,mixed,drift);
assert.equal(attempts,1);
assert.equal(totals().monthly,2);
ledger.close();
console.log('Cloud tutor offline checks passed');
