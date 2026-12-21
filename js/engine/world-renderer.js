/* GANISASU BOX WORLD — layered pixel renderer with per-part depth sorting */
(()=>{
'use strict';
function create(options={}){
 const images=options.images||{},drawResident=options.drawResident||null;
 const now=options.now||Date.now,activity=window.GANISASU_OUTDOOR_ACTIVITY;
 const drawResidentLabel=options.drawResidentLabel||null,drawResidentBubble=options.drawResidentBubble||null;
 const drawOverlay=options.drawOverlay||null,terrainRenderer=options.terrainRenderer||null;
 function drawTerrain(ctx,map){
  if(terrainRenderer){terrainRenderer.render(ctx,map);return;}
  if(!map)return;
  map.forEach((id,x,y)=>{const px=x*map.tileSize,py=y*map.tileSize;ctx.fillStyle=['#75b763','#a98258','#cbb995','#4d9eae','#d8c18b'][id]||'#75b763';ctx.fillRect(px,py,map.tileSize,map.tileSize);});
 }
 function flatten(world,stamp=now()){
  const items=[];
  for(const e of world.entities.values()){
   const parts=activity?.parts(e)||e.renderParts;
   if(Array.isArray(parts)&&parts.length){
    for(const part of parts){
     const src=part.sourceRect||{x:0,y:0,w:1,h:1},dst=part.destRect||src;
     items.push({...e,id:e.id+':'+part.name,layer:part.layer||e.layer,depth:Number.isFinite(part.depth)?part.depth:e.depth,renderPart:{sourceRect:src,destRect:dst}});
    }
   }else items.push(e);
  }
  for(const r of world.residents.values())if(!r.ai?.inside){const p=activity?.projection(world,r,stamp)||r;items.push({...p,kind:'resident',layer:'resident',depth:p.visualPose?(p.depth??p.wy):Number(p.wy)||0});}
  return window.GANISASU_BOX_DEPTH.sort(items);
 }
 function drawLot(ctx,e){
  const l=e.lot||{},r=l.rect||e,centerX=Number(l.x)||r.x+r.w/2,centerY=Number(l.y)||r.y+r.h/2;
  ctx.save();
  // A landscaped lawn with a warm stone curb, low hedges and readable marker.
  ctx.fillStyle='rgba(73,100,42,.20)';ctx.beginPath();ctx.roundRect(r.x-2,r.y+3,r.w+4,r.h+4,12);ctx.fill();
  ctx.fillStyle='#9c855b';ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,12);ctx.fill();
  ctx.fillStyle='#bba77b';ctx.beginPath();ctx.roundRect(r.x+3,r.y+3,r.w-6,r.h-6,10);ctx.fill();
  ctx.fillStyle=e.unlocked?'#8aba65':'#82a854';ctx.beginPath();ctx.roundRect(r.x+7,r.y+7,r.w-14,r.h-14,8);ctx.fill();
  for(let i=0;i<100;i++){const k=Math.sin(i*127.1+centerX)*43758.5453,j=Math.sin(i*91.7+centerY)*24132.786;ctx.fillStyle=i%2?'rgba(238,238,140,.22)':'rgba(51,90,39,.24)';ctx.fillRect(r.x+11+(k-Math.floor(k))*(r.w-22),r.y+11+(j-Math.floor(j))*(r.h-22),2,1);}
  // Garden border is painted as the plot's own decoration, not a global scene image.
  for(let x=r.x+12;x<r.x+r.w-12;x+=13){ctx.fillStyle='#4d7438';ctx.fillRect(x,r.y+10,12,5);ctx.fillRect(x,r.y+r.h-15,12,5);ctx.fillStyle='#a2c75a';ctx.fillRect(x+1,r.y+9,10,2);ctx.fillRect(x+1,r.y+r.h-16,10,2);}
  if(!e.unlocked){ctx.fillStyle='#755940';ctx.fillRect(centerX-15,centerY-14,30,32);ctx.fillStyle='#a27f4c';ctx.fillRect(centerX-12,centerY-11,24,25);ctx.fillStyle='#fff3d7';ctx.textAlign='center';ctx.font='bold 17px sans-serif';ctx.fillText('🔒',centerX,centerY+6);ctx.restore();return;}
  if(e.occupied){ctx.restore();return;}

  if(!e.occupied){
   ctx.fillStyle='rgba(255,248,228,.94)';ctx.beginPath();ctx.roundRect(centerX-19,centerY-15,38,35,9);ctx.fill();
   ctx.fillStyle='#70543b';ctx.font='bold 25px sans-serif';ctx.textAlign='center';ctx.fillText('+',centerX,centerY+12);
  }
  ctx.restore();
 }
 function drawBuilt(ctx,e){
  const b=e.data||{},type=b.type||e.type;
  const x=e.x+e.w/2,y=e.y+e.h-8;
  ctx.save();ctx.fillStyle='rgba(50,42,27,.18)';ctx.beginPath();ctx.ellipse(x,y+20,e.w*.48,19,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=type==='flowerShop'?'#efc5be':type==='library'?'#d5c59e':'#c7d2e6';ctx.fillRect(x-58,y-84,116,84);
  ctx.fillStyle='#5c4d42';ctx.fillRect(x-62,y-91,124,9);ctx.fillRect(x-62,y,124,8);
  ctx.fillStyle=type==='flowerShop'?'#a75c69':'#596f8a';ctx.beginPath();ctx.moveTo(x-70,y-86);ctx.lineTo(x,y-131);ctx.lineTo(x+70,y-86);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f4dfad';ctx.fillRect(x-43,y-69,28,29);ctx.fillRect(x+15,y-69,28,29);
  ctx.fillStyle='#714d38';ctx.fillRect(x-9,y-58,20,66);
  if(e.label){ctx.fillStyle='#fff2d4';ctx.fillRect(x-48,y-113,96,18);ctx.fillStyle='#614b38';ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillText(e.label,x,y-100,90);}
  ctx.restore();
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
  const img=images[e.asset||e.sprite];
  if(img?.complete&&img.naturalWidth){
   ctx.imageSmoothingEnabled=false;const p=e.renderPart;
   if(p){const s=p.sourceRect,d=p.destRect,sx=s.x*img.naturalWidth,sy=s.y*img.naturalHeight,sw=s.w*img.naturalWidth,sh=s.h*img.naturalHeight;ctx.drawImage(img,sx,sy,sw,sh,e.x+d.x*e.w,e.y+d.y*e.h,d.w*e.w,d.h*e.h);}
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
  const stamp=now(),items=flatten(world,stamp);for(const entity of items)if(entity.kind==='lot')drawEntity(ctx,entity);
  // Stable ground-contact shadows integrate separated sprite art into the lawn without
  // painting scenery into the terrain. Only the base entity participates, not each sprite part.
  for(const e of world.entities.values()){if(!['facility','plant','furniture','nature','building'].includes(e.category)||!e.w||!e.h)continue;
   const x=e.x+e.w/2,y=Number.isFinite(e.depth)?e.depth:e.y+e.h;ctx.save();ctx.fillStyle=e.category==='facility'||e.category==='building'?'rgba(49,53,27,.15)':'rgba(43,67,30,.10)';ctx.beginPath();ctx.ellipse(x,y-2,Math.max(4,e.w*.37),Math.max(3,e.h*.06),0,0,Math.PI*2);ctx.fill();ctx.restore();}
  for(const entity of items){if(entity.kind==='lot')continue;
   if(entity.kind==='resident'){
    if(drawResident)drawResident(ctx,entity);
   }else {drawEntity(ctx,entity);activity?.animateEntity(ctx,entity,stamp);}
  }
  for(const entity of items)if(entity.kind==='resident'&&(entity.visualAlpha??1)>.2){if(drawResidentLabel)drawResidentLabel(ctx,entity);if(drawResidentBubble)drawResidentBubble(ctx,entity);}
  if(drawOverlay)drawOverlay(ctx,world);
  ctx.restore();
 }
 return {render,drawTerrain,drawEntity,flatten,drawLot,drawBuilt};
}
window.GANISASU_BOX_RENDERER={create};
})();