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
// Optional longer release-candidate test. Isolated fixture; no browser storage.
const {performance}=require('node:perf_hooks');
const data=w.GANISASU_WORLD_DATA,adapter=w.GANISASU_BOX_LEGACY_ADAPTER;
const crowded=process.argv.includes("--crowded");
for(let seed of crowded?[1,42,314]:[17,97]){
 let rng=seed,clock=1000,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
 const names=['ぶっち','たけっち','だいっち','まゆっち','つむごん','QA6','QA7','QA8'];
 if(crowded)names.push('QA9','QA10','QA11','QA12');
 const residents=names.map((name,i)=>makeResident('qa-'+i,360+(i%4)*22,1240+Math.floor(i/4)*35,name));
 const builtBuildings=data.lots.map((lot,i)=>({id:'qa-building-'+i,type:['architectOffice','sportsClub','library'][i],lotId:lot.id,x:lot.x,y:lot.y,operational:true}));
 const bundle=w.GANISASU_BOX_PARK_LAYOUT.decorate(adapter.fromLegacy({data,residents,world:{expansionUnlocked:true,builtBuildings},now:()=>clock}),w.GANISASU_BOX_CATALOG),storage=memory();
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,storage,now:()=>clock,random});paintAuthored(e);
 const stationary=new Map(),latencies=[];let maxBytes=0,restores=0;
 const steps=15000; // 20 minutes simulated, 80 ms per tick
 for(let i=0;i<steps;i++){
  clock+=80;const t=performance.now();e.update(.08);latencies.push(performance.now()-t);
  for(const r of e.state.residents.values()){
   const a=r.ai,old=stationary.get(r.id)||{x:r.wx,y:r.wy,d:0};
   old.d=a.mode==='walk'&&Math.hypot(r.wx-old.x,r.wy-old.y)<.01?old.d+.08:0;old.x=r.wx;old.y=r.wy;stationary.set(r.id,old);assert.ok(old.d<20,'stuck '+r.id);
   assert.ok(a.inside||!e.collision.isBlocked(r.wx,r.wy,7),'resident on obstacle '+r.id);
  }
  if(i%25===0)for(const f of e.state.facilities.values()){
    const slots=[...e.state.residents.values()].filter(r=>['walk','meeting','visit'].includes(r.ai.mode)&&r.ai.facilityId===f.id&&r.ai.reserved!==false);
    assert.ok(slots.length<=f.capacity,'over capacity '+f.id);
    assert.equal(new Set(slots.map(r=>r.ai.slotIndex)).size,slots.length,'duplicate slot '+f.id);
  }
  if(i%2500===2499){const before=JSON.stringify(e.snapshot().residents);const saved=e.persist();maxBytes=Math.max(maxBytes,saved.bytes);e.load();assert.equal(JSON.stringify(e.snapshot().residents),before);restores++;}
 }
 const visits=[...e.state.residents.values()].map(r=>r.ai.visits||0);assert.ok(visits.every(v=>v>=10),'too few visits');assert.equal(e.state.residents.size,names.length);assert.equal(e.state.entities.size,bundle.entities.length);assert.ok(e.state.metadata.unlockedEggs.includes('つむごん'));assert.equal([...e.state.facilities.values()].filter(f=>f.built).length,3);
 latencies.sort((a,b)=>a-b);console.log('PASS 20-minute expanded soak',seed,{visits,restores,saveKB:Math.round(maxBytes/1024),medianMs:latencies[Math.floor(latencies.length*.5)].toFixed(2),p95Ms:latencies[Math.floor(latencies.length*.95)].toFixed(2),maxMs:latencies.at(-1).toFixed(2)});
}
