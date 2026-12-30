/* All four group outings through the actual town simulator, no live saves. */
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});
let clock=1000,rng=171,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん'];
const residents=names.map((name,i)=>({id:'r'+i,name,wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
const layout=w.GANISASU_BOX_PARK_LAYOUT,bundle=layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents,world:{},now:()=>clock}),w.GANISASU_BOX_CATALOG);
const memory={s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}};
const engine=w.GANISASU_BOX_ENGINE.create({world:bundle,storage:memory,now:()=>clock,random,groupEvents:true});
layout.paintTerrain(engine.terrain);
const completed=new Set(),phases=new Set();
for(let i=0;i<15000;i++){
 clock+=80;engine.update(.08);const state=engine.groupEvents.getState();
 state.history.forEach(e=>completed.add(e.ruleId));
 const active=state.active;
 if(active){
  phases.add(active.ruleId);
  const actors=active.residents.map(id=>engine.state.residents.get(id));
  assert(actors.every(r=>r.ai.mode==='group-event'&&r.ai.groupToken===active.id));
  assert(actors.every(r=>engine.simulation.contact(r,clock)===null),'outings are not invisible colliders');
  if(clock-active.at>=650){const visible=engine.renderer.flatten(engine.state,clock).filter(r=>r.kind==='resident');assert(!visible.some(r=>active.residents.includes(r.id)));}
 }
 if(i%2500===0){engine.persist();engine.load();assert.equal(engine.state.residents.size,names.length);}
 if(completed.size===4&&i>3000)break;
}
assert.equal(completed.size,4,[...completed].join(','));
for(const r of engine.state.residents.values())assert(Number.isFinite(r.wx)&&Number.isFinite(r.wy));
console.log('PASS four organic outings through actual town simulator with 10 residents; elapsed seconds',Math.round(clock/1000), 'completed', [...completed]);
