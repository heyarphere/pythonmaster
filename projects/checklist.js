const checks=[...document.querySelectorAll('[data-key]')];
const count=document.querySelector('#project-count');
function update(){
  count.textContent=checks.filter(c=>c.checked).length+' of '+checks.length+' milestones completed';
}
for(const box of checks){
  const key='pypath.project.'+box.dataset.key;
  box.checked=localStorage.getItem(key)==='1';
  box.onchange=()=>{localStorage.setItem(key,box.checked?'1':'0');update();};
}
update();
