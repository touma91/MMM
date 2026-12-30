/* Actual rendering and save migration in a disposable Node canvas. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {createCanvas,Image,Path2D,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const w={},doc={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document:doc,Image,Path2D,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),cx);
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/roster-catalog','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/ambient-scene','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine','world/group-scenes-sport','world/group-scenes-social'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+f+'.js','utf8'),cx,{filename:f+'.js'});
const D=w.GANISASU_GROUP_DISTRICT,G=w.GANISASU_GROUP_EVENTS,P=w.GANISASU_CHARACTER_POSES,layout=w.GANISASU_BOX_PARK_LAYOUT,images={};
let clock=1000,rng=171,random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち','つむごん'];
const residents=names.map((name,i)=>({id:'r'+i,name,wx:350+(i%3)*42,wy:1190+Math.floor(i/3)*40,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:80,joy:80,satiety:80}}}));
const bundle=layout.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents,world:{},now:()=>clock}),w.GANISASU_BOX_CATALOG);
const mem=()=>({s:{},getItem(k){return this.s[k]},setItem(k,v){this.s[k]=v},removeItem(k){delete this.s[k]}});
function drawResident(ctx,r){P.draw(ctx,r,r.visualPose||((r.ai?.mode==='walk'&&r.moving)?'walk':'idle'),r.wx,r.wy,{scale:r.visualScale||.84,stamp:r.visualStamp??clock,hipX:r.visualHipX,hipY:r.visualHipY,sitProgress:r.visualSitProgress,facing:r.visualFacing??r.ai?.faceDir,direction:r.visualDirection??r.ai?.visualDirection});}
(async()=>{
 await Promise.all([P.prepare(),D.prepare(),...Object.entries(w.GANISASU_ASSETS).map(([k,src])=>new Promise(resolve=>{const im=new Image();im.onload=()=>{images[k]=im;resolve()};im.onerror=resolve;im.src=src}))]);
 const previous=w.GANISASU_BOX_ENGINE.create({world:bundle,images,tileSize:40,now:()=>clock,storage:mem()});layout.paintTerrain(previous.terrain);
 previous.terrain.set(1,1,1);previous.state.residents.get('r0').relationships.r1=7;
 previous.state.events.push({type:'test',at:123});previous.state.metadata.groupOutings={version:1,sequence:2,nextAt:0,pending:null,active:null,last:{},tried:{},history:[]};
 const old=previous.snapshot(),expanded=D.augment(bundle),engine=w.GANISASU_BOX_ENGINE.create({world:expanded,images,tileSize:40,boundaries:D.boundaries(),now:()=>clock,random,storage:mem(),drawResident,groupEvents:true,groupPhysical:true});
 layout.paintTerrain(engine.terrain);D.paintTerrain(engine.terrain);
 const authored=engine.terrain.serialize(),migrated=D.migrate(old,authored,expanded);
 assert.equal(migrated.height,2120);assert.equal(migrated.entities.length,old.entities.length+D.DEFS.length+expanded.entities.filter(e=>e.id.startsWith('district_')&&e.kind!=='group-venue').length+1+expanded.entities.filter(e=>e.kind==='lot'&&e.lot?.district).length);
 for(const k of ['cells','coverage','variation','maskBits','materialBits'])assert.deepEqual(migrated.terrain[k].slice(0,old.terrain[k].length),old.terrain[k],k);
 assert.equal(JSON.stringify(migrated.residents),JSON.stringify(old.residents));assert.equal(JSON.stringify(migrated.events),JSON.stringify(old.events));assert.equal(JSON.stringify(migrated.entities.slice(0,old.entities.length)),JSON.stringify(old.entities));
 engine.restore(migrated);assert.equal(engine.state.residents.get('r0').relationships.r1,7);
 const completed=new Set(),seenWalk=new Set(),arrivals=new Map();
 for(const d of D.DEFS){
  const f=engine.state.facilities.get('venue_'+d.id),en=engine.state.entities.get('district_'+d.id);assert(en&&f&&en.placement.tileW===8&&en.placement.tileH===6);assert.equal(en.x%40+en.y%40,0);assert(engine.collision.isBlocked(en.x+en.w/2,en.y+en.h/2,7),'venue footprint');assert(!engine.collision.isBlocked(f.entrance.x,f.entrance.y,7));
  for(const pt of f.slots){const path=engine.pathfinder.find(engine.grid,400,1240,pt.x,pt.y,(x,y)=>engine.collision.isBlocked(x,y,7));assert(path?.length>1,d.id+' unreachable');const q=path.at(-1);assert(Math.hypot(q.x-pt.x,q.y-pt.y)<2);}
 }
 const bench=D.restBench(),benchEntity=engine.state.entities.get(bench.entity.id),benchFacility=engine.state.facilities.get(bench.facility.id);assert.ok(benchEntity&&benchFacility&&benchFacility.kind==='sit'&&!benchFacility.eventOnly);
 for(let i=0;i<benchFacility.slots.length;i++){const pt=benchFacility.slots[i],path=engine.pathfinder.find(engine.grid,400,1240,pt.x,pt.y,(x,y)=>engine.collision.isBlocked(x,y,7));assert(path?.length>1&&!engine.collision.isBlocked(pt.x,pt.y,7));const q=path.at(-1);assert(Math.hypot(q.x-pt.x,q.y-pt.y)<2);
 const projected=w.GANISASU_OUTDOOR_ACTIVITY.projection(engine.state,{id:'test-seat',wx:pt.x,wy:pt.y,ai:{mode:'visit',facilityId:benchFacility.id,slotIndex:i,startedAt:clock,activityUntil:clock+14000}},clock+7000);assert.equal(projected.visualPose,'seat');assert(projected.wy>=benchEntity.y&&projected.wy<benchEntity.y+benchEntity.h);}
 const out=process.env.QA_DIR||'../qa-district52';fs.mkdirSync(out,{recursive:true});
 const shot=(name)=>{const c=createCanvas(800,760);engine.renderToCanvas(c,{camera:{x:0,y:1360,scale:1},stamp:clock});fs.writeFileSync(out+'/'+name+'.png',c.toBuffer('image/png'));};
 shot('empty-district');
 let debugState='',beforePos=Object.fromEntries([...engine.state.residents.values()].map(r=>[r.id,[r.wx,r.wy]]));
 for(let i=0;i<18000;i++){
  clock+=80;engine.update(.08);const s=engine.groupEvents.getState();s.history.forEach(e=>completed.add(e.ruleId));
  if(process.env.TRACE){const event=s.active||s.pending,description=event?(s.active?'ACTIVE':'PENDING:'+event.stage)+':'+event.ruleId+' '+event.residents.map(id=>{const r=engine.state.residents.get(id);return r.name+':'+r.ai.mode;}).join(','):'NONE';
  if(debugState!==description){console.log('TRACE',Math.round(clock/1000),description);debugState=description;}}

  if(s.pending?.stage==='travel'){seenWalk.add(s.pending.ruleId);for(const id of s.pending.residents){const r=engine.state.residents.get(id);if(r.ai.mode==='group-arrived')arrivals.set(id,[r.wx,r.wy]);}}
  if(s.active){const visible=engine.renderer.flatten(engine.state,clock).filter(r=>r.kind==='resident');assert(!visible.some(r=>s.active.residents.includes(r.id)),'duplicate group actor on approach');}
  if(s.active&&!arrivals.has(s.active.id)){
   const venue=engine.state.facilities.get(s.active.venueId);assert(venue&&venue.eventOnly);for(let j=0;j<s.active.residents.length;j++){const r=engine.state.residents.get(s.active.residents[j]),pt=venue.slots[r.ai.slotIndex];assert(Math.hypot(r.wx-pt.x,r.wy-pt.y)<2.5,'not actually arrived');}
   arrivals.set(s.active.id,true);shot(s.active.ruleId);
  }
  if(i%2500===0){engine.persist();engine.load();}
  if(completed.size===4)break;
 }
 console.log('PHYSICAL OUTINGS', [...completed], 'travel', [...seenWalk], 'seconds',Math.round(clock/1000));assert.equal(completed.size,4);assert.equal(seenWalk.size,4);
 console.log('PASS 20x53 panels, exact preserved 20x35 saved terrain and residents, all four venues physically routed, real sprite rendering, actual event completion');
})().catch(e=>{console.error(e);process.exitCode=1;});
