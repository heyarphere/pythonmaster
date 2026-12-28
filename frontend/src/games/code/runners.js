import {renderDungeon,renderWorld} from './depth.js';
const $=id=>document.getElementById(id);
const stage=$('stage'),out=$('output'),preview=$('preview');
const fail=message=>{throw Error(message)};
const directions={right:1,left:-1,up:-6,down:6};
const tile=n=>'ABCDEF'[n%6]+(Math.floor(n/6)+1);
function board(rule,pos,key){
 const grid=document.createElement('div');grid.className='scene board';grid.setAttribute('aria-hidden','true');
 for(let i=0;i<36;i++){
  const cell=document.createElement('b');
  const [style,label]=i===pos?['hero','🤖']:rule.walls.includes(i)?['wall','■']:rule.spikes.includes(i)?['danger','▲']:rule.exit===i?['','🚪']:!key&&rule.key===i?['','🔑']:['',''];
  cell.className=style;cell.textContent=label;grid.append(cell);
 }
 stage.replaceChildren(grid);
 renderDungeon(stage,rule,pos,key);
 out.textContent='Hero '+tile(pos)+' · '+(key?'Key held':rule.key?'Key '+tile(rule.key):'No key needed')+' · Door '+tile(rule.exit)+'\nWalls '+rule.walls.map(tile).join(' ')+' · Spikes '+rule.spikes.map(tile).join(' ');
}
async function python(src,rule,pause){
 const variables=new Map();
 const lines=src.split('\n').map((s,i)=>({text:s.trim(),indent:s.length-s.trimStart().length,no:i+1})).filter(x=>x.text&&!x.text.startsWith('#'));
 let cursor=0,pos=0,key=false,opened=false,count=0,usedLoop=false,guard=false;
 function parse(depth){
  if(depth>3)fail('Try fewer nested blocks.');
  const nodes=[];
  while(cursor<lines.length&&lines[cursor].indent>=depth*4){
   const line=lines[cursor++],msg='Line '+line.no+': ';
   if(line.indent!==depth*4)fail(msg+'indent by four spaces per block.');
   const assignment=/^([a-z][a-z0-9_]*)\s*=\s*([1-9])$/.exec(line.text);
   if(assignment){
    if(depth||/^(i|open|for|if|range|has_key|at_door|move_\w+)$/.test(assignment[1]))fail(msg+'choose a top-level step count such as steps = 3.');
    variables.set(assignment[1],Number(assignment[2]));continue;
   }
   const loop=/^for i in range\(([1-9]|[a-z][a-z0-9_]*)\):$/.exec(line.text);
   const repeats=loop&&(Number(loop[1])||variables.get(loop[1]));
   if(loop&&!repeats)fail(msg+'define '+loop[1]+' as a whole number from 1 to 9 before the loop.');
   const check=/^if (at_door|has_key)\(\):$/.exec(line.text);
   const move=/^move_(right|left|up|down)\(\)$/.exec(line.text);
   if(loop||check)nodes.push({loop:repeats||1,check:check?.[1],body:parse(depth+1),msg});
   else if(move||line.text==='open()')nodes.push({move:move?.[1],msg});
   else fail(msg+'use move_right(), move_down(), move_left(), move_up(), open() or a supported block.');
  }
  if(!nodes.length)fail('Add an instruction. Indent the body of each block by four spaces.');
  return nodes;
 }
 async function walk(nodes,inside=false){
  for(const node of nodes){
   if(++count>60)fail('Too many actions. Shorten the loop to stay within 60 operations.');
   if(opened)fail('The door is already open. Remove the extra instructions.');
   if(node.body){
    if(node.check==='at_door'&&pos!==rule.exit||node.check==='has_key'&&!key)continue;
    if(node.loop>1)usedLoop=true;
    for(let i=0;i<node.loop;i++)await walk(node.body,inside||node.check==='at_door');
   }else if(node.move){
    const next=pos+directions[node.move];
    if(next<0||next>35||Math.abs(next%6-pos%6)>1)fail(node.msg+'outside the board at '+tile(pos)+'. Change direction.');
    if(rule.walls.includes(next)||rule.spikes.includes(next))fail(node.msg+'blocked by '+(rule.walls.includes(next)?'stone':'spikes')+' at '+tile(next)+'. Turn earlier.');
    pos=next;key=key||pos===rule.key;board(rule,pos,key);await pause(290);
   }else{
    if(pos!==rule.exit)fail(node.msg+'you are at '+tile(pos)+'. Reach '+tile(rule.exit)+' before opening.');
    if(rule.key&&!key)fail('Collect the key at '+tile(rule.key)+' first.');
    opened=true;guard=inside;
   }
  }
 }
 await walk(parse(0));
 if(!opened)fail('Stopped at '+tile(pos)+'. Reach the exit and call open().');
 if(rule.exit===21&&!usedLoop)fail('Route correct. Now replace repeated moves with a loop.');
 if(rule.exit===26&&!guard)fail('Put open() inside the at_door() check.');
 return 'Door open. Trace complete in '+count+' instructions.';
}
// Rebuild a small, inert vocabulary. No student HTML is inserted into the live document.
export function fortress(src,rule){
 preview.replaceChildren();
 const root=document.createElement('div'),stack=[root];
 for(const token of src.match(/<[^>]*>|[^<]+|</g)||[]){
  const last=stack.at(-1);
  if(!token.startsWith('<')){last.append(document.createTextNode(token));continue}
  const match=/^<(\/?)(header|nav|form|button|input)(?:\s+type\s*=\s*(['"])(password|text)\3)?\s*\/?>$/i.exec(token);
  if(!match)fail('Use header, nav, form, button or input. Only quoted text/password input types are supported.');
  const tag=match[2].toLowerCase();
  if(match[1]){
   if(stack.length===1||last.localName!==tag||match[4])fail('Check the closing tag '+token+'. Close the inner element first.');
   stack.pop();continue;
  }
  if(match[4]&&tag!=='input'||tag!=='input'&&token.endsWith('/>'))fail('Pair this element with a closing tag.');
  if(['button','form','nav','header'].includes(tag)&&last.closest(tag))fail('Do not nest matching '+tag+' elements.');
  const el=document.createElement(tag);
  if(tag==='input'){el.type=match[4]||'text';el.disabled=true;el.placeholder='Demo only'}
  if(tag==='button')el.type='button';
  if(tag==='form')el.onsubmit=e=>e.preventDefault();
  last.append(el);if(tag!=='input')stack.push(el);
 }
 if(stack.length!==1)fail('Close the '+stack.at(-1).localName+' element.');
 preview.append(root);
 const parts=['header','nav button','form input[type=password]'];
 const part=parts.indexOf(rule);
 const valid=parts.map((selector,i)=>[...root.querySelectorAll(selector)].some(el=>i===2?el.closest('form').querySelector('button')?.textContent.trim():el.textContent.trim()));
 stage.querySelectorAll('.brick').forEach((b,i)=>b.classList.toggle('on',i<part||valid[i]));
 if(valid[part]&&part===2)stage.querySelector('.brick:last-child').classList.add('on');
 if(!valid[part])fail('Missing '+rule+' or a visible label. Check which tag contains the control.');
 return 'Structure recognized. Fortress section powered.';
}
function css(src,rule){
 const row=$('guns');row.style.cssText='';
 const before=[...row.children].map(g=>[g.offsetLeft,g.offsetTop]);
 for(const declaration of src.split(';').filter(s=>s.trim())){
  const m=/^\s*(display|justify-content|align-items)\s*:\s*([a-z-]+)\s*$/.exec(declaration);
  if(!m||!CSS.supports(m[1],m[2])||m[1]==='display'&&m[2]!=='flex')fail('Use display: flex and supported axis properties. Separate declarations with semicolons.');
  row.style.setProperty(m[1],m[2]);
 }
 if(row.style.display!=='flex')fail('Activate flex layout with display: flex;');
 const target=$('targets');
 const offsets=[...row.children].map((gun,i)=>[gun.offsetLeft-target.children[i].offsetLeft,gun.offsetTop-target.children[i].offsetTop]);
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  [...row.children].forEach((gun,i)=>gun.animate([{transform:'translate('+(before[i][0]-gun.offsetLeft)+'px,'+(before[i][1]-gun.offsetTop)+'px)'},{transform:'none'}],370));
 out.textContent='Offsets in pixels (x, y) · '+offsets.map(pair=>pair.join(', ')).join(' / ');
 if(offsets.some(([x])=>Math.abs(x)>1))fail('Check horizontal spacing with justify-content. Aim at the red circles.');
 if(offsets.some(([,y])=>Math.abs(y)>1))fail('The x positions match. Use align-items to change height.');
 return 'All three aligned. Defense online.';
}
async function javascript(src,rule,signal){
 const button=$('lock'),code=src.trim().replace(/;$/,'').trim();
 if(rule==='filter'){
  const m=/^codes\.filter\(\s*([a-z])\s*=>\s*\1\s*(>=|>|<|<=)\s*(\d+)\s*\)$/.exec(code);
  if(!m)fail('Try codes.filter(n => n > number). Use one letter for the parameter.');
  const n=+m[3],list=[2,7,4,9].filter(v=>({'>':v>n,'>=':v>=n,'<':v<n,'<=':v<=n})[m[2]]);
  out.textContent='Returned ['+list.join(', ')+']';
  if(String(list)!=='7,9'||!(m[2]==='>'&&n===5||m[2]==='>='&&n===6))fail('Test the boundary. 5 must be excluded and 6 included.');
 }else{
  const m=/^document\.querySelector\(\s*(['"])#lock\1\s*\)\s*\.\s*(.*)$/.exec(code);
  if(!m)fail('Select the lock using document.querySelector("#lock").');
  if(rule==='unlock'){
   if(!/^disabled\s*=\s*false$/.test(m[2]))fail('Set disabled to the boolean false without quotes.');
   button.disabled=false;
  }else{
   if(!/^addEventListener\(\s*(['"])click\1\s*,\s*unlock\s*\)$/.test(m[2]))fail('Listen for click and pass unlock as the callback.');
   $('feedback').textContent='Listener connected. Press the vault switch to finish.';
   button.focus();
   await new Promise((resolve,reject)=>{
    button.addEventListener('click',resolve,{once:true,signal});
    signal.addEventListener('abort',()=>reject(Error('Stopped')),{once:true});
   });
  }
 }
 button.textContent='Unlocked';return 'Vault opened.';
}
function backend(src,[verb,path,status,body]){
 const m=/^@app\.(get|post)\(\s*(['"])([^'"]+)\2\s*,\s*status_code\s*=\s*(\d{3})\s*\)\s*\n(?:async )?def [a-zA-Z_]\w*\(\):\s*\n +return\s+(.+)$/s.exec(src.trim());
 if(!m)fail('Use the decorator, def line and an indented return with a JSON object.');
 if(m[1]!==verb||m[3]!==path)fail('The request does not match this route. Check method and path.');
 let data;try{data=JSON.parse(m[5])}catch{fail('Return valid JSON with double-quoted keys.')}
 out.textContent='Simulated HTTP '+m[4]+' · '+JSON.stringify(data);
 if(+m[4]!==status)fail('Route matched. Check the status for this outcome.');
 if(JSON.stringify(data)!==JSON.stringify(body))fail('Status matched. Compare the response field and value types.');
 return 'Simulated response delivered.';
}
function describePlan(detail){
 if(detail.startsWith('SCAN '))return 'Walk through a table or index.';
 if(detail.startsWith('SEARCH '))return 'Narrow the rows with a lookup.';
 if(detail.includes('TEMP B-TREE'))return 'Build temporary storage for sorting, grouping or distinct values.';
 return 'Another step chosen by SQLite.';
}
function sql(code,level,signal){
 return new Promise((resolve,reject)=>{
  const w=new Worker('sql.js');
  const stop=()=>{clearTimeout(timeout);w.terminate()};
  const timeout=setTimeout(()=>{stop();reject(Error('SQLite timed out. Check your connection or simplify the query and retry.'))},12000);
  signal.addEventListener('abort',()=>{stop();reject(Error('Stopped'))},{once:true});
  w.onerror=()=>{stop();reject(Error('SQLite could not start. Check your connection and retry.'))};
  w.onmessage=({data})=>{
   stop();if(data.error)return reject(Error(data.error));
   const {columns,values}=data.rows;
   out.textContent=[columns,...values].map(row=>row.join(' | ')).join('\n')||'No matching rows';
   if(data.plan){
     out.textContent+='\n\nSQLite query plan · up to 24 steps\n'+data.plan.map((step,i)=>
       (i+1)+'. '+step+'\n'+describePlan(step)).join('\n');
   }
   stage.querySelectorAll('b').forEach((node,i)=>node.classList.toggle('on',values.some(row=>row.includes(node.textContent)||row.includes(i+1))));
   renderWorld(stage,'sql');
   if(!data.ok)return reject(Error('Check the selected columns, filters and joins. Your query must also work when evidence changes.'));
   resolve(level.rule==='explore'?'Practice result · up to 12 rows. Run Code checks the mission separately.':'Evidence matched on both datasets.');
  };
  w.postMessage({code,rule:level.rule,solution:level.solution});
 });
}
export function scene(id,rule){
 stage.className='';stage.replaceChildren();preview.replaceChildren();out.textContent='';
 if(id==='python')return board(rule,0,false);
 const layout={
 html:'<div class="scene keep"><b class="brick">Roof</b><b class="brick">Gate</b><b class="brick">Shield</b><b class="brick">Core</b></div>',
 css:'<div class="lanes"><div id="targets"><i>×</i><i>×</i><i>×</i></div><div id="guns"><i class="gun">▲</i><i class="gun">▲</i><i class="gun">▲</i></div></div>',
 javascript:'<div class="scene vault"><button id="lock">Switch</button></div>',
 sql:'<div class="clues"><b>Noor</b><b>Ira</b><b>Leo</b></div>',
 backend:'<div class="belt"><strong>🍕</strong></div>'};
 stage.innerHTML=layout[id];
 if(id==='css'){
  $('targets').style.justifyContent=rule[0];$('targets').style.alignItems=rule[1];
  stage.querySelector('.lanes').setAttribute('aria-hidden','true');out.textContent='Targets · horizontal '+rule[0]+' · vertical '+rule[1]+'. Red rings = targets, mint triangles = turrets.';
 }
 if(id==='javascript')$('lock').disabled=rule!=='event';
 if(id==='sql')out.textContent='1 Noor · 2 Ira · 3 Leo\nReports: 1 Gallery, 2 Cafe, 3 Gallery\nVerified: 1 yes, 2 yes, 3 no';
 renderWorld(stage,id);
 if(id==='backend')out.textContent='Request → '+rule[0].toUpperCase()+' '+rule[1]+' → waiting';
}
export function execute(id,src,level,signal,pause){
 scene(id,level.rule);
 if(id==='sql')return sql(src,level,signal);
 if(id==='python')return python(src,level.rule,pause);
 return ({html:fortress,css,javascript,backend})[id](src,level.rule,signal);
}
