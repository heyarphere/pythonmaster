import {pages} from './supabase-client.js';
// Immutable changes union by event UUID. Independent field keys never overwrite one another.
// Concurrent edits of the same field converge on (timestamp, UUID), retaining history.
export function channel(db,owner,apply){
 const prefix='pypath.events.'+owner+'.';
 const drafts=new Map();
 let alive=true, running=false, timer;
 function local(){
   return Object.keys(localStorage).filter(k=>k.startsWith(prefix)).map(k=>JSON.parse(localStorage.getItem(k))).filter(Boolean);
 }
 function latest(events){
   const byKey=new Map();
   for(const e of events){
     const old=byKey.get(e.item);
     if(!old||old.stamp<e.stamp||(old.stamp===e.stamp&&old.id<e.id))byKey.set(e.item,e);
   }
   return [...byKey.values()];
 }
 async function sync(){
   if(!alive||running)return;
   running=true;
   try{
     const remote=await pages(()=>db.from('learning_events').select('*').eq('user_id',owner).order('id'));
     if(!alive)return;
     const ids=new Set(remote.map(x=>x.id));
     drafts.clear();
     const pending=local().filter(e=>!ids.has(e.id));
     // Only unsent operations need a local queue. The view persists merged state.
     apply(latest([...remote,...pending]));
     for(const e of local())if(ids.has(e.id))localStorage.removeItem(prefix+e.id);
     if(pending.length){
       const {error}=await db.from('learning_events').upsert(pending,{onConflict:'user_id,id',ignoreDuplicates:true});
       if(error)throw error;
       for(const e of pending)localStorage.removeItem(prefix+e.id);
     }
   }catch{ /* Retain pending changes locally until reconnect. */ }
   finally{running=false;}
 }
 function put(item,value,stamp=Date.now()){
   if(!alive)return;
   const previous=drafts.get(item),id=crypto.randomUUID();
   drafts.set(item,id);
   localStorage.setItem(prefix+id,JSON.stringify({user_id:owner,id,item,value,stamp}));
   if(previous)localStorage.removeItem(prefix+previous);
   clearTimeout(timer);timer=setTimeout(sync,600);
 }
 const repeat=setInterval(sync,60000);
 window.addEventListener('online',sync);window.addEventListener('focus',sync);
 queueMicrotask(sync);
 return {put,close(){alive=false;clearTimeout(timer);clearInterval(repeat);window.removeEventListener('online',sync);window.removeEventListener('focus',sync)}};
}
