const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const w={},cx=vm.createContext({window:w,Date,Math});
for(const f of ['ride-motion','outdoor-activity','interior-art','cafe-room'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx);
const out=w.GANISASU_OUTDOOR_ACTIVITY,now=1766000000000;
let seats=0;
for(const [id,n] of [['benchSouthWest',2],['benchSouthEast',2],['benchNorthWest',2],['benchNorthEast',2],['wisteria',3],['picnic',4]]){
 const e={id,x:100,y:200,w:120,h:85,depth:285},key={benchNorthWest:'benchNW',benchNorthEast:'benchNE',picnic:'picnicLeft'}[id]||id,world={entities:new Map([[key,e]])},hips=new Set();
 for(let i=0;i<n;i++){
  const a=out.furnitureSeat(e,id,i),r={wx:122,wy:290,ai:{mode:'visit',facilityId:id,slotIndex:i,startedAt:now,activityUntil:now+10000}},before=JSON.stringify(r),q=out.projection(world,r,now+4000);
  assert.equal(q.visualHipX,a.hip.x);assert.equal(q.visualHipY,a.hip.y);
  assert.equal(q.wy,a.hip.y+18*a.scale);assert.equal(q.visualSitProgress,1);assert.equal(JSON.stringify(r),before);
  const t=out.projection(world,r,now+850);assert.ok(t.visualSitProgress>0&&t.visualSitProgress<1);
  if(id==='picnic'){assert.ok(a.dish);assert.equal(Math.sign(a.dish.x-a.hip.x),a.facing);}
  hips.add(a.hip.x+':'+a.hip.y);seats++;
 }
 assert.equal(hips.size,n);
}
const cafe=w.GANISASU_CAFE_ROOM;
for(let i=0;i<6;i++){
 const positions=[-1,1].map(side=>cafe.position({slotIndex:i,sharedSeat:{slot:i,side},roomPhase:'eat',roomProgress:.6}));
 assert.notEqual(positions[0].hip.x,positions[1].hip.x);
 for(const p of positions){assert.equal(p.pose,'eat');assert.equal(p.sitProgress,1);assert.equal(Math.sign(p.dish.x-p.hip.x),p.facing);assert.ok(Math.hypot(p.hip.x-p.x,p.hip.y-p.y)<24);seats++;}
}
const e={x:100,y:200,w:224,h:250,depth:450},ride=w.GANISASU_RIDE_MOTION;
for(let i=0;i<6;i++)for(let j=0;j<80;j++){
 const q=ride.seat(e,'carousel',i,now+j*137),q2=ride.seat(e,'carousel',i,now+j*137+16);
 assert.ok(q.hip.y<q.y);assert.equal(q.hip.x,q.x);
 assert.ok(Math.hypot(q.hip.x-q2.hip.x,q.hip.y-q2.hip.y)<2.5);
}
console.log('PASS',seats,'distinct anchored seats; smooth carousel saddle motion across 480 samples');
for(const asset of ['bench','wisteria','picnic_table']){
 const e={asset,x:100,y:200,w:120,h:85,depth:285};const parts=out.parts(e,now);
 assert.ok(parts.some(p=>p.depth>e.depth+1&&p.sourceMask),asset+' lacks a true foreground mask');
}
for(let i=0;i<6;i++)for(let j=0;j<120;j++){
 const p=ride.horse(i,now+j*113),c=ride.horseContact(p);
 assert.equal(c.x,p.x);assert.ok(Math.abs(c.y-p.y+(p.colour?72:71)*p.scale)<.00001);
 assert.ok(Math.abs(c.poleX-c.x)<=24*p.scale);
}
console.log('PASS real chair/trellis foreground and 720 saddle/pole pivot samples');
