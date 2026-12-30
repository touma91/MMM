/* Larger physical rendezvous soak through the real district/ten-person town. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});
let clock=1000,rng=171,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん'];
const residents=names.map((name,i)=>({id:'r'+i,name,wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
const D=w.GANISASU_GROUP_DISTRICT,layout=w.GANISASU_BOX_PARK_LAYOUT,bundle=D.augment(layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents,world:{},now:()=>clock}),w.GANISASU_BOX_CATALOG));
const memory={s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}};
const engine=w.GANISASU_BOX_ENGINE.create({world:bundle,storage:memory,now:()=>clock,random,tileSize:40,boundaries:D.boundaries(),groupEvents:true,groupPhysical:true});
layout.paintTerrain(engine.terrain);D.paintTerrain(engine.terrain);
const completed=new Set(),phases=new Set(),stationary=new Map();let restores=0;
for(let i=0;i<24000;i++){
 clock+=80;engine.update(.08);const state=engine.groupEvents.getState();
 state.history.forEach(e=>completed.add(e.ruleId));
 for(const r of engine.state.residents.values()){
  const old=stationary.get(r.id)||{x:r.wx,y:r.wy,t:clock};
  if(r.ai.mode!=='walk'||Math.hypot(r.wx-old.x,r.wy-old.y)>16){old.x=r.wx;old.y=r.wy;old.t=clock;}
  if(r.ai.mode==='walk')assert(clock-old.t<18000,'walk immobilized '+r.name);
  stationary.set(r.id,old);
 }
 const active=state.active;
 if(active){
  phases.add(active.ruleId);
  const slots=active.residents.map(id=>engine.state.residents.get(id).ai.slotIndex);
  assert.equal(new Set(slots).size,slots.length,'shared slot reservation');
  const f=engine.state.facilities.get(active.venueId);
  for(const id of active.residents){const r=engine.state.residents.get(id),pt=f.slots[r.ai.slotIndex];assert(Math.hypot(r.wx-pt.x,r.wy-pt.y)<2,'actor not physically arrived');}
  const actors=active.residents.map(id=>engine.state.residents.get(id));
  assert(actors.every(r=>r.ai.mode==='group-event'&&r.ai.groupToken===active.id));
  assert(actors.every(r=>engine.simulation.contact(r,clock)===null),'outings are not invisible colliders');
  if(clock-active.at>=650){const visible=engine.renderer.flatten(engine.state,clock).filter(r=>r.kind==='resident');assert(!visible.some(r=>active.residents.includes(r.id)));}
 }
 if(i%2500===0){engine.persist();engine.load();assert.equal(engine.state.residents.size,names.length);restores++;}
 if(completed.size===4&&i>3000)break;
}
assert.equal(completed.size,4,[...completed].join(','));
for(const r of engine.state.residents.values())assert(Number.isFinite(r.wx)&&Number.isFinite(r.wy));
console.log('PASS four physical venue outings through actual district with 10 residents; elapsed seconds',Math.round(clock/1000), 'completed', [...completed], 'saves/restores',restores);
