/* V41 roster rules: pending official people have art and records but
 * are not silently assigned growth traits. No cooldown/adolescence. */
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const w={},cx=vm.createContext({window:w});
for(const f of ['roster-catalog','care-growth'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx);
const R=w.GANISASU_ROSTER,G=w.GANISASU_CARE_GROWTH;
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち'];
assert.deepEqual(Array.from(R.names),names);
assert.deepEqual(Array.from(G.OFFICIAL),names);
assert.deepEqual(Array.from(G.ELIGIBLE),names.slice(0,2));
assert.ok(R.entries.slice(2).every(e=>e.condition===null));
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
 G.tick(s,start+329999,catalog);assert.equal(s.stage,1);
 G.tick(s,start+330000,catalog);assert.equal(s.stage,3);assert.equal(s.growth.result,s.name);
 assert.deepEqual(Array.from(s.discovered),['以前の発見',s.name]);assert.equal(s.residents.length,1);
 return s.name;
}
assert.equal(finish(['chat','chat','chat','food','bath']),'ぶっち');
assert.equal(finish(['play','play','play','play','study']),'たけっち');
assert.equal(finish(['food','food','food','food','food']),'ぶっち');
assert.equal(finish(['food','food','food','food','food'],true),'つむごん');
// An already revealed old save is not replaced by a different current candidate.
const old=fresh();old.stage=2;old.name='ととっち';old.care=7;
old.growth={version:1,phase:2,total:7,stageCare:0,startedAt:0,stageAt:330000,lastAt:330000,decayAt:330000,lastCare:{},values:{...old.stats},identity:'ととっち'};
G.tick(old,331000,catalog);assert.equal(old.stage,3);assert.equal(old.name,'ととっち');assert.equal(old.care,7);
console.log('PASS all 9 official; 7 pending; repeatable care; egg→child→final; original routes; hidden egg and old revealed identity preserved');
