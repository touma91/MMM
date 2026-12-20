/* GANISASU BOX WORLD — layered pixel renderer */
(()=>{
'use strict';
const COLORS={0:'#75b763',1:'#a98258',2:'#cbb995',3:'#4d9eae',4:'#d8c18b'};
function create(options={}){
 const images=options.images||{},drawResident=options.drawResident||null;
 function drawTerrain(ctx,map){
  if(!map)return;
  map.forEach((id,x,y,variant)=>{
   const px=x*map.tileSize,py=y*map.tileSize,w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   ctx.fillStyle=COLORS[id]||COLORS[0];ctx.fillRect(px,py,w,h);
   if(id===2){ctx.strokeStyle='rgba(105,83,58,.18)';ctx.lineWidth=1;ctx.strokeRect(px+.5,py+.5,w-1,h-1);}
   if(id===3){ctx.fillStyle='rgba(225,255,245,.13)';ctx.fillRect(px+((variant*7)%17),py+8,8,1);}
  });
 }
 function drawEntity(ctx,e){
  const img=images[e.asset||e.sprite];if(img?.complete&&img.naturalWidth){ctx.imageSmoothingEnabled=false;ctx.drawImage(img,e.x,e.y,e.w,e.h);}
  else if(e.fallback){ctx.fillStyle=e.fallback;ctx.fillRect(e.x,e.y,e.w,e.h);}
 }
 function render(ctx,world,options2={}){
  const camera=options2.camera||{x:0,y:0,scale:1};
  ctx.save();ctx.setTransform(camera.scale,0,0,camera.scale,-camera.x*camera.scale,-camera.y*camera.scale);
  ctx.imageSmoothingEnabled=false;ctx.clearRect(camera.x,camera.y,ctx.canvas.width/camera.scale,ctx.canvas.height/camera.scale);
  drawTerrain(ctx,world.terrain);
  const entities=window.GANISASU_BOX_DEPTH.sort([...world.entities.values(),...[...world.residents.values()].map(r=>({...r,kind:'resident',layer:'resident',depth:r.wy}))]);
  for(const e of entities){if(e.kind==='resident'&&drawResident)drawResident(ctx,e);else if(e.kind!=='resident')drawEntity(ctx,e);}
  ctx.restore();
 }
 return {render,drawTerrain,drawEntity};
}
window.GANISASU_BOX_RENDERER={create};
})();