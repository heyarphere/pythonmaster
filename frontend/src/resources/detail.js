import {getClient} from '../supabase-client.js';
const card=document.querySelector('#resource');
try{
  const id=new URLSearchParams(location.search).get('id');
  if(!/^\d+$/.test(id))throw Error();
  const db=await getClient();
  const {data,error}=await db.from('resources').select('title,description,url').eq('id',id).single();
  if(error||!data)throw Error();
  const title=document.createElement('h2');title.textContent=data.title;
  const body=document.createElement('p');body.textContent=data.description;
  card.replaceChildren(title,body);
}catch{card.textContent='This resource is unavailable. Return to Resources or try again online.';}
