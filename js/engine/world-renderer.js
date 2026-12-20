/* GANISASU BOX WORLD — layered pixel renderer with per-part depth sorting */
(()=>{
'use strict';
function create(options={}){
 const images=options.images||{},drawResident=options.drawResident||null;
 const drawResidentLabel=options.drawResidentLabel||null,drawResidentBubble=options.drawResidentBubble||null;
 const drawOverlay=options.drawOverlay||null,terrainRenderer=options.terrainRenderer||null;
 function drawTerrain(ctx,map){
  if(terrainRenderer){terrainRenderer.render(ctx,map);return;}
  if(!map)return;
  map.forEach((id,x,y)=>{const px=x*map.tileSize,py=y*map.tileSize;ctx.fillStyle=['#75b763','#a98258','#cbb995','#4d9eae','#d8c18b'][id]||'#75b763';ctx.fillRect(px,py,map.tileSize,map.tileSize);});
 }
 function flatten(world){
  const items=[];
  for(const e of world.entities.values()){
   if(Array.isArray(e.renderParts)&&e.renderParts.length){
    for(const part of e.renderParts){
     const src=part.sourceRect||{x:0,y:0,w:1,h:1},dst=part.destRect||src;
     items.push({...e,id:e.id+':'+part.name,layer:part.layer||e.layer,depth:Number.isFinite(part.depth)?part.depth:e.depth,renderPart:{sourceRect:src,destRect:dst}});
    }
   }else items.push(e);
  }
  for(const r of world.residents.values())if(!r.ai?.inside)items.push({...r,kind:'resident',layer:'resident',depth:Number(r.wy)||0});
  return window.GANISASU_BOX_DEPTH.sort(items);
 }
 function drawLot(ctx,e){
  const r=e.lot?.rect||e;
  ctx.save();ctx.fillStyle='rgba(247,238,208,.82)';ctx.strokeStyle='rgba(119,94,61,.78)';ctx.lineWidth=2;
  ctx.setLineDash([7,5]);ctx.fillRect(r.x,r.y,r.w,r.h);ctx.strokeRect(r.x+1,r.y+1,r.w-2,r.h-2);ctx.setLineDash([]);
  ctx.strokeStyle='rgba(109,88,58,.72)';ctx.lineWidth=3;ctx.beginPath();
  ctx.moveTo(r.x+r.w/2-10,r.y+r.h/2);ctx.lineTo(r.x+r.w/2+10,r.y+r.h/2);
  ctx.moveTo(r.x+r.w/2,r.y+r.h/2-10);ctx.lineTo(r.x+r.w/2,r.y+r.h/2+10);ctx.stroke();
  ctx.restore();
 }
 function drawEntity(ctx,e){
  if(e.kind==='lot'){drawLot(ctx,e);return;}
  const img=images[e.asset||e.sprite];
  if(img?.complete&&img.naturalWidth){
   ctx.imageSmoothingEnabled=false;const p=e.renderPart;
   if(p){const s=p.sourceRect,d=p.destRect,sx=s.x*img.naturalWidth,sy=s.y*img.naturalHeight,sw=s.w*img.naturalWidth,sh=s.h*img.naturalHeight;ctx.drawImage(img,sx,sy,sw,sh,e.x+d.x*e.w,e.y+d.y*e.h,d.w*e.w,d.h*e.h);}
   else ctx.drawImage(img,e.x,e.y,e.w,e.h);
  }else if(e.fallback){ctx.fillStyle=e.fallback;ctx.fillRect(e.x,e.y,e.w,e.h);}
 }
 function render(ctx,world,options2={}){
  const camera=options2.camera||{x:0,y:0,scale:1};
  ctx.save();ctx.setTransform(camera.scale,0,0,camera.scale,-camera.x*camera.scale,-camera.y*camera.scale);
  ctx.imageSmoothingEnabled=false;ctx.clearRect(camera.x,camera.y,ctx.canvas.width/camera.scale,ctx.canvas.height/camera.scale);
  drawTerrain(ctx,world.terrain);
  for(const entity of flatten(world)){
   if(entity.kind==='resident'){
    if(drawResident)drawResident(ctx,entity);
    if(drawResidentLabel)drawResidentLabel(ctx,entity);
    if(drawResidentBubble)drawResidentBubble(ctx,entity);
   }else drawEntity(ctx,entity);
  }
  if(drawOverlay)drawOverlay(ctx,world);
  ctx.restore();
 }
 return {render,drawTerrain,drawEntity,drawLot,flatten};
}
window.GANISASU_BOX_RENDERER={create};
})();