import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import {strict as assert} from "node:assert";
import vm from "node:vm";
import worker from "../worker/index.js";
const db=new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_study.sql","utf8"));
const DB={prepare(sql){return {bind(...values){return {first:async()=>db.prepare(sql).get(...values) || null}}}}};
const endpoint="https://example.org/api/study";
const as = (id, data, extras = {}) => worker.fetch(new Request(endpoint, {
  headers: {
    "content-type": "application/json",
    ...(id ? {"oai-authenticated-user-id": id} : {}),
    ...extras,
  },
  method: data === undefined ? "GET" : "PUT",
  body: data === undefined ? undefined : (typeof data === "string" ? data : JSON.stringify(data)),
}), { DB });
assert.equal((await as(null)).status,401);
const anonymous = await worker.fetch(new Request("https://example.org/"), { DB });
assert.equal(anonymous.status, 200);
assert.equal(anonymous.headers.get("Cache-Control"), "private, no-store");
const landing = await anonymous.text();
assert.match(landing, /<a href="\/signin-with-chatgpt\?return_to=%2F" target="_top">Sign in with ChatGPT/);
assert.doesNotMatch(landing, /id="main"/);
const res = await worker.fetch(new Request("https://example.org/", {
  headers: { "oai-authenticated-user-id": "user1" },
}), { DB });
assert.equal(res.status,200)
assert.equal(res.headers.get("Cache-Control"), "private, no-store");
const html=await res.text();
assert.match(html, /\/signout-with-chatgpt/);
assert.match(html, /id="profileName">Learner</);
const offline=process.argv[2]?readFileSync(process.argv[2],"utf8"):html
const source=offline.split("<script>")[1].split("</script>")[0]
const storage=new Map()
const localStorage={getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}
function setup(hostAccount){
 const el={},listeners={}
 const document={body:{classList:{remove(){},toggle(){}}},querySelector:k=>el[k]??={innerHTML:'',showModal(){this.open=true},close(){this.open=false}},addEventListener:(key,fn)=>listeners[key]=fn}
 const fetch = async (_url, options) => as(hostAccount.id, options.body, {
  "oai-authenticated-user-full-name": hostAccount.name,
 });
 const ctx=vm.createContext({window:{addEventListener(){},scrollTo(){}},document,location:{protocol:hostAccount?'https:':'file:',hash:''},console,crypto,FormData:class{constructor(f){return Object.entries(f.values)}},localStorage,URL,Blob,fetch,setInterval(){},setTimeout(){},clearTimeout(){}})
 const run=q=>vm.runInContext(q,ctx)
 run(source)
 const click=act=>listeners.click({target:{closest:s=>s==='[data-act]'?{dataset:{act}}:null}})
 const change=toggle=>listeners.change({target:{dataset:{toggle},checked:true}})
 const submit=(form,values)=>listeners.submit({preventDefault(){},target:{dataset:{form},values,elements:{namedItem(){return null}}}})
 return {el,run,change,submit,click}
}
let {el,run,click,change,submit}=setup();
assert.match(el['#main'].innerHTML,/Python Foundations/);
assert.equal(run('calc(tasks(today))'),60);
assert.equal(run("days('2026-12-13')[0]"),'2026-12-07')
for(const id of run('Object.keys(nav)')){
 run("location.hash='#"+id+"';render()")
 assert.ok(el['#main'].innerHTML.length>300)
 assert.ok(!el['#main'].innerHTML.includes('undefined'))
}
for(let i=0;i<8;i++){
 for(let j=0;j<6;j++){click('lesson:'+i+':'+j);assert.match(el.dialog.innerHTML,/Try it yourself/)}
 for(let a of ['exercise','quiz','project']){click(a+':'+i);assert.ok(el.dialog.innerHTML.length>300)}
}
click('finish:0:0');assert.equal(run('first()'),1)
change('p0-0');change('e0');change('r1-1')
assert.equal(run('projectCount(0)'),1)
const day=run('today')
submit('task:new:'+day+'::',{title:'My revision',m:'25',kind:'Review',date:day})
assert.equal(run('tasks(today).length'),4)
submit('task:3:'+day+'::',{title:'My revision',m:'30',kind:'Review',date:run('shift(today,1)')})
assert.equal(run('tasks(today).length'),3)
assert.equal(run('tasks(shift(today,1)).at(-1).m'),30)
submit('note:new',{title:'My first note',phase:'0',text:'<img src=x>'})
assert.ok(run('notes()').includes('&lt;img src=x&gt;'))
submit('log:new',{date:day,m:'65',title:'Data types'})
assert.equal(run('streak()'),1)
submit('log:'+run('S.logs[0].id'),{date:day,m:'35',title:'Data types'})
submit('exercise:0',{text:'print(550)'})
submit('test:0',{q0:'1',q1:'0',q2:'2'})
assert.equal(run('S.attempts[0].score'),3)
submit('test:8',{q0:'1',q1:'2',q2:'0',q3:'1',q4:'2',q5:'0',q6:'1',q7:'2'})
assert.equal(run('S.attempts[1].score'),8)
submit('goals',{m0:15,m1:30,m2:45,m3:60,m4:75,m5:90,m6:0})
assert.equal(run('calc(S.goals,x=>x)'),315)
click('settings');assert.match(el.dialog.innerHTML,/Restore backup/)
assert.ok(run('validState(S)'))
const second=setup()
assert.equal(second.run('S.notes.length'),1)
assert.equal(second.run('calc(S.logs)'),35)
assert.equal(second.run('first()'),1)
assert.equal(second.run('S.attempts.length'),2)
const data=JSON.parse(storage.get('pypath1'))
const saveBody = { account: "user1", revision: 0, data };
assert.equal((await as(null, saveBody)).status, 401);
assert.equal((await as("user1", "{")).status, 400);
assert.equal((await as("user1", '"'+ "x".repeat(1_700_001) + '"')).status, 413);
assert.equal((await as("user1", saveBody, { origin: "https://another.example" })).status, 403);
assert.equal((await as("user1", saveBody, { "content-type": "text/plain" })).status, 415);
assert.deepEqual(await (await as("user1", saveBody)).json(), { revision: 1 });
assert.equal((await as("user1", saveBody)).status, 409);
const user2 = await (await as("user2")).json();
assert.deepEqual(user2, { name: "Learner", account: "user2", revision: 0, data: null });
assert.equal((await as("user2", saveBody)).status, 409);
const user2Plan = { ...data, notes: [], logs: [], done: {} };
assert.deepEqual(await (await as("user2", { account: "user2", revision: 0, data: user2Plan })).json(), { revision: 1 });
assert.equal((await as("user2", { ...saveBody, revision: 1 })).status, 409);
assert.deepEqual((await (await as("user2")).json()).data, user2Plan);
const namedAccount = await (await as("user1", undefined, {
  "oai-authenticated-user-full-name": "Ren%C3%A9",
  "oai-authenticated-user-full-name-encoding": "percent-encoded-utf-8",
})).json();
assert.equal(namedAccount.name, "René");
assert.equal(namedAccount.account, "user1");
assert.deepEqual(namedAccount.data, data);
assert.deepEqual(await (await as("user1", { ...saveBody, revision: 1 })).json(), { revision: 2 });
if (!process.argv[2]) {
  const viewer = { id: "user1", name: "First Learner" };
  const hosted = setup(viewer);
  await new Promise(setImmediate);
  assert.equal(hosted.el["#profileName"].textContent, "First Learner");
  assert.equal(hosted.el["#profileInitials"].textContent, "FL");
  assert.equal(hosted.run("S.notes[0].title"), "My first note");
  hosted.click("settings");
  assert.match(hosted.el.dialog.innerHTML, /Sign out/);
  hosted.submit("note:new", {title: "Online note", phase: "1", text: "Saved to my account."});
  await new Promise(setImmediate);
  assert.equal((await (await as("user1")).json()).data.notes[0].title, "Online note");
  const other = setup({ id: "user2", name: "Other Learner" });
  await new Promise(setImmediate);
  assert.equal(other.run("S.notes.length"), 0);
  viewer.id = null;
  hosted.submit("note:new", {title: "Unsaved note", phase: "1", text: "Needs sign-in."});
  await new Promise(setImmediate);
  assert.match(hosted.el["#sync"].innerHTML, /Your session expired/);
  assert.equal((await (await as("user1")).json()).data.notes[0].title, "Online note");
}
for(const k of run('topicKeys'))change(k)
assert.match(run('dashboard()'),/Roadmap complete/)
console.log("Passed all 10 views, 48 lessons, project steps, notes, task creation and rescheduling, logging and editing time, quiz scoring, goals, reload, backup validation, account isolation and concurrent write protection.")
