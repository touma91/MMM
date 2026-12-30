/* Independent moving ride parts, projected from one clock. World reservations
   remain at legal ground points; a passing boarding vehicle is selected from
   disjoint slot groups so two residents never occupy the same vehicle. */
(()=>{
'use strict';
const TAU=Math.PI*2,CLAMP=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const F={w:505,h:489,cx:273,cy:176,rx:147,ry:151,n:10,period:15000};
const C={w:499,h:468,cx:237,cy:311,rx:114,ry:28,n:6,period:13200};
const settings=id=>id==='ferris'?F:C;
const angle=(r,i,stamp)=>((stamp%r.period)/r.period)*TAU+i*TAU/r.n-Math.PI/2;
const worldPoint=(e,s,x,y)=>({x:e.x+x/s.w*e.w,y:e.y+y/s.h*e.h});
const ferrisCabin=(i,stamp)=>{
 const a=angle(F,i,stamp);
 return {x:F.cx+Math.cos(a)*F.rx,y:F.cy+Math.sin(a)*F.ry,angle:a,colour:i%3};
};
function horse(i,stamp){
 const a=angle(C,i,stamp),front=(Math.sin(a)+1)/2,scale=.70+front*.30;
 return {x:C.cx+Math.cos(a)*C.rx,y:C.cy+Math.sin(a)*C.ry+Math.sin(a*2+i)*4,
  angle:a,scale,front,colour:i%2,flip:Math.sin(a)<0,depthOffset:front*1.2};
}
// Red and blue horses have different offsets in their native atlas crops.
// Anchor to the actual top of each saddle and the real pole, not crop center.
function horseContact(p){
 const artOffset=p.colour?17*(p.flip?-1:1)*p.scale:0;
 // The saddle is the pivot even when the horse mirrors at the turn.
 return {x:p.x,y:p.y-(p.colour?72:71)*p.scale,artX:p.x-artOffset,poleX:p.x-24*p.scale*Math.tanh(Math.sin(p.angle)*5)};
}
function vehicleFor(id,slot,startedAt,duration){
 const r=settings(id),count=id==='ferris'?2:3,group=Math.max(0,slot)%count;
 const boarding=startedAt+duration*.09;
 let best=-1,value=-Infinity;
 for(let i=group;i<r.n;i+=count){
  const score=Math.sin(angle(r,i,boarding));if(score>value){value=score;best=i;}
 }
 return best;
}
function seat(e,id,i,stamp){
 if(id==='ferris'){
  const p=ferrisCabin(i,stamp),q=worldPoint(e,F,p.x,p.y+2);
  const w=e.w/F.w*35,h=e.h/F.h*21;
  return {...q,depth:e.depth-.72,scale:.40,labelLift:34,clip:{x:q.x-w/2,y:q.y-8,w,h},vehicle:i};
 }
 const p=horse(i,stamp),c=horseContact(p),q=worldPoint(e,C,c.x,p.y-31*p.scale),hip=worldPoint(e,C,c.x,c.y);
 return {...q,hip,facing:p.flip?1:-1,depth:e.depth-1.20+p.depthOffset,scale:.64*p.scale,labelLift:70,vehicle:i};
}
function project(e,r,stamp,t){
 const id=r.ai.facilityId,started=Number(r.ai.startedAt)||stamp,end=Number(r.ai.activityUntil)||started+settings(id).period;
 const duration=Math.max(1,end-started),i=vehicleFor(id,Number(r.ai.slotIndex)||0,started,duration);
 const from={x:r.wx,y:r.wy},q=seat(e,id,i,stamp);
 if(t<.06||t>.94)return {...r,wx:from.x,wy:from.y,depth:from.y,visualPose:'walk',visualScale:.70,visualAlpha:CLAMP(t<.06?1-t/.06:(t-.94)/.06),visualLabelY:from.y-64,visualFacility:id,visualAnchor:from};
 return {...r,wx:q.x,wy:q.y,depth:q.depth,visualPose:id==='ferris'?'cabin':'mount',visualScale:q.scale,
  visualAlpha:CLAMP(Math.min((t-.06)/.05,(.94-t)/.05)),visualLabelY:q.y-q.labelLift,visualFacility:id,visualAnchor:from,
  visualVehicle:q.vehicle,visualClip:q.clip,visualHipX:q.hip?.x,visualHipY:q.hip?.y,visualFacing:q.facing};
}
// Masks expose only the authored equipment silhouettes; adjacent atlas art,
// the old stationary wheel/cabins, and the stationary horses are not drawn.
const ferrisBase=[[46,374],[57,352],[93,345],[102,318],[120,306],[133,317],[139,349],[151,355],[164,366],[213,364],[324,364],[383,360],[404,351],[414,348],[418,319],[432,305],[444,319],[450,349],[468,350],[495,373],[500,429],[487,451],[459,466],[383,484],[62,481],[47,437]];
const ferrisStand=[[239,152],[253,143],[289,143],[304,157],[311,180],[305,199],[325,236],[351,297],[380,365],[366,378],[327,378],[307,329],[273,243],[236,332],[221,377],[175,377],[159,367],[190,300],[218,236],[244,199],[237,183]];
const cabinRects=[[237,13,73,66],[337,49,76,68],[139,49,75,68]];
const cabinMask=[[.35,.01],[.65,.01],[.74,.09],[.90,.15],[.99,.30],[.99,.76],[.90,.89],[.73,.98],[.27,.98],[.11,.89],[.01,.76],[.01,.30],[.12,.15],[.31,.09]];
const carouselBase=[[8,349],[23,318],[45,309],[66,320],[69,345],[103,352],[159,361],[237,370],[315,361],[388,349],[402,320],[423,304],[444,313],[460,335],[466,375],[461,405],[435,427],[366,449],[278,467],[137,467],[58,451],[20,424],[5,393]];
const carouselRoof=[[68,126],[77,112],[102,104],[130,99],[175,84],[211,59],[216,45],[216,18],[224,7],[247,7],[257,19],[259,41],[254,55],[269,65],[309,84],[352,99],[373,98],[394,112],[405,133],[404,168],[392,204],[368,224],[336,230],[308,223],[278,230],[236,236],[193,230],[160,223],[132,229],[109,219],[84,207],[72,185],[66,154]];
const horseMasks=[
 [[116,239],[132,237],[146,245],[155,257],[158,271],[174,275],[183,278],[193,277],[208,280],[218,290],[223,307],[218,325],[211,326],[207,311],[198,309],[196,333],[188,341],[181,338],[177,323],[175,311],[165,306],[153,306],[148,301],[132,301],[128,317],[117,320],[113,316],[114,293],[122,285],[126,269],[115,269],[109,264],[109,255],[115,249]],
 [[288,244],[299,242],[308,251],[316,264],[317,269],[337,270],[347,269],[361,261],[367,265],[369,281],[364,298],[360,309],[356,321],[346,319],[344,307],[334,301],[329,307],[321,306],[312,311],[307,328],[302,336],[290,336],[286,329],[289,307],[298,294],[284,293],[273,286],[263,291],[257,307],[251,314],[246,311],[247,297],[255,284],[265,276],[277,271],[272,266],[272,258],[279,250]]
];
const horseRects=[[108,236,116,107],[245,241,125,98]];
const neckMasks=[
 [[116,239],[132,237],[146,245],[155,257],[158,271],[165,278],[160,288],[153,294],[146,290],[132,283],[126,269],[115,269],[109,264],[109,255],[115,249]],
 [[288,244],[299,242],[308,251],[316,264],[317,269],[325,275],[317,289],[307,296],[298,294],[284,293],[277,285],[273,266],[272,258],[279,250]]
];
const part=(name,depth,ride)=>({name,layer:'object-back',depth,ride});
function parts(e,stamp){
 if(e.asset==='ferris'){
  const b=e.depth;
  return [part('base-behind',b-2.8,{type:'ferrisFloor'}),
   part('rotating-rim-spokes',b-2.5,{type:'wheel',stamp}),
   ...Array.from({length:F.n},(_,i)=>part('cabin-'+i,b-1.15,{type:'cabin',i,stamp})),
   ...Array.from({length:F.n},(_,i)=>part('cabin-window-'+i,b-.50,{type:'window',i,stamp})),
   part('support-frame',b-.30,{type:'ferrisStand'}),part('front-rail-and-flowers',b+.1,{type:'ferrisBase'})];
 }
 if(e.asset==='carousel'){
  const b=e.depth;
  return [part('platform',b-3.0,{type:'carouselFloor',stamp}),part('rear-posts',b-2.7,{type:'rearPosts'}),
   ...Array.from({length:C.n},(_,i)=>{const p=horse(i,stamp);return part('pole-'+i,b-1.36+p.depthOffset,{type:'horsePole',i,stamp});}),
   ...Array.from({length:C.n},(_,i)=>{const p=horse(i,stamp);return part('horse-'+i,b-1.28+p.depthOffset,{type:'horse',i,stamp});}),
   ...Array.from({length:C.n},(_,i)=>{const p=horse(i,stamp);return part('neck-'+i,b-1.12+p.depthOffset,{type:'horseNeck',i,stamp});}),
   // Center post lies between the back and front arcs, not in front of every mount.
   part('center-column',b-0.72,{type:'centerColumn'}),
   part('rail-and-flowers',b+.15,{type:'carouselBase'}),part('roof',b+.3,{type:'roof'})];
 }
 return null;
}
function polygon(ctx,points){ctx.beginPath();for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);ctx.closePath();}
const masks=new WeakMap();
function masked(ctx,img,rect,pts,dest,flip=false,normal=false){
 const [sx,sy,sw,sh]=rect,[x,y,w,h]=dest;
 let cached=null;
 if(typeof document!=='undefined'){
  let atlas=masks.get(img);if(!atlas){atlas=new Map();masks.set(img,atlas);}
  const key=rect.join(',')+':'+normal+':'+pts;
  cached=atlas.get(key);
  if(!cached){cached=document.createElement('canvas');cached.width=sw;cached.height=sh;const g=cached.getContext('2d');g.imageSmoothingEnabled=false;
   polygon(g,pts.map(([px,py])=>normal?[px*sw,py*sh]:[px-sx,py-sy]));g.clip();g.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);atlas.set(key,cached);}
 }
 ctx.save();ctx.translate(x+(flip?w:0),y);ctx.scale((flip?-1:1)*w/sw,h/sh);
 if(cached)ctx.drawImage(cached,0,0);else{polygon(ctx,pts.map(([px,py])=>normal?[px*sw,py*sh]:[px-sx,py-sy]));ctx.clip();ctx.drawImage(img,sx,sy,sw,sh,0,0,sw,sh);}
 ctx.restore();
}
function ellipse(ctx,x,y,rx,ry,fill,stroke,width=1){
 ctx.beginPath();ctx.ellipse(Math.round(x),Math.round(y),Math.round(rx),Math.round(ry),0,0,TAU);
 if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function line(ctx,ax,ay,bx,by,c,w=1){
 ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(Math.round(ax),Math.round(ay));ctx.lineTo(Math.round(bx),Math.round(by));ctx.stroke();
}
function rect(ctx,x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function column(ctx,x,y0,y1,w){rect(ctx,x-w/2,y0,w,y1-y0,'#71401d');rect(ctx,x-w/2+2,y0,w-4,y1-y0,'#bd751f');rect(ctx,x-w/2+4,y0,w*.23,y1-y0,'#fff1a0');rect(ctx,x+w/2-4,y0,2,y1-y0,'#99501c');}
function draw(ctx,e,ride,images){
 const img=images[e.asset];if(!img?.complete||!img.naturalWidth)return false;
 const s=settings(e.asset);ctx.save();ctx.translate(e.x,e.y);ctx.scale(e.w/s.w,e.h/s.h);ctx.imageSmoothingEnabled=false;
 const type=ride.type;
 if(type==='ferrisFloor'){
  ellipse(ctx,273,367,145,38,'#7c6970','#65493c',5);
  ellipse(ctx,273,361,136,31,'#a49491','#e1cdb5',4);
  for(let i=0;i<8;i++)line(ctx,154+i*30,359,171+i*25,380,'#8a7774',2);
 }else if(type==='wheel'){
  // Outer rim, inner bracing, and highlighted moving spokes.
  ellipse(ctx,F.cx-5,F.cy-3,F.rx,F.ry,null,'#65424b',12);
  ellipse(ctx,F.cx,F.cy,F.rx,F.ry,null,'#a46f64',11);
  ellipse(ctx,F.cx,F.cy,F.rx-2,F.ry-2,null,'#f0d5b9',5);
  ellipse(ctx,F.cx,F.cy,91,103,null,'#604346',9);
  ellipse(ctx,F.cx,F.cy,90,103,null,'#b28e82',5);
  for(let i=0;i<F.n;i++){
   const p=ferrisCabin(i,ride.stamp),a=p.angle,ax=F.cx+Math.cos(a)*23,ay=F.cy+Math.sin(a)*24,bx=F.cx+Math.cos(a)*(F.rx-4),by=F.cy+Math.sin(a)*(F.ry-4);
   line(ctx,ax,ay,bx,by,'#633942',13);line(ctx,ax,ay,bx,by,'#ba6557',10);line(ctx,ax-1,ay-2,bx-1,by-2,'#f7bb94',4);
   rect(ctx,bx-3,by-3,7,7,'#71505b');rect(ctx,bx-2,by-2,5,5,'#ffeac0');
  }
 }else if(type==='cabin'){
  const p=ferrisCabin(ride.i,ride.stamp),source=cabinRects[p.colour];
  masked(ctx,img,source,cabinMask,[p.x-35,p.y-27,70,59],false,true);
 }else if(type==='window'){
  const p=ferrisCabin(ride.i,ride.stamp);
  // Thin glazing rails over the passenger face; the gondola itself stays level.
  rect(ctx,p.x-24,p.y+7,48,2,'#7d503b');rect(ctx,p.x-1,p.y-11,2,19,'rgba(239,216,176,.83)');
 }else if(type==='ferrisStand'){
  masked(ctx,img,[0,0,F.w,F.h],ferrisStand,[0,0,F.w,F.h]);
 }else if(type==='ferrisBase'){
  masked(ctx,img,[0,0,F.w,F.h],ferrisBase,[0,0,F.w,F.h]);
 }else if(type==='carouselFloor'){
  ellipse(ctx,238,305,183,55,'#674021','#7c4226',10);
  ellipse(ctx,238,297,173,47,'#c18345','#ffcf71',8);
  ellipse(ctx,238,294,163,42,'#b97a3f','#a46735',3);
  for(let i=0;i<12;i++){const a=angle(C,i*0.5,ride.stamp);line(ctx,238,294,238+162*Math.cos(a),294+41*Math.sin(a),'#8b552c',2);}
  ellipse(ctx,238,294,36,13,'#e0a656','#8f582a',3);
 }else if(type==='rearPosts'){
  column(ctx,103,184,302,15);column(ctx,371,184,302,15);
 }else if(type==='horsePole'){
  const p=horse(ride.i,ride.stamp),c=horseContact(p);column(ctx,c.poleX,193,p.y+3,9*p.scale);
 }else if(type==='horse'||type==='horseNeck'){
  const p=horse(ride.i,ride.stamp),c=horseContact(p),source=horseRects[p.colour],w=source[2]*p.scale,h=source[3]*p.scale;
  masked(ctx,img,source,type==='horseNeck'?neckMasks[p.colour]:horseMasks[p.colour],[c.artX-w/2,p.y-h,w,h],p.flip);
 }else if(type==='centerColumn'){
  column(ctx,237,184,339,27);ellipse(ctx,237,338,18,6,'#cd842e','#774a22',4);
 }else if(type==='carouselBase'){
  masked(ctx,img,[0,0,C.w,C.h],carouselBase,[0,0,C.w,C.h]);
 }else if(type==='roof'){
  // Raise the valance while keeping the finial in place: the rider has real headroom.
  masked(ctx,img,[0,0,C.w,C.h],carouselRoof,[0,0,C.w,C.h*.88]);
 }
 ctx.restore();return true;
}
window.GANISASU_RIDE_MOTION={parts,project,seat,vehicleFor,ferrisCabin,horse,horseContact,settings,draw};
})();
