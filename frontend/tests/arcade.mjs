import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=name=>readFileSync(new URL('../src/games/'+name+'.js',import.meta.url),'utf8');
const context=vm.createContext({window:{}});
vm.runInContext(read('engine'),context);
let total=0;
for(const key of ['html','css','javascript','python','sql','backend']){
  vm.runInContext(read(key),context);
  const {arcade,gameSession}=context.window;
  const game=arcade[key];
  assert.ok(game.project && game.link.startsWith('../'));
  const session=gameSession(game,()=>0.25);
  assert.equal(session.revise(),false);
  for(const [i,r] of game.rounds.entries()){
    total++;
    assert.equal(new Set(r.choices.map(x=>x[0])).size,3);
    assert.ok(r.choices.every(([a,b])=>a&&b));
    assert.ok(r.trace.length>=3 && r.trace.every(Boolean));
    assert.ok(r.topic && r.goal && r.example);
    assert.deepEqual([...session.order()].sort(),[0,1,2]);
    assert.equal(session.next(),false);
    for(const opt of [0,1,2]){
      if(opt===r.correct)continue;
      if(i%2===0)assert.equal(session.choose(opt).solved,false);
    }
    assert.equal(session.choose(r.correct).solved,true);
    assert.equal(session.choose(r.correct),null);
    assert.equal(session.next(),i===game.rounds.length-1?'end':true);
  }
  assert.equal(session.revise(),true);
  for(const [i,r] of game.rounds.filter((_,i)=>i%2===0).entries()){
    assert.equal(session.state().round.topic,r.topic);
    session.choose(r.correct);session.next();
  }
  assert.equal(session.revise(),false);
  assert.equal(gameSession(game).state().completed,0);
  console.log(key,game.rounds.length);
}
assert.equal(total,28);
