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
const picSeats=[.125,.375,.625,.875];
function walkBetween(path,t){
 let lengths=path.slice(1).map((b,i)=>Math.hypot(b.x-path[i].x,b.y-path[i].y)),dist=clamp(t)*lengths.reduce((a,b)=>a+b,0);
 for(let i=0;i<lengths.length;i++){if(dist<=lengths[i]||i===lengths.length-1)return mix(path[i],path[i+1],lengths[i]?clamp(dist/lengths[i]):1);dist-=lengths[i];}
 return path[0];
}
// Seat surfaces are authored in the native furniture artwork coordinates.
// The visible shoe contact is separate from the hip on the actual seat slat.
function furnitureSeat(e,id,i){
 let hip,scale=.84,facing=0,dish=null;
 if(id==='picnic'){
  const j=i%4,cx=j<2?.25:.75;facing=j%2===0?1:-1;scale=.74;
  hip=point(e,picSeats[j],.49+.49*34/61);dish=point(e,cx-facing*.060,.625);
 }else if(id==='wisteria'){
  scale=.64;hip=point(e,[83/218,110/218,138/218][i%3],110/143);
 }else{hip=point(e,i%2?85/120:44/120,i%2?39/85:51/85);}
 return {hip,foot:{x:hip.x,y:hip.y+18*scale},scale,facing,dish};
}
function projection(world,r,stamp=Date.now()){
 const id=r.ai?.facilityId;if(r.ai?.mode!=='visit'||r.ai.inside)return r;
 const e=entityFor(world,id);if(!e)return r;
 const t=activityProgress(r,stamp),from=anchor(r),i=slot(r);
 let p,pose,scale=.78,depth=e.depth+1,labelLift=64,alpha=1,hip=null,sitProgress=1,facing=0,dish=null;
 if(id?.startsWith('bench')||id==='wisteria'||id==='picnic'){
  const seat=furnitureSeat(e,id,i);scale=seat.scale;facing=seat.facing;
  const approach=.055,settle=.12;
  if(t<approach||t>1-approach){p=mix(from,seat.foot,t<approach?t/approach:(1-t)/approach);pose='walk';depth=Math.max(p.y,e.depth-2);}
  else {p=seat.foot;hip=seat.hip;pose=id==='picnic'?'picnic':'seat';depth=e.depth+1;
   sitProgress=clamp(Math.min((t-approach)/(settle-approach),(1-approach-t)/(settle-approach)));
   dish=sitProgress>.75?seat.dish:null;
  }
  labelLift=58*scale+21;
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
 }else if(id==='carousel'||id==='ferris'){
  if(window.GANISASU_RIDE_MOTION)return window.GANISASU_RIDE_MOTION.project(e,r,stamp,t);
  return r;
 }else return r;
 return {...r,wx:p.x,wy:p.y,depth,visualPose:pose,visualScale:scale,visualLabelY:p.y-labelLift,visualAlpha:alpha,visualFacility:id,visualAnchor:from,visualHipX:hip?.x,visualHipY:hip?.y,visualSitProgress:sitProgress,visualFacing:facing,visualDish:dish};
}
// Individual atlas entries, not the stray adjacent flower bed/partial chair.
function atlasPart(name,asset,size,rect,polygon,dest,depth,flipX=false){
 const [sw,sh]=size,[x,y,w,h]=rect,[dx,dy,dw,dh]=dest;
 return {name,asset,sourceRect:{x:x/sw,y:y/sh,w:w/sw,h:h/sh},
  sourceMask:polygon?.map(([px,py])=>[(px-x)/w,(py-y)/h]),
  destRect:{x:dx,y:dy,w:dw,h:dh},flipX,layer:'object-back',depth};
}
const tableMask=[[0,13],[7,6],[18,1],[41,1],[53,5],[61,12],[62,23],[56,29],[46,32],[39,32],[39,44],[47,48],[47,54],[39,61],[25,61],[17,56],[17,50],[23,45],[24,32],[14,30],[5,25],[0,20]];
const chairMask=[[75,1],[80,0],[89,5],[90,49],[87,54],[83,54],[81,43],[75,44],[75,56],[72,59],[67,59],[64,44],[61,51],[56,51],[54,46],[54,32],[58,27],[69,23],[73,23],[73,5]];
const canopyMask=[[145,314],[149,308],[160,301],[175,296],[191,291],[196,285],[204,286],[210,292],[225,296],[241,302],[252,310],[256,315],[256,324],[250,331],[239,337],[220,339],[207,341],[181,339],[166,337],[153,331],[146,325]];
function picnicParts(e){
 const out=[];
 for(let t=0;t<2;t++){
  const cx=.25+t*.5;
  out.push({name:'parasolPole'+t,layer:'object-back',depth:e.depth-9,destRect:{x:cx-.011,y:.27,w:.022,h:.48},paint:'#8b6546'});
  out.push(atlasPart('table'+t,'picnic_table',[173,71],[0,0,63,62],tableMask,[cx-.18,.47,.36,.48],e.depth-6));
  for(let side=0;side<2;side++){
   const sx=cx+(side? .125:-.125);
   out.push(atlasPart('chair'+t+'_'+side,'picnic_table',[173,71],[54,0,38,61],chairMask,[sx-.095,.49,.19,.49],e.depth-1,side===0));
  }
  out.push(atlasPart('parasol'+t,'foodcourt',[512,434],[144,284,113,58],canopyMask,[cx-.235,-.055,.47,.46],e.depth+3));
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
function parts(e,stamp=Date.now()){
 const ride=window.GANISASU_RIDE_MOTION?.parts(e,stamp);if(ride)return ride;
 if(e.asset==='picnic_table')return picnicParts(e);
 if(e.asset==='playground')return playgroundParts(e);
 if(e.asset==='pond_small')return [atlasPart('pond','pond_small',[166,123],[0,0,166,123],[[0,22],[35,5],[49,0],[166,0],[166,123],[0,123]],[0,0,1,1],e.depth)];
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
window.GANISASU_OUTDOOR_ACTIVITY={projection,parts,picnicParts,playgroundParts,animateEntity,activityProgress,entityFor,furnitureSeat};
})();
