'use strict';
window.arcade = Object.create(null);
window.gameSession = function gameSession(game, random = Math.random) {
  const missed = new Set();
  let queue = game.rounds.map((_,i)=>i);
  let at = 0, solved = false, retry = false;
  function state() {
    const round = game.rounds[queue[at]];
    return {round, at, solved, retry, total:queue.length, missed:[...missed],
      completed:queue.filter((_,i)=>i<at || (i===at && solved)).length};
  }
  function order() {
    const ids = state().round.choices.map((_,i)=>i);
    for(let i=ids.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    return ids;
  }
  function choose(i) {
    const {round}=state();
    if(solved || !Number.isInteger(i) || !round.choices[i]) return null;
    solved=i===round.correct;
    if(!solved) missed.add(queue[at]);
    return {solved, reason:round.choices[i][1]};
  }
  function next() {
    if(!solved)return false;
    if(at+1===queue.length)return 'end';
    solved=false;at++;
    return true;
  }
  function revise(){
    if(!missed.size || !solved || at+1!==queue.length)return false;
    queue=[...missed];missed.clear();retry=true;at=0;solved=false;
    return true;
  }
  return {state,order,choose,next,revise};
};
