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
// Two-character town: real AI schedules, no forced dialogue or facility selection.
const data=w.GANISASU_WORLD_DATA;
for(const seed of [17,97,181]){
 let rng=seed,clock=1000,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const residents=[makeResident('b',370,812,'ぶっち'),makeResident('t',410,812,'たけっち')];
 const bundle=w.GANISASU_BOX_PARK_LAYOUT.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data,residents,world:{},now:()=>clock}),w.GANISASU_BOX_CATALOG);
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,storage:memory(),now:()=>clock,random});paintAuthored(e);
 const chat=new Map(); for(let i=0;i<15000;i++){clock+=80;e.update(.08);for(const event of e.state.events)if(event.turns?.length)chat.set(event.at,event); if(i%2500===2499){const before=JSON.stringify(e.snapshot().residents);e.persist();e.load();assert.equal(JSON.stringify(e.snapshot().residents),before);}}
 const messages=[...chat.values()],topics=[...new Set(messages.map(x=>x.dialogueId))],visits=[...e.state.residents.values()].map(r=>r.ai.visits||0);
 console.log('Two-resident 20-minute simulation',seed,{visits,conversations:messages.length,topics,completed:messages.filter(e=>e.completed).length});
 assert.ok(visits.every(v=>v>=12));assert.ok(messages.length>=2&&topics.length>=2,'too few organic conversations');
}
