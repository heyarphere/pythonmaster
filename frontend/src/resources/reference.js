const filter=document.querySelector('#filter');
if(filter){
  const rows=[...document.querySelectorAll('.entry')];
  filter.oninput=()=>{
    const term=filter.value.trim().toLowerCase();
    for(const row of rows)row.hidden=!row.textContent.toLowerCase().includes(term);
    document.querySelector('#count').textContent=rows.filter(row=>!row.hidden).length+' / '+rows.length;
  };
  filter.oninput();
}
