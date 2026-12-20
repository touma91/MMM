/* GANISASU BOX WORLD — material-aware pixel terrain renderer */
(()=>{
'use strict';
const COLORS={0:'#75b763',1:'#a98258',2:'#cbb995',3:'#4d9eae',4:'#d8c18b'};
function create(options={}){
 const images=options.images||{},seeded=options.seeded||((n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);});\n let cachedCanvas=null,cachedContext=null,cachedMap=null,cachedRevision=-1;
 function drawGrass(ctx,x,y,w,h,worldX,worldY){
  const image=images.grassTexture;
  if(image?.complete&&image.naturalWidth>0&&image.naturalHeight>0){
   const sx=Math.floor((worldX*3)%image.naturalWidth),sy=Math.floor((worldY*5)%image.naturalHeight);
   const sw=Math.min(w,image.naturalWidth-sx),sh=Math.min(h,image.naturalHeight-sy);
   if(sw>0&&sh>0)ctx.drawImage(image,sx,sy,sw,sh,x,y,sw,sh);
   if(sw<w||sh<h){ctx.fillStyle=COLORS[0];ctx.fillRect(x+(sw<w?sw:0),y+(sh<h?sh:0),w-(sw<w?sw:0),h-(sh<h?sh:0));}
  }else{ctx.fillStyle=COLORS[0];ctx.fillRect(x,y,w,h);}
  ctx.fillStyle='rgba(49,105,55,.06)';ctx.fillRect(x,y,w,h);
  for(let i=0;i<3;i++){const r=seeded(worldX*7919+worldY*104729+i*313);ctx.fillStyle=i%2?'rgba(230,239,165,.24)':'rgba(30,91,47,.16)';ctx.fillRect(x+Math.floor(r*Math.max(1,w-2)),y+Math.floor(seeded(worldX*3571+worldY*7919+i*919)*Math.max(1,h-2)),1,1);}
 }
 function drawMaskedStone(ctx,x,y,map,mask,cellX,cellY){
  const unit=map.sampleSize||4,columns=map.subCols||Math.ceil(map.tileSize/unit),size=map.tileSize;
  ctx.fillStyle='#b99d73';
  let count=0;
  for(let sy=0;sy<map.subRows;sy++)for(let sx=0;sx<map.subCols;sx++){
   const bit=sy*columns+sx;if(!mask?.[bit])continue;
   const px=x+sx*unit,py=y+sy*unit,w=Math.min(unit,size-sx*unit),h=Math.min(unit,size-sy*unit);
   ctx.fillStyle=((sx+sy+cellX+cellY)&3)===0?'#d8c39e':'#c9b18b';
   ctx.fillRect(px,py,w,h);count++;
   if(((sx*3+sy*5+cellX+cellY)&7)===0){ctx.fillStyle='rgba(255,247,222,.30)';ctx.fillRect(px,py,w,1);}
   if(((sx+sy*2)&9)===0){ctx.fillStyle='rgba(112,87,58,.18)';ctx.fillRect(px,py+h-1,w,1);}
  }
  if(!count){
   ctx.fillStyle='#cbb995';ctx.fillRect(x,y,size,size);
   ctx.strokeStyle='rgba(118,91,61,.22)';ctx.lineWidth=.7;ctx.strokeRect(x+.5,y+.5,size-1,size-1);
  }
 }
 function drawMaskedWater(ctx,x,y,map,mask,cellX,cellY){
  const unit=map.sampleSize||4,columns=map.subCols||Math.ceil(map.tileSize/unit),size=map.tileSize;
  let count=0;
  for(let sy=0;sy<map.subRows;sy++)for(let sx=0;sx<map.subCols;sx++){
   const bit=sy*columns+sx;if(!mask?.[bit])continue;
   const px=x+sx*unit,py=y+sy*unit,w=Math.min(unit,size-sx*unit),h=Math.min(unit,size-sy*unit);
   ctx.fillStyle=((sx+sy+cellX+cellY)&3)===0?'#69b8c4':'#4d9eae';ctx.fillRect(px,py,w,h);count++;
   if(((sx*5+sy*3)&7)===0){ctx.fillStyle='rgba(229,255,245,.38)';ctx.fillRect(px,py,w,1);}
   if(((sx+sy*2)&9)===0){ctx.fillStyle='rgba(24,86,117,.20)';ctx.fillRect(px,py+h-1,w,1);}
  }
  if(!count){ctx.fillStyle='#4d9eae';ctx.fillRect(x,y,size,size);}
 }
 function drawSolidMaterial(ctx,id,x,y,w,h,variation,cellX,cellY){
  ctx.fillStyle=COLORS[id]||COLORS[0];ctx.fillRect(x,y,w,h);
  if(id===1||id===4){
   for(let i=0;i<7;i++){const r=seeded(cellX*101+cellY*53+i*17);ctx.fillStyle=i%2?'rgba(83,54,32,.16)':'rgba(255,235,180,.20)';ctx.fillRect(x+Math.floor(r*Math.max(1,w-2)),y+Math.floor(seeded(cellX*71+cellY*89+i*23)*Math.max(1,h-2)),2,1);}
  }else if(id===2){
   for(let yy=3;yy<h;yy+=10){const offset=((yy/10+variation)&1)?Math.floor(w/2):0;for(let xx=offset+2;xx<w;xx+=18){
    const bw=Math.min(16,w-xx-1),bh=Math.min(7,h-yy-1);if(bw<=0||bh<=0)continue;
    ctx.fillStyle='#d6c09b';ctx.fillRect(x+xx,y+yy,bw,bh);ctx.strokeStyle='rgba(118,91,61,.28)';ctx.lineWidth=.7;ctx.strokeRect(x+xx+.5,y+yy+.5,bw-1,bh-1);
   }}
  }else if(id===3){
   for(let i=0;i<4;i++){const rx=seeded(cellX*97+cellY*29+i*31),ry=seeded(cellX*47+cellY*71+i*43);ctx.fillStyle=i%2?'rgba(231,255,239,.32)':'rgba(25,91,125,.22)';ctx.fillRect(x+Math.floor(rx*Math.max(1,w-7)),y+Math.floor(ry*Math.max(1,h-2)),5,1);}
  }
 }
 function drawMap(ctx,map){
  ctx.imageSmoothingEnabled=false;
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.cols;x++){
   const px=x*map.tileSize,py=y*map.tileSize,w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   drawGrass(ctx,px,py,w,h,px,py);
  }
  map.forEach((id,x,y,variation,coverage,mask)=>{
   if(id===0)return;
   const px=x*map.tileSize,py=y*map.tileSize,w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   if(id===2&&mask)drawMaskedStone(ctx,px,py,map,mask,x,y);
   else if(id===3&&mask)drawMaskedWater(ctx,px,py,map,mask,x,y);
   else drawSolidMaterial(ctx,id,px,py,w,h,variation,x,y);
  });
 }
 function render(ctx,map){
  if(!map)return;
  if(typeof document==='undefined'){drawMap(ctx,map);return;}
  if(!cachedCanvas||cachedCanvas.width!==map.width||cachedCanvas.height!==map.height){
   cachedCanvas=document.createElement('canvas');cachedCanvas.width=map.width;cachedCanvas.height=map.height;
   cachedContext=cachedCanvas.getContext('2d');cachedMap=null;cachedRevision=-1;
  }
  if(cachedMap!==map||cachedRevision!==map.revision){
   drawMap(cachedContext,map);cachedMap=map;cachedRevision=map.revision;
  }
  ctx.imageSmoothingEnabled=false;ctx.drawImage(cachedCanvas,0,0);
 }
 return {render};
}
window.GANISASU_BOX_TERRAIN_RENDERER={create};
})();