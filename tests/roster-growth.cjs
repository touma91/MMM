/* V45: every approved character has a reachable, deterministic care route. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const w={},cx=vm.createContext({window:w});
for(const f of ['roster-catalog','care-growth'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx);
const R=w.GANISASU_ROSTER,G=w.GANISASU_CARE_GROWTH;
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち'];
assert.deepEqual(Array.from(R.names),names);
assert.deepEqual(Array.from(R.allNames),[...names,'つむごん']);assert.ok(R.get('つむごん').hidden&&R.get('つむごん').condition===null);
assert.deepEqual(Array.from(G.OFFICIAL),names);
assert.deepEqual(Array.from(G.ELIGIBLE),names);
assert.ok(R.entries.every(e=>e.condition!==null));
const catalog=[...names.map(name=>({name,w:{food:999}})),{name:'つむごん',w:{}},{name:'仮キャラ',w:{food:99999}}];
const fresh=()=>({stage:0,care:0,age:0,name:'たまごっち',stats:{hunger:70,happy:65,energy:80,clean:80,love:0},traits:{},events:[],discovered:['以前の発見'],residents:[{name:'以前の仲間'}],world:{selectedEgg:'normal',unlockedEggs:[]}});
function finish(actions,hidden=false){
 const s=fresh(),start=1000;
 if(hidden){s.world.selectedEgg='tsumugon';s.world.unlockedEggs=['つむごん'];}
 G.adopt(s,start);
 assert.ok(G.act(s,'warm',start+1,catalog).accepted);assert.ok(G.act(s,'warm',start+1,catalog).accepted,'no cooldown');
 G.tick(s,start+29999,catalog);assert.equal(s.stage,0);G.tick(s,start+30000,catalog);assert.equal(s.stage,1);
 actions.forEach(a=>assert.ok(G.act(s,a,start+30001,catalog).accepted));
 assert.equal(s.name,'たまごっち');assert.equal(s.care,7);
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
 ['けつっち',['bath','bath','play','play','train']]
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
// Enumerate all five-action sequences: every one finishes as an official
// person, never a prototype/hidden egg, and each of the nine is reachable.
const winners=new Set(),types=G.RULES[1].actions;
let cases=0;
function combinations(prefix){if(prefix.length===5){const name=finish(prefix);assert.ok(names.includes(name));winners.add(name);cases++;return;}for(const a of types)combinations([...prefix,a]);}
combinations([]);assert.equal(winners.size,9);assert.equal(cases,7**5);
console.log('Exhaustive coverage',cases,'care sequences',winners.size,'reachable characters');

assert.equal(finish(['food','food','food','food','food'],true),'つむごん');
// An already revealed old save is not replaced by a different current candidate.
const old=fresh();old.stage=2;old.name='ととっち';old.care=7;
old.growth={version:1,phase:2,total:7,stageCare:0,startedAt:0,stageAt:330000,lastAt:330000,decayAt:330000,lastCare:{},values:{...old.stats},identity:'ととっち'};
G.tick(old,331000,catalog);assert.equal(old.stage,3);assert.equal(old.name,'ととっち');assert.equal(old.care,7);
console.log('PASS all 9 routes, optional training, count reconstruction, repeatable care; egg→child→final; hidden egg and old revealed identity preserved');
