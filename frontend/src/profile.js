import {getClient} from './supabase-client.js';
const id=new URLSearchParams(location.search).get('id');
const result=document.querySelector('#result');
if(!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id)){
  result.textContent='Invalid certificate ID.';
}else try{
  const db=await getClient();
  const {data,error}=await db.rpc('pypath_profile',{award_id:id});
  if(error)throw error;
  if(data?.id===id.toLowerCase()){
    document.querySelector('#holder').textContent=data.recipient;
    document.querySelector('#number').textContent=data.id;
    result.textContent='Verified · '+data.basis+' · course completion · '+data.issued;
  }else result.textContent='This profile is private or unavailable.';
}catch(error){result.textContent=error?.code==='PT429'?'Verification limit reached. Try again next minute.':'Verification unavailable. Reconnect and reload.';}
