/* V45: every approved character has a reachable, deterministic care route. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const w={},cx=vm.createContext({window:w});
for(const f of ['roster-catalog','care-growth'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx);
const R=w.GANISASU_ROSTER,G=w.GANISASU_CARE_GROWTH;
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち'];
const newNames=['とりごん','ひかりん'],allNormal=[...names,...newNames];
assert.deepEqual(Array.from(R.names),allNormal);
assert.deepEqual(Array.from(R.allNames),[...allNormal,'つむごん','いおっち']);assert.ok(R.get('つむごん').hidden&&R.get('つむごん').condition===null);assert.ok(R.get('いおっち').hidden&&R.get('いおっち').condition===null);
assert.deepEqual(Array.from(G.OFFICIAL),allNormal);
assert.deepEqual(Array.from(G.ELIGIBLE),allNormal);
assert.ok(R.entries.every(e=>e.condition!==null));
const catalog=[...allNormal.map(name=>({name,w:{food:999}})),{name:'つむごん',w:{}},{name:'いおっち',w:{}},{name:'仮キャラ',w:{food:99999}}];
const fresh=()=>({stage:0,care:0,age:0,name:'たまごっち',stats:{hunger:70,happy:65,energy:80,clean:80,love:0},traits:{},events:[],discovered:['以前の発見'],residents:[{name:'以前の仲間'}],world:{selectedEgg:'normal',unlockedEggs:[]}});
function finish(actions,hidden=false,legacy=false){
 const s=fresh(),start=1000;
 if(hidden){s.world.selectedEgg=hidden===true?'tsumugon':hidden;s.world.unlockedEggs=['つむごん','いおっち'];}
 G.adopt(s,start);
 assert.ok(G.act(s,'warm',start+1,catalog).accepted);assert.ok(G.act(s,'warm',start+1,catalog).accepted,'no cooldown');
 G.tick(s,start+29999,catalog);assert.equal(s.stage,0);G.tick(s,start+30000,catalog);assert.equal(s.stage,1);
 actions.forEach(a=>assert.ok(G.act(s,a,start+30001,catalog).accepted));
 if(legacy)delete s.growth.routeVersion;
 assert.equal(s.name,'たまごっち');assert.equal(s.care,2+actions.length);
 G.tick(s,start+209999,catalog);assert.equal(s.stage,1);
 G.tick(s,start+210000,catalog);assert.equal(s.stage,3);assert.equal(s.growth.result,s.name);
 assert.deepEqual(Array.from(s.discovered),['以前の発見',s.name]);assert.equal(s.residents.length,1);
 return s.name;
}
const routes=[
 ['ぶっち',['sleep','sleep','bath','bath','sleep']],
 ['たけっち',['play','play','study','study','train']],
 ['ととっち',['sleep','sleep','food','food','sleep']],
 ['かずきっち',['play','play','play','play','play']],
 ['あさかっち',['play','play','food','food','play']],
 ['おふうっち',['food','food','chat','chat','food']],
 ['だいっち',['food','food','food','food','food']],
 ['まゆっち',['play','play','chat','chat','play']],
 ['けつっち',['bath','bath','play','play','train']],
 ['とりごん',['study','study','train','train','study']],
 ['ひかりん',['study','study','bath','bath','bath']]
];
for(const [name,actions] of routes){
 assert.equal(finish(actions),name);
 assert.equal(finish([...actions].reverse()),name,'action ordering does not change a clear route');
}
assert.equal(finish(['play','play','study','study','play']),'たけっち','training optional');
assert.equal(finish(['bath','bath','play','play','bath']),'けつっち','training optional');
assert.equal(finish(['food','food','food','food','play']),'だいっち','single-action dominance');
assert.equal(finish(['play','play','play','play','food']),'かずきっち','single-action dominance');
// An older, unrevealed child is migrated from its fixed legacy traits.
let migrated=fresh();G.adopt(migrated,1000);
G.act(migrated,'warm',1001,catalog);G.act(migrated,'voice',1001,catalog);G.tick(migrated,31000,catalog);
for(const a of ['sleep','bath','sleep','bath'])G.act(migrated,a,31001,catalog);
delete migrated.growth.actionCounts;
migrated=JSON.parse(JSON.stringify(migrated));
G.act(migrated,'sleep',31002,catalog);
assert.equal(migrated.growth.actionCounts.sleep,3);assert.equal(migrated.growth.actionCounts.bath,2);
G.tick(migrated,211000,catalog);assert.equal(migrated.name,'ぶっち');
// Enumerate every five-action sequence. New identities are reachable only
// on their explicitly strong rules; no existing route changes otherwise.
const winners=new Set(),oldWinners=new Set(),types=G.RULES[1].actions;
let cases=0,changed=0;
function combinations(prefix){
 if(prefix.length===5){
  const name=finish(prefix),old=finish(prefix,false,true),n=k=>prefix.filter(a=>a===k).length;
  assert.ok(allNormal.includes(name));assert.ok(names.includes(old));
  if(name==='とりごん')assert.ok(n('study')>=2&&n('train')>=2);
  else if(name==='ひかりん')assert.ok(n('study')>=2&&n('bath')>=2);
  else assert.equal(name,old,'old routes unchanged outside explicit new pair');
  if(name!==old){assert.ok(newNames.includes(name));changed++;}
  winners.add(name);oldWinners.add(old);cases++;return;
 }
 for(const a of types)combinations([...prefix,a]);
}
combinations([]);assert.equal(winners.size,11);assert.equal(oldWinners.size,9);assert.equal(cases,7**5);
console.log('Exhaustive coverage',cases,'new+old sequence pairs',winners.size,'reachable characters',changed,'intentional new pair routes');

assert.equal(finish(['food','food','food','food','food'],true),'つむごん');
assert.equal(finish(['play','play','food','food','food'],'iocchi'),'いおっち');
assert.equal(finish(['play','play','study','study','train','train']),'たけっち','strong original score ties remain old');
assert.equal(finish(['bath','bath','play','play','study','study']),finish(['bath','bath','play','play','study','study'],false,true),'strong original score tie remains old');
// An already revealed old save is not replaced by a different current candidate.
const old=fresh();old.stage=2;old.name='ととっち';old.care=7;
old.growth={version:1,phase:2,total:7,stageCare:0,startedAt:0,stageAt:330000,lastAt:330000,decayAt:330000,lastCare:{},values:{...old.stats},identity:'ととっち'};
G.tick(old,331000,catalog);assert.equal(old.stage,3);assert.equal(old.name,'ととっち');assert.equal(old.care,7);
console.log('PASS all 11 routes, optional training, count reconstruction, repeatable care; egg→child→final; hidden egg and old revealed identity preserved');
