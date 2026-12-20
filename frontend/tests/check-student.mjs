import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {studentStore,mergeGuest} from '../src/student-cloud.js';

const seed=JSON.parse(readFileSync(new URL('../content/curriculum.json', import.meta.url),'utf8'));
global.fetch=async()=>({ok:true,json:async()=>seed});
const accounts=new Map();
function state(id){
  if(!accounts.has(id)) accounts.set(id,{fields:new Map(),marks:new Set()});
  return accounts.get(id);
}
const db={
  from(table){
    return {select(){return this},eq(column,id){this.id=id;return this},order(){return this},
      range(){
        const user=state(this.id);
        return {data:table==='study_fields'?[...user.fields].map(([path,value])=>({path,value})):
          [...user.marks].map(lesson_id=>({lesson_id}))};
      }};
  },
  async rpc(name,args){
    assert.equal(name,'pypath_save_plan');
    const user=state(args.p_user_id);
    for(const [key,value] of Object.entries(args.p_fields)){
      if(value===null)user.fields.delete(key);else user.fields.set(key,value);
    }
    args.p_mark.forEach(id=>user.marks.add(id));
    args.p_unmark.forEach(id=>user.marks.delete(id));
    return {error:null};
  }
};
const empty=()=>({done:{},links:{},answers:{},notes:[],logs:[],attempts:[],plans:{},goals:[60],created:'2026-12-15'});
async function open(id){
  const store=await studentStore(db,{id},empty,()=>true);
  const snapshot=await store.read();
  store.accept(snapshot);
  return {store,plan:snapshot.data};
}
const a=await open('first'), b=await open('first');
a.plan.done['t0-0']=true;
b.plan.notes.push({id:'one',text:'API'});
await Promise.all([a.store.write(a.plan),b.store.write(b.plan)]);
assert(state('first').marks.has(seed[1].id));
const phone=await open('first');
assert.equal(phone.plan.notes[0].text,'API');
assert(phone.plan.done['t0-0']);
assert.equal((await open('other')).plan.notes.length,0);
phone.plan.done['t0-0']=false;
await phone.store.write(phone.plan);
assert.equal(state('first').marks.size,0);
console.log('Shared checklist, concurrent notes, removal and account isolation passed.');

const guest=empty();
guest.notes.push({id:'one',text:'Guest conflict'},{id:'two',text:'New note'});
const imported=mergeGuest(phone.plan,guest,new Map());
assert.equal(imported.notes.length,2);
assert.equal(imported.notes[0].text,'API');
assert.equal(mergeGuest(imported,guest,new Map()).notes.length,2);
await phone.store.write(imported,[seed[1].id]);
assert.equal((await open('first')).plan.notes.length,2);
assert(state('first').marks.has(seed[1].id));
