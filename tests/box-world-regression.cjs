/* Independent engine regression suite. No browser, real save or network required. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});
const makeResident=(id,wx,wy,name=id)=>({id,name,wx,wy,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}});
const memory=()=>({s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}});
// Recreate the authored paving occupancy at 4px sampling for the headless
// long-run tests. The browser separately tests the actual rounded canvas mask.
let terrainPixels=null;
function paintAuthored(engine){
 const t=engine.terrain;if(!terrainPixels){
  terrainPixels=new Uint8ClampedArray(t.width*t.height*4);
  const layout=w.GANISASU_BOX_PARK_LAYOUT;
  for(let y=0;y<t.height;y+=4)for(let x=0;x<t.width;x+=4)if(layout.roadAt(x,y))terrainPixels[(y*t.width+x)*4+3]=255;
 }
 t.paintMask({width:t.width,height:t.height,getContext(){return {getImageData(){return {data:terrainPixels};}};}},2,.01,100);
}
let stamp=1000;
function simulation(residents,facilities,shapes=[]){const collision=w.GANISASU_BOX_COLLISION.create({width:200,height:200,colliders:shapes}),grid=collision.buildGrid(20),pathfinder=w.GANISASU_BOX_PATHFINDER.create({cellSize:20}),world={residents:new Map(residents.map(r=>[r.id,r])),facilities:new Map(facilities.map(f=>[f.id,f])),clock:{minutes:480,day:1}};const sim=w.GANISASU_BOX_SIMULATION.create({world,pathfinder,grid,collision,now:()=>stamp,random:()=>.5});return {sim,world,collision};}
const fac=(id,x,y,interior)=>({id,entrance:{x,y},slots:[{x,y}],capacity:1,duration:15000,interior});
function tick(sim,seconds){for(let i=0;i<seconds/.08;i++){stamp+=80;sim.update(.08);}}
{
 const a=makeResident('a',30,110),b=makeResident('b',170,110),l=fac('left',30,110),r=fac('right',170,110);const {sim}=simulation([a,b],[l,r]);sim.assignRoute(a,r);sim.assignRoute(b,l);tick(sim,15);assert.ok(a.ai.visits>0 && b.ai.visits>0,`head-on routes did not complete: ${JSON.stringify([a,b])}`);console.log('PASS simultaneous opposing routes');
}
{
 const a=makeResident('a',90,90),r=fac('right',170,110);const {sim,collision}=simulation([a],[r],[{type:'rect',x:70,y:70,w:40,h:40}]);tick(sim,.2);assert.equal(collision.isBlocked(a.wx,a.wy,7),false);tick(sim,8);assert.ok(a.ai.visits>0);console.log('PASS invalid imported spawn recovery');
}
{
 const a=makeResident('a',90,90),r=fac('cafe',90,90,'cafe');const {sim,world}=simulation([a],[r]);sim.assignRoute(a,r);assert.equal(a.ai.inside,true);tick(sim,5);assert.ok(a.ai.roomPhase);tick(sim,14);assert.equal(a.ai.inside,false);a.ai.mode='queue';a.ai.facilityId='removed';tick(sim,.1);assert.equal(a.ai.mode,'idle');console.log('PASS indoor phases and removed facility recovery');
}
{
 const a=makeResident('a',10,10,'ぶっち'),b=makeResident('b',20,10,'たけっち'),world={residents:new Map([['a',a],['b',b]]),metadata:{}};const system=w.GANISASU_BOX_INTERACTIONS.create({world,now:()=>3000,random:()=>0});assert.equal(system.update(3000)[0].ruleId,'butchi_takecchi_sauna');assert.equal(world.metadata.pairEvents.butchi_takecchi_sauna,1);console.log('PASS special pair action');
}
{
 const data=w.GANISASU_WORLD_DATA,s=memory();s.setItem('uchino_minna_tchi_v01','legacy sentinel');const bundle=w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents:[makeResident('a',370,610,'ぶっち'),makeResident('b',470,670,'たけっち')],world:{},now:()=>stamp});const landscaped=w.GANISASU_BOX_PARK_LAYOUT.decorate(bundle,w.GANISASU_BOX_CATALOG);const e=w.GANISASU_BOX_ENGINE.create({world:landscaped,storage:s,now:()=>stamp,random:()=>.42});paintAuthored(e);const results=e.selfTest();for(const [k,v] of Object.entries(results))if(k!=='renderSmokeTest')assert.equal(v,true,k);for(let j=0;j<1500;j++){stamp+=80;e.update(.08);}assert.ok([...e.state.residents.values()].every(r=>r.ai.visits>0),`real map residents visited facilities: ${JSON.stringify([...e.state.residents.values()].map(r=>({id:r.id,wx:r.wx,wy:r.wy,mode:r.ai.mode,facility:r.ai.facilityId,visits:r.ai.visits})))}`);assert.ok([...e.state.residents.values()].every(r=>r.ai.inside||!e.collision.isBlocked(r.wx,r.wy,7)));const before=e.snapshot();e.persist();assert.equal(s.getItem('uchino_minna_tchi_v01'),'legacy sentinel');e.load();assert.deepEqual(JSON.stringify(e.snapshot().residents),JSON.stringify(before.residents));console.log('PASS real map 2-minute walking, self-tests, save migration and isolation');
}

{
 const map=w.GANISASU_BOX_TILE_MAP.create({width:40,height:40,tileSize:40});const mask=(start,end)=>({width:40,height:40,getContext(){return {getImageData(){const data=new Uint8ClampedArray(40*40*4);for(let y=0;y<40;y++)for(let x=start;x<end;x++)data[(y*40+x)*4+3]=255;return {data};}};}});map.paintMask(mask(0,16),2);map.paintMask(mask(20,40),3);assert.ok(map.getMaterialMask(0,0,2).some(v=>v));assert.ok(map.getMaterialMask(0,0,3).some(v=>v));const copy=w.GANISASU_BOX_TILE_MAP.create({width:40,height:40,tileSize:40});copy.load(map.serialize());assert.equal(JSON.stringify(copy.getMaterialMask(0,0,2)),JSON.stringify(map.getMaterialMask(0,0,2)));console.log('PASS multiple material masks in one tile and round-trip');
}
{
 const data=w.GANISASU_WORLD_DATA;
 // Test several different long-run schedules and assert no character stays in a walking
 // state without movement, and that venue capacity is respected.
 for(let seed=1;seed<=6;seed++){
  let x=seed;const random=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
  let residents=[makeResident('a',370,610,'ぶっち'),makeResident('b',470,670,'たけっち'),makeResident('c',330,790,'だいっち'),makeResident('d',450,790,'まゆっち'),makeResident('e',400,900,'ほかの仲間')];
  const bundle=w.GANISASU_BOX_PARK_LAYOUT.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents,world:{},now:()=>stamp}),w.GANISASU_BOX_CATALOG),e=w.GANISASU_BOX_ENGINE.create({world:bundle,now:()=>stamp,random});paintAuthored(e);const stationary=new Map();
  for(let i=0;i<4500;i++){stamp+=80;e.update(.08);for(const r of e.state.residents.values()){const old=stationary.get(r.id)||{x:r.wx,y:r.wy,t:0};if(r.ai.mode==='walk'&&Math.hypot(r.wx-old.x,r.wy-old.y)<.01)old.t+=.08;else old.t=0;old.x=r.wx;old.y=r.wy;stationary.set(r.id,old);assert.ok(old.t<20,`resident ${r.id} stuck in run ${seed}: ${JSON.stringify(r.ai)}`);}if(i%50===0){for(const f of e.state.facilities.values()){const users=[...e.state.residents.values()].filter(r=>['walk','meeting','visit'].includes(r.ai.mode)&&r.ai.facilityId===f.id&&r.ai.reserved!==false);assert.ok(users.length<=f.capacity,`capacity ${f.id}`);}}}
  const visits=[...e.state.residents.values()].map(r=>r.ai.visits||0);assert.ok(visits.every(v=>v>0),`resident did not visit in run ${seed}: ${visits}`);assert.ok(e.state.metadata.unlockedEggs.includes('つむごん'));console.log('PASS six-minute schedule',seed,'visits',visits.join(','));
 }
}
{
 const a=makeResident('a',30,90,'ぶっち'),b=makeResident('b',30,110,'たけっち');const f={...fac('onsen',170,100,'onsen'),capacity:2,slots:[{x:170,y:90},{x:170,y:110}]};const collision=w.GANISASU_BOX_COLLISION.create({width:200,height:200}),grid=collision.buildGrid(20),pathfinder=w.GANISASU_BOX_PATHFINDER.create({cellSize:20}),world={residents:new Map([['a',a],['b',b]]),facilities:new Map([['onsen',f]]),clock:{minutes:480,day:1},metadata:{}};const interactions=w.GANISASU_BOX_INTERACTIONS.create({world,now:()=>stamp,random:()=>0});const sim=w.GANISASU_BOX_SIMULATION.create({world,pathfinder,grid,collision,interactions,now:()=>stamp,random:()=>.5});tick(sim,2);assert.equal(a.ai.mode,'social');assert.equal(b.ai.mode,'social');assert.ok(a.ai.dialogue?.turns?.some(t=>t.text==='風呂行こかー'));tick(sim,10);assert.ok(a.ai.inside&&b.ai.inside,'pair should physically visit onsen together after the invitation');assert.ok(a.ai.pairTripId&&a.ai.pairTripId===b.ai.pairTripId);console.log('PASS pair activity reserves two slots and walks to onsen');
}
{
 const design=w.GANISASU_BOX_PARK_LAYOUT,base=w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,world:{}}),land=design.decorate(base,w.GANISASU_BOX_CATALOG);
 const plants=land.entities.filter(design.isPlant);
 assert.ok(plants.length>65,'landscape density lost');
 assert.ok(plants.every(design.offRoad),'a planted footprint crosses a walkway');
 const furniture=land.entities.filter(e=>!design.isPlant(e)&&['furniture','decoration'].includes(e.category));
 for(const e of furniture)for(const plant of plants)assert.ok(!design.overlap(e,plant,4),'plant covers '+e.id+' / '+plant.id);
 for(const f of land.facilities.filter(f=>['benchWest','benchEast','benchSouthWest','benchSouthEast'].includes(f.id))){
  assert.ok(design.roadAt(f.entrance.x,f.entrance.y));
  assert.ok(f.slots.every(p=>design.roadAt(p.x,p.y)));
 }
 assert.ok(!design.roadAt(220,792)&&!design.roadAt(585,792),'old tiny bench road spur remains');
 for(const x of [248,300,350,450,500,530]){
  assert.ok(!design.roadAt(x,1000),'duplicate east–west road still exists');
  assert.ok(design.roadAt(x,1042),'single promenade must be continuous');
 }

 assert.ok(new Set(land.entities.map(e=>e.id)).size===land.entities.length,'duplicate scenery IDs');
 for(const [x,y] of [[400,1370],[400,1244],[282,1150],[518,1150],[400,1042],[400,900],[400,770],[190,585],[645,620],[400,510],[265,300],[565,350],[410,220],[570,980],[180,930]])assert.ok(design.roadAt(x,y),`missing route at ${x},${y}`);
 for(const lot of base.entities.filter(e=>e.kind==='lot'))assert.ok(!design.roadAt(lot.x+lot.w/2,lot.y+lot.h/2),'paving crosses a building plot');
 console.log('PASS road hierarchy and distinct planting footprints',land.entities.length,'entities,',plants.length,'plants');
}
{
 const terrain=w.GANISASU_BOX_TILE_MAP.create({width:200,height:200,tileSize:20});
 const collision=w.GANISASU_BOX_COLLISION.create({width:200,height:200}),grid=collision.buildGrid(20),weighted=w.GANISASU_BOX_PATHFINDER.create({cellSize:20,terrain}),shortest=w.GANISASU_BOX_PATHFINDER.create({cellSize:20});
 const road=2,grass=0;for(let x=1;x<9;x++)terrain.set(x,1,road);for(let y=1;y<9;y++)terrain.set(8,y,road);
 assert.equal(terrain.materialAt(30,30),road);assert.equal(terrain.materialAt(90,90),grass);
 const getPath=f=>f.find(grid,30,30,170,170,()=>false);
 const pavementShare=path=>path.filter(p=>terrain.materialAt(p.x,p.y)===road).length/path.length;
 const direct=getPath(shortest),preferred=getPath(weighted);
 assert.ok(pavementShare(preferred)>.8&&pavementShare(preferred)>pavementShare(direct),JSON.stringify(preferred));
 assert.ok(preferred.length<direct.length*2.5,'excessive detour');
 const lawn=weighted.find(grid,30,30,90,90);assert.equal(lawn.at(-1).x,90);assert.equal(lawn.at(-1).y,90);
 // Edits must change future routes immediately without recreating the engine.
 terrain.fillRect(0,0,10,10,grass);for(let y=1;y<=8;y++)terrain.set(1,y,road);for(let x=1;x<=8;x++)terrain.set(x,8,road);
 assert.ok(pavementShare(getPath(weighted))>.8,'road cost cache did not update after edit');
 // Grass remains available for bypassing closed roads.
 const barrier=(x,y)=>x<60&&y>80&&y<120;
 const bypass=weighted.find(grid,30,30,170,170,barrier);
 assert.ok(bypass?.length&&bypass.every(p=>!barrier(p.x,p.y)));
 console.log('PASS material-aware route preference, grass access, live road edits and bypasses');
}
{
 const r=makeResident('habit',30,30),food={...fac('cafe',170,90),trait:'food'},active={...fac('ferris',170,140),trait:'active'};
 const {sim,world}=simulation([r],[food,active]);r.traits.food=0;
 world.clock.minutes=12*60;const lunch=sim.facilityWeight(r,food);
 world.clock.minutes=15*60;assert.ok(lunch>sim.facilityWeight(r,food));
 r.traits.food=20;assert.ok(sim.facilityWeight(r,food)>sim.facilityWeight(r,active));
 r.ai.recentFacilities=['cafe'];assert.ok(sim.facilityWeight(r,food)<sim.facilityWeight({...r,ai:{...r.ai,recentFacilities:[]}},food));
 r.ai.nextThinkAt=stamp+1e8;const initial=r.ai.needs.satiety;tick(sim,10);assert.ok(r.ai.needs.satiety<initial);
 console.log('PASS personality, mealtime, recency and continuous needs');
}
{
 const data=w.GANISASU_WORLD_DATA,adapter=w.GANISASU_BOX_LEGACY_ADAPTER,world={expansionUnlocked:true,builtBuildings:[{id:'bookshop-test',type:'library',lotId:'lotWest',x:170,y:1155}]};
 const options={data,residents:[],world},engine=w.GANISASU_BOX_ENGINE.create({world:adapter.fromLegacy(options)});
 const f=engine.state.facilities.get('bookshop-test');assert.equal(f.trait,'smart');f.trait='social';
 const sync=w.GANISASU_BOX_LEGACY_SYNC.create({engine,adapter,data});sync.sync(options);
 assert.equal(engine.state.facilities.get('bookshop-test').trait,'smart');assert.ok(engine.state.entities.has('bookshop-test'));
 console.log('PASS existing library personality preference upgrades without replacing building');
}
{
 const a=makeResident('a',150,90),b=makeResident('b',30,110),c=makeResident('c',30,150),f={...fac('cafe',170,100,'cafe'),capacity:2,slots:[{x:170,y:90},{x:170,y:110}]};
 const {sim,world}=simulation([a,b,c],[f]);c.ai.nextThinkAt=stamp+1e6;
 assert.ok(sim.assignPair([a,b],f,stamp,'friend-outing'));
 tick(sim,1);assert.equal(a.ai.mode,'meeting');assert.equal(b.ai.mode,'walk');assert.equal(a.ai.inside,false);
 assert.ok(sim.assignRoute(c,f));assert.equal(c.ai.mode,'queue');
 tick(sim,4);assert.ok(a.ai.inside&&b.ai.inside);assert.equal(a.ai.startedAt,b.ai.startedAt);assert.equal(a.ai.activityUntil,b.ai.activityUntil);assert.equal(a.ai.pairTripId,b.ai.pairTripId);assert.notEqual(a.ai.slotIndex,b.ai.slotIndex);assert.equal(a.ai.sharedSeat.slot,b.ai.sharedSeat.slot);assert.equal(a.ai.sharedSeat.side,-b.ai.sharedSeat.side);
 assert.equal(c.ai.mode,'queue');
 console.log('PASS rendezvous waits outside then both enter together, no overbooking');
}
{
 const a=makeResident('a',150,90),b=makeResident('b',30,110),f={...fac('cafe',170,100,'cafe'),capacity:2,slots:[{x:170,y:90},{x:170,y:110}]};
 const {sim,world}=simulation([a,b],[f]);assert.ok(sim.assignPair([a,b],f,stamp,'friend-outing'));tick(sim,1);assert.equal(a.ai.mode,'meeting');
 world.residents.delete(b.id);tick(sim,.2);assert.equal(a.ai.mode,'visit');assert.equal(a.ai.pairTripId,null);
 world.facilities.delete(f.id);tick(sim,.2);assert.equal(a.ai.mode,'idle');console.log('PASS vanished companion and removed facility recover without deadlock');
}
{
 const a=makeResident('a',30,90,'だいっち'),b=makeResident('b',30,110,'まゆっち'),c=makeResident('c',30,150),f={...fac('cafe',170,100,'cafe'),capacity:2,slots:[{x:170,y:90},{x:170,y:110}]};
 const {sim}=simulation([a,b,c],[f]);assert.ok(sim.assignRoute(c,f));const before=JSON.stringify([a.ai,b.ai]);assert.equal(sim.assignPair([a,b],f,stamp,'friend-outing'),false);assert.equal(JSON.stringify([a.ai,b.ai]),before);console.log('PASS pair reservation is atomic when capacity is insufficient');
}
{
 const a=makeResident('a',30,90,'だいっち'),b=makeResident('b',30,110,'まゆっち'),f={...fac('cafe',170,100,'cafe'),capacity:2,slots:[{x:170,y:90},{x:170,y:110}]};
 a.relationships.b=3;b.relationships.a=3;const collision=w.GANISASU_BOX_COLLISION.create({width:200,height:200}),grid=collision.buildGrid(20),pathfinder=w.GANISASU_BOX_PATHFINDER.create({cellSize:20}),world={residents:new Map([['a',a],['b',b]]),facilities:new Map([['cafe',f]]),clock:{minutes:480,day:1},metadata:{}};
 const sim=w.GANISASU_BOX_SIMULATION.create({world,pathfinder,grid,collision,now:()=>stamp,random:()=>0});tick(sim,5);assert.equal(world.events[0].type,'friend-outing');assert.ok(a.ai.inside&&b.ai.inside);assert.equal(a.ai.startedAt,b.ai.startedAt);assert.equal(a.relationships.b,4);assert.equal(b.relationships.a,4);console.log('PASS friends autonomously schedule a shared outing and grow friendship on arrival');
}
{
 const room=w.GANISASU_CAFE_ROOM;
 let count=0;
 for(let slot=0;slot<6;slot++)for(let table=0;table<6;table++)for(const side of [-1,1]){
  const a={slotIndex:slot,sharedSeat:{slot:table,side}};
  for(const phase of ['enter','toPickup','toSeat','leave']){
   const points=room.travel(a,phase);
   for(let i=1;i<points.length;i++){
    // Last (or first on departure) segment is the act of taking the assigned seat.
    if(phase==='toSeat'&&i===points.length-1||phase==='leave'&&i===1)continue;
    assert.ok(room.clear(points[i-1],points[i]),'a walking route crossed furniture');
   }
   for(let i=0;i<=20;i++){const p=room.position({...a,roomPhase:phase,roomProgress:i/20});assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.pose==='walk');}
   count++;
  }
  const left=room.seatAssignment({...a,sharedSeat:{slot:table,side:-1}});
  const right=room.seatAssignment({...a,sharedSeat:{slot:table,side:1}});
  assert.equal(left.table.id,right.table.id);assert.ok(Math.hypot(left.seat.x-right.seat.x,left.seat.y-right.seat.y)>40);
 }
 console.log('PASS independent cafe tables, paired seating and '+count+' traversable room routes');
}
{
 const room=w.GANISASU_ONSEN_ROOM;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 for(let slot=0;slot<4;slot++){
  for(let phaseIndex=0;phaseIndex<room.phases.length;phaseIndex++){
   const phase=room.phases[phaseIndex][0];let prev;
   for(let n=0;n<=1000;n++){
    const pos=room.position({slotIndex:slot,roomPhase:phase,roomProgress:n/1000});
    assert.ok(Number.isFinite(pos.x)&&Number.isFinite(pos.y)&&pos.x>=0&&pos.x<900&&pos.y>=0&&pos.y<642);
    if(prev&&distance(prev,pos)>20)assert.ok(prev.alpha<.04&&pos.alpha<.04,'visible teleport across cutaway');
    if(pos.zone==='pool')assert.ok(pos.x>=345&&pos.x<=735&&pos.y>=240&&pos.y<=312,'outside bath or steps');
    prev=pos;
   }
   if(phaseIndex+1<room.phases.length){const next=room.position({slotIndex:slot,roomPhase:room.phases[phaseIndex+1][0],roomProgress:0});assert.ok(distance(prev,next)<.001,'phase transition discontinuity: '+phase);}
  }
  assert.ok(room.baths.every((p,j)=>j===slot||distance(p,room.baths[slot])>60));
  assert.ok(room.rests.every((p,j)=>j===slot||distance(p,room.rests[slot])>40));
 }
 console.log('PASS onsen route continuity, four separate bath/rest places and invisible cutaway transitions');
}
{
 const activity=w.GANISASU_OUTDOOR_ACTIVITY,base=w.GANISASU_BOX_PARK_LAYOUT.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,world:{}}),w.GANISASU_BOX_CATALOG);
 const world={entities:new Map(base.entities.map(e=>[e.id,e]))};
 let count=0;
 for(const f of base.facilities.filter(f=>!f.interior&&['sit','eat','play','look'].includes(f.kind))){
  for(let slot=0;slot<f.capacity;slot++){
   const s=f.slots[slot],r={id:'fixture',name:'ぶっち',wx:s.x,wy:s.y,ai:{facilityId:f.id,mode:'visit',slotIndex:slot,startedAt:1000,activityUntil:11000}},before=JSON.stringify(r);
   let prev;
   for(let n=0;n<=1000;n++){
    const p=activity.projection(world,r,1000+n*10);
    assert.ok(Number.isFinite(p.wx)&&Number.isFinite(p.wy)&&p.wx>=0&&p.wx<=800&&p.wy>=0&&p.wy<=1400);
    if(prev&&Math.hypot(p.wx-prev.wx,p.wy-prev.wy)>25)assert.ok(Math.min(p.visualAlpha??1,prev.visualAlpha??1)<.1,'visible outdoor teleport '+f.id);
    prev=p;
   }
   assert.equal(JSON.stringify(r),before,'projection mutated physical origin');
   count++;
  }
 }
 const p=world.entities.get('picnicLeft');assert.equal(activity.picnicParts(p).length,14);assert.equal(activity.picnicParts(p).filter(x=>x.name.startsWith('parasol')&&x.asset==='foodcourt'&&x.sourceMask?.length>6).length,2);assert.equal(activity.picnicParts(p).filter(x=>/^chair[0-9]/.test(x.name)&&x.sourceMask?.length>6).length,4);assert.equal(activity.picnicParts(p).filter(x=>x.name.startsWith('chair-front')&&x.depth>p.depth&&x.sourceMask?.length>6).length,4);
 const slide=world.entities.get('playground'),slideParts=activity.playgroundParts(slide);assert.equal(slideParts.length,3);assert.ok(slideParts.some(p=>p.name==='near-post'&&p.depth>slide.depth&&p.sourceMask?.length===5),'near post must cover the deck walker');
 console.log('PASS outdoor activity projection for '+count+' reservations, continuity, original positions and independent furniture sprites');
}
{
 // A modal opened on pointerup must survive the compatibility click.
 const listeners={},docListeners={};
 const owner={addEventListener(k,f){docListeners[k]=f},removeEventListener(k){delete docListeners[k]}};
 const c={width:100,height:100,style:{},ownerDocument:owner,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),addEventListener(k,f){listeners[k]=f},removeEventListener(k){delete listeners[k]},setPointerCapture(){}};
 let taps=0,blocked=0;const input=w.GANISASU_BOX_INPUT.create(c,{screenToWorld:(x,y)=>({x,y})},{onTap:()=>taps++});
 const ev={pointerId:1,clientX:25,clientY:30,stopPropagation(){},preventDefault(){blocked++},stopImmediatePropagation(){}};
 listeners.pointerdown(ev);listeners.pointerup(ev);assert.equal(taps,1);
 docListeners.click({...ev,clientX:80,clientY:80});assert.equal(blocked,0);
 docListeners.click(ev);assert.equal(blocked,1);docListeners.click(ev);assert.equal(blocked,1);
 input.detach();assert.equal(docListeners.click,undefined);
 console.log('PASS touch selection and compatibility click suppression');
}
{
 const r=makeResident('walker',30,90),f={...fac('blocked-first',170,90),capacity:2,slots:[{x:90,y:90},{x:170,y:90}]};
 const {sim}=simulation([r],[f],[{type:'rect',x:70,y:70,w:40,h:40}]);
 assert.ok(sim.assignRoute(r,f));assert.equal(r.ai.slotIndex,1);tick(sim,8);assert.ok(r.ai.visits>0);
 const a=makeResident('stale',30,30),b=makeResident('owner',170,90),c=makeResident('waiting',30,50),venue=fac('full',170,90);
 const q=simulation([a,b,c],[venue]);q.sim.assignRoute(b,venue);q.sim.assignRoute(a,venue);q.sim.assignRoute(c,venue);
 a.ai.queueSince=stamp-91000;c.ai.queueSince=stamp-92000;q.sim.updateQueues(stamp);assert.equal(a.ai.mode,'idle');assert.equal(c.ai.mode,'idle');
 console.log('PASS exact arrival, alternate free slot, expired queues even at full capacity');
}
{
 const data=w.GANISASU_WORLD_DATA,adapter=w.GANISASU_BOX_LEGACY_ADAPTER,world={expansionUnlocked:false,builtBuildings:[]};
 const residents=[makeResident('a',400,1340,'ぶっち'),makeResident('b',370,1300,'たけっち'),makeResident('c',430,1300,'だいっち'),makeResident('d',400,1280,'まゆっち'),makeResident('e',380,1260,'けつっち'),makeResident('f',420,1260,'QA6')];
 const bundle=w.GANISASU_BOX_PARK_LAYOUT.decorate(adapter.fromLegacy({data,residents,world,now:()=>stamp}),w.GANISASU_BOX_CATALOG);
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,now:()=>stamp,random:()=>.55,storage:memory()});paintAuthored(e);
 const sync=w.GANISASU_BOX_LEGACY_SYNC.create({engine:e,adapter,data});sync.sync({residents,world});
 const visitor=e.state.residents.get('a'),f=e.state.facilities.get('benchWest');
 visitor.wx=f.slots[0].x;visitor.wy=f.slots[0].y;e.simulation.assignRoute(visitor,f);stamp+=6000;
 const pose=w.GANISASU_OUTDOOR_ACTIVITY.projection(e.state,visitor,stamp),contact=e.simulation.contact(visitor);
 assert.notEqual(pose.wy,visitor.wy);assert.ok(!contact||contact.wy===pose.wy);
 e.simulation.resetToIdle(visitor,1e8);visitor.wx=400;visitor.wy=1340;
 world.expansionUnlocked=true;
 world.builtBuildings=data.lots.filter(lot=>!lot.district).map((lot,i)=>({id:'expansion-'+i,type:['architectOffice','sportsClub','library'][i],lotId:lot.id,x:lot.x,y:lot.y,operational:true}));
 sync.sync({residents,world});
 let slots=0;
 for(const b of world.builtBuildings){
  const plot=e.state.entities.get('plot_'+b.lotId),f=e.state.facilities.get(b.id);assert.ok(plot.unlocked&&plot.occupied);
  assert.equal(f.slots.length,f.capacity);
  for(const pos of f.slots){
   assert.ok(!e.collision.isBlocked(pos.x,pos.y,7));assert.ok(pos.y<1223);
   const route=e.pathfinder.find(e.grid,400,1340,pos.x,pos.y,(x,y)=>e.collision.isBlocked(x,y,7));assert.ok(route?.length);
   assert.equal(route.at(-1).x,pos.x);assert.equal(route.at(-1).y,pos.y);slots++;
  }
 }
 // A walker standing in a former empty lot must relocate after construction.
 visitor.wx=170;visitor.wy=1155;e.update(.08);assert.ok(!e.collision.isBlocked(visitor.wx,visitor.wy,7));
 // Owner-scoped businesses replace the old anonymous four-seat visits.
 // The physical four-place capacity and routes remain, but customer
 // reservations must wait for the proprietor's arrival and work phase.
 const venue=e.state.facilities.get('expansion-1'),people=[...e.state.residents.values()],owner=e.state.residents.get('e');
 let i=0;for(const r of people){e.simulation.resetToIdle(r,1e8);r.wx=300+i++*34;r.wy=1268;}
 assert.equal(e.simulation.assignRoute(people[0],venue),false,'customers cannot visit a closed workplace');
 // Open the room, then follow the real route and doorway before any request.
 assert.ok(e.simulation.openWorkplace(venue.id,stamp));
 for(let i=0;i<300&&owner.ai.roomPhase!=='work';i++){stamp+=80;e.update(.08);}
 assert.equal(owner.ai.roomPhase,'work');assert.ok(owner.ai.inside);assert.equal(owner.ai.slotIndex,0);
 const occupied=()=>people.filter(r=>r.ai.facilityId===venue.id&&r.ai.reserved!==false&&['walk','visit'].includes(r.ai.mode));
 // The auto scheduler may already have invited one customer. Fill the
 // remaining reservations explicitly and verify each keeps a distinct slot.
 for(const r of people.filter(r=>r!==owner&&r.ai.facilityId!==venue.id)){
  const free=occupied().length<venue.capacity;
  assert.equal(e.simulation.assignRoute(r,venue),free);
 }
 assert.equal(occupied().length,4);
 assert.equal(new Set(occupied().map(r=>r.ai.slotIndex)).size,4);
 let arrivals=0;const consulted=new Set();
 for(let i=0;i<700;i++){stamp+=80;e.update(.08);assert.ok(occupied().length<=venue.capacity);for(const r of people){if(r.ai.facilityId===venue.id&&r.ai.roomPhase==='request'){arrivals++;consulted.add(r.id);}}if(consulted.size>=3)break;}
 assert.ok(arrivals>0);assert.ok(consulted.size>=3,'three independently routed visitors can consult owner');
 e.persist();e.load();assert.equal(e.state.facilities.get(venue.id).slots.length,4);assert.ok(e.state.entities.get('plot_lotCenter').occupied);
 console.log('PASS visible-contact crowding, live three-lot expansion, '+slots+' actual approach routes, proprietor + three customer reservations and save restore');
}
{
 const traffic=w.GANISASU_ROOM_TRAFFIC;
 function exercise(type,N,duration,paired=false,slots=null){
  const guests=[];
  for(let i=0;i<N;i++){
   const slot=slots?slots[i]:i;
   const a={slotIndex:slot,...(paired&&type==='cafe'?{sharedSeat:{slot:slots?slots[1]:1,side:i===0?-1:1}}:{})};
   a.roomPlan=traffic.plan(type,a,guests,stamp,duration,paired&&i===0?duration*.46:0);
   assert.equal(a.roomPlan.steps.replace(/0/g,'').length,a.roomPlan.samples);
   assert.ok(traffic.endAt(a.roomPlan)-stamp<100000,'waiting too long');
   guests.push(a);
  }
  const finish=Math.max(...guests.map(g=>traffic.endAt(g.roomPlan)));let max=0,min=Infinity,shared=0,baseline=0,collisions=0;
  for(let t=stamp;t<finish;t+=20){
   const poses=guests.map(a=>traffic.actualAt(type,a,t));max=Math.max(max,poses.filter(Boolean).length);
   if(paired&&guests.every(a=>t>=a.roomPlan.startAt&&t<traffic.endAt(a.roomPlan)&&traffic.phaseAt(type,traffic.progress(a.roomPlan,t)).roomPhase===(type==='cafe'?'eat':'bath')))shared+=20;
   for(let i=0;i<N;i++)for(let j=i+1;j<N;j++){
    const p=poses[i],q=poses[j];if(p&&q&&(p.alpha??1)>.35&&(q.alpha??1)>.35){const d=Math.hypot(p.x-q.x,p.y-q.y);min=Math.min(min,d);if(d<18)collisions++;}
    if(t-stamp<duration){const a=traffic.position(type,guests[i],(t-stamp)/duration),b=traffic.position(type,guests[j],(t-stamp)/duration);if((a.alpha??1)>.35&&(b.alpha??1)>.35&&Math.hypot(a.x-b.x,a.y-b.y)<18)baseline++;}
   }
  }
  assert.equal(max,N,'room capacity never reached');assert.equal(collisions,0,'visible foot overlap '+type);
  if(paired)assert.ok(shared>=2000,'paired visit no shared meal/bath '+type+' '+shared);
  for(const a of guests){const copy=JSON.parse(JSON.stringify(a)),t=a.roomPlan.startAt+1000;assert.equal(traffic.progress(a.roomPlan,t),traffic.progress(copy.roomPlan,t));}
  console.log('PASS room traffic',type,N,'max',max,'min clearance',min.toFixed(1),'baseline overlap samples',baseline,'new',collisions,'shared phase ms',shared,'end ms',finish-stamp);
 }
 exercise('cafe',6,27000);exercise('onsen',4,30000);exercise('cafe',2,27000,true);exercise('onsen',2,30000,true);
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)exercise('cafe',2,27000,true,[i,j]);
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)exercise('onsen',2,30000,true,[i,j]);
}
