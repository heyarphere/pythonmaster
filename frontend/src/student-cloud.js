import {pages} from './supabase-client.js';
export {getClient} from './supabase-client.js';
// Each field is saved independently so devices can edit unrelated notes concurrently.
const records = ['done', 'answers', 'links'];
const lists = ['notes', 'logs', 'attempts'];


function fields(plan) {
  const result = new Map([['created', plan.created]]);
  plan.goals.forEach((value, i) => result.set('goal/' + i, value));
  for (const name of records) {
    for (const [id, value] of Object.entries(plan[name])) result.set(name + '/' + id, value);
  }
  for (const name of lists) {
    const items = name === 'notes' ? [...plan.notes].reverse() : plan[name];
    for (const item of items) result.set(name + '/' + item.id, item);
  }
  for (const [day, tasks] of Object.entries(plan.plans)) {
    result.set('day/' + day, true);
    tasks.forEach((task, position) => result.set('task/' + day + '/' + task.id, {position, task}));
  }
  return result;
}

function makePlan(values, empty) {
  const plan = empty();
  const tasks = new Map();
  for (const [path, value] of values) {
    const [name, id] = path.split('/');
    if (name === 'created') plan.created = value;
    if (name === 'goal') plan.goals[Number(id)] = value;
    if (records.includes(name)) Object.defineProperty(plan[name], id, {value, enumerable:true, configurable:true, writable:true});
    if (lists.includes(name)) plan[name].push(value);
    if (name === 'day') plan.plans[id] = [];
    if (name === 'task') {
      if (!tasks.has(id)) tasks.set(id, []);
      tasks.get(id).push(value);
    }
  }
  plan.notes.reverse();
  for (const [day, entries] of tasks) {
    if (Object.hasOwn(plan.plans, day)) {
      plan.plans[day] = entries.sort((a,b) => a.position - b.position || a.task.id.localeCompare(b.task.id)).map(entry => entry.task);
    }
  }
  return plan;
}

// Map the planner's original topic positions to permanent course IDs.
export async function studentStore(db,user,empty,isValid){
  const response=await fetch('./curriculum.json');
  if(!response.ok) throw Error('Missing topic map');
  const seed=await response.json();
  const topics=new Map();
  for(const lesson of seed.filter(row=>row.kind==='lesson')){
    const phase=seed.find(row=>row.id===lesson.parent_id);
    topics.set('done/t'+(phase.position-1)+'-'+(lesson.position-1),lesson.id);
  }
  let baseline=new Map();
  async function read(){
    const [rows,marks]=await Promise.all([
      pages(()=>db.from('study_fields').select('path,value').eq('user_id',user.id).order('path')),
      pages(()=>db.from('user_progress').select('lesson_id').eq('user_id',user.id).order('lesson_id'))
    ]);
    const values=new Map(rows.map(row=>[row.path,row.value]));
    const completed=new Set(marks.map(row=>row.lesson_id));
    for(const [key,id] of topics) if(completed.has(id)) values.set(key,true);
    const data=makePlan(values,empty);
    if(!isValid(data)) throw Error('Invalid saved plan');
    return {values,data:structuredClone(data)};
  }
  async function write(plan,guestMarks=[]){
    const next=fields(structuredClone(plan));
    const edits={},mark=[],unmark=[];
    for(const key of new Set([...baseline.keys(),...next.keys()])){
      const before=baseline.get(key),after=next.get(key);
      if(JSON.stringify(before)===JSON.stringify(after)) continue;
      if(topics.has(key)){
        if(Boolean(before)!==Boolean(after)) (after?mark:unmark).push(topics.get(key));
      } else edits[key]=after??null;
    }
    const {error}=await db.rpc('pypath_save_plan',{
      p_user_id:user.id,p_fields:edits,p_mark:[...new Set([...mark,...guestMarks])],p_unmark:unmark
    });
    if(error) throw Error(error.message);
    baseline=next;
  }
  return {read,write,accept(snapshot){baseline=snapshot.values}};
}

// Import only missing entries. Repeating an import cannot duplicate a note or task.
export function mergeGuest(student,guest,existing){
  const result=structuredClone(student);
  const combine=(left,right)=>[...left,...right.filter(x=>!left.some(y=>y.id===x.id))];
  for(const key of records)result[key]={...guest[key],...student[key]};
  for(const key of lists)result[key]=combine(student[key],guest[key]);
  for(const [day,tasks] of Object.entries(guest.plans))
    result.plans[day]=combine(student.plans[day]||[],tasks);
  result.goals=student.goals.map((n,i)=>existing.has('goal/'+i)?n:guest.goals[i]);
  return result;
}
