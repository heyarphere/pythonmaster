import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {studentStore} from '../student-cloud.js';

// Run the actual Pages UI twice against a simulated account provider.
const source = readFileSync(new URL('../PyPath.html', import.meta.url), 'utf8')
  .split('<script>')[1].split('</script>')[0];
const users = new Map();
const idle = () => new Promise(resolve => setImmediate(resolve));
function device(userId, guestData) {
  const elements = new Map(), handlers = {}, local = new Map();
  if (guestData) local.set('pypath1', JSON.stringify(guestData));
  let signedIn = false;
  if (!users.has(userId)) users.set(userId, new Map());
  const values = users.get(userId);
  const api = {
    authToken:null,
    auth:{
      isSignedIn:() => signedIn,
      async signIn(options) {
        assert.equal(options.attempt_temp_user_creation, false);
        signedIn = true; api.authToken = 'test-session-' + userId;
      },
      async getUser() { assert.ok(signedIn); return {uuid:userId,username:userId,is_temp:false} },
      async signOut() { signedIn = false; api.authToken = null },
    },
    kv:{
      async list(pattern) { return [...values.keys()].filter(key => key.startsWith(pattern.slice(0,-1))) },
      async get(key) { return structuredClone(values.get(key) ?? null) },
      async set(key,value,options) {
        assert.ok(signedIn);
        assert.equal(options.disableSharing, true);
        values.set(key, structuredClone(value)); return true;
      },
    },
  };
  const element = key => {
    if (!elements.has(key)) elements.set(key,{innerHTML:'',textContent:'',open:false,close(){this.open=false},showModal(){this.open=true}});
    return elements.get(key);
  };
  const sandbox = vm.createContext({
    location:{protocol:'https:',search:'?student=1',hash:'',replace(){}},
    localStorage:{getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v),removeItem:k=>local.delete(k)},
    window:{puter:api,addEventListener(){},scrollTo(){}},
    document:{querySelector:element,addEventListener:(event,fn)=>{handlers[event]=fn},body:{classList:{remove(){}}}},
    Blob,URL,URLSearchParams,crypto,console,setInterval(){},setTimeout(){},clearTimeout(){},
  });
  // Module loading is covered by the production asset check. Inject its real export here.
  const run = code => vm.runInContext(code,sandbox);
  sandbox.testModule = {studentStore};
  run(source.replace("await import('./student-cloud.js')","testModule"));
  return {run,element,api,local,handlers};
}
const guest = {notes:[{text:'Private work in the guest dashboard'}]};
const first = device('first-student',guest);
await idle();
assert.match(first.element('#main').innerHTML,/Continue with Puter/);
assert.equal(first.run('S'),undefined);
await first.run('signInStudent()'); await idle();
assert.match(first.element('#main').innerHTML,/Python Foundations/);
assert.equal(first.run('S.notes.length'),0);
assert.deepEqual(JSON.parse(first.local.get('pypath1')),guest);
await first.run("S.notes.push({id:'note-one',date:today,i:0,title:'Request cycle',text:'Client, server, response'}); save()");
const phone = device('first-student');
await idle();
await phone.run('signInStudent()'); await idle();
assert.equal(phone.run('S.notes[0].text'),'Client, server, response');
await Promise.all([
  first.run("S.done['t0-0']=true; save()"),
  phone.run("S.logs.push({id:'session-one',date:today,title:'HTTP practice',m:30}); save()"),
]);
await first.run('refreshStudent()');
assert.equal(first.run('S.logs[0].m'),30);
assert.equal(first.run("S.done['t0-0']"),true);
await first.run("S.notes[0].text='日'.repeat(80000); save()");
await phone.run('refreshStudent()');
assert.equal(phone.run('S.notes[0].text.length'),80000);
await phone.run('S.notes=[]; save()');
await first.run('refreshStudent()');
assert.equal(first.run('S.notes.length'),0);
const other = device('second-student');
await idle();
await other.run('signInStudent()'); await idle();
assert.equal(other.run('S.logs.length'),0);
assert.equal(other.run("S.done['t0-0']"),undefined);
await other.run('signOutStudent()');
assert.equal(other.run('S'),null);
assert.equal(other.api.auth.isSignedIn(),false);
phone.api.authToken = 'changed';
await phone.run("S.done['t0-1']=true; save()");
assert.equal(phone.run('dirty'),true);
await first.run('refreshStudent()');
assert.equal(first.run("S.done['t0-1']"),undefined);
console.log('Student login, guest isolation, account isolation, cross-device reads, concurrent changes, large notes, deletion, sign-out and stale sessions passed.');
