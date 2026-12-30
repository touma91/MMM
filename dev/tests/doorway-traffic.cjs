/* Saturated doorway QA: full occupancy, staggered arrivals, both directions.
 * Sample actual projected ground contacts independently of wall positions. */
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const w={},context=vm.createContext({window:w,console,Math,Date});
for(const file of ['world/data','engine/world-model','engine/tile-map','engine/collision','engine/pathfinder','engine/depth-sort','engine/entity-store','engine/dialogue-catalog','engine/character-motion','engine/resident-interactions','engine/interior-art','engine/cafe-room','engine/onsen-room','engine/room-traffic','engine/simulation','engine/terrain-renderer','engine/ride-motion','engine/outdoor-activity','engine/world-renderer','engine/camera','engine/world-input','engine/world-editor','engine/object-catalog','engine/legacy-adapter','engine/legacy-sync','engine/park-layout','engine/save-system','engine/box-world-engine'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js',file+'.js'),'utf8'),context,{filename:file+'.js'});

for(const id of ['onsen','cafe'])for(const offset of [0,28000]){
 let stamp=10000;const now=()=>stamp,api=w.GANISASU_OUTDOOR_ACTIVITY;
 const bundle=w.GANISASU_BOX_PARK_LAYOUT.decorate(w.GANISASU_BOX_LEGACY_ADAPTER.fromLegacy({data:w.GANISASU_WORLD_DATA,residents:[],world:{},now}),w.GANISASU_BOX_CATALOG);
 const e=w.GANISASU_BOX_ENGINE.create({world:bundle,now,random:()=>.5}),f=e.state.facilities.get(id),d=api.doorway(e.state,f),slots=api.doorwaySlots(d);
 const rs=slots.map((s,i)=>({id:'qa'+i,name:'qa'+i,wx:s.x,wy:s.y,ai:{mode:'idle',slotIndex:i,needs:{energy:80,joy:80,satiety:80}}}));
 rs.forEach(r=>e.state.residents.set(r.id,r));
 for(const [i,r] of rs.entries()){
  stamp=10000+(i?offset:0);
  assert.equal(e.simulation.startVisit(r,f,stamp),true);
  assert.ok(r.ai.doorTransit);
 }
 const windows=rs.flatMap(r=>{const v=r.ai.doorTransit;return [[v.enterAt-v.duration,v.enterAt],[v.exitAt,v.exitAt+v.duration]]}).sort((a,b)=>a[0]-b[0]);
 assert.ok(windows.every((v,i)=>!i||v[0]>=windows[i-1][1]),'opposing threshold movements overlap');
 const end=Math.max(...rs.map(r=>r.ai.activityUntil));
 let min=Infinity,samples=0;
 for(let t=10000;t<end;t+=10){
  const ps=rs.map(r=>{
   const v=r.ai.doorTransit;if(t<r.ai.startedAt)return null;
   r.ai.inside=t>=v.enterAt&&t<v.exitAt;
   return r.ai.inside?null:api.projection(e.state,r,t);
  });
  for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
   const p=ps[i],q=ps[j];if(!p||!q||(p.visualAlpha??1)<.3||(q.visualAlpha??1)<.3)continue;
   const dist=Math.hypot(p.wx-q.wx,p.wy-q.wy);min=Math.min(dist,min);samples++;
   assert.ok(dist>=13,JSON.stringify({id,t,i,j,dist}));
  }
 }
 assert.ok(samples>0);
 // Pre-upgrade door timestamps and original waiting positions retain the old
 // timing and do not teleport after a save reload.
 const r=rs[0],oldSlot={x:slots[0].x,y:d.laneY};
 r.wx=oldSlot.x;r.wy=oldSlot.y;r.ai.inside=false;r.ai.doorTransit={enterAt:20000,exitAt:40000};
 const prior=api.projection(e.state,r,18550),near=api.projection(e.state,r,19990);
 assert.ok(Math.hypot(prior.wx-r.wx,prior.wy-r.wy)<.01);
 assert.ok(Math.hypot(near.wx-d.x,near.wy-d.y)<2);
 console.log('PASS',id,'wait bays & both directions',offset?'staggered':'simultaneous',samples,'contact pairs, minimum distance',min.toFixed(2));
}
