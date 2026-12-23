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
 let lengths=path.slice(1).map((b,i)=>Math.hypot(b.x-path[i].x,b.y-path[i].y)),dist=clamp(t)*lengths.reduce((a,b)=>a+b,0);const visual=window.GANISASU_CHARACTER_MOTION?.pathInfo(path,t)||{};
 for(let i=0;i<lengths.length;i++){if(dist<=lengths[i]||i===lengths.length-1)return {...mix(path[i],path[i+1],lengths[i]?clamp(dist/lengths[i]):1),...visual};dist-=lengths[i];}
 return path[0];
}
// Seat surfaces are authored in the native furniture artwork coordinates.
// The visible shoe contact is separate from the hip on the actual seat slat.
function furnitureSeat(e,id,i){
 let hip,scale=.84,facing=0,dish=null;
 if(id==='picnic'){
  const j=i%4,cx=j<2?.25:.75;facing=j%2===0?1:-1;scale=.74;
  hip=point(e,picSeats[j]+(j%2===0?-.012:.012),.49+.49*34/61);dish=point(e,cx-facing*.060,.625);
 }else if(id==='wisteria'){
  scale=.76;hip=point(e,[83/218,110/218,138/218][i%3],110/143);
 }else{hip=point(e,i%2?85/120:44/120,i%2?44/85:55/85);}
 return {hip,foot:{x:hip.x,y:hip.y+18*scale},scale,facing,dish};
}
// Door thresholds measured against the exterior artwork, not the building's
// rectangular tap area. Keep each waiting bay outside the facade/steps.
const portals={
 onsen:{x:221,y:568,approachY:649,laneY:625,waiting:[180,200,220,240]},
 cafe:{x:677,y:578,approachY:644,laneY:620,waiting:[608,628,648,668,688,708]}
};
const doorTime=2000,legacyDoorTime=1450;
function doorway(world,f){
 const e=f&&world.entities?.get(f.id);if(!e)return null;
 if(f.interior===f.id&&portals[f.id])return f.designDoor||portals[f.id];
 if(f.built&&e.kind==='building'){
  const x=f.built.x+10,y=f.built.y+34,approachY=f.built.y+86,laneY=f.built.y+62;
  return {x,y,approachY,laneY,waiting:(f.slots||[]).map(p=>p.x)};
 }
 return null;
}
function doorwaySlots(door){return door.waiting.map(x=>({x,y:door.approachY}));}
function doorwayPath(door,from){
 // Wait one row back from the approach lane so walkers never cross a
 // stationary neighbour's waiting bay. Older saved routes retain their path.
 const laneY=door.laneY??door.approachY;
 if(Math.abs(from.y-door.approachY)>2)return [from,{x:door.x,y:from.y},{x:door.x,y:door.y}];
 return [from,{x:from.x,y:laneY},{x:door.x,y:laneY},{x:door.x,y:door.y}];
}
function doorProjection(world,r,stamp){
 const a=r.ai,door=doorway(world,world.facilities?.get(a.facilityId)),v=a.doorTransit;
 if(!door||!v)return null;
 const duration=v.duration||legacyDoorTime;
 const entering=stamp>=v.enterAt-duration&&stamp<v.enterAt;
 const leaving=stamp>=v.exitAt&&stamp<v.exitAt+duration;
 if(!entering&&!leaving)return null;
 const route=doorwayPath(door,anchor(r)),t=entering?(stamp-v.enterAt+duration)/duration:(stamp-v.exitAt)/duration;
 const p=walkBetween(entering?route:route.reverse(),t),e=world.entities.get(a.facilityId);
 const alpha=entering?clamp((1-t)/.16):clamp(t/.16);
 return {...r,wx:p.x,wy:p.y,depth:Math.max(p.y,e.depth+.05),visualPose:'walk',visualScale:.84,
  visualDirection:p.visualDirection,visualStepDistance:p.visualStepDistance,visualAlpha:alpha,
  visualLabelY:p.y-70,visualFacility:a.facilityId};
}
function projection(world,r,stamp=Date.now()){
 const id=r.ai?.facilityId;if(r.ai?.mode!=='visit'||r.ai.inside)return r;
 const throughDoor=doorProjection(world,r,stamp);if(throughDoor)return throughDoor;
 const e=entityFor(world,id);if(!e)return r;
 const t=activityProgress(r,stamp),from=anchor(r),i=slot(r);
 let p,pose,scale=.78,depth=e.depth+1,labelLift=64,alpha=1,hip=null,sitProgress=1,facing=0,dish=null,stage=null;
 if(id?.startsWith('bench')||id==='wisteria'||id==='picnic'){
  const seat=furnitureSeat(e,id,i);scale=seat.scale;facing=seat.facing;
  const approach=.055,settle=.12;
  if(t<approach||t>1-approach){const arriving=t<approach,walkT=arriving?t/approach:(1-t)/approach;p=mix(from,seat.foot,walkT);Object.assign(p,window.GANISASU_CHARACTER_MOTION?.pathInfo(arriving?[from,seat.foot]:[seat.foot,from],arriving?walkT:1-walkT)||{});pose='walk';depth=Math.max(p.y,e.depth-2);}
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
  // Net rungs, deck and slide centreline are aligned to the painted
  // equipment. All intervals are continuous; the sit pause is deliberate.
  const u=(t-start)/(end-start),netFoot=point(e,.750,.780),netTop=point(e,.625,.530);
  const enter=point(e,.80,.90),bottomY=e.y+e.h+10;
  const slidePoints=[[.380,.485],[.345,.560],[.285,.650],[.226,.706],[.170,.744]].map(([x,y])=>point(e,x,y));
  const footAt=h=>({x:h.x-8,y:h.y+9}),slideStart=footAt(slidePoints[0]),slideEnd=footAt(slidePoints.at(-1));
  const rung=[netFoot,netTop],rungLength=Math.hypot(netTop.x-netFoot.x,netTop.y-netFoot.y);
  if(u<.25){p=walkBetween([from,{x:from.x,y:bottomY},{x:enter.x,y:bottomY},enter,netFoot],u/.25);pose='walk';stage='approach';}
  else if(u<.52){
   // A short foothold pause between each of five steps, not walking in midair.
   const raw=(u-.25)/.27*5,j=Math.floor(raw),fraction=raw-j,step=(j+fraction*fraction*(3-2*fraction))/5;
   p=mix(netFoot,netTop,step);p.visualStepDistance=step*rungLength;p.visualDirection='north';pose='climb';stage='climb';
  }
  else if(u<.65){p=walkBetween([netTop,point(e,.574,.50),slideStart],(u-.52)/.13);pose='walk';stage='deck';}
  else if(u<.71){hip=slidePoints[0];p=slideStart;pose='slide';stage='ready';}
  else if(u<.83){
   const v=(u-.71)/.12;hip=walkBetween(slidePoints,v*v*(3-2*v));p=footAt(hip);pose='slide';stage='slide';
  }
  else{p=walkBetween([slideEnd,point(e,.10,.84),{x:e.x+e.w*.07,y:bottomY},{x:from.x,y:bottomY},from],(u-.83)/.17);pose='walk';stage='exit';}
  scale=.74;labelLift=72;depth=e.depth+1;
 }else if(id==='carousel'||id==='ferris'){
  if(window.GANISASU_RIDE_MOTION)return window.GANISASU_RIDE_MOTION.project(e,r,stamp,t);
  return r;
 }else return r;
 return {...r,wx:p.x,wy:p.y,depth,visualPose:pose,visualScale:scale,visualLabelY:p.y-labelLift,visualAlpha:alpha,visualFacility:id,visualAnchor:from,visualHipX:hip?.x,visualHipY:hip?.y,visualSitProgress:sitProgress,visualFacing:facing,visualDish:dish,visualStage:stage,visualDirection:p.visualDirection,visualStepDistance:p.visualStepDistance};
}
// Clip contact shadow to the actual slat or chair seat. A silhouette on
// its own is not grounded unless the receiving surface darkens under it.
function seatContact(ctx,world,r){
 if(!['seat','picnic'].includes(r.visualPose)||!(r.visualSitProgress>.45))return;
 const e=entityFor(world,r.visualFacility);if(!e||!Number.isFinite(r.visualHipX))return;
 const i=slot(r),sx=r.visualHipX,sy=r.visualHipY,scale=r.visualScale||.84;
 let poly;
 if(r.visualFacility==='picnic'){
  const cx=picSeats[i%4],l=cx-.095,t=.49,w=.19,h=.49;
  poly=[[l+w*.10,t+h*.43],[l+w*.50,t+h*.35],[l+w*.92,t+h*.43],[l+w*.92,t+h*.61],[l+w*.45,t+h*.73],[l+w*.08,t+h*.59]];
 }else if(r.visualFacility==='wisteria')poly=[[70/218,101/143],[153/218,101/143],[157/218,118/143],[70/218,118/143]];
 else poly=[[12/120,49/85],[76/120,30/85],[100/120,32/85],[110/120,43/85],[39/120,66/85],[14/120,59/85]];
 ctx.save();ctx.beginPath();poly.forEach(([x,y],k)=>k?ctx.lineTo(e.x+x*e.w,e.y+y*e.h):ctx.moveTo(e.x+x*e.w,e.y+y*e.h));ctx.closePath();ctx.clip();
 for(const [rx,ry,a] of [[17,5,.18],[12,3,.27],[7,2,.23]]){
  ctx.fillStyle='rgba(67,43,25,'+a+')';ctx.beginPath();
  ctx.ellipse(sx+2*scale,sy+2*scale,rx*scale,ry*scale,r.visualFacility.startsWith('bench')?-.24:0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
 // Shoes cast a small contact shadow on the floor immediately beyond the
 // chair's front edge. Foreground chair legs are painted over it afterwards.
 ctx.save();ctx.fillStyle='rgba(55,45,29,.22)';ctx.beginPath();ctx.ellipse(r.wx+2*scale,r.wy+1,10*scale,2.8*scale,0,0,Math.PI*2);ctx.fill();ctx.restore();
}
// Picnic food uses the same real tabletop and stable visibility rules as
// indoor plates. One diner gets the centre; two guests get separate dishes
// on the near/far halves of the round tabletop, not over their faces.
const picnicMealCache=new Map();
function picnicMeals(world,projected,visibility=null){
 const e=entityFor(world,'picnic');if(!e)return [];
 const assess=visibility||(()=>1),groups=[[],[]],out=[];
 for(const r of projected){
  if(r.visualPose!=='picnic'||!r.visualDish||(r.visualSitProgress??0)<.8)continue;
  groups[Math.floor(slot(r)%4/2)].push(r);
 }
 for(let g=0;g<2;g++){
  const guests=groups[g].sort((a,b)=>slot(a)-slot(b));if(!guests.length)continue;
  const cx=.25+g*.5,paired=guests.length>1,scale=paired?.60:.77;
  const key=[e.x,e.y,e.w,e.h,g,...guests.map(r=>[r.name,slot(r),r.visualHipX,r.visualHipY,r.visualFacing,r.visualScale].join(':'))].join('|');
  let best=visibility?picnicMealCache.get(key):null;
  if(!best){
   const actors=guests.map(r=>({r,p:{hip:{x:r.visualHipX,y:r.visualHipY},facing:r.visualFacing,renderScale:r.visualScale,pose:'picnic'}}));
   const candidates=guests.map(r=>{
    const side=slot(r)%2===0?-1:1,spots=paired?[[side*.04,.615],[side*.03,.65],[side*.02,.59],[side*.02,.66],[side*.01,.62],[side*.01,.575],[0,.56],[0,.58],[0,.60],[0,.64],[0,.665],[side*.01,.66],[side*.005,.55],[side*.005,.65]]:[[0,.62],[0,.65],[0,.59],[side*-.025,.625]];
    return spots.map(([dx,dy],i)=>{const p=point(e,cx+dx,dy),coverage=assess(actors,p,scale);return {...p,scale,coverage,score:coverage*100-i*.32};});
   });
   best=[];let score=-Infinity;
   const choose=(i,selected,value)=>{
    if(i===candidates.length){if(value>score){score=value;best=selected.slice();}return;}
    for(const c of candidates[i])if(!selected.some(o=>Math.hypot((o.x-c.x)/(17*scale),(o.y-c.y)/(8*scale))<1))choose(i+1,[...selected,c],value+c.score);
   };choose(0,[],0);
   if(best.length!==guests.length)best=candidates.map(x=>x.slice().sort((a,b)=>b.score-a.score)[0]);
   if(visibility){picnicMealCache.set(key,best);if(picnicMealCache.size>128)picnicMealCache.delete(picnicMealCache.keys().next().value);}
  }
  best.forEach((dish,i)=>out.push({...dish,id:'picnic-meal-'+guests[i].id,depth:e.depth+.5,kind:'meal-dish',layer:'object-front'}));
 }
 return out;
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
   // Near leg and narrow outer edge of the actual chair: only these pixels
   // overlap the guest where the chair stands in front of the guest's leg.
   out.push(atlasPart('chair-front'+t+'_'+side,'picnic_table',[173,71],[54,0,38,61],[[54,32],[58,28],[63,30],[64,44],[61,51],[56,51],[54,46]],[sx-.095,.49,.19,.49],e.depth+2,side===0));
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
  {name:'roof',sourceRect:{x:0,y:0,w:1,h:split},destRect:{x:0,y:0,w:1,h:split},depth:e.depth+2,layer:'object-front'},
  {name:'near-post',sourceRect:{x:0,y:0,w:1,h:1},destRect:{x:0,y:0,w:1,h:1},sourceMask:[[.476,.312],[.516,.316],[.52,.75],[.503,.771],[.475,.762]],depth:e.depth+2,layer:'object-front'}
 ];
}
const benchNearArm=[[3,25],[9,23],[14,28],[19,38],[30,40],[38,47],[41,56],[41,82],[35,84],[29,81],[28,59],[24,51],[15,46],[8,43],[4,38]];
// The back diagonal rail is BEHIND the seated person; only the near vertical end can occlude a leg.
const benchFarArm=[[105,41],[116,38],[118,42],[118,60],[112,63],[104,60],[104,49]];
const wisteriaFlowers=[
 [[13,33],[30,34],[40,43],[36,65],[30,86],[25,94],[19,88],[17,69],[12,50]],
 [[41,33],[56,35],[64,46],[60,63],[48,83],[43,77],[39,58]],
 [[63,34],[80,34],[92,46],[87,68],[81,85],[75,88],[70,79],[64,59]],
 [[93,32],[110,32],[122,46],[117,75],[108,88],[103,92],[99,80],[93,54]],
 [[120,34],[138,33],[150,42],[146,65],[139,82],[133,85],[126,76],[122,58]],
 [[151,35],[170,34],[179,48],[175,69],[168,87],[160,91],[155,79]],
 [[178,34],[195,34],[205,47],[200,74],[195,87],[189,91],[182,75]]
];
const wisteriaPosts=[[[54,53],[68,53],[74,64],[73,126],[75,139],[64,142],[53,137],[53,128]],[[155,56],[169,53],[173,70],[171,125],[173,135],[164,140],[154,137],[154,128]]];
function furnitureParts(e){
 const full=(name,mask,depth)=>({name,sourceRect:{x:0,y:0,w:1,h:1},destRect:{x:0,y:0,w:1,h:1},sourceMask:mask,depth,layer:'object-front'});
 if(e.asset==='bench')return [
  {name:'body',sourceRect:{x:0,y:0,w:1,h:1},destRect:{x:0,y:0,w:1,h:1},depth:e.collider?.type==='rect'?e.collider.y+e.collider.h:e.y+e.h*.69,layer:'object-back'},
  full('front-arm-left',benchNearArm.map(([x,y])=>[x/120,y/85]),e.depth+2),
  full('front-arm-right',benchFarArm.map(([x,y])=>[x/120,y/85]),e.depth+2)];
 if(e.asset==='wisteria')return [
  {name:'trellis',sourceRect:{x:0,y:0,w:1,h:1},destRect:{x:0,y:0,w:1,h:1},depth:e.depth,layer:'object-back'},
  ...wisteriaPosts.map((m,i)=>full('trellis-front-post-'+i,m.map(([x,y])=>[x/218,y/143]),e.depth+2)),
  ...wisteriaFlowers.map((m,i)=>full('trellis-hanging-flower-'+i,m.map(([x,y])=>[x/218,y/143]),e.depth+2))
 ];
 return null;
}
function parts(e,stamp=Date.now()){
 const furniture=furnitureParts(e);if(furniture)return furniture;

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
window.GANISASU_OUTDOOR_ACTIVITY={projection,doorway,doorwaySlots,doorwayPath,doorTime,parts,picnicParts,playgroundParts,animateEntity,activityProgress,entityFor,furnitureSeat,seatContact,furnitureParts,picnicMeals};
})();
