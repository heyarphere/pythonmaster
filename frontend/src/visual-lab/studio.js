const lessons = {
 python: {
  title:'What happens when you rename a player?',
  goal:'A scoreboard needs to keep the original name even when a player changes their nickname.',
  question:'Make the scoreboard show the new name, Nova.', label:'Which name should print read?',
  options:['original','player'], answer:1,
  code:x=>['player = "Mira"','original = player','player = "Nova"','print('+x+')'],
  nodes:x=>[['First value','"Mira"'],['original','→ "Mira"'],['player','→ "Nova"'],['Output',x==='player'?'Nova':'Mira']],
  scenes:[['Create a name','Python binds player to the string "Mira". A name lets you refer to a value later.'],['Keep the first name','Both names now refer to the same string. Assignment does not create a permanent link between the names.'],['Change the nickname','The new assignment redirects player to "Nova". It leaves original pointing to "Mira".'],['Read the chosen name','print looks up the name inside the parentheses. Compare the output with the two references above.']],
  note:'Try changing the last line using the selector. Reassigning a name is different from editing a shared mutable object.',
  responses:['Mira printed because original kept its first reference. Which name was reassigned on line 3?','Nova printed because player now refers to the new string.']
 },
 sql:{
  title:'Whose order is it?',
  goal:'A receipt has a customer number. The customer name lives in a different table. Connect them without guessing from row order.',
  question:'Find the customer for order 42.',label:'Which columns belong together?',
  options:['o.id = c.id','o.customer_id = c.id'],answer:1,
  code:x=>['SELECT o.id, c.name','FROM orders AS o','JOIN customers AS c ON '+x,'WHERE o.id = 42;'],
  nodes:x=>[['Orders','id 42\ncustomer_id 7'],['Customers','7 · Mira\n42 · Dev'],['Match',x==='o.id = c.id'?'42 = 42':'7 = 7'],['Receipt',x==='o.id = c.id'?'42 · Dev':'42 · Mira']],
  scenes:[['Read the receipt','Order 42 belongs to customer 7. The order ID identifies a purchase, not a person.'],['Look up the customer table','The aliases o and c tell us which table each column comes from. Customer 7 is Mira. Customer 42 is Dev.'],['Compare the keys','An inner join keeps matching pairs. Even a wrong pair of columns can produce a convincing result if the numbers happen to match.'],['Check the result','WHERE keeps order 42. SELECT displays its number and the matched name. Does the name belong to customer 7?']],
  lines:[1,2,2,0],note:'This diagram follows one receipt through the query. It illustrates the logic, not a database execution plan.',
  responses:['Dev is customer 42. You matched the purchase number instead of the customer number stored on the order.','Mira is customer 7. The order’s customer_id points to the correct customer row.']
 },
 backend:{
  title:'Why did the login stop?',
  goal:'Follow a fictional login from the browser to the server. See exactly when a session can begin.',
  question:'Stop a failed sign-in before a session is created.',label:'Choose a simulated verification result',
  options:['Password matches','Password does not match'],answer:1,
  code:()=>['POST /login','account = lookup(email)','if not verified: return 401','return start_session(account)'],
  nodes:x=>[['Browser','POST /login'],['Server','Account found'],['Verification',x==='Password matches'?'Match':'Mismatch'],['Response',x==='Password matches'?'200 · Session':'401 · No session']],
  scenes:[['Send a request','The browser submits a login over HTTPS. This example uses no credentials and sends no request.'],['Find the account','The server looks up a fictional account. Finding a record alone does not prove ownership.'],['Check the proof','The server checks a password against the stored hash. Here you choose the result of that check.'],['Follow the decision','A mismatch ends the request with a generic error. A successful check allows this simplified service to start a session.']],
  note:'Illustrative pseudocode for a single-factor login. The real PyPath sign-in is separate.',
  responses:['A match starts a session. Try a mismatch and watch where the flow stops.','The service returns 401 and skips session creation. The final line never runs.']
 }
};
const el=id=>document.getElementById(id);
const make=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;return n};
let lesson,step,timer;
function stop(){clearInterval(timer);timer=null;el('play').textContent='▶ Play'}
function draw(){
 const x=el('choice').value;
 el('counter').textContent='SCENE 0'+(step+1)+' / 04';
 document.querySelector('progress').value=step+1;
 const nodes=lesson.nodes(x);
 el('diagram').replaceChildren(...nodes.map(([label,value],i)=>{
  const card=make('div','');card.className='node'+(i===step?' active':'');
  card.append(make('small',label),make('b',i<=step?value:'…'));return card;
 }));
 const [title,body]=lesson.scenes[step];
 el('caption').querySelector('h2').textContent=title;
 el('caption').querySelector('p').textContent=body+' '+nodes[step].join(' · ');
 const line=lesson===lessons.backend&&step===3&&el('choice').selectedIndex===1?2:lesson.lines?.[step]??step;
 document.querySelector('pre').replaceChildren(...lesson.code(x).map((v,i)=>{
  const row=make('span',v);if(line===i)row.className='line';return row;
 }));
 el('back').disabled=step===0;el('next').disabled=step===3;
 if(step===3)stop();
}
function load(){
 stop();step=0;
 const key=Object.hasOwn(lessons,location.hash.slice(1))?location.hash.slice(1):'python';
 lesson=lessons[key];
 for(const a of document.querySelectorAll('nav a')){
  if(a.hash==='#'+key)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
 document.querySelector('h1').textContent=lesson.title;
 for(const id of ['goal','note'])el(id).textContent=lesson[id];
 el('challenge').textContent=lesson.question;
 document.querySelector('label').textContent=lesson.label;
 el('choice').replaceChildren(...lesson.options.map(x=>make('option',x)));
 el('feedback').textContent='';
 el('hub').href='../technologies/'+key+'/';
 draw();
}
el('choice').onchange=()=>{stop();step=0;el('feedback').textContent='';draw()};
el('check').onclick=()=>{
 stop();step=3;draw();
 const i=el('choice').selectedIndex;
 el('feedback').textContent=(i===lesson.answer?'Correct. ':'Try again. ')+lesson.responses[i];
};
el('next').onclick=()=>{stop();step++;draw()};
el('back').onclick=()=>{stop();step--;draw()};
function play(){
 stop();if(step===3)step=0;draw();
 el('play').textContent='Pause';
 timer=setInterval(()=>{step++;draw()},7500);
}
el('play').onclick=()=>timer?stop():play();
el('reset').onclick=()=>{step=0;play()};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
window.addEventListener('hashchange',load);
load();
