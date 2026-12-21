const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const w={},cx=vm.createContext({window:w,Date,Math});
for(const f of ['ride-motion','outdoor-activity','world-model','depth-sort'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../js/engine/'+f+'.js'),'utf8'),cx);
const ride=w.GANISASU_RIDE_MOTION;
for(const [id,cap,duration] of [['ferris',2,17000],['carousel',3,15000]]){
 const e={id,asset:id,x:60,y:40,w:224,h:250,depth:290},s=ride.settings(id);
 const start=1766000000000;
 for(let step=0;step<120;step++){
  const time=start+step*137,vs=[];
  for(let i=0;i<cap;i++)vs.push(ride.vehicleFor(id,i,time,duration));
  assert.equal(new Set(vs).size,cap);
  for(let i=0;i<cap;i++){
   const v=vs[i],r={id:'r'+i,wx:260,wy:315,ai:{mode:'visit',facilityId:id,slotIndex:i,startedAt:time,activityUntil:time+duration}};
   const before=JSON.stringify(r),world={entities:new Map([[id,e]])};
   const at=time+duration*.3,q=w.GANISASU_OUTDOOR_ACTIVITY.projection(world,r,at);
   const q2=w.GANISASU_OUTDOOR_ACTIVITY.projection(world,JSON.parse(before),at);
   assert.equal(q.visualVehicle,v);assert.equal(q2.visualVehicle,v);assert.equal(q.wx,q2.wx);assert.equal(q.wy,q2.wy);
   const seat=ride.seat(e,id,v,at);assert.equal(q.wx,seat.x);assert.equal(q.wy,seat.y);
   assert.ok(q.wx>=e.x&&q.wx<=e.x+e.w&&q.wy>=e.y&&q.wy<=e.y+e.h);
   assert.equal(JSON.stringify(r),before);
   assert.ok(w.GANISASU_OUTDOOR_ACTIVITY.projection(world,r,time+100).visualAlpha<1);
   const q3=w.GANISASU_OUTDOOR_ACTIVITY.projection(world,r,at+16);
   assert.ok(Math.hypot(q.wx-q3.wx,q.wy-q3.wy)<2.5);
   // Vehicle chosen near the bottom/front at boarding and returns there
   // after a full revolution, rather than placing the passenger up high.
   const board=ride.seat(e,id,v,time+duration*.09);
   const end=ride.seat(e,id,v,time+duration*.09+s.period);
   assert.ok(Math.hypot(board.x-end.x,board.y-end.y)<.001);
  }
 }
 const parts=ride.parts(e,start);
 assert.equal(parts.filter(p=>p.name.startsWith(id==='ferris'?'cabin-':'horse-')&&!p.name.includes('window')).length,s.n);
 assert.ok(parts.some(p=>p.name.includes(id==='ferris'?'rim':'platform')));
 console.log(id,cap,'simultaneous distinct vehicles, 120 boarding phases, deterministic reload, same projected seat, full cycle and smooth motion PASS');
}
