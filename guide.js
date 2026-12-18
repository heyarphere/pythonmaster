const sections={
  'Cheat sheets':[
    ['Python collections','Use a list for order, a set for membership and a dict for key lookups.','ids = [1, 1, 3]\nunique = set(ids)\nprint(3 in unique)'],
    ['HTTP responses','201 created · 204 success without body · 400 invalid request · 401 authentication needed · 403 forbidden · 404 missing · 409 conflict · 429 slow down.'],
    ['SQL grouping','WHERE filters rows before grouping. HAVING filters the groups.','SELECT title, COUNT(*) FROM books GROUP BY title HAVING COUNT(*) > 1;'],
    ['Git review','Check what you staged before committing.','git status\ngit diff --staged\ngit log --oneline -5']
  ],
  'Glossary':[
    ['Endpoint','An HTTP method and path handled by your application, such as GET /books.'],
    ['Schema','A definition of expected fields, data types and constraints.'],
    ['Idempotency','Repeating a request has the same intended effect as doing it once. A retry of a payment needs an idempotency key.'],
    ['Latency vs throughput','Latency measures time for one request. Throughput counts requests completed per unit of time.'],
    ['Transaction','A unit of database work that either commits or rolls back together.']
  ],
  'Common errors':[
    ['ModuleNotFoundError','Check the interpreter and install the dependency inside its virtual environment.','python -m pip show fastapi'],
    ['TypeError when adding','Input text and numbers have different types. Validate the text before converting.','print(int("21") + 1)'],
    ['FastAPI 422','Read detail.loc in the JSON response. Match the field name, nesting and type to the request model.'],
    ['Address already in use','Check whether another dev server is running or choose a free port.','uvicorn main:app --port 8010']
  ],
  'FAQ':[
    ['What syncs?','Account lesson marks and student planner records sync. Guest marks, lesson notes, review cards and streak dates stay in this browser. Use planner Notes for synced writing.'],
    ['Can I run a web server here?','The browser runs Python snippets. Run FastAPI, Docker and network services in a local development environment.'],
    ['How do I earn a certificate?','Sign in and complete all published lessons. Claim it under Your account. A preview is not an issued award.']
  ]
};
const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text||'';return node;};
for(const [title,items] of Object.entries(sections)){
  const card=el('article');card.className='glass';card.append(el('h3',title));
  for(const [name,body,sample] of items){
    const entry=el('details');entry.append(el('summary',name),el('p',body));
    if(sample)entry.append(el('pre',sample));card.append(entry);
  }
  document.querySelector('#reference').append(card);
}

// Steppable visual models keep explanations readable without diagram downloads.
const flows={
  'JWT':['Issue signed claims','Send bearer token','Check signature, issuer, audience and expiry','Apply resource permissions'],
  'DB index':['Find key 42','Choose branch 40–49','Read leaf 42','Follow pointer to row'],
  'Async loop':['Start request A','Await database I/O','Run ready task B','Resume A with result'],
  'Docker layers':['Base Python image','Cache dependencies','Copy changing source','Start isolated container'],
  'Caching':['Miss on book 7','Fetch database row','Cache for 60 seconds','Next lookup hits cache'],
  'Load balancer':['Receive request','Exclude unhealthy nodes','Choose next ready server','Forward response']
};
const panel=document.querySelector('#visual');
for(const [name,steps] of Object.entries(flows)){
  const box=el('article');box.className='glass';
  const list=el('ol'),next=el('button','Next step →');next.className='secondary';
  let index=0;
  for(const step of steps)list.append(el('li',step));
  function draw(){
    [...list.children].forEach((li,i)=>li.setAttribute('aria-current',i===index?'step':'false'));
    next.textContent=index===steps.length-1?'Replay':'Next step →';
  }
  next.onclick=()=>{index=(index+1)%steps.length;draw();};
  draw();box.append(el('h3',name),list,next);panel.append(box);
}
