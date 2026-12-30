/* Reserve time as well as space along the authored indoor routes.
 * An arriving visitor can wait at a legal floor waypoint while another
 * crosses, or wait outside for a free entrance. Existing plans are stable
 * and serializable; the simulation and renderer see the same progress.
 */
(()=>{
'use strict';
const STEP=80,SEPARATION=24;
const roomFor=type=>type==='cafe'?window.GANISASU_CAFE_ROOM:type==='onsen'?window.GANISASU_ONSEN_ROOM:null;
function phaseAt(type,p){
 const room=roomFor(type);if(!room)return null;
 const phases=room.phases,total=phases.reduce((n,v)=>n+v[1],0);
 let left=Math.max(0,Math.min(1,p))*total;
 for(const [phase,weight] of phases){if(left<weight)return {roomPhase:phase,roomProgress:left/weight};left-=weight;}
 return {roomPhase:phases.at(-1)[0],roomProgress:1};
}
function position(type,ai,p){return roomFor(type)?.position({...ai,...phaseAt(type,p)});}
const prefixCache=new WeakMap();
function prefix(plan){
 let a=prefixCache.get(plan);if(a)return a;
 a=new Uint16Array(plan.steps.length+1);
 for(let i=0;i<plan.steps.length;i++)a[i+1]=a[i]+(plan.steps[i]==='1'?1:0);
 prefixCache.set(plan,a);return a;
}
function normalized(plan,index){
 const hold=Number(plan.holdSamples)||0,at=Number(plan.holdIndex)||0;
 return Math.min(1,Math.max(0,(index-Math.min(hold,Math.max(0,index-at)))/Math.max(1,plan.samples-hold)));
}
function progress(plan,stamp){
 const a=prefix(plan),t=Math.max(0,Math.min(plan.steps.length,(stamp-plan.startAt)/STEP)),i=Math.floor(t);
 return normalized(plan,a[i]+(i<plan.steps.length?(a[i+1]-a[i])*(t-i):0));
}
function endAt(plan){return plan.startAt+plan.steps.length*STEP;}
function waiting(plan,stamp){const i=Math.floor((stamp-plan.startAt)/STEP);return i>=0&&i<plan.steps.length&&plan.steps[i]==='0';}
function actualAt(type,ai,stamp){
 if(ai.roomPlan){
  if(stamp<ai.roomPlan.startAt||stamp>=endAt(ai.roomPlan))return null;
  return position(type,ai,progress(ai.roomPlan,stamp));
 }
 // An imported pre-traffic visit keeps its old timeline; new visitors also
 // give it space until it exits. Do not rewrite an in-flight save.
 if(!ai.inside||stamp<(ai.startedAt||0)||stamp>=(ai.activityUntil||0))return null;
 return position(type,ai,(stamp-(ai.startedAt||stamp))/Math.max(1,ai.activityUntil-(ai.startedAt||stamp)));
}
function visible(p){return p&&(p.alpha??1)>.12;}
function distance2(p,q){const x=p.x-q.x,y=p.y-q.y;return x*x+y*y;}
// Keep the larger onsen sprite footprints comfortably spaced without
// changing the default cafe clearance or its saved timing representation.
function clearance(...positions){return Math.max(SEPARATION,...positions.map(p=>Number(p?.contactSpacing)||0));}
function safe(p,q){return !visible(p)||!visible(q)||distance2(p,q)>=clearance(p,q)**2;}
function safeMotion(a,b,c,d){
 if(!safe(b,d))return false;
 if(!visible(a)||!visible(b)||!visible(c)||!visible(d))return true;
 // Do not connect the two sides of the onsen's hidden cutaway portal.
 if(distance2(a,b)>3600||distance2(c,d)>3600)return true;
 const x=a.x-c.x,y=a.y-c.y,dx=b.x-a.x-(d.x-c.x),dy=b.y-a.y-(d.y-c.y);
 const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));
 const px=x+t*dx,py=y+t*dy;return px*px+py*py>=clearance(a,b,c,d)**2;
}
// Serialize both directions of the exterior threshold alongside the indoor
// route reservation. Existing visit schedules are never rewritten.
function portalFree(others,start,end){
 return others.every(a=>{
  const v=a.doorTransit;if(!v)return true;
  const dt=v.duration||1450;
  return (end<=v.enterAt-dt||start>=v.enterAt)&&(end<=v.exitAt||start>=v.exitAt+dt);
 });
}
function plan(type,ai,others,stamp,duration,holdMs=0,portalTime=0){
 if(!roomFor(type))return null;
 const baseSamples=Math.max(1,Math.ceil(duration/STEP)),holdSamples=Math.max(0,Math.ceil(holdMs/STEP));
 const ph=roomFor(type).phases,main=type==='cafe'?'eat':'bath',total=ph.reduce((n,v)=>n+v[1],0);
 let at=0;for(const [key,weight] of ph){if(key===main){at+=weight/2;break;}at+=weight;}
 const holdIndex=Math.round(baseSamples*at/total),samples=baseSamples+holdSamples;
 const direct={startAt:stamp,samples,holdIndex,holdSamples,steps:'1'.repeat(samples)};
 if(!others.length)return direct;
 const last=Math.max(stamp,...others.map(a=>portalTime?(Number(a.activityUntil)||stamp):(a.roomPlan?endAt(a.roomPlan):Number(a.activityUntil)||stamp)));
 const horizon=Math.min(1800,Math.ceil((last-stamp)/STEP)+samples+3);
 const points=Array.from({length:samples+1},(_,i)=>position(type,ai,normalized(direct,i)));
 const occupied=Array.from({length:horizon+1},(_,t)=>others.map(a=>actualAt(type,a,stamp+t*STEP)));
 const width=samples+1,parents=new Uint8Array((horizon+1)*width);
 const unreachable=65535;
 let previous=new Uint16Array(width);previous.fill(unreachable);
 let best=null,bestScore=Infinity;
 for(let t=0;t<=horizon;t++){
  // Start earlier when possible: a visitor may wait just inside a clear
  // doorway rather than being kept outside until a complete route opens.
  const cur=new Uint16Array(width);cur.fill(unreachable);
  const people=occupied[t],prior=t?occupied[t-1]:[];
  const allowed=(j)=>people.every(q=>safe(points[j],q));
  if(allowed(0)){
   if(t&&previous[0]!==unreachable&&people.every((q,k)=>safeMotion(points[0],points[0],prior[k],q))){
    cur[0]=previous[0];parents[t*width]=2;
   }else if(!portalTime||portalFree(others,stamp+t*STEP-portalTime,stamp+t*STEP)){cur[0]=t;parents[t*width]=3;}
  }
  if(t)for(let j=1;j<=Math.min(t,samples);j++){
   if(previous[j-1]===unreachable&&previous[j]===unreachable)continue;
   if(!allowed(j))continue;
   if(previous[j-1]!==unreachable&&people.every((q,k)=>safeMotion(points[j-1],points[j],prior[k],q))){cur[j]=previous[j-1];parents[t*width+j]=1;}
   if(previous[j]<cur[j]&&people.every((q,k)=>safeMotion(points[j],points[j],prior[k],q))){cur[j]=previous[j];parents[t*width+j]=2;}
  }
  if(cur[samples]!==unreachable&&(!portalTime||portalFree(others,stamp+t*STEP,stamp+t*STEP+portalTime))){
   const score=t+2*cur[samples];
   if(score<bestScore){bestScore=score;best=t;}
  }
  if(best!==null&&t>=bestScore)break;
  previous=cur;
 }
 if(best!==null){
  let i=samples,time=best;const steps=[];
  while(true){const parent=parents[time*width+i];if(parent===3)break;steps.push(parent===1?'1':'0');if(parent===1)i--;time--;}
  return {...direct,startAt:stamp+time*STEP,steps:steps.reverse().join('')};
 }
 // Rare imported/overlong visit: schedule after all currently reserved routes.
 return {...direct,startAt:last+STEP+portalTime};
}
window.GANISASU_ROOM_TRAFFIC={plan,phaseAt,position,progress,endAt,waiting,actualAt,safe,portalFree,STEP,SEPARATION};
})();
