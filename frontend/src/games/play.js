(()=>{
  const $=id=>document.getElementById(id);
  const offline=document.documentElement.hasAttribute('data-offline');
  const showMenu=()=>{
    $('menu').hidden=false;$('play').hidden=true;
    document.title='Study arcade · PyPath';
    $('home').textContent='← All games';
    $('html').focus();
  };
  if(offline){
    for(const key of Object.keys(window.arcade)){
      $(key).onclick=event=>{event.preventDefault();start(key,true)};
    }
    for(const element of [$('home'),$('choose')]){
      element.onclick=event=>{event.preventDefault();showMenu()};
    }
  }
  function start(key,focus){
    const game=window.arcade[key];
    if(!game)return;
    const label=$(key).querySelector('small').textContent.split('/ ')[1];
    $('menu').hidden=true;$('play').hidden=false;
    if(!offline)$('home').href='../technologies/'+key+'/';
    $('home').textContent=offline?'← All games':'← '+label+' hub';
    $('subject').textContent=label+' / PRACTICE';
    $('title').textContent=game.name;
    document.title=game.name+' · PyPath';
    let session;
    function track(){
      const {total,completed,retry}=session.state();
      $('count').textContent=(retry?'Revision':'Mission')+' · '+completed+' of '+total+' solved';
      $('rail').replaceChildren(...Array.from({length:total},(_,i)=>{
        const part=document.createElement('span');
        if(i<completed)part.className='done';
        return part;
      }));
    }
    function draw(focus){
      const {round,at,total}=session.state();
      $('walk').hidden=true;
      $('steps').replaceChildren();
      $('live-step').textContent='';
      let current=0;
      function showStep(){
        $('steps').replaceChildren(...round.trace.map((value,i)=>{
          const item=document.createElement('li');
          if(i===current)item.setAttribute('aria-current','step');
          item.textContent=i<=current?value:'…';
          return item;
        }));
        $('advance').textContent=current===round.trace.length-1?'Replay steps':'Show next step';
      }
      $('advance').onclick=()=>{
        current=(current+1)%round.trace.length;
        showStep();
        $('live-step').textContent='Step '+(current+1)+' of '+round.trace.length+' · '+round.trace[current];
      };
      $('finish').hidden=true;$('card').hidden=false;
      $('next').hidden=true;$('feedback').textContent='';
      $('topic').textContent=round.topic;
      $('goal').textContent=round.goal;
      $('example').textContent=round.example;
      $('choices').replaceChildren(...session.order().map((i,pos)=>{
        const button=document.createElement('button');
        button.textContent=String.fromCharCode(65+pos)+'  ·  '+round.choices[i][0];
        button.onclick=()=>{
          const result=session.choose(i);
          if(!result)return;
          button.className=result.solved?'right':'wrong';
          $('feedback').textContent=(result.solved?'Solved. ':'Try again. ')+result.reason;
          if(result.solved){
            for(const item of $('choices').children){
              item.setAttribute('aria-disabled','true');
              item.tabIndex=-1;
            }
            track();$('walk').hidden=false;showStep();$('next').hidden=false;
            $('next').textContent=at===total-1?'See results →':'Next mission →';
          }
        };
        return button;
      }));
      track();
      if(focus)$('topic').focus();
    }
    function finish(){
      const {missed}=session.state();
      $('card').hidden=true;$('finish').hidden=false;
      $('badge').textContent=game.name+' · Completed';
      $('recap').textContent=missed.length?'Revisit '+missed.map(i=>game.rounds[i].topic).join(', ')+'.':'Every answer in this round was right on the first try.';
      $('revise').hidden=!missed.length;
      $('brief').textContent=game.project;if(!offline)$('project').href=game.link;
      $('shareText').textContent='I completed '+game.name+' on PyPath and practised '+label+' across '+game.rounds.length+' missions.';
      $('copied').textContent='';$('badge').focus();
    }
    $('copy').onclick=async()=>{
      try{await navigator.clipboard.writeText($('shareText').textContent);$('copied').textContent='Copied. Paste it only where you want to share.'}
      catch{$('copied').textContent='Select the achievement text above to copy it manually.'}
    };
    $('next').onclick=()=>{if(session.next()==='end')finish();else draw(true)};
    $('revise').onclick=()=>{if(session.revise())draw(true)};
    $('again').onclick=()=>{session=window.gameSession(game);draw(true)};
    session=window.gameSession(game);draw(focus);
  }
  if(!offline)start(new URLSearchParams(location.search).get('play'),false);
})();
