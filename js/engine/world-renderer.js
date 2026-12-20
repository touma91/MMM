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
  const l=e.lot||{},r=l.rect||e,centerX=Number(l.x)||r.x+r.w/2,centerY=Number(l.y)||r.y+r.h/2;
  ctx.save();
  if(!e.unlocked){
   ctx.fillStyle='rgba(67,91,53,.58)';ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,11);ctx.fill();
   ctx.strokeStyle='rgba(247,233,204,.75)';ctx.lineWidth=3;ctx.stroke();
   ctx.fillStyle='#fff3d7';ctx.textAlign='center';ctx.font='bold 16px sans-serif';ctx.fillText('🔒',centerX,centerY+5);
   ctx.restore();return;
  }
  ctx.fillStyle='#9b8059';ctx.beginPath();ctx.roundRect(r.x,r.y,r.w,r.h,11);ctx.fill();
  ctx.fillStyle='#7aaf67';ctx.beginPath();ctx.roundRect(r.x+5,r.y+5,r.w-10,r.h-10,9);ctx.fill();
  for(let i=0;i<45;i++){
   const hash=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
   const x=r.x+12+hash(i+centerX)*(r.w-24),y=r.y+12+hash(i+centerY+19)*(r.h-24);
   ctx.fillStyle=i%2?'rgba(191,221,139,.45)':'rgba(54,126,64,.35)';ctx.fillRect(x,y,2,2);
  }
  ctx.strokeStyle='#ead7ad';ctx.lineWidth=3;ctx.setLineDash([6,4]);ctx.strokeRect(r.x+8,r.y+8,r.w-16,r.h-16);ctx.setLineDash([]);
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
   else ctx.drawImage(img,e.x,e.y,e.w,e.h);
  }else if(e.kind==='building')drawBuilt(ctx,e);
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
 return {render,drawTerrain,drawEntity,flatten,drawLot,drawBuilt};
}
window.GANISASU_BOX_RENDERER={create};
})();