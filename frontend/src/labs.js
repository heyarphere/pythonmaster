const $=id=>document.getElementById(id);
$('query').onclick=()=>{
  const w=new Worker('./sql-worker.js');
  $('query').disabled=true;
  $('rows').textContent='Loading SQLite…';
  const timer=setTimeout(()=>finish('Timed out after 20 seconds.'),20000);
  function finish(text){
    clearTimeout(timer);w.terminate();$('query').disabled=false;$('rows').textContent=text;
  }
  w.onmessage=e=>finish(e.data);
  w.onerror=()=>finish('SQLite unavailable. Check your connection.');
  w.postMessage($('sql').value);
};
const books=new Map([[1,{id:1,title:'Python'}]]);
let next=2;
$('send').onclick=()=>{
  const reply=(status,data)=>$('response').textContent=status+' '+JSON.stringify(data,null,2);
  const path=$('path').value.trim(),method=$('verb').value;
  if(method==='GET'&&path==='/books')return reply(200,[...books.values()]);
  if(method==='POST'&&path==='/books'){
    try{
      const title=JSON.parse($('payload').value).title;
      if(typeof title!=='string'||!title.trim())throw Error();
      const item={id:next++,title};
      books.set(item.id,item);return reply(201,item);
    }catch{return reply(400,'Send a JSON object with a title.');}
  }
  const id=Number(path.match(/^\/books\/(\d+)$/)?.[1]);
  if(!books.has(id))return reply(404,'Book or endpoint missing');
  if(method==='DELETE'){books.delete(id);return reply(204,null);}
  if(method==='GET')return reply(200,books.get(id));
  reply(405,'Method not allowed');
};
