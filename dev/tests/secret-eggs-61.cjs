/* Generalized hidden eggs: exact resident unlock trigger, actual legacy
 * migration/picker/duplicate guard plus modular engine events and care. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8');
const w={},context=vm.createContext({window:w,Math,Date,console});
for(const f of ['engine/roster-catalog','engine/care-growth','engine/resident-interactions'])vm.runInContext(read(f),context);
const R=w.GANISASU_ROSTER,G=w.GANISASU_CARE_GROWTH,P=w.GANISASU_BOX_INTERACTIONS;
const names=R.allNames;
assert.equal(names.length,15);assert.equal(new Set(names).size,15);
const catalog=R.allEntries.map(e=>({name:e.name,face:e.face,w:{}}));
const person=name=>({id:name,name,wx:10,wy:10,ai:{mode:'idle'}});
const unlocked=[];
assert.deepEqual(Array.from(R.unlockHidden([],unlocked)),[]);
assert.deepEqual(Array.from(R.unlockHidden([person('ととっち')],unlocked),x=>x.name),['いおっち']);
assert.deepEqual(unlocked,['いおっち']);
assert.deepEqual(Array.from(R.unlockHidden([person('ととっち'),person('だいっち')],unlocked)),[]);
assert.deepEqual(Array.from(R.unlockHidden([person('ととっち'),person('だいっち'),person('まゆっち')],unlocked),x=>x.name),['つむごん']);
assert.deepEqual(unlocked,['いおっち','つむごん']);
assert.deepEqual(Array.from(R.unlockHidden([person('ととっち'),person('だいっち'),person('まゆっち')],unlocked)),[]);
assert.equal(R.normalizeEgg('iocchi',['いおっち']),'iocchi');
assert.equal(R.normalizeEgg('iocchi',['つむごん']),'normal');
assert.equal(R.normalizeEgg('tsumugon',['つむごん']),'tsumugon');
assert.equal(R.normalizeEgg('tsumugon',['いおっち']),'normal');
assert.equal(R.normalizeEgg('unknown',unlocked),'normal');
const tiny=[];assert.equal(R.unlockHidden([person('いおっち')],tiny).length,0);assert.equal(R.unlockHidden([person('つむごん')],tiny).length,0);assert.deepEqual(Array.from(R.unlockHidden([person('つむごん'),person('いおっち')],tiny),e=>e.name),['ういっち']);assert.equal(R.unlockHidden([person('つむごん'),person('いおっち')],tiny).length,0);
const state={residents:new Map([['t',person('ととっち')]]),metadata:{},events:[],facilities:new Map()};
const interactions=P.create({world:state,now:()=>1000,random:()=>.99});
interactions.update(1000);interactions.update(4000);
assert.deepEqual(Array.from(state.metadata.unlockedEggs),['いおっち']);
assert.equal(state.events.filter(e=>e.type==='egg-unlock'&&e.egg==='いおっち').length,1);
state.residents.set('d',person('だいっち'));interactions.update(7000);
assert.equal(state.metadata.unlockedEggs.length,1);
state.residents.set('m',person('まゆっち'));interactions.update(10000);
assert.deepEqual(Array.from(state.metadata.unlockedEggs),['いおっち','つむごん']);
assert.equal(state.events.filter(e=>e.type==='egg-unlock'&&e.egg==='つむごん').length,1);
const restored=JSON.parse(JSON.stringify(state.metadata));
state.metadata=restored;state.events=[];interactions.update(13000);
assert.equal(state.events.filter(e=>e.type==='egg-unlock').length,0);
assert.ok(P.prefers(person('ととっち'),person('いおっち')));assert.ok(P.prefers(person('いおっち'),person('ととっち')));
assert.equal(P.prefers(person('だいっち'),person('いおっち')),false);
const fresh=()=>({stage:0,care:0,name:'たまごっち',stats:{hunger:70,happy:65,energy:80,clean:80,love:0},traits:{},events:[],discovered:[],residents:[],world:{selectedEgg:'normal',unlockedEggs:[]}});
function grow(egg,available,expected){
 let s=fresh();s.world.selectedEgg=egg;s.world.unlockedEggs=available;
 G.adopt(s,1000);G.act(s,'warm',1001,catalog);
 const chosen=G.valid(s)&&s.growth.egg;
 s.world.selectedEgg=egg==='iocchi'?'tsumugon':'iocchi';// editing the selected egg during growth must not change identity
 G.act(s,'voice',1002,catalog);G.tick(s,11000,catalog);
 s=JSON.parse(JSON.stringify(s));assert.equal(s.growth.egg,chosen);
 for(const a of ['food','food','food','food','food'])assert.ok(G.act(s,a,11001,catalog).accepted);
 G.tick(s,71000,catalog);assert.equal(s.name,expected);assert.equal(s.discovered.length,1);
 return s;
}
grow('iocchi',['いおっち','つむごん'],'いおっち');
grow('tsumugon',['いおっち','つむごん'],'つむごん');
grow('iocchi',['つむごん'],'だいっち');
grow('tsumugon',['いおっち'],'だいっち');
grow('normal',['いおっち','つむごん'],'だいっち');
grow('uicchi',['ういっち'],'ういっち');grow('uicchi',['つむごん'],'だいっち');
// Actual V9 migration and picker definitions, isolated DOM and save.
const v9=read('legacy/world-v9'),v10=read('world-v10'),core=read('legacy/core');
const slice=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const s=fresh();s.residents=[person('ととっち')];s.discovered=['ととっち'];s.world.selectedEgg='tsumugon';s.world.unlockedEggs=['つむごん'];s.world.unrelated='preserve by existing schema';
const picker={style:{},innerHTML:''},V9={};let saves=0,refreshes=0;
const ww={GANISASU_ROSTER:R},scope=vm.createContext({window:ww,s,V9,now:()=>1000,evolutions:[],document:{getElementById:id=>id==='v9EggPicker'?picker:null},saveV9(){saves++},refreshClock(){refreshes++}});
vm.runInContext(slice(v9,'function createWorld(){','// Static facilities are registered'),scope);
assert.deepEqual(Array.from(s.world.unlockedEggs),['つむごん','いおっち']);
assert.equal(s.world.selectedEgg,'tsumugon');assert.match(V9.lastMessage,/いおっち/);
vm.runInContext(slice(v9,'function renderEggPicker(){','const previousRender=window.render;')+'\nrenderEggPicker();',scope);
assert.match(picker.innerHTML,/v9SelectEgg\('normal'\)/);assert.match(picker.innerHTML,/v9SelectEgg\('tsumugon'\)/);assert.match(picker.innerHTML,/v9SelectEgg\('iocchi'\)/);
ww.v9SelectEgg('iocchi');assert.equal(s.world.selectedEgg,'iocchi');
s.growth={phase:0,egg:'iocchi'};ww.v9SelectEgg('tsumugon');assert.equal(s.world.selectedEgg,'iocchi');
vm.runInContext('renderEggPicker()',scope);assert.equal((picker.innerHTML.match(/disabled/g)||[]).length,3);
// Returning to existing saves with Toto present is enough; no new resident
// is automatically spawned, and no further saves/unlocks are repeated.
const game=fresh();game.residents=[person('ととっち')];game.discovered=['ととっち'];let saved=0,rerender=0;
const V10={};const v10ctx=vm.createContext({window:{GANISASU_ROSTER:R,render(){rerender++}},game,world:game.world,V10,saveV10(){saved++}});
vm.runInContext(slice(v10,'function syncCollectionUnlocks(){','let lastStatusRefresh')+'\nsyncCollectionUnlocks();syncCollectionUnlocks();',v10ctx);
assert.deepEqual(Array.from(game.world.unlockedEggs),['いおっち']);assert.equal(saved,1);assert.equal(rerender,1);assert.equal(game.residents.length,1);
// A second completed evolution never adds a duplicate resident. Use the
// actual core send function rather than just counting model discoveries.
const duplicate=grow('iocchi',['いおっち'],'いおっち');duplicate.residents=[person('ととっち'),person('いおっち')];
const duplicateScope=vm.createContext({s:duplicate,evolutions:catalog,Date,Math,note(){},save(){},render(){},showView(){}});
vm.runInContext(slice(core,'function sendToPlaza(){','function renderPlaza(){')+'\nsendToPlaza();',duplicateScope);
assert.equal(duplicate.residents.length,2);assert.equal(duplicate.stage,0);
console.log('PASS exact independent hidden unlocks, one-time events, locked chosen egg and invalid egg fallback, old save migration, real V9 picker, V10 no-op rescan and duplicate resident guard; 15 identities');
// The new relationship uses the existing ordinary weighted outing logic,
// not a forced/teleporting special event. Both must physically meet.
for(const f of ['engine/collision','engine/pathfinder','engine/simulation'])vm.runInContext(read(f),context);
for(const [first,second] of [['ととっち','いおっち'],['とりごん','ひかりん']]){
let stamp=1000;
const a={...person(first),id:'a',wx:30,wy:30,traits:{},ai:{mode:'idle',nextThinkAt:1000,needs:{energy:80,joy:80,satiety:80}}},
 b={...person(second),id:'b',wx:30,wy:70,traits:{},ai:{mode:'idle',nextThinkAt:1000,needs:{energy:80,joy:80,satiety:80}}};
const facility={id:'picnic',entrance:{x:110,y:60},slots:[{x:100,y:60},{x:120,y:60}],capacity:2,duration:15000};
const world={residents:new Map([['a',a],['b',b]]),facilities:new Map([[facility.id,facility]]),clock:{minutes:480,day:1},events:[]};
const collision=w.GANISASU_BOX_COLLISION.create({width:200,height:200,colliders:[]}),grid=collision.buildGrid(20),pathfinder=w.GANISASU_BOX_PATHFINDER.create({cellSize:20});
const sim=w.GANISASU_BOX_SIMULATION.create({world,collision,grid,pathfinder,now:()=>stamp,random:()=>.1});
sim.update(.08);assert.ok(a.ai.pairTripId&&a.ai.pairTripId===b.ai.pairTripId);assert.notEqual(a.ai.slotIndex,b.ai.slotIndex);
for(let i=0;i<250&&!(a.ai.mode==='visit'&&b.ai.mode==='visit');i++){stamp+=80;sim.update(.08);}
assert.equal(a.ai.mode,'visit');assert.equal(b.ai.mode,'visit');assert.equal(a.ai.facilityId,'picnic');assert.equal(b.ai.facilityId,'picnic');
assert.ok(a.relationships.b>0&&b.relationships.a>0);
console.log('PASS '+first+' and '+second+' physically meet through the ordinary preferred outing system');
}
