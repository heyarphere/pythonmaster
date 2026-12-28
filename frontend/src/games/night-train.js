// Real label association and FormData, with an entirely simulated booking service.
(()=>{
  const el=id=>document.getElementById(id);
  const form=el('ticket');
  const seat=el('seat');
  const fields=['label-for','field-name','button-type'].map(el);
  const output=el('ticket-status');
  const trips=[
    ['Varanasi','B7','seat','seat'],
    ['Patna','C4','berth','seat_code'],
    ['Delhi','A9','place','reservation']
  ];
  let trip=0;
  const complete=new Set();
  function update(){
    el('seat-label').htmlFor=fields[0].value;
    seat.name=fields[1].value;
    el('preview-pass').type=fields[2].value;
    const terminal=el('payload');
    terminal.textContent=JSON.stringify(Object.fromEntries(new FormData(form)));
    el('pass-seat').textContent=seat.value || '—';
    el('pass-seat').classList.toggle('invalid',seat.value!==trips[trip][1]);
    el('night').classList.remove('depart');
    el('next-trip').hidden=true;
    el('checks').replaceChildren();
    output.textContent='Ready to test your changes.';
  }
  function test(){
    const [,expected,id,key]=trips[trip];
    const data=new FormData(form);
    const checks=[
      [el('seat-label').control===seat,'Label points to the seat field.','The label cannot find the input. Match for to its id: '+id+'.'],
      [data.has(key),'Booking data has the requested key.','The booking service reads name, not id. It needs '+key+'.'],
      [el('preview-pass').type==='button','Preview cannot submit the form.','Preview should leave the booking untouched. A submit button would send it.'],
      [seat.value===expected,'The seat matches the request.','Change the seat in the ticket preview to '+expected+'.']
    ];
    const passed=checks.filter(row=>row[0]).length;
    el('checks').replaceChildren(...checks.map(([ok,yes,no])=>{
      const item=document.createElement('li');
      item.textContent=(ok?'✓ ':'Fix · ')+(ok?yes:no);
      item.className=ok?'pass':'fix';
      return item;
    }));
    if(passed===4){
      complete.add(trip);
      el('night').classList.add('depart');
      el('next-trip').hidden=false;
      el('next-trip').textContent=trip===2?'Play from the start':'Next station →';
    }
    output.textContent=passed+'/4 checks passed. '+(passed===4?
      (complete.size===3?'All three routes repaired. Try building your own booking form.':'Ticket ready. The train can leave!'):
      'Read the repair notes and try again.');
  }
  function load(){
    const [city,expected,id,key]=trips[trip];
    el('destination').textContent=city;
    el('ticket-brief').textContent='Reserve '+expected+' for '+city+'. Connect the label to the printed input ID, send the seat as “'+key+'” and keep Preview from submitting.';
    el('input-id').textContent=id;
    seat.id=id;
    seat.value='A1';
    fields[0].value='unlinked';fields[1].value='';fields[2].value='submit';
    update();
    el('route-number').textContent='Route '+(trip+1)+' / 3';
  }
  fields.forEach(field=>field.addEventListener('input',update));
  seat.oninput=update;
  form.onsubmit=event=>{event.preventDefault();test()};
  el('preview-pass').onclick=event=>{event.preventDefault();test()};
  el('test-trip').onclick=test;
  el('next-trip').onclick=()=>{
    trip=(trip+1)%trips.length;
    if(!trip)complete.clear();
    load();fields[0].focus();
  };
  load();
})();