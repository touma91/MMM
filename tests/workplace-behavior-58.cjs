/* Five owner-specific businesses use real collision-safe routes/doorways,
 * separate role slots, continuous work/request phases and save-safe state. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const w={},ctx=vm.createContext({window:w,Date,Math,console});
for(const f of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/group-events','engine/group-district','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',f+'.js'),'utf8'),ctx,{filename:f});
const data=w.GANISASU_WORLD_DATA,adapter=w.GANISASU_BOX_LEGACY_ADAPTER,layout=w.GANISASU_BOX_PARK_LAYOUT,D=w.GANISASU_GROUP_DISTRICT;
const types={architectOffice:'ぶっち',sportsClub:'けつっち',library:'おふうっち',flowerShop:'つむごん',gameCorner:'だいっち'};
let stamp=1000;
const memory=()=>({v:{},setItem(k,v){this.v[k]=v},getItem(k){return this.v[k]||null},removeItem(k){delete this.v[k]}});
function resident(id,name,x,y){return {id,name,wx:x,wy:y,traits:{},relationships:{},ai:{mode:'idle',needs:{energy:85,joy:90,satiety:80}}};}
function building(type,lot){return {id:'b'+type,type,lotId:lot.id,x:lot.x,y:lot.y,builtAt:1,operational:true};}
function make(type,lot,owner=true){
 const b=building(type,lot),source=[...(owner?[resident('owner',types[type],400,980)]:[]),resident('guest1','かずきっち',398,1190),resident('guest2','あさかっち',450,1210),resident('guest3','ととっち',360,1270)];
 const bundle=D.augment(layout.decorate(adapter.fromLegacy({data,world:{expansionUnlocked:true,builtBuildings:[b]},residents:source,now:()=>stamp}),w.GANISASU_BOX_CATALOG));
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,boundaries:D.boundaries(),now:()=>stamp,random:()=>.31,storage:memory()});
 layout.paintTerrain(e.terrain);D.paintTerrain(e.terrain);
 const f=e.state.facilities.get(b.id);
 // Metadata from lifecycle module is optional during standalone development;
 // authored fixture adapter's actual exterior geometry is used in either case.
 assert.ok(f);
 return {e,f,b,source};
}
function step(e){stamp+=80;e.update(.08);}
function until(e,fn,timeout=120000){for(let n=0;n<timeout/80;n++){step(e);if(fn())return true;}return false;}
function assertPortal(e,f){
 const rs=[...e.state.residents.values()].filter(r=>r.ai.facilityId===f.id&&r.ai.reserved!==false&&['walk','visit','meeting'].includes(r.ai.mode));
 assert.ok(rs.length<=f.capacity);
 assert.equal(new Set(rs.map(r=>r.ai.slotIndex)).size,rs.length,'duplicate slots');
 for(const r of rs){
  if(r.ai.workplaceRole==='owner')assert.equal(r.ai.slotIndex,0);
  if(r.ai.workplaceRole==='guest')assert.ok(r.ai.slotIndex>0);
  if(!r.ai.inside){const p=w.GANISASU_OUTDOOR_ACTIVITY.projection(e.state,r,stamp);if((p.visualAlpha??1)>=.3)assert.ok(!e.collision.isBlocked(p.wx,p.wy,7),'visible visitor crosses building wall');}
 }
 const intervals=rs.flatMap(r=>{const t=r.ai.doorTransit,p=r.ai.workplacePlan;if(!p||!t)return [];return [{id:r.id,start:t.enterAt-t.duration,end:p.enterEnd},{id:r.id,start:p.leaveAt,end:t.exitAt+t.duration}]});
 for(let i=0;i<intervals.length;i++)for(let j=i+1;j<intervals.length;j++){const a=intervals[i],b=intervals[j];if(a.id===b.id)continue;assert.ok(a.end<=b.start||b.end<=a.start,'workplace entrance overlap');}
}
for(const type of Object.keys(types)){
 stamp=1000;
 const lot=data.lots[(Object.keys(types).indexOf(type))%data.lots.length],{e,f,b}=make(type,lot);
 const owner=e.state.residents.get('owner'),start={x:owner.wx,y:owner.wy};
 assert.equal(e.simulation.openWorkplace(f.id,stamp),true);
 assert.equal(owner.ai.mode,'walk');assert.equal(owner.ai.workplaceRole,'owner');assert.equal(owner.wx,start.x);assert.equal(owner.wy,start.y);
 const phases=new Set();let guests=new Set(),requests=0,previous={x:owner.wx,y:owner.wy},maxStep=0;
 for(let i=0;i<1800;i++){step(e);assertPortal(e,f);
  if(owner.ai.workplacePlan){phases.add(owner.ai.roomPhase);assert.ok(owner.ai.workplaceProgress>=0&&owner.ai.workplaceProgress<=1);}
  if(owner.ai.mode==='walk'){maxStep=Math.max(maxStep,Math.hypot(previous.x-owner.wx,previous.y-owner.wy));}
  previous={x:owner.wx,y:owner.wy};
  for(const r of e.state.residents.values())if(r.ai.workplaceRole==='guest'&&r.ai.roomPhase==='request'){assert.equal(owner.ai.roomPhase,'work');assert.ok(owner.ai.inside);if(type==='flowerShop'){assert.equal(owner.ai.workplaceSpeech,'お洋服を並べている');assert.equal(r.ai.workplaceSpeech,'お洋服を選びたい！');}guests.add(r.id);requests++;}
 }
 assert.ok(phases.has('enter')&&phases.has('work'),type+' owner phases');
 assert.ok(requests>10,type+' no customer consultations');
 assert.ok(maxStep<=5.0,'owner movement jumped '+maxStep);
 assert.equal(owner.ai.roomPhase,'work','owner remains working while open');
 const before=JSON.stringify(e.snapshot().residents);e.persist();e.load();assert.equal(JSON.stringify(e.snapshot().residents),before,'save preserved workplace plans');
 assert.equal(e.simulation.closeWorkplace(f.id),true);
 const restored=e.state.residents.get('owner');assert.ok(until(e,()=>restored.ai.workplaceRole!=='owner',110000),'owner never leaves after viewer closes');
 assert.equal(restored.ai.inside,false);
 // Re-open and then demolish mid-shift without leaving invisible/orphaned residents.
 assert.ok(e.simulation.openWorkplace(f.id,stamp));assert.ok(until(e,()=>restored.ai.workplaceRole==='owner'&&restored.ai.inside,90000));
 const terrain=JSON.stringify(e.terrain.serialize());e.simulation.releaseWorkplace(f.id);e.editor.remove(b.id);e.state.facilities.delete(f.id);
 for(const r of e.state.residents.values()){assert.notEqual(r.ai.facilityId,f.id);assert.notEqual(r.ai.targetFacility,f.id);assert.ok(!r.ai.workplaceRole);assert.ok(!r.ai.inside||r.ai.facilityId);}
 assert.equal(JSON.stringify(e.terrain.serialize()),terrain);assert.equal(e.state.residents.size,4);
 console.log('PASS',types[type],lot.id,'owner real route, active work, requests',requests,'distinct visitors',guests.size,'save/reload, close and demolition');
}
{
 stamp=1000;const {e,f}=make('architectOffice',data.lots[0],false);
 assert.equal(e.simulation.openWorkplace(f.id,stamp),true);
 for(let i=0;i<1200;i++)step(e);
 assert.ok([...e.state.residents.values()].every(r=>r.ai.facilityId!==f.id&&!r.ai.workplaceRole),'no owner, no customers');
}
console.log('PASS five owner-scoped workplace simulations and missing-proprietor safety');
