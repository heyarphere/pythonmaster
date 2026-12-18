import {getClient} from '../supabase-client.js';
import {external} from '../hub.js';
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
  const url=new URL(data.url);
  if(url.protocol==='https:' && url.pathname.length>1 &&
    (!/(youtube\.com|youtu\.be)$/.test(url.hostname)||url.pathname==='/watch'&&url.searchParams.has('v'))){
    const header=document.createElement('h3');header.textContent='Optional further learning';
    card.append(header,external('Read source',url.href));
  }
}catch{card.textContent='This resource is unavailable. Return to Resources or try again online.';}
