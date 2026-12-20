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
  ctx.save();
  ctx.fillStyle='rgba(58,49,33,.18)';ctx.fillRect(e.x+3,e.y+4,e.w,e.h);
  ctx.fillStyle='#8b704e';ctx.fillRect(e.x,e.y,e.w,e.h);
  ctx.fillStyle='#79aa62';ctx.fillRect(e.x+5,e.y+5,e.w-10,e.h-10);
  const grass=images.grass_tile;
  if(grass?.complete&&grass.naturalWidth){
   ctx.save();ctx.beginPath();ctx.rect(e.x+5,e.y+5,e.w-10,e.h-10);ctx.clip();ctx.imageSmoothingEnabled=false;
   for(let y=e.y+5;y<e.y+e.h-5;y+=40)for(let x=e.x+5;x<e.x+e.w-5;x+=40)ctx.drawImage(grass,x,y,Math.min(40,e.x+e.w-5-x),Math.min(40,e.y+e.h-5-y));
   ctx.restore();
  }
  ctx.strokeStyle='#ead7ad';ctx.lineWidth=3;ctx.setLineDash([7,5]);ctx.strokeRect(e.x+8,e.y+8,e.w-16,e.h-16);ctx.setLineDash([]);
  if(e.unlocked&&!e.occupied){
   const cx=e.x+e.w/2,cy=e.y+e.h/2;ctx.fillStyle='rgba(255,248,228,.95)';ctx.beginPath();ctx.roundRect(cx-21,cy-22,42,42,10);ctx.fill();ctx.fillStyle='#70543b';ctx.font='bold 29px sans-serif';ctx.textAlign='center';ctx.fillText('+',cx,cy+10);
  }else if(!e.unlocked){
   const cx=e.x+e.w/2,cy=e.y+e.h/2;ctx.fillStyle='rgba(53,69,46,.55)';ctx.fillRect(e.x+5,e.y+5,e.w-10,e.h-10);ctx.font='25px sans-serif';ctx.textAlign='center';ctx.fillText('🔒',cx,cy+8);
  }
  ctx.restore();
 }
 function drawProceduralBuilding(ctx,e){
  const b=e.data||{},type=b.type||e.asset,x=e.x,y=e.y,w=e.w,h=e.h;
  const palette=type==='flowerShop'?['#f1c8c2','#a75c69']:type==='library'?['#d9c9a6','#756b50']:['#c7d4e4','#5d718d'];
  ctx.save();
  ctx.fillStyle='rgba(48,39,28,.23)';ctx.beginPath();ctx.ellipse(x+w/2,y+h-1,w*.48,12,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=palette[0];ctx.fillRect(x+19,y+53,w-38,h-60);
  ctx.fillStyle='#5c4d42';ctx.fillRect(x+15,y+47,w-30,8);
  ctx.fillStyle=palette[1];ctx.beginPath();ctx.moveTo(x+8,y+55);ctx.lineTo(x+w/2,y+8);ctx.lineTo(x+w-8,y+55);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f7e8c7';ctx.fillRect(x+35,y+66,29,29);ctx.fillRect(x+w-64,y+66,29,29);
  ctx.fillStyle='#7a5943';ctx.fillRect(x+w/2-10,y+h-48,20,48);
  ctx.fillStyle='#fff2d4';ctx.fillRect(x+20,y+30,w-40,19);ctx.fillStyle='#654e39';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(e.label||type||'施設',x+w/2,y+43,w-44);
  ctx.restore();
 }
 function drawEntity(ctx,e){
  if(e.kind==='lot'){drawLot(ctx,e);return;}
  const img=images[e.asset||e.sprite];
  if(img?.complete&&img.naturalWidth){
   ctx.imageSmoothingEnabled=false;const p=e.renderPart;
   if(p){const s=p.sourceRect,d=p.destRect,sx=s.x*img.naturalWidth,sy=s.y*img.naturalHeight,sw=s.w*img.naturalWidth,sh=s.h*img.naturalHeight;ctx.drawImage(img,sx,sy,sw,sh,e.x+d.x*e.w,e.y+d.y*e.h,d.w*e.w,d.h*e.h);}
   else ctx.drawImage(img,e.x,e.y,e.w,e.h);
  }else if(e.kind==='building')drawProceduralBuilding(ctx,e);
  else if(e.fallback){ctx.fillStyle=e.fallback;ctx.fillRect(e.x,e.y,e.w,e.h);}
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
 return {render,drawTerrain,drawEntity,flatten,drawLot,drawProceduralBuilding};
}
window.GANISASU_BOX_RENDERER={create};
})();