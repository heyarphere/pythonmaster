// Synthetic controls only. No browser, renderer, clipboard, network or production API.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const read=file=>readFileSync(new URL('../src/games/'+file,import.meta.url),'utf8');
const keys=['html','css','javascript','python','sql','backend'];
const click={preventDefault(){}};
function setup(key){
  const standalone=!key;
  const html=standalone?readFileSync(process.argv[2],'utf8'):read('index.html');
  const elements=new Map();
  class Element {
    children=[]; textContent=''; attributes={};
    addEventListener(){}
    classList={remove(){},toggle(){}};
    replaceChildren(...items){this.children=items}
    focus(){document.focused=this}
    setAttribute(k,v){this.attributes[k]=v}
    querySelector(sel){assert.equal(sel,'small');return {textContent:this.label}}
  }
  for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*>/g)){
    assert.ok(!elements.has(m[1]));
    const e=new Element(); e.hidden=m[0].includes(' hidden');
    e.label=html.slice(m.index+m[0].length).match(/^<small>(.*?)<\/small>/)?.[1];
    elements.set(m[1],e);
  }
  const get=id=>{assert.ok(elements.has(id),id);return elements.get(id)};
  const document={getElementById:get,createElement:()=>new Element(),documentElement:{hasAttribute:()=>standalone}};
  const window={};
  const context=vm.createContext({window,document,FormData:class extends Map{constructor(){super()}},URLSearchParams,location:{search:'?play='+key},navigator:{}});
  if(standalone){
    for(const tag of ['script','style']){
      const text=html.split('<'+tag+'>')[1].split('</'+tag+'>')[0];
      assert.ok(html.includes('sha256-'+createHash('sha256').update(text).digest('base64')));
      if(tag==='script')vm.runInContext(text,context);
    }
  }else{
    for(const file of ['engine',...keys,'play'])vm.runInContext(read(file+'.js'),context);
  }
  return {get,window,document,context};
}
let rounds=0;
const offline=setup();
for(const key of keys){
  for(const app of [offline,setup(key)]){
    const {get,window,document,context}=app;
    if(app===offline)get(key).onclick(click);
    const game=window.arcade[key];
    assert.equal(get('title').textContent,game.name);
    assert.equal(get('play').hidden,false);
    function solve(r,miss){
      assert.equal(get('topic').textContent,r.topic);
      assert.equal(get('next').hidden,true);
      const buttons=get('choices').children;
      const find=i=>buttons.find(b=>b.textContent.endsWith('  '+r.choices[i][0]));
      if(miss)for(const i of [0,1,2].filter(i=>i!==r.correct)){
        find(i).onclick();
        assert.equal(get('feedback').textContent,'Try again. '+r.choices[i][1]);
        assert.equal(get('next').hidden,true);
      }
      find(r.correct).onclick();
      assert.equal(get('next').hidden,false);
      assert.equal(get('walk').hidden,false);
      for(const [n,text] of r.trace.entries()){
        if(n)get('advance').onclick();
        assert.equal(get('steps').children[n].textContent,text);
      }
      get('advance').onclick();
      assert.equal(get('steps').children[0].attributes['aria-current'],'step');
      get('next').onclick();
      rounds++;
    }
    game.rounds.forEach(r=>solve(r,true));
    assert.equal(document.focused,get('badge'));
    assert.equal(get('revise').hidden,false);
    delete context.navigator.clipboard;
    await get('copy').onclick();
    assert.match(get('copied').textContent,/manually/);
    let copied;
    context.navigator.clipboard={writeText:async x=>{copied=x}};
    await get('copy').onclick();
    assert.equal(copied,get('shareText').textContent);
    get('revise').onclick();
    game.rounds.forEach(r=>solve(r,false));
    assert.equal(get('revise').hidden,true);
    get('again').onclick();
    assert.equal(document.focused,get('topic'));
    if(app===offline){
      get('choose').onclick(click);
      assert.equal(get('menu').hidden,false);
    }else assert.equal(get('project').href,game.link);
  }
}
assert.equal(rounds,112);
console.log('Synthetic control checks passed for 112 round plays across both editions.');
