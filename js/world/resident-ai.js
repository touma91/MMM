/* GANISASU TOWN — resident simulation, needs, social behavior and facility lifecycle */
(()=>{
'use strict';
function createResidentSystem(options){
 const {game,world,V10,now,clamp,CELL,facilities,allFacilities,getFacility,occupancy,findPath,nearestFreeCell,isBlocked,save}=options;
 const saveV10=save;
function ensureResident(r,i){
 if(r.worldV10&&r.ai&&r.ai.needs)return;
 const t=now();if(!r.id)r.id='resident_'+i+'_'+Math.floor(t%100000);
 if(!Number.isFinite(r.wx)||!Number.isFinite(r.wy)){r.wx=390+(i%3)*18;r.wy=760+Math.floor(i/3)*18;}
 r.wx=clamp(Number(r.wx),25,775);r.wy=clamp(Number(r.wy),25,1375);
 const old=r.ai&&typeof r.ai==='object'?r.ai:{};const oldN=old.needs||{};
 const mode=['idle','walk','visit','queue','social'].includes(old.mode)?old.mode:'idle';
 r.ai={...old,mode,activity:old.activity||null,facilityId:old.facilityId||null,needs:{energy:clamp(Number(oldN.energy??65),15,100),joy:clamp(Number(oldN.joy??65),15,100),satiety:clamp(Number(oldN.satiety??60),15,100)},activityCounts:old.activityCounts||{},pathCells:Array.isArray(old.pathCells)?old.pathCells:[],nextThinkAt:Number(old.nextThinkAt)||t+1500+i*800,walkFrame:Number(old.walkFrame)||0,visits:Number(old.visits)||0,friendships:Number(old.friendships)||0,queueSince:Number(old.queueSince)||0,slotIndex:Number.isFinite(old.slotIndex)?old.slotIndex:null};
 if(mode==='walk'){r.ai.mode='idle';r.ai.pathCells=[];r.ai.facilityId=null;r.ai.activity=null;r.ai.nextThinkAt=t+2000+i*500;}
 if(r.ai.mode==='visit'&&r.ai.facilityId){const f=getFacility(r.ai.facilityId);if(!f){r.ai.mode='idle';r.ai.facilityId=null;r.ai.activity=null;}else if(f.interior){r.ai.inside=true;if(!r.ai.roomPhase){r.ai.roomPhase=f.id==='cafe'?'eat':'bath';r.ai.roomPhaseAt=t;}if(!Number.isFinite(r.ai.slotIndex))r.ai.slotIndex=0;r.ai.roomX=r.ai.roomX|| (f.id==='cafe'?cafeSeats[r.ai.slotIndex%cafeSeats.length].x:onsenBathPositions[r.ai.slotIndex%onsenBathPositions.length].x);r.ai.roomY=r.ai.roomY|| (f.id==='cafe'?cafeSeats[r.ai.slotIndex%cafeSeats.length].y:onsenBathPositions[r.ai.slotIndex%onsenBathPositions.length].y);}}
 if(!townSafe(r.wx,r.wy)){const p=nearestFreeCell(r.wx,r.wy,12);r.wx=p.x*CELL+10;r.wy=p.y*CELL+10;}
 r.x=r.wx/8;r.y=r.wy/10;r.worldV10=true;
}
function townSafe(x,y){return !isBlocked(x,y,8);}

// --- Facility selection, reservations, queues and resident life AI. ---
function traitValue(r,key){return Number(r.traits?.[key]||0);}
function activityWeight(r,f){
 const n=r.ai.needs;let w=f.base||1;
 if(f.trait==='food'&&n.satiety<55)w*=1+((55-n.satiety)/30)*2;
 if((f.trait==='lazy'||f.id.startsWith('bench'))&&n.energy<50)w*=1+((50-n.energy)/30)*1.7;
 if(f.trait==='active'&&n.joy<55)w*=1+((55-n.joy)/30)*1.7;
 if(f.trait)w*=1+Math.min(1.4,traitValue(r,f.trait)*.06);
 if(r.ai.lastFacility===f.id)w*=.42;
 const occ=occupancy(f.id),cap=f.capacity||2;if(occ>=cap)w*=.12;else if(occ>=cap-1)w*=.72;
 return Math.max(.05,w);
}
function chooseFacility(r){
 const list=allFacilities().filter(f=>f.entrance&&(!f.built||f.built.operational!==false));
 const pool=list.map(f=>({f,w:activityWeight(r,f)}));const sum=pool.reduce((a,x)=>a+x.w,0);let pick=Math.random()*sum;
 for(const x of pool){pick-=x.w;if(pick<=0)return x.f;}return pool[0]?.f||facilities.benchWest;
}
function findSlot(f,r){
 const used=new Set((game.residents||[]).filter(x=>x!==r&&x.ai?.facilityId===f.id&&x.ai.reserved!==false&&['walk','visit','queue'].includes(x.ai.mode)).map(x=>x.ai.slotIndex));
 for(let i=0;i<f.capacity;i++)if(!used.has(i))return i;return -1;
}
function reconcileReservations(){
 const claimed=new Map();
 for(const r of game.residents||[]){
  const a=r.ai;if(!a||!['walk','visit'].includes(a.mode)||!a.facilityId)continue;
  const f=getFacility(a.facilityId);if(!f)continue;
  const used=claimed.get(f.id)||new Set();let slot=Number.isInteger(a.slotIndex)?a.slotIndex:-1;
  if(slot<0||slot>=f.capacity||used.has(slot)){slot=-1;for(let i=0;i<f.capacity;i++)if(!used.has(i)){slot=i;break;}}
  if(slot<0){a.mode='queue';a.inside=false;a.reserved=false;a.slotIndex=null;a.pathCells=[];a.destination=null;a.queueSince=a.queueSince||now();a.bubble='⌛';continue;}
  a.slotIndex=slot;a.reserved=true;used.add(slot);claimed.set(f.id,used);
  if(a.mode==='walk'){
   const target=f.interior?(f.entrySlots?.[slot]||f.entrance):(f.slots?.[slot]||f.entrance);
   const path=findPath(r.wx,r.wy,target.x,target.y,r);
   if(path===null){a.mode='queue';a.inside=false;a.reserved=false;a.slotIndex=null;a.pathCells=[];a.destination=null;a.queueSince=a.queueSince||now();a.bubble='⌛';}
   else{a.pathCells=path;a.destination={x:path.length?path[path.length-1].x:target.x,y:path.length?path[path.length-1].y:target.y};}
  }
  if(a.mode==='visit'&&f.interior){a.inside=true;if(!a.roomPhase)a.roomPhase=f.id==='cafe'?'order':'change';}
 }
}
function planMove(r,f){
 const a=r.ai;
 const pool=f?[f]:allFacilities().filter(x=>x.entrance&&(!x.built||x.built.operational!==false));
 const ordered=[];const candidates=pool.map(x=>({f:x,w:activityWeight(r,x)}));
 while(candidates.length){const total=candidates.reduce((n,x)=>n+x.w,0);let pick=Math.random()*total,idx=0;for(;idx<candidates.length-1;idx++){pick-=candidates[idx].w;if(pick<=0)break;}ordered.push(candidates.splice(idx,1)[0].f);}
 let firstFull=null;
 for(const candidate of ordered){
  const slot=findSlot(candidate,r);if(slot<0){if(!firstFull)firstFull=candidate;continue;}
  const target=candidate.interior?(candidate.entrySlots?.[slot]||candidate.entrance):(candidate.slots&&candidate.slots.length?candidate.slots[slot]:candidate.entrance);if(!target)continue;
  const path=findPath(r.wx,r.wy,target.x,target.y,r);if(path===null)continue;
  const endpoint=nearestFreeCell(target.x,target.y,4);if(!endpoint)continue;
  const dest={x:endpoint.x*CELL+CELL/2,y:endpoint.y*CELL+CELL/2};
  const startCell=nearestFreeCell(r.wx,r.wy,14);if(!startCell)continue;
  if(isBlocked(r.wx,r.wy,8)){r.wx=startCell.x*CELL+CELL/2;r.wy=startCell.y*CELL+CELL/2;}
  a.facilityId=candidate.id;a.activity=candidate.id;a.targetFacility=candidate.id;a.reserved=true;a.slotIndex=slot;a.pathCells=path;a.destination=dest;
  a.mode=path.length?'walk':'visit';a.moving=!!path.length;r.moving=!!path.length;
  if(!path.length)startVisit(r,candidate);return;
 }
 if(firstFull){a.mode='queue';a.facilityId=firstFull.id;a.activity=firstFull.id;a.targetFacility=firstFull.id;a.queueSince=now();a.nextThinkAt=now()+4800;a.pathCells=[];a.reserved=false;a.slotIndex=null;a.bubble='⌛';a.bubbleUntil=now()+1600;return;}
 a.mode='idle';a.facilityId=null;a.activity=null;a.reserved=false;a.slotIndex=null;a.pathCells=[];a.nextThinkAt=now()+4200;
}
function startVisit(r,f){
 const a=r.ai;if(!f)f=getFacility(a.facilityId);if(!f)return;
 if(a.slotIndex==null||a.slotIndex<0)a.slotIndex=findSlot(f,r);
 if(a.slotIndex<0){a.mode='queue';a.queueSince=now();return;}
 a.mode='visit';a.activity=f.id;a.facilityId=f.id;a.reserved=true;a.startedAt=now();a.bubble=f.icon;a.bubbleUntil=now()+2200;a.pathCells=[];r.moving=false;
 if(f.interior){a.inside=true;a.roomPhase=f.id==='cafe'?'order':'change';a.roomPhaseAt=now();const p=roomAnchor(f.id==='cafe'?'cafe':'onsen',a.roomPhase,a.slotIndex||0);a.roomX=p.x;a.roomY=p.y;a.roomFrom={x:p.x,y:p.y};a.roomTo=null;}
 else {a.inside=false;a.activityUntil=now()+(f.duration||15000)*(0.8+Math.random()*.4);}
 a.visits=(a.visits||0)+1;a.activityCounts[f.id]=(a.activityCounts[f.id]||0)+1;a.lastFacility=f.id;
}
function updateQueues(){
 for(const f of allFacilities()){
  if(occupancy(f.id)>=f.capacity)continue;
  const q=(game.residents||[]).filter(r=>r.ai?.mode==='queue'&&r.ai.facilityId===f.id).sort((a,b)=>(a.ai.queueSince||0)-(b.ai.queueSince||0));
  if(q.length){const r=q[0];r.ai.mode='idle';r.ai.reserved=false;r.ai.slotIndex=null;planMove(r,f);}
 }
}
function completeVisit(r){
 const a=r.ai,id=a.facilityId,f=getFacility(id),n=a.needs;
 if(f){if(id==='cafe'){n.satiety=clamp(n.satiety+38);n.joy=clamp(n.joy+9);}else if(id==='onsen'){n.energy=clamp(n.energy+32);n.joy=clamp(n.joy+12);}else if(id.startsWith('bench')){n.energy=clamp(n.energy+22);}else if(id==='playground'||id==='carousel'||id==='ferris'){n.joy=clamp(n.joy+22);n.energy=clamp(n.energy-7);}else{n.joy=clamp(n.joy+14);}}
 a.mode='idle';a.facilityId=null;a.activity=null;a.targetFacility=null;a.pathCells=[];a.inside=false;a.reserved=false;a.slotIndex=null;a.roomPhase=null;a.activityUntil=0;a.nextThinkAt=now()+2300+Math.random()*4200;a.bubble='';a.bubbleUntil=0;r.moving=false;world.totalVisits=(world.totalVisits||0)+1;
}
const roomPhases={
 cafe:[['order',1900],['toPickup',1100],['pickup',1500],['toSeat',2200],['sit',950],['eat',10200],['leave',1800]],
 onsen:[['change',2400],['toBath',2000],['bath',11500],['toRest',2200],['rest',2600],['milk',3000],['leave',1700]]
};
const cafeOrderPositions=[{x:220,y:258},{x:280,y:258},{x:430,y:258},{x:490,y:258},{x:660,y:258},{x:720,y:258}];
const cafePickupPositions=[{x:220,y:320},{x:280,y:320},{x:430,y:320},{x:490,y:320},{x:660,y:320},{x:720,y:320}];
const cafeExitPositions=[{x:360,y:600},{x:405,y:600},{x:450,y:600},{x:495,y:600},{x:540,y:600},{x:585,y:600}];
const onsenChangePositions=[{x:650,y:535},{x:710,y:535},{x:770,y:535},{x:830,y:535}];
const onsenExitPositions=[{x:650,y:610},{x:710,y:610},{x:770,y:610},{x:830,y:610}];
function roomAnchor(type,phase,slot){
 const i=Math.max(0,Number(slot)||0);
 if(type==='cafe'){
  const seat=cafeSeats[i%cafeSeats.length];
  if(phase==='order')return cafeOrderPositions[i%cafeOrderPositions.length];
  if(phase==='pickup')return cafePickupPositions[i%cafePickupPositions.length];
  if(phase==='sit'||phase==='eat')return seat;
  if(phase==='leave')return cafeExitPositions[i%cafeExitPositions.length];
 }
 const bath=onsenBathPositions[i%onsenBathPositions.length],rest=onsenRestPositions[i%onsenRestPositions.length];
 if(phase==='change')return onsenChangePositions[i%onsenChangePositions.length];
 if(phase==='bath')return bath;
 if(phase==='rest'||phase==='milk')return rest;
 if(phase==='leave')return onsenExitPositions[i%onsenExitPositions.length];
 return onsenChangePositions[i%onsenChangePositions.length];
}
function roomPhaseAdvance(r,dt){
 const a=r.ai,id=a.facilityId,type=id==='cafe'?'cafe':'onsen',list=roomPhases[type],idx=list.findIndex(p=>p[0]===a.roomPhase);if(idx<0){a.roomPhase=list[0][0];a.roomPhaseAt=now();return;}
 const phase=a.roomPhase,duration=list[idx][1],travel=['toPickup','toSeat','toBath','toRest','leave'].includes(phase);
 if(travel){const fromPhase=phase==='toPickup'?'order':phase==='toSeat'?'pickup':phase==='toBath'?'change':phase==='toRest'?'bath':(type==='cafe'?'eat':'milk');const toPhase=phase==='toPickup'?'pickup':phase==='toSeat'?'sit':phase==='toBath'?'bath':phase==='toRest'?'rest':'leave';const from=a.roomFrom||roomAnchor(type,fromPhase,a.slotIndex||0),to=a.roomTo||roomAnchor(type,toPhase,a.slotIndex||0);const t=clamp((now()-a.roomPhaseAt)/duration,0,1);a.roomX=from.x+(to.x-from.x)*t;a.roomY=from.y+(to.y-from.y)*t;}
 if(now()-a.roomPhaseAt>=duration){
  if(idx===list.length-1){completeVisit(r);return;}
  const next=list[idx+1][0];let from;
  if(travel){from=a.roomTo||roomAnchor(type,next,a.slotIndex||0);a.roomX=from.x;a.roomY=from.y;}
  else{from=roomAnchor(type,phase,a.slotIndex||0);a.roomX=from.x;a.roomY=from.y;}
  a.roomPhase=next;a.roomPhaseAt=now();a.roomFrom=from;a.roomTo=null;
  if(next==='toPickup')a.roomTo=roomAnchor(type,'pickup',a.slotIndex||0);
  else if(next==='toSeat')a.roomTo=roomAnchor(type,'sit',a.slotIndex||0);
  else if(next==='toBath')a.roomTo=roomAnchor(type,'bath',a.slotIndex||0);
  else if(next==='toRest')a.roomTo=roomAnchor(type,'rest',a.slotIndex||0);
  else if(next==='leave')a.roomTo=roomAnchor(type,'leave',a.slotIndex||0);
 }
}
const cafeSeats=[{x:244,y:354},{x:728,y:354},{x:231,y:444},{x:728,y:444},{x:291,y:535},{x:688,y:535}];
const onsenBathPositions=[{x:280,y:225},{x:430,y:215},{x:550,y:235},{x:360,y:255}];
const onsenRestPositions=[{x:180,y:555},{x:330,y:575},{x:520,y:575},{x:720,y:545}];
function crowdOffset(r,nx,ny,dx,dy){
 const d=Math.hypot(dx,dy)||1,px=-dy/d,py=dx/d;let best=null,bestScore=-Infinity;
 for(const side of [1,-1])for(const amount of [7,11,15]){
  const x=nx+px*amount*side,y=ny+py*amount*side;if(isBlocked(x,y,7))continue;
  let nearest=999;for(const o of game.residents||[]){if(o===r||o.ai?.inside||o.ai?.mode==='queue')continue;nearest=Math.min(nearest,Math.hypot(x-o.wx,y-o.wy));}
  const score=Math.min(nearest,34)-amount*.12;if(score>bestScore){bestScore=score;best={x,y};}
 }
 return best&&bestScore>10?best:null;
}
function residentTooClose(r,x,y){
 for(const other of game.residents||[]){if(other===r||other.ai?.inside||other.ai?.mode==='queue')continue;if(Math.hypot(x-other.wx,y-other.wy)<9)return true;}
 return false;
}
function moveResident(r,dt){
 const a=r.ai;if(a.mode!=='walk')return;const target=a.pathCells[0];if(!target){startVisit(r,getFacility(a.facilityId));return;}
 const dx=target.x-r.wx,dy=target.y-r.wy,d=Math.hypot(dx,dy),step=58*dt;
 let nx=d<=step+1?target.x:r.wx+dx/d*step,ny=d<=step+1?target.y:r.wy+dy/d*step;
 if(residentTooClose(r,nx,ny)){const shifted=crowdOffset(r,nx,ny,dx,dy);if(shifted){nx=shifted.x;ny=shifted.y;}else{
   // Soft yield rather than recomputing the same path and deadlocking a crowd.
   r.moving=false;a.yieldFrame=(a.yieldFrame||0)+1;if(a.yieldFrame%8!==0)return;
   const route=findPath(r.wx,r.wy,a.destination?.x??target.x,a.destination?.y??target.y,r);if(route&&route.length)a.pathCells=route;return;
  }}
 if(isBlocked(nx,ny,8)){
  const route=findPath(r.wx,r.wy,a.destination?.x??target.x,a.destination?.y??target.y,r);
  if(route===null){a.mode='idle';a.pathCells=[];a.facilityId=null;a.activity=null;a.reserved=false;a.slotIndex=null;a.nextThinkAt=now()+3200;r.moving=false;return;}
  a.pathCells=route;if(!route.length&&Math.hypot((a.destination?.x??target.x)-r.wx,(a.destination?.y??target.y)-r.wy)<24)startVisit(r,getFacility(a.facilityId));return;
 }
 a.yieldFrame=0;r.wx=nx;r.wy=ny;if(Math.hypot(target.x-r.wx,target.y-r.wy)<=step+2)a.pathCells.shift();
 a.faceDir=Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(a.faceDir||1);a.walkFrame=(a.walkFrame||0)+dt*9;r.moving=true;
 if(!a.pathCells.length){r.moving=false;startVisit(r,getFacility(a.facilityId));}
}
function needsTick(r,dt){const n=r.ai.needs,gameHours=dt*5/3600;if(r.ai.mode!=='visit'){n.energy=clamp(n.energy-gameHours*1.0,18,100);n.joy=clamp(n.joy-gameHours*.55,18,100);n.satiety=clamp(n.satiety-gameHours*1.2,18,100);}}
let lastSocial=0;
function updateSocial(){
 const rs=game.residents||[],stamp=now();if(stamp-lastSocial<2600)return;lastSocial=stamp;
 for(let i=0;i<rs.length;i++)for(let j=i+1;j<rs.length;j++){
  const a=rs[i],b=rs[j];if(!a.ai||!b.ai||a.ai.mode!=='idle'||b.ai.mode!=='idle')continue;
  if(stamp<(a.ai.socialCooldownUntil||0)||stamp<(b.ai.socialCooldownUntil||0))continue;
  if(Math.hypot(a.wx-b.wx,a.wy-b.wy)<55&&Math.random()<.12){const until=stamp+6500;[a,b].forEach((r,k)=>{r.ai.mode='social';r.ai.activity='chat';r.ai.socialPeer=k?a.id:b.id;r.ai.activityUntil=until;r.ai.bubble='💬';r.ai.bubbleUntil=until;r.moving=false;r.ai.socialCooldownUntil=until+18000;});a.relationships=a.relationships||{};b.relationships=b.relationships||{};a.relationships[b.id]=(a.relationships[b.id]||0)+1;b.relationships[a.id]=(b.relationships[a.id]||0)+1;world.socialEvents=(world.socialEvents||0)+1;}
 }
}
function recoverStalledResident(r,stamp){
 const a=r.ai;
 if(a.mode!=='walk'){a.lastProgressX=r.wx;a.lastProgressY=r.wy;a.lastProgressAt=stamp;a.stallRecoveries=0;return;}
 if(!Number.isFinite(a.lastProgressAt)){a.lastProgressX=r.wx;a.lastProgressY=r.wy;a.lastProgressAt=stamp;a.stallRecoveries=0;return;}
 const moved=Math.hypot(r.wx-(a.lastProgressX??r.wx),r.wy-(a.lastProgressY??r.wy));
 if(moved>=1){a.lastProgressX=r.wx;a.lastProgressY=r.wy;a.lastProgressAt=stamp;a.stallRecoveries=0;return;}
 if(stamp-a.lastProgressAt<2200)return;
 a.stallRecoveries=(a.stallRecoveries||0)+1;
 const dest=a.destination||a.pathCells?.[a.pathCells.length-1]||null;
 const route=dest?findPath(r.wx,r.wy,dest.x,dest.y,r):null;
 if(route&&route.length&&a.stallRecoveries<=3){
  a.pathCells=route;a.lastProgressAt=stamp;a.lastProgressX=r.wx;a.lastProgressY=r.wy;
  a.yieldFrame=0;return;
 }
 // Never leave a resident permanently marked as walking when its route is blocked.
 a.mode='idle';a.pathCells=[];a.destination=null;a.facilityId=null;a.activity=null;
 a.reserved=false;a.slotIndex=null;a.moving=false;r.moving=false;
 a.nextThinkAt=stamp+1800;a.stallRecoveries=0;
}
function updateWorld(dt){
 const stamp=now();world.clock.totalMinutes+=dt*5/60;
 for(let i=0;i<(game.residents||[]).length;i++){
  const r=game.residents[i];ensureResident(r,i);const a=r.ai;needsTick(r,dt);
  if(a.mode==='walk'){moveResident(r,dt);recoverStalledResident(r,stamp);}
  else if(a.mode==='visit'){
   if(a.inside)roomPhaseAdvance(r,dt);else if(stamp>=(a.activityUntil||0))completeVisit(r);
  }else if(a.mode==='queue'){
   a.bubble='⌛';a.bubbleUntil=stamp+900;
   if(stamp-(a.queueSince||stamp)>90000){a.mode='idle';a.facilityId=null;a.reserved=false;a.nextThinkAt=stamp+3000;}
  }else if(a.mode==='social'){
   if(stamp>=(a.activityUntil||0)){a.mode='idle';a.activity=null;a.socialPeer=null;a.bubble='';a.nextThinkAt=stamp+3000;}
  }else if(stamp>=(a.nextThinkAt||0))planMove(r);
  r.x=r.wx/8;r.y=r.wy/10;
 }
 updateQueues();updateSocial();
 const d=Math.floor(world.clock.totalMinutes/1440)+1;if(d>(world.dailyClaimDay||0)){world.dailyClaimDay=d;V10.lastMessage='☀️ 新しいゲームの日！みんなの広場に朝が来たよ。';}
 if(stamp-V10.lastSave>16000){saveV10();V10.lastSave=stamp;}
}


function getRoomPosition(r,type){
 const a=r.ai,phase=a.roomPhase||'';
 if(type==='cafe'){
  if(phase==='order')return {...roomAnchor('cafe','order',a.slotIndex||0),pose:'stand'};
  if(phase==='toPickup'||phase==='toSeat'||phase==='leave')return {x:a.roomX??480,y:a.roomY??610,pose:'walk'};
  if(phase==='pickup')return {...roomAnchor('cafe','pickup',a.slotIndex||0),pose:'stand'};
  if(phase==='sit')return {...cafeSeats[(a.slotIndex||0)%cafeSeats.length],pose:'sit'};
  if(phase==='eat')return {...cafeSeats[(a.slotIndex||0)%cafeSeats.length],pose:'eat'};
  return {x:480,y:315,pose:'stand'};
 }
 if(phase==='change')return {...roomAnchor('onsen','change',a.slotIndex||0),pose:'stand'};
 if(phase==='toBath'||phase==='toRest'||phase==='leave')return {x:a.roomX??755,y:a.roomY??525,pose:'walk'};
 if(phase==='bath')return {...onsenBathPositions[(a.slotIndex||0)%onsenBathPositions.length],pose:'bath'};
 if(phase==='rest'||phase==='milk')return {...onsenRestPositions[(a.slotIndex||0)%onsenRestPositions.length],pose:'sit'};
 return {x:755,y:525,pose:'stand'};
}
 return {ensureResident,townSafe,traitValue,activityWeight,chooseFacility,findSlot,reconcileReservations,planMove,startVisit,updateQueues,completeVisit,roomAnchor,roomPhaseAdvance,crowdOffset,residentTooClose,moveResident,needsTick,updateSocial,updateWorld,getRoomPosition};
}
window.GANISASU_RESIDENT_SYSTEM={create:createResidentSystem};
})();
