/* GANISASU BOX WORLD — layered pixel renderer with per-part depth sorting */
(()=>{
'use strict';
function create(options={}){
 const images=options.images||{},drawResident=options.drawResident||null;
 const now=options.now||Date.now,activity=window.GANISASU_OUTDOOR_ACTIVITY;
 const drawResidentLabel=options.drawResidentLabel||null,drawResidentBubble=options.drawResidentBubble||null;
 const drawOverlay=options.drawOverlay||null,terrainRenderer=options.terrainRenderer||null;
 // Display-only history. Do not serialize, change residents, or mix previews.
 const annotationHistory=new WeakMap();
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const NAME_RELOCATE_DELAY=520,NAME_CLEAR_DELAY=1450,NAME_MIN_HOLD=950,NAME_SPEED=.10;
 function steadyName(world,stamp,r,w,base,occupied){
  let history=annotationHistory.get(world);
  if(!history){history=new Map();annotationHistory.set(world,history);}
  const key=String(r.id),x0=r.wx,y0=base;
  const position=(dx,dy)=>{const x=clamp(x0+dx,w/2+5,world.width-w/2-5),y=clamp(y0+dy,5,world.height-30);return {x,y,box:{l:x-w/2-2,r:x+w/2+2,t:y-2,b:y+23}};};
  const clear=(a,margin=0)=>occupied.every(b=>a.r+margin<b.l||a.l-margin>b.r||a.b+margin<b.t||a.t-margin>b.b);
  const hardOverlap=a=>occupied.some(b=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>4&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>4);
  function choose(){
   for(const dy of [0,-26,-52,-78,-104,26,52])for(const dx of [0,-22,22,-44,44,-66,66]){
    if(clear(position(dx,dy).box))return {dx,dy};
   }
   return null;
  }
  let h=history.get(key);
  const elapsed=h?stamp-h.at:Infinity,teleport=h&&Math.hypot(x0-h.x0,y0-h.y0)>145;
  if(!h||elapsed<0||elapsed>1800||teleport){
   const initial=choose()||{dx:0,dy:0};
   h={dx:initial.dx,dy:initial.dy,tx:initial.dx,ty:initial.dy,changed:stamp-NAME_MIN_HOLD,blockedAt:null,clearAt:null,leader:false,at:stamp,x0,y0};history.set(key,h);
  }
  const dt=clamp(stamp-h.at,0,80),assigned=position(h.tx,h.ty),blocked=hardOverlap(assigned.box),neutral=position(0,0),displaced=!!(h.tx||h.ty);
  // A passing or grazing overlap is deliberately tolerated. Reassign only
  // when it persists, then keep that assignment long enough to be readable.
  if(blocked){if(h.blockedAt==null)h.blockedAt=stamp;h.clearAt=null;}
  else {h.blockedAt=null;if(displaced&&clear(neutral.box,7)){if(h.clearAt==null)h.clearAt=stamp;}else h.clearAt=null;}
  if(stamp-h.changed>=NAME_MIN_HOLD){
   let next=null;
   if(h.blockedAt!=null&&stamp-h.blockedAt>=NAME_RELOCATE_DELAY)next=choose();
   else if(h.clearAt!=null&&stamp-h.clearAt>=NAME_CLEAR_DELAY)next={dx:0,dy:0};
   if(next&&(next.dx!==h.tx||next.dy!==h.ty)){Object.assign(h,{tx:next.dx,ty:next.dy,changed:stamp,blockedAt:null,clearAt:null});}
  }
  const vx=h.tx-h.dx,vy=h.ty-h.dy,dist=Math.hypot(vx,vy);
  if(dist>0&&dt>0){
   const step=Math.min(dist,NAME_SPEED*dt,dist*(1-Math.exp(-dt/190)));
   // Snap subpixel residue only; no visible jump.
   const f=dist<.25?1:step/dist;h.dx+=vx*f;h.dy+=vy*f;
  }
  const pos=position(h.dx,h.dy),reserved=position(h.tx,h.ty);
  // Hysteresis also prevents the leader itself from flashing near the cutoff.
  const shift=Math.hypot(pos.x-x0,pos.y-y0);h.leader=h.leader?shift>6:shift>12;
  Object.assign(h,{at:stamp,x0,y0});occupied.push(reserved.box);
  return {...pos,leader:h.leader};
 }
 function pruneAnnotationHistory(world,stamp){
  const history=annotationHistory.get(world);if(history)for(const [id,h] of history)if(stamp-h.at>2500)history.delete(id);
 }
 function drawTerrain(ctx,map){
  if(terrainRenderer){terrainRenderer.render(ctx,map);return;}
  if(!map)return;
  map.forEach((id,x,y)=>{const px=x*map.tileSize,py=y*map.tileSize;ctx.fillStyle=['#75b763','#a98258','#cbb995','#4d9eae','#d8c18b'][id]||'#75b763';ctx.fillRect(px,py,map.tileSize,map.tileSize);});
 }
 function flatten(world,stamp=now()){
  const items=[];
  for(const e of world.entities.values()){
   const parts=activity?.parts(e,stamp)||e.renderParts;
   if(Array.isArray(parts)&&parts.length){
    for(const part of parts){
     const src=part.sourceRect||{x:0,y:0,w:1,h:1},dst=part.destRect||src;
     items.push({...e,id:e.id+':'+part.name,asset:part.asset||e.asset,layer:part.layer||e.layer,depth:Number.isFinite(part.depth)?part.depth:e.depth,renderPart:{sourceRect:src,destRect:dst,sourceMask:part.sourceMask,flipX:part.flipX,paint:part.paint,ride:part.ride}});
    }
   }else {
    // A canopy may overhang the road, but its trunk (not the transparent
    // bottom of the sprite) decides whether the walker is in front of it.
    const depth=e.category==='plant'?window.GANISASU_BOX_DEPTH.contact(e).depth:e.depth;
    items.push(depth===e.depth?e:{...e,depth});
   }
  }
  for(const r of world.residents.values())if(!r.ai?.inside){
   const away=r.ai?.mode==='group-event',departureAge=stamp-(r.ai?.groupAwayAt??stamp),returnAge=stamp-(r.ai?.groupReturnAt??-Infinity);
   // Physical outings render their participants once, inside the venue.
   // Never leave a second copy fading at the outside approach slots.
   if(away&&world.metadata?.groupOutings?.active?.venueId)continue;

   if(away&&departureAge>=650)continue;
   const p=activity?.projection(world,r,stamp)||r;
   const alpha=away?Math.max(0,1-departureAge/650):returnAge>=0&&returnAge<650?Math.max(0,returnAge/650):null;
   items.push({...p,...(alpha!==null?{visualAlpha:alpha}:{}),visualStamp:stamp,kind:'resident',layer:'resident',depth:p.visualPose?(p.depth??p.wy):Number(p.wy)||0});
  }
  const poses=window.GANISASU_CHARACTER_POSES;if(poses&&activity?.picnicMeals)items.push(...activity.picnicMeals(world,items.filter(x=>x.kind==='resident'),poses.dishVisibility));
  return window.GANISASU_BOX_DEPTH.sort(items);
 }
 const lockedLotArts=new Map();
 function drawLot(ctx,e){
  const l=e.lot||{},r=l.rect||e,centerX=Number(l.x)||r.x+r.w/2,centerY=Number(l.y)||r.y+r.h/2;
  ctx.save();
  // A landscaped lawn with a warm stone curb, low hedges and readable marker.
  ctx.fillStyle='rgba(73,100,42,.20)';ctx.beginPath();ctx.roundRect(r.x-2,r.y+3,r.w+4,r.h+4,12);ctx.fill();
  ctx.fillStyle='#9c855b';ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,12);ctx.fill();
  ctx.fillStyle='#bba77b';ctx.beginPath();ctx.roundRect(r.x+3,r.y+3,r.w-6,r.h-6,10);ctx.fill();
  ctx.fillStyle=e.unlocked?'#8aba65':'#82a854';ctx.beginPath();ctx.roundRect(r.x+7,r.y+7,r.w-14,r.h-14,8);ctx.fill();
  // Continue the very same grass texture inside each parcel rather than
  // laying a visually flat green panel over the authored park lawn.
  const grass=images.grassTexture;
  if(grass?.complete&&grass.naturalWidth>=r.x+r.w&&grass.naturalHeight>=r.h){
   ctx.save();ctx.beginPath();ctx.roundRect(r.x+7,r.y+7,r.w-14,r.h-14,8);ctx.clip();
   ctx.imageSmoothingEnabled=false;ctx.drawImage(grass,r.x,Math.min(r.y,grass.naturalHeight-r.h),r.w,r.h,r.x,r.y,r.w,r.h);
   ctx.fillStyle='rgba(49,105,55,.06)';ctx.fillRect(r.x,r.y,r.w,r.h);ctx.restore();
  }
  for(let i=0;i<100;i++){const k=Math.sin(i*127.1+centerX)*43758.5453,j=Math.sin(i*91.7+centerY)*24132.786;ctx.fillStyle=i%2?'rgba(238,238,140,.22)':'rgba(51,90,39,.24)';ctx.fillRect(r.x+11+(k-Math.floor(k))*(r.w-22),r.y+11+(j-Math.floor(j))*(r.h-22),2,1);}
  // Occupied parcels have their own walkable front apron, connecting the
  // door and waiting places to the main promenade instead of blocking it.
  if(e.occupied){
   const y=r.y+r.h-31,x0=centerX-68,x1=centerX+68,y1=r.y+r.h;
   ctx.fillStyle='#927953';ctx.fillRect(x0-1,y-1,x1-x0+2,y1-y+1);
   ctx.save();ctx.beginPath();ctx.rect(x0+1,y+1,x1-x0-2,y1-y-1);ctx.clip();
   ctx.fillStyle='#b69a75';ctx.fillRect(x0,y,x1-x0,y1-y);
   // Match the continuous 24×12 warm paver rhythm of terrain-renderer.
   const palette=['#e7ccaa','#eed9b8','#dac19c','#e6c19d','#f0ddbe','#e4c7a4','#dbb68d','#e9d4b2'];
   for(let row=Math.floor(y/12);row<=Math.ceil(y1/12);row++){
    const yy=row*12,offset=row%2?12:0;
    for(let col=Math.floor((x0-offset)/24);col<=Math.ceil((x1-offset)/24);col++){
     const x=col*24+offset,k=Math.sin((row*117+col*53+1901)*127.1+311.7)*43758.5453;
     ctx.fillStyle=palette[Math.floor((k-Math.floor(k))*palette.length)];
     ctx.beginPath();ctx.roundRect(x+1,yy+1,22,10,1.6);ctx.fill();
     ctx.fillStyle='rgba(255,247,218,.65)';ctx.fillRect(x+3,yy+1,18,1);ctx.fillRect(x+1,yy+3,1,6);
     ctx.fillStyle='rgba(112,81,49,.27)';ctx.fillRect(x+3,yy+10,18,1);ctx.fillRect(x+22,yy+3,1,6);
    }
   }
   ctx.restore();
  }
  // Garden border is painted as the plot's own decoration, not a global scene image.
  for(let x=r.x+12;x<r.x+r.w-12;x+=13){ctx.fillStyle='#4d7438';ctx.fillRect(x,r.y+10,12,5);if(!(e.occupied||l.district)||Math.abs(x+6-centerX)>72)ctx.fillRect(x,r.y+r.h-15,12,5);ctx.fillStyle='#a2c75a';ctx.fillRect(x+1,r.y+9,10,2);if(!(e.occupied||l.district)||Math.abs(x+6-centerX)>72)ctx.fillRect(x+1,r.y+r.h-16,10,2);}
  if(!e.unlocked&&!e.occupied){
   // Temporary flower gardens make a closed parcel feel like part of the park.
   // Low groundcover beds are paint-only; they add no obstacles, paths, slots,
   // or saved objects, and vanish as soon as the normal unlock condition is met.
   const rx=Math.round(r.x),ry=Math.round(r.y),rw=Math.round(r.w),rh=Math.round(r.h);
   const cx=Math.round(centerX),cy=Math.round(centerY);
   const variant=l.id==='lotWest'?0:l.id==='lotEast'?2:1;
   const key=[variant,rw,rh,cx-rx,cy-ry].join(':');
   const cached=lockedLotArts.get(key);
   if(cached){ctx.imageSmoothingEnabled=false;ctx.drawImage(cached,rx,ry);ctx.restore();return;}
   // Cache the immutable low detail overlay at its native pixel resolution.
   // Only the three small plots allocate a surface; no per-frame garden generation.
   const art=typeof document!=='undefined'?document.createElement('canvas'):null;
   if(art){art.width=rw;art.height=rh;}
   const g=art?.getContext('2d')||ctx,ox=art?rx:0,oy=art?ry:0;
   const colors=[
    ['#e5a63a','#ffe48b','#f7cf60','#f9efe0'],
    ['#aa71af','#efb5db','#d89acf','#fff1cf'],
    ['#e27568','#ffc4a3','#f29f81','#fff0bf']
   ][variant];
   const px=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x)-ox,Math.round(y)-oy,w,h);};
   // Each garden's two long beds share warm sandstone lips and subtly stepped
   // corners, like the small freestanding flower boxes elsewhere in the plaza.
   function bed(x,y,w,h,seed){
    // A stepped rounded silhouette, with lush groundcover instead of a
    // bare rectangular soil box. Bright flowers overlap organic green clusters.
    px(x+5,y+4,w-6,h,'rgba(51,82,39,.24)');
    px(x,y+6,w,h-12,'#6e7844');px(x+3,y+3,w-6,h-6,'#6e7844');px(x+7,y,w-14,h,'#6e7844');
    px(x+2,y+6,w-4,h-12,'#c3ae76');px(x+5,y+3,w-10,h-6,'#c3ae76');
    px(x+8,y+2,w-16,h-4,'#d4c38e');px(x+3,y+7,2,h-15,'#d4c38e');
    px(x+6,y+8,w-12,h-16,'#597b3e');px(x+10,y+5,w-20,h-10,'#597b3e');
    px(x+7,y+8,w-14,2,'#739647');px(x+7,y+h-4,w-14,2,'#98865a');
    for(let i=10;i<w-7;i+=12)px(x+i,y+h-4,1,2,'#b7a376');
    for(let yy=y+11,row=0;yy<=y+h-11;yy+=10,row++){
     for(let xx=x+12+(row%2)*4,col=0;xx<=x+w-12;xx+=11,col++){
      const k=(row*7+col*11+seed)%4,dx=(k%3)-1,dy=(k%2);
      const fx=xx+dx,fy=yy+dy;
      px(fx-3,fy,7,6,'#426c3c');px(fx-5,fy+1,4,3,'#739c50');px(fx+3,fy,4,3,'#7ba34b');
      px(fx-2,fy+2,4,3,'#85a955');px(fx-1,fy-2,5,7,'#436c39');
      if((k+seed+row+col)%7===0){px(fx-2,fy-1,3,3,'#b8cf68');continue;}
      px(fx-2,fy-4,5,8,'#99723c');px(fx-4,fy-2,9,5,'#99723c');
      px(fx-2,fy-4,5,7,colors[k]);px(fx-4,fy-2,9,4,colors[k]);
      px(fx-2,fy-3,3,2,colors[(k+1)%colors.length]);px(fx,fy-1,2,2,'#fff2ab');
     }
    }
   }
   // Three color-themed gardens with slightly different bed rhythms; all
   // keep the same central grassy aisle clear of the parcel edge and sign.
   const bw=Math.min(52,Math.floor((rw-88)/2)),bh=rh-58;
   const ly=ry+28,left=rx+18,right=rx+rw-18-bw;
   function side(x,split,seed){
    if(split){bed(x,ly,bw,45,seed);bed(x,ly+53,bw,bh-53,seed+1);}
    else bed(x,ly,bw,bh,seed);
   }
   side(left,variant===0,variant);side(right,variant===2,variant+2);
   bed(cx-25,ry+24,50,29,variant+1);
   // Small meadow accents at the sign base, strictly decorative and flat.
   for(const dx of [-22,-13,12,21]){const x=cx+dx,y=cy+29+(Math.abs(dx)%3);px(x-2,y+1,5,2,'#679347');px(x,y-2,2,3,colors[(Math.abs(dx)+variant)%4]);}
   // Pixel-art lock on a little wooden park sign. Not a system emoji: visible
   // at phone-map scale on Safari and Chromium, with no font dependence.
   px(cx-4,cy+14,8,15,'#6e503c');px(cx-3,cy+16,3,11,'#9a7951');
   px(cx-21,cy-17,42,34,'#624b37');px(cx-18,cy-19,36,38,'#624b37');
   px(cx-18,cy-16,36,32,'#a57e50');px(cx-15,cy-13,30,26,'#d4b174');
   px(cx-14,cy-12,28,2,'#ecd199');px(cx-16,cy+12,32,3,'#79593e');
   px(cx-6,cy-10,12,3,'#76553f');px(cx-8,cy-7,4,10,'#76553f');px(cx+4,cy-7,4,10,'#76553f');
   px(cx-4,cy-7,8,2,'#fff0bf');px(cx-7,cy-5,2,8,'#e7d296');px(cx+5,cy-5,2,8,'#e7d296');
   px(cx-10,cy-1,20,13,'#76553f');px(cx-8,cy,16,10,'#f7d568');px(cx-6,cy+1,12,2,'#fff2a0');
   px(cx-1,cy+3,3,5,'#8c6541');px(cx-2,cy+3,5,2,'#8c6541');
   if(art){lockedLotArts.set(key,art);ctx.imageSmoothingEnabled=false;ctx.drawImage(art,rx,ry);}
   ctx.restore();return;
  }
  if(e.occupied){ctx.restore();return;}

  if(!e.occupied){
   ctx.fillStyle='rgba(255,248,228,.94)';ctx.beginPath();ctx.roundRect(centerX-19,centerY-15,38,35,9);ctx.fill();
   ctx.fillStyle='#70543b';ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.fillText('+',centerX,centerY+12);
  }
  ctx.restore();
 }
 // Pixel facades are drawn as grounded buildings, not the damaged atlas
 // crops that previously floated above their parcels. All five types share the
 // same collision-footprint and door proportions but have their own details.
 const buildingArt=new Map();
 function drawBuilt(ctx,e){
  const type=e.data?.type||e.type;
  const sprite=images['build56_'+type];
  if(sprite?.complete&&sprite.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,e.x,e.y,e.w,e.h);return;}
  // Offline/failed image fallback: preserve the building's footprint and entry.
  const palette={
   architectOffice:['#b7aaa0','#918679','#62676c','#3e454b','#e7c17e','#576b78','設計事務所'],
   sportsClub:['#d3b58e','#ac9279','#7998b5','#486b91','#f9d69a','#56768c','スポーツクラブ'],
   library:['#d9c399','#ad9873','#8a725d','#5f4e42','#f5d998','#6b755f','小さな学校'],
   flowerShop:['#eac5af','#b68d83','#a76b79','#754e62','#f7d7aa','#637e63','お洋服屋さん'],
   gameCorner:['#d6b397','#a77c65','#93614e','#6e453c','#f5d8a3','#7d5843','ピザ屋さん']
  }[type]||['#d9c399','#ad9873','#8a725d','#5f4e42','#f5d998','#6b755f',e.label||'施設'];
  let art=buildingArt.get(type);
  if(!art){
   if(typeof document==='undefined')return;
   art=document.createElement('canvas');art.width=160;art.height=135;const g=art.getContext('2d');g.imageSmoothingEnabled=false;
   const [wall,side,roof,roofDark,lit,frame,label]=palette;
   const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
   const poly=(pts,c)=>{g.fillStyle=c;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill();};
   const stroke=(pts,c,w=1)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();};
   // Foundation and side wall give the facade physical depth. The front
   // threshold y=133 is aligned with the existing building ground anchor.
   poly([[7,112],[24,126],[149,126],[158,117],[139,108],[23,105]],'#80735b');
   poly([[10,39],[31,52],[31,124],[10,110]],side);rect(31,46,119,80,wall);
   for(let y=60;y<121;y+=8){rect(32,y,117,1,'rgba(91,68,49,.14)');for(let x=33+(y%16?6:0);x<149;x+=12)rect(x,y,1,6,'rgba(91,68,49,.11)');}
   for(let y=58;y<108;y+=9)stroke([[11,y],[30,y+13]],'rgba(68,53,45,.22)');
   const window=(x,y,w,h)=>{rect(x-2,y-2,w+4,h+4,'#574a43');rect(x,y,w,h,frame);rect(x+2,y+2,w-4,h-4,lit);rect(x+3,y+3,w-7,3,'#fff0b5');rect(x+Math.floor(w/2),y,2,h,frame);rect(x,y+Math.floor(h/2),w,2,frame);rect(x-3,y+h+1,w+6,3,'#79684f');};
   // Different roof lines, doors, and distinctive details make each use legible.
   if(type==='architectOffice'){
    poly([[5,35],[27,12],[136,12],[157,34],[32,48]],roofDark);
    poly([[8,32],[29,7],[135,7],[151,29],[32,43]],roof);
    poly([[30,12],[132,12],[142,26],[34,36],[17,29]],'#9a9f9c');
    poly([[61,17],[97,17],[107,27],[69,29]],'#495865');stroke([[64,19],[95,19],[103,25]],'#d2daD7',2);
    for(let i=0;i<4;i++)stroke([[26+i*7,30-i*3],[121+i*5,30-i*3]],'rgba(57,68,71,.36)');
   }else if(type==='sportsClub'){
    poly([[5,42],[5,32],[19,18],[42,8],[82,3],[121,9],[145,21],[155,40],[155,48],[30,54]],roofDark);
    poly([[7,31],[20,18],[43,10],[82,6],[120,12],[143,24],[151,39],[30,46]],roof);
    for(let i=0;i<5;i++)stroke([[18+i*9,31-i*3],[50+i*17,13],[113+i*6,17+i*3]],'rgba(223,235,239,.64)',2);
   }else{
    poly([[4,43],[70,7],[98,7],[157,43],[31,54]],roofDark);
    poly([[6,39],[72,3],[97,3],[153,39],[31,49]],roof);
    for(let y=12;y<41;y+=6){const k=(y-3)/40;stroke([[72-62*k,y],[97+54*k,y]],'rgba(65,49,45,.3)');}
    stroke([[31,49],[72,3],[153,39]],'#bcb19b',2);
   }
   rect(31,49,119,4,roofDark);rect(34,54,112,18,'#786751');rect(36,56,108,14,'#f6e8c9');
   g.font='bold 9px sans-serif';g.textAlign='center';g.fillStyle='#51483d';g.fillText(label,90,66,104);
   window(40,80,26,29);window(115,80,27,29);
   rect(77,78,29,48,'#524a45');rect(80,81,23,41,frame);rect(82,83,19,19,lit);rect(91,83,2,19,frame);rect(98,108,2,4,'#e9c37b');
   rect(75,123,34,4,'#dccba8');rect(72,127,40,4,'#a99674');
   if(type==='library'){for(let i=0;i<4;i++){rect(42+i*5,94,3,12,['#886b4a','#9a5a52','#597b74','#975d82'][i]);rect(117+i*5,94,3,12,['#986747','#a65c52','#6c8a64','#987646'][i]);}}
   if(type==='flowerShop'){for(let i=0;i<8;i++){rect(33+i*14,73,14,8,i%2?'#f4d6bd':'#b4687f');rect(33+i*14,81,13,3,i%2?'#d7a999':'#8f5870');}for(const [x,col] of [[53,'#d8889f'],[128,'#94b2a4']]){rect(x-9,88,18,1,'#66594a');stroke([[x,88],[x,90]],'#66594a');poly([[x-4,91],[x-8,93],[x-5,97],[x-3,96],[x-4,103],[x+4,103],[x+3,96],[x+5,97],[x+8,93],[x+4,91]],col);}}
   if(type==='gameCorner'){for(let i=0;i<8;i++)rect(33+i*14,73,14,8,i%2?'#f4d6bd':'#b4684e');g.fillStyle='#995f36';g.beginPath();g.arc(53,97,10,0,Math.PI*2);g.fill();g.fillStyle='#ecc876';g.beginPath();g.arc(53,97,8,0,Math.PI*2);g.fill();for(const [x,y] of [[49,94],[56,95],[52,101]])rect(x,y,3,3,'#b65840');}
   if(type==='sportsClub'){g.fillStyle='#b76839';g.beginPath();g.arc(52,91,7,0,Math.PI*2);g.fill();stroke([[45,91],[59,91]],'#705040');stroke([[52,84],[52,98]],'#705040');rect(117,87,22,4,'#b78056');}
   if(type==='architectOffice'){rect(44,88,18,14,'#f1e6ca');stroke([[46,99],[46,91],[58,91],[58,98]],'#58768c',1);stroke([[48,95],[56,95],[56,99]],'#58768c');}
   // Planters, masonry and porch steps add detail without extra collisions.
   for(const x of [37,138]){rect(x,113,10,9,'#926849');rect(x-1,111,12,3,'#b48d61');rect(x+1,107,8,5,'#739650');rect(x+3,104,5,7,'#4d7643');rect(x+2,105,2,2,'#c7d78a');}
   rect(13,71,3,27,roofDark);poly([[14,73],[25,80],[25,105],[14,97]],frame);stroke([[16,77],[23,83],[23,101],[16,96],[16,77]],lit,2);
   buildingArt.set(type,art);
  }
  ctx.imageSmoothingEnabled=false;ctx.drawImage(art,e.x,e.y,e.w,e.h);
 }
 function drawBoundary(ctx,e){
  ctx.save();ctx.strokeStyle='#79583c';ctx.lineWidth=4;ctx.lineCap='round';
  if(e.side==='vertical'){
   const x1=e.x+4,x2=e.x+13,y0=e.y,y1=e.y+e.h;
   ctx.beginPath();ctx.moveTo(x1,y0);ctx.lineTo(x1,y1);ctx.moveTo(x2,y0);ctx.lineTo(x2,y1);ctx.stroke();
   for(let y=y0+2;y<y1;y+=28){ctx.fillStyle='#b88754';ctx.fillRect(e.x+1,y-3,e.w-2,7);ctx.fillStyle='#e8d2a7';ctx.fillRect(e.x+4,y-2,3,3);}
  }else{
   const y1=e.y+4,y2=e.y+13,x0=e.x,x1=e.x+e.w;
   ctx.beginPath();ctx.moveTo(x0,y1);ctx.lineTo(x1,y1);ctx.moveTo(x0,y2);ctx.lineTo(x1,y2);ctx.stroke();
   for(let x=x0+2;x<x1;x+=28){ctx.fillStyle='#b88754';ctx.fillRect(x-3,e.y+1,7,e.h-2);ctx.fillStyle='#e8d2a7';ctx.fillRect(x-2,e.y+2,4,3);}
  }
  ctx.restore();
 }
 function drawEntity(ctx,e){
  if(e.kind==='boundary'){drawBoundary(ctx,e);return;}
  if(e.kind==='lot'){drawLot(ctx,e);return;}
  if(e.kind==='building'){drawBuilt(ctx,e);return;}
  if(e.renderPart?.ride&&window.GANISASU_RIDE_MOTION?.draw(ctx,e,e.renderPart.ride,images))return;
  if(e.renderPart?.paint){
   const d=e.renderPart.destRect;ctx.fillStyle=e.renderPart.paint;
   ctx.fillRect(e.x+d.x*e.w,e.y+d.y*e.h,d.w*e.w,d.h*e.h);return;
  }
  const img=images[e.asset||e.sprite];
  if(img?.complete&&img.naturalWidth){
   ctx.imageSmoothingEnabled=false;const p=e.renderPart;
   if(p){const s=p.sourceRect,d=p.destRect,sx=s.x*img.naturalWidth,sy=s.y*img.naturalHeight,sw=s.w*img.naturalWidth,sh=s.h*img.naturalHeight;
    const dx=e.x+d.x*e.w,dy=e.y+d.y*e.h,dw=d.w*e.w,dh=d.h*e.h;
    if(p.sourceMask||p.flipX){ctx.save();ctx.translate(dx+(p.flipX?dw:0),dy);ctx.scale(p.flipX?-1:1,1);
     if(p.sourceMask){ctx.beginPath();p.sourceMask.forEach(([x,y],i)=>i?ctx.lineTo(x*dw,y*dh):ctx.moveTo(x*dw,y*dh));ctx.closePath();ctx.clip();}
     ctx.drawImage(img,sx,sy,sw,sh,0,0,dw,dh);ctx.restore();
    }else ctx.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);
   }
   else if(e.sourceRect){const r=e.sourceRect,d=e.preserveSpriteBounds?r:{x:0,y:0,w:1,h:1};ctx.drawImage(img,r.x*img.naturalWidth,r.y*img.naturalHeight,r.w*img.naturalWidth,r.h*img.naturalHeight,e.x+d.x*e.w,e.y+d.y*e.h,e.w*d.w,e.h*d.h);}
   else ctx.drawImage(img,e.x,e.y,e.w,e.h);
  }else if(e.kind==='building')drawBuilt(ctx,e);
  else if(e.fallback){ctx.fillStyle=e.fallback;ctx.fillRect(e.x,e.y,e.w,e.h);}
 }
 function render(ctx,world,options2={}){
  const camera=options2.camera||{x:0,y:0,scale:1};
  ctx.save();ctx.setTransform(camera.scale,0,0,camera.scale,-camera.x*camera.scale,-camera.y*camera.scale);
  ctx.imageSmoothingEnabled=false;ctx.clearRect(camera.x,camera.y,ctx.canvas.width/camera.scale,ctx.canvas.height/camera.scale);
  drawTerrain(ctx,world.terrain);
  const stamp=Number.isFinite(options2.stamp)?options2.stamp:now(),items=flatten(world,stamp);for(const entity of items)if(entity.kind==='lot')drawEntity(ctx,entity);
  // World animation time and the saved, accelerated activity clock do not
  // determine sunlight. Read the device's current local time on every draw;
  // wallStamp exists only for reproducible render/test fixtures.
  const ambience=window.GANISASU_AMBIENT_SCENE,wallStamp=Number.isFinite(options2.wallStamp)?options2.wallStamp:Date.now();
  // Compatibility during a cache transition if an older atmosphere module
  // is still loaded, without falling back to the accelerated game clock.
  const date=new Date(wallStamp),light=ambience?.lightingAt?.(wallStamp)??ambience?.lighting?.(date.getHours()*60+date.getMinutes());
  ambience?.drawGroundLights(ctx,world,light);
  // Stable ground-contact shadows integrate separated sprite art into the lawn without
  // painting scenery into the terrain. Only the base entity participates, not each sprite part.
  for(const e of world.entities.values()){if(!['facility','plant','furniture','nature','building'].includes(e.category)||!e.w||!e.h)continue;
   const x=e.x+e.w/2,y=Number.isFinite(e.depth)?e.depth:e.y+e.h;ctx.save();ctx.fillStyle=e.category==='facility'||e.category==='building'?'rgba(49,53,27,.15)':'rgba(43,67,30,.10)';ctx.beginPath();ctx.ellipse(x,y-2,Math.max(4,e.w*.37),Math.max(3,e.h*.06),0,0,Math.PI*2);ctx.fill();ctx.restore();}
  for(const entity of items){if(entity.kind==='lot')continue;
   if(entity.kind==='group-venue'){const right=camera.x+ctx.canvas.width/camera.scale,bottom=camera.y+ctx.canvas.height/camera.scale;if(entity.x<right&&entity.x+entity.w>camera.x&&entity.y<bottom&&entity.y+entity.h>camera.y)window.GANISASU_GROUP_DISTRICT?.renderVenue(ctx,entity,world,stamp);continue;}

   if(entity.kind==='meal-dish'){window.GANISASU_CHARACTER_POSES?.dish(ctx,entity.x,entity.y,entity.scale,stamp);continue;}
   if(entity.kind==='resident'){
    activity?.seatContact?.(ctx,world,entity);
    if(drawResident)drawResident(ctx,entity);
   }else if(ambience){ambience.drawEntity(ctx,entity,stamp,light,drawEntity,activity?.animateEntity);}
   else {drawEntity(ctx,entity);activity?.animateEntity(ctx,entity,stamp);}
  }
  ambience?.drawTint(ctx,world,light);
  // Resolve crowded nameplates and speech/action bubbles together. Keep
  // the sprite/touch coordinate intact; only the annotation moves.
  const badgeAPI=window.GANISASU_INDOOR_OCCUPANCY,badges=badgeAPI?.layout(world)||[];
  const labels=badges.map(b=>b.box),reservedLabels=badges.map(b=>b.box),annotated=[],leaders=[],bubbleActors=[];
  // Deliberate UI connectors: a cream keyline separates the warm brown
  // stroke from busy pixel art. Paint behind every annotation, never over text.
  const addLeader=(x,y,w,h,tx,ty,dot=false)=>{
   const cx=x,cy=y+h/2,dx=tx-cx,dy=ty-cy;
   const t=Math.min(w/2/Math.max(Math.abs(dx),.001),h/2/Math.max(Math.abs(dy),.001));
   if(t>=1)return;
   const sx=cx+dx*t,sy=cy+dy*t;
   if(Math.hypot(tx-sx,ty-sy)<5)return;
   leaders.push({sx,sy,tx,ty,dot});
  };
  const paintLeader=(line)=>{
   const {sx,sy,tx,ty,dot}=line;
   ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
   ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tx,ty);
   ctx.strokeStyle='#fff9ea';ctx.lineWidth=3.8;ctx.stroke();
   ctx.strokeStyle='#795d40';ctx.lineWidth=2.1;ctx.stroke();
   if(dot){ctx.beginPath();ctx.arc(tx,ty,2.4,0,Math.PI*2);ctx.fillStyle='#795d40';ctx.fill();ctx.strokeStyle='#fff9ea';ctx.lineWidth=1;ctx.stroke();}
   ctx.restore();
  };
  ctx.save();ctx.font='bold 14px sans-serif';
  const dialogue=window.GANISASU_DIALOGUE;
  const actors=items.filter(e=>e.kind==='resident'&&(e.visualAlpha??1)>.2).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  const apart=(a,b)=>a.l>b.r||a.r<b.l||a.t>b.b||a.b<b.t;
  // Keep names stable between alternating speech turns; reserve speech areas
  // in a second pass so a wide reply never sends the listener's name flying away.
  for(const r of actors){
   const w=Math.max(42,ctx.measureText(r.name).width+12),base=(r.visualLabelY??r.wy-72)+(r.visualPose==='cabin'?0:r.name==='ういっち'?23:(r.name==='つむごん'||r.name==='いおっち')?17:0);
   const pos=steadyName(world,stamp,r,w,base,reservedLabels);
   labels.push(pos.box);
   if(drawResidentLabel&&pos.leader)addLeader(pos.x,pos.y,w,21,r.wx,base+23,true);
   const actor={...r,visualLabelX:pos.x,visualLabelY:pos.y,visualBubbleY:pos.y-33};annotated.push(actor);

  }
  pruneAnnotationHistory(world,stamp);
  const speechBoxes=[];
  const order=annotated.slice().sort((a,b)=>Number(!!dialogue?.activeLine(b,stamp))-Number(!!dialogue?.activeLine(a,stamp)));
  for(const r of order){
   if(!drawResidentBubble)continue;
   if(!dialogue){bubbleActors.push(r);continue;}
   const speech=dialogue.bubbleLayout(ctx,r,stamp);if(!speech)continue;
   let pos=null;
   for(const dy of [0,-26,-52,-78,-104,26,52]){
    for(const dx of [0,-18,18,-36,36,-54,54,-72,72,-108,108]){
     const x=Math.max(speech.w/2+5,Math.min(world.width-speech.w/2-5,r.visualLabelX+dx)),y=Math.max(4,Math.min(world.height-speech.h-6,r.visualLabelY-speech.h-8+dy));
     const box={l:x-speech.w/2-2,r:x+speech.w/2+2,t:y-2,b:y+speech.h+5};
     if([...labels,...speechBoxes].every(b=>apart(box,b))){pos={x,y,box};break;}
    }
    if(pos)break;
   }
   if(!pos)continue;
   speechBoxes.push(pos.box);
   if(Math.abs(pos.x-r.visualLabelX)>8||Math.abs(pos.y+speech.h+8-r.visualLabelY)>10){
    // End at the nearest edge of the nameplate; the nameplate masks the line.
    addLeader(r.visualLabelX,r.visualLabelY,Math.max(42,ctx.measureText(r.name).width+12),21,pos.x,pos.y+speech.h+(speech.icon?0:3));
   }
   bubbleActors.push({...r,visualSpeech:speech,visualBubbleX:pos.x,visualBubbleY:pos.y});
  }
  leaders.forEach(paintLeader);
  if(drawResidentLabel)annotated.forEach(r=>drawResidentLabel(ctx,r));
  if(drawResidentBubble)bubbleActors.forEach(r=>drawResidentBubble(ctx,r));
  ctx.restore();
  if(drawOverlay)drawOverlay(ctx,world);
  badgeAPI?.paint(ctx,badges);
  ctx.restore();
 }
 return {render,drawTerrain,drawEntity,flatten,drawLot,drawBuilt};
}
window.GANISASU_BOX_RENDERER={create};
})();