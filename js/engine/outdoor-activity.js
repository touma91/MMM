/* Outdoor activities use spatial anchors on the authored facility art. The
   reserved world coordinate stays a legal boarding/disembarkation point;
   only the displayed pose moves through the equipment during a visit. */
(()=>{
'use strict';
const point=(e,x,y)=>({x:e.x+x*e.w,y:e.y+y*e.h});
const benchIds={benchNorthWest:'benchNW',benchNorthEast:'benchNE'};
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const anchor=r=>({x:r.wx,y:r.wy});
const slot=r=>Math.max(0,Number(r.ai?.slotIndex)||0);
function activityProgress(r,stamp){return clamp((stamp-(Number(r.ai?.startedAt)||stamp))/Math.max(1,(Number(r.ai?.activityUntil)||stamp)-(Number(r.ai?.startedAt)||stamp)));}
function entityFor(world,id){return world.entities.get(benchIds[id]|| (id==='picnic'?'picnicLeft':id));}
const picSeats=[[.65,.89],[.90,.89],[.40,.89],[.15,.89]];
function walkBetween(path,t){
 let lengths=path.slice(1).map((b,i)=>Math.hypot(b.x-path[i].x,b.y-path[i].y)),dist=clamp(t)*lengths.reduce((a,b)=>a+b,0);
 for(let i=0;i<lengths.length;i++){if(dist<=lengths[i]||i===lengths.length-1)return mix(path[i],path[i+1],lengths[i]?clamp(dist/lengths[i]):1);dist-=lengths[i];}
 return path[0];
}
function benchSeat(e,i){return point(e,i%2?.67:.39,i%2?.71:.84);}
function projection(world,r,stamp=Date.now()){
 const id=r.ai?.facilityId;if(r.ai?.mode!=='visit'||r.ai.inside)return r;
 const e=entityFor(world,id);if(!e)return r;
 const t=activityProgress(r,stamp),from=anchor(r),i=slot(r);
 let p,pose,scale=.78,depth=e.depth+1,labelLift=64,alpha=1;
 if(id?.startsWith('bench')||id==='wisteria'||id==='picnic'){
  const seat=id==='picnic'?point(e,...picSeats[i%4]):id==='wisteria'?point(e,[.31,.50,.69][i%3],.86):benchSeat(e,i);
  const a=.07;
  if(t<a||t>1-a){p=mix(from,seat,t<a?t/a:(1-t)/a);pose='walk';depth=Math.max(p.y,e.depth-2);}
  else {p=seat;pose=id==='picnic'?'picnic':'seat';depth=id?.startsWith('bench')?e.depth+1:e.depth+1;}
  labelLift=id==='picnic'?67:76;if(id==='picnic')scale=.58;
 }else if(id==='playground'){
  // One complete slide ride, staggered by reserved slot. Only the controlled
  // climbing/slide segment uses the equipment footprint; the entrance is free.
  const start=.035+(i%3)*.13,end=start+.69;
  if(t<start||t>end)return r;
  const u=(t-start)/(end-start),foot=point(e,.81,.76),stepOff=point(e,.22,.80),approach=point(e,.86,.94);
  const top=point(e,.60,.49),topSlide=point(e,.37,.45);
  if(u<.25){p=walkBetween([from,approach,foot],u/.25);pose='walk';}
  else if(u<.49){p=mix(foot,top,(u-.25)/.24);pose='climb';}
  else if(u<.60){p=mix(top,topSlide,(u-.49)/.11);pose='climb';}
  else if(u<.80){p=walkBetween([topSlide,point(e,.31,.59),point(e,.23,.70),point(e,.18,.77)],(u-.60)/.20);pose='slide';}
  else{p=walkBetween([point(e,.18,.77),stepOff,point(e,.26,.94),from],(u-.80)/.20);pose='walk';}
  scale=.74;labelLift=72;depth=e.depth+1;
 }else if(id==='carousel'){
  const seat=point(e,[.32,.59,.71][i%3],[.66,.66,.55][i%3]);
  if(t<.06||t>.94){p=from;pose='walk';alpha=t<.06?1-t/.06:(t-.94)/.06;scale=.7;}
  else{p={x:seat.x,y:seat.y+Math.sin(stamp/230+i)*1.4};pose='mount';scale=.59;alpha=clamp(Math.min((t-.06)/.05,(.94-t)/.05));}
  labelLift=64;
 }else if(id==='ferris'){
  // Existing cabin artwork is stationary; attach the passenger to a real
  // visible cabin window, never fake a rotating wheel or walk through its base.
  const cab=point(e,[.34,.74][i%2],[.63,.63][i%2]);
  if(t<.06||t>.94){p=from;pose='walk';alpha=t<.06?1-t/.06:(t-.94)/.06;}
  else{p=cab;pose='cabin';scale=.40;labelLift=34;alpha=clamp(Math.min((t-.06)/.05,(.94-t)/.05));}
 }else return r;
 return {...r,wx:p.x,wy:p.y,depth,visualPose:pose,visualScale:scale,visualLabelY:p.y-labelLift,visualAlpha:alpha,visualFacility:id,visualAnchor:from};
}
// Individual atlas entries, not the stray adjacent flower bed/partial chair.
function picnicParts(e){
 const part=(name,sx,sy,sw,sh,x,y,w,h,depth)=>({name,sourceRect:{x:sx/173,y:sy/71,w:sw/173,h:sh/71},destRect:{x,y,w,h},layer:'object-back',depth});
 const out=[];
 for(let t=0;t<2;t++){
  const cx=.275+t*.5;
  out.push(part('tabletop'+t,0,0,60,28,cx-.21,.04,.42,.74*28/62,e.depth-5));
  out.push(part('tableedge'+t,4,28,49,8,cx-.21+.42*4/60,.04+.74*28/62,.42*49/60,.74*8/62,e.depth-5));
  out.push(part('pedestal'+t,15,36,34,26,cx-.21+.42*15/60,.04+.74*36/62,.42*34/60,.74*26/62,e.depth-5));
  for(let side=0;side<2;side++){
   const x=.15+t*.5+side*.25;
   out.push(part('chair'+t+'_'+side,60,0,32,61,x-.105,.50,.21,.44,e.depth-1));
  }
 }
 return out;
}
// The playground roof is an independently depth-sorted foreground crop.
// Source pixels belong to only one rectangle; the split does not change idle art.
function playgroundParts(e){
 const split=.328;
 return [
  {name:'structure',sourceRect:{x:0,y:split,w:1,h:1-split},destRect:{x:0,y:split,w:1,h:1-split},depth:e.depth,layer:'object-back'},
  {name:'roof',sourceRect:{x:0,y:0,w:1,h:split},destRect:{x:0,y:0,w:1,h:split},depth:e.depth+2,layer:'object-front'}
 ];
}
function parts(e){
 if(e.asset==='picnic_table')return picnicParts(e);
 if(e.asset==='playground')return playgroundParts(e);
 // Isolate the intended sprite from slivers of neighboring atlas art.
 if(e.asset==='carousel'||e.asset==='fountain'){
  const right=e.asset==='carousel'?466/499:465/512;
  return [{name:'clean-main',sourceRect:{x:0,y:0,w:right,h:1},destRect:{x:0,y:0,w:right,h:1},depth:e.depth,layer:e.layer}];
 }
 return e.renderParts;
}
function animateEntity(ctx,e,stamp){
 if(!['pond_small','fountain'].includes(e.asset))return;
 const f=e.asset==='fountain';
 ctx.save();
 for(let i=0;i<(f?9:5);i++){
  const v=((stamp/1300+i*.237)%1+1)%1;
  const x=e.x+e.w*(f?.32+(i%5)*.065:.44+(i%3)*.075);
  const y=e.y+e.h*(f?.35+v*.20:.36+v*.32);
  ctx.fillStyle='rgba(233,255,255,'+(.22+.38*Math.sin(v*Math.PI))+')';
  ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(e.w*.012)),Math.max(1,Math.round(e.h*.018)));
 }
 ctx.restore();
}
window.GANISASU_OUTDOOR_ACTIVITY={projection,parts,picnicParts,playgroundParts,animateEntity,activityProgress,entityFor};
})();
