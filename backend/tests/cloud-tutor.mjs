// Offline function contract tests. Never use an external SDK or service.
import assert from 'node:assert/strict';
import {onRequest} from '../../functions/api/tutor.js';

let checks=0, calls=0, account=null;
globalThis.fetch=async (url,options)=>{
  checks++;
  assert.equal(url.pathname,'/auth/v1/user');
  assert.equal(options.redirect,'error');
  return account ? Response.json(account) : new Response(null,{status:401});
};
const env={AI:{async run(model,input){
  calls++;
  assert.ok(model.startsWith('@cf/'));
  assert.equal(input.max_completion_tokens,512);
  const payload=JSON.parse(input.messages[1].content);
  assert.deepEqual(Object.keys(payload).sort(),['material','question','topic']);
  return {choices:[{message:{content:'A queue holds pending work.'}}]};
}}};
const origin='https://test.invalid';
const body=JSON.stringify({question:'What is a queue?',topic:'Backend',material:'Tasks',ignored:'omit'});
const headers={origin,'content-type':'application/json',authorization:'Bearer fixture'};
function run(expected,overrides={},bindings=env){
  const request=new Request(origin+'/api/tutor',{method:'POST',body,headers,...overrides});
  return onRequest({request,env:bindings}).then(async response=>{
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
await run(502,{},{AI:{run:async()=>{throw Error('offline')}}});
await run(502,{},{AI:{run:async()=>({})}});
assert.equal((await run(200,{},{AI:{run:async()=>({response:'Alternate shape'})}})).answer,'Alternate shape');
console.log('Cloud tutor offline checks passed');
