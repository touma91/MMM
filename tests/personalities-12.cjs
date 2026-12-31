/* Actual 15-resident town, native district, and workplace door traversal. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/roster-catalog','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine','engine/indoor-occupancy'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});
const G=w.GANISASU_GROUP_EVENTS,D=w.GANISASU_GROUP_DISTRICT,layout=w.GANISASU_BOX_PARK_LAYOUT,data=w.GANISASU_WORLD_DATA;
const names=w.GANISASU_ROSTER.allNames, targets=['retroGame','pokemonWalk','blocks','pizzaParty','soccer','tennis'];
assert.equal(names.length,15);assert.deepEqual([...G.byId('retroGame').names].sort(),[...names].sort());
const mem=()=>({v:{},getItem(k){return this.v[k]},setItem(k,v){this.v[k]=v},removeItem(k){delete this.v[k]}});
function scenario(rule,lot=null,seed=171,missing=null){
 let clock=1000,rng=seed,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const nearby=process.env.NEARBY==='1';
 const residents=names.filter(x=>x!==missing&&(!process.env.CAST_ONLY||G.byId(rule).names.includes(x))).map((name,i)=>({id:'r'+i,name,wx:nearby&&lot?lot.x-66+(i%4)*36:nearby?320+(i%4)*44:350+(i%3)*42,wy:nearby&&lot?lot.y+95+Math.floor(i/4)*36:nearby?1710+Math.floor(i/4)*42:1190+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
 const built=lot?[{id:'pizza-test',type:'gameCorner',lotId:lot.id,x:lot.x,y:lot.y,operational:true,builtAt:1}]:[];
 const bundle=D.augment(layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents,world:{expansionUnlocked:true,builtBuildings:built},now:()=>clock}),w.GANISASU_BOX_CATALOG));
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,storage:mem(),now:()=>clock,random,tileSize:40,boundaries:D.boundaries(),groupEvents:true,groupPhysical:true});
 layout.paintTerrain(e.terrain);D.paintTerrain(e.terrain);
 const m=e.groupEvents.getState();m.nextAt=nearby?clock:clock+1000;m.last=Object.fromEntries(G.RULES.filter(r=>r.id!==rule).map(r=>[r.id,clock+2000000]));
 const eligible=e.groupEvents.eligible();if(missing||rule==='pizzaParty'&&!lot){assert(!eligible.includes(rule));return;}
 assert(eligible.includes(rule));
 const expected=G.byId(rule).names,arrived=new Set(),inside=new Set(),exited=new Set(),phases=new Set();let lastLog='',activeAt=null,completion=null,maxMotion=0,saveCount=0;
 for(let i=0;i<8000;i++){
  const previous=new Map([...e.state.residents.values()].map(r=>[r.id,{x:r.wx,y:r.wy,mode:r.ai.mode,inside:r.ai.inside}]));
  clock+=80;e.update(.08);
  const state=e.groupEvents.getState(),p=state.pending,a=state.active;
  if(p&&rule==='pizzaParty'&&p.stage==='travel'&&!p.entryStarted){
   const f=e.state.facilities.get(p.venueId),door=w.GANISASU_OUTDOOR_ACTIVITY.doorway(e.state,f);
   assert(p.targets.every(pt=>Math.abs(pt.x-door.x)>=25||pt.y<door.y-16||pt.y>door.approachY+18),'waiting position obstructs doorway lane');
  }
  if(p){phases.add(p.entryStarted?'enter':p.stage||'gather');for(const id of p.residents){const r=e.state.residents.get(id);if(r.ai.mode==='group-arrived'&&!p.entryStarted)arrived.add(id);if(r.ai.inside&&p.entryStarted)inside.add(id);}}
  if(a){
   phases.add(a.exiting?'exit':'active');if(!activeAt){activeAt=clock;assert.deepEqual([...a.names],[...expected]);assert.equal(a.residents.length,expected.length);for(const id of a.residents){const r=e.state.residents.get(id);assert.equal(r.ai.mode,'group-event');if(rule==='pizzaParty'){assert(r.ai.inside);inside.add(id);const door=w.GANISASU_OUTDOOR_ACTIVITY.doorway(e.state,e.state.facilities.get(a.venueId));assert(Math.hypot(r.wx-door.x,r.wy-door.y)<2,'entered without using door');}else{const pt=(a.targets||e.state.facilities.get(a.venueId).slots)[r.ai.slotIndex];assert(Math.hypot(r.wx-pt.x,r.wy-pt.y)<2,'not physically at slot');}}if(rule==='pizzaParty'){const badge=w.GANISASU_INDOOR_OCCUPANCY.layout(e.state).find(f=>f.id==='pizza-test');assert.equal(badge.text,'6/6');}}
   if(a.exiting)for(const id of a.residents)if(!e.state.residents.get(id).ai.inside)exited.add(id);
   if(!a.exiting)assert(e.renderer.flatten(e.state,clock).filter(x=>x.kind==='resident').every(x=>!a.residents.includes(x.id)));
  }
  for(const r of e.state.residents.values()){
   const old=previous.get(r.id),d=Math.hypot(r.wx-old.x,r.wy-old.y);
   if(old.mode==='walk'&&r.ai.mode==='walk'&&r.ai.groupToken){maxMotion=Math.max(maxMotion,d);assert(d<4.66,'group teleport '+r.name);}
   if(r.ai.mode==='walk'&&r.ai.groupToken)assert(!e.collision.isBlocked(r.wx,r.wy,7),'group walked through building '+r.name);
  }
  if(i%1300===0){e.persist();e.load();saveCount++;}
  if(process.env.TRACE){let log=[p?.id,p?.stage,p?.entryActor,a?.id,a?.exiting].join('|');if(log!==lastLog||i%250===0){console.log(Math.round(clock/1000),rule,log,p&&p.residents.map(id=>e.state.residents.get(id).ai.mode));lastLog=log;}}
  if(state.history.some(x=>x.ruleId===rule)){if(rule==='pizzaParty')for(const r of e.state.residents.values())if(expected.includes(r.name)&&!r.ai.inside)exited.add(r.id);completion=clock;break;}
 }
 assert(activeAt&&completion,rule+' did not complete at '+(lot?.id||'default')+' '+[...phases]);
 assert.equal(arrived.size,expected.length,rule+' all cast arrive');
 if(rule==='pizzaParty'){assert.equal(inside.size,6);assert.equal(exited.size,6);assert(phases.has('enter')&&phases.has('exit'));}
 console.log('PASS',rule,lot?.id||'', 'active/finished seconds',Math.round(activeAt/1000),Math.round(completion/1000),'max step',maxMotion.toFixed(3),'saves',saveCount);
}
if(process.env.PIZZA_LOT){const lot=data.lots.find(q=>q.id===process.env.PIZZA_LOT);assert(lot,'unknown PIZZA_LOT');scenario('pizzaParty',lot);process.exit(0);}
scenario('retroGame',null,171,'いおっち');
scenario('pizzaParty');
for(const id of (process.env.ONLY?process.env.ONLY.split(','):targets))scenario(id,id==='pizzaParty'?data.lots[1]:null);
if(!process.env.ONLY||process.env.ALL_PIZZA)for(const lot of data.lots.filter((_,i)=>i!==1))scenario('pizzaParty',lot);
