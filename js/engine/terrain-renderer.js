/* GANISASU BOX WORLD — material-aware pixel terrain renderer */
(()=>{
'use strict';
const COLORS={0:'#75b763',1:'#a98258',2:'#cbb995',3:'#4d9eae',4:'#d8c18b'};
function create(options={}){
 const images=options.images||{},seeded=options.seeded||((n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);});
 let cachedCanvas=null,cachedContext=null,cachedMap=null,cachedRevision=-1;
 function drawGrass(ctx,x,y,w,h,worldX,worldY){
  const image=images.grassTexture;
  if(image?.complete&&image.naturalWidth>0&&image.naturalHeight>0){
   if(image.naturalWidth>=w&&image.naturalHeight>=h){
    const sx=Math.floor((worldX*3)%Math.max(1,image.naturalWidth-w+1));
    const sy=Math.floor((worldY*5)%Math.max(1,image.naturalHeight-h+1));
    ctx.drawImage(image,sx,sy,w,h,x,y,w,h);
   }else ctx.drawImage(image,x,y,w,h);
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
 function surface(w,h){const cv=document.createElement('canvas');cv.width=w;cv.height=h;return cv;}
 function buildMask(map,id){
  const cv=surface(map.width,map.height),g=cv.getContext('2d');g.fillStyle='#fff';const unit=map.sampleSize||4;
  map.forEach((primary,x,y,variation,coverage,oldMask)=>{
   const mask=map.getMaterialMask?map.getMaterialMask(x,y,id):(primary===id?oldMask:null);if(!mask)return;
   for(let sy=0;sy<map.subRows;sy++)for(let sx=0;sx<map.subCols;sx++)if(mask[sy*map.subCols+sx])g.fillRect(x*map.tileSize+sx*unit,y*map.tileSize+sy*unit,unit,unit);
  });return cv;
 }
 function tint(mask,color){const cv=surface(mask.width,mask.height),g=cv.getContext('2d');g.drawImage(mask,0,0);g.globalCompositeOperation='source-in';g.fillStyle=color;g.fillRect(0,0,cv.width,cv.height);return cv;}
 function stampOutline(ctx,mask,color,offsets){const cv=tint(mask,color);for(const [dx,dy] of offsets)ctx.drawImage(cv,dx,dy);}
 function pave(ctx,map,mask){
  // The editable semantic mask defines road shapes; the stone material is drawn continuously
  // over the whole map so staggered paver joints never reset at 40px tile boundaries.
  stampOutline(ctx,mask,'rgba(62,74,41,.16)',[[0,5],[-3,3],[3,3]]);
  stampOutline(ctx,mask,'#856b46',[[-2,0],[2,0],[0,-2],[0,2]]);
  stampOutline(ctx,mask,'#e2c79a',[[-1,0],[1,0],[0,-1],[0,1]]);
  const cv=surface(map.width,map.height),g=cv.getContext('2d');g.fillStyle='#b69a75';g.fillRect(0,0,cv.width,cv.height);
  const palette=['#e7ccaa','#eed9b8','#dac19c','#e6c19d','#f0ddbe','#e4c7a4','#dbb68d','#e9d4b2'];
  for(let row=-1;row<=Math.ceil(map.height/12);row++){
   const y=row*12,offset=row%2?12:0;
   for(let col=-1;col<=Math.ceil(map.width/24);col++){
    const x=col*24+offset,seed=row*117+col*53+1901,k=Math.floor(seeded(seed)*palette.length);
    g.fillStyle=palette[k];g.beginPath();g.roundRect(x+1,y+1,22,10,1.6);g.fill();
    g.fillStyle='rgba(255,247,218,.65)';g.fillRect(x+3,y+1,18,1);g.fillRect(x+1,y+3,1,6);
    g.fillStyle='rgba(112,81,49,.27)';g.fillRect(x+3,y+10,18,1);g.fillRect(x+22,y+3,1,6);
    if(seeded(seed+2)>.55){g.fillStyle='rgba(117,84,49,.13)';g.fillRect(x+4+Math.floor(seeded(seed+3)*17),y+3+Math.floor(seeded(seed+4)*6),2,1);}
   }
  }
  // A restrained inlaid border frames the main fountain court.
  for(const [inset,color,width] of [[10,'#b59a74',2],[13,'#f4dfbc',2]]){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.roundRect(252+inset,618+inset,296-2*inset,217-2*inset,34-inset);g.stroke();
  }
  g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);ctx.drawImage(cv,0,0);
 }
 function drawMap(ctx,map){
  ctx.imageSmoothingEnabled=false;
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.cols;x++){
   const px=x*map.tileSize,py=y*map.tileSize,w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   drawGrass(ctx,px,py,w,h,px,py);
  }
  // Small variations in turf are material detail, not buildings, objects, or a scene image.
  for(let i=0;i<280;i++){
   const x=Math.floor(seeded(i*11+5)*map.width),y=Math.floor(seeded(i*17+13)*map.height);
   for(let k=0;k<7;k++){
    const dx=Math.floor(seeded(i*61+k*17+1)*25)-12,dy=Math.floor(seeded(i*97+k*19+9)*19)-9;
    ctx.fillStyle=i%3?'rgba(230,240,132,.15)':'rgba(45,102,53,.13)';ctx.fillRect(x+dx,y+dy,2+(k%3),1+(k%2));
   }
  }
  for(let i=0;i<11000;i++){const x=Math.floor(seeded(i*7+7)*map.width),y=Math.floor(seeded(i*13+1)*map.height),k=i%7;ctx.fillStyle=k===0?'rgba(233,245,150,.52)':k===1?'rgba(37,102,39,.32)':'rgba(84,128,48,.15)';ctx.fillRect(x,y,k===0?2:1,k===0?2:1);}
  if(typeof document==='undefined'){
   map.forEach((id,x,y,v,c,mask)=>{if(id===0)return;const px=x*map.tileSize,py=y*map.tileSize;if(id===2&&mask)drawMaskedStone(ctx,px,py,map,mask,x,y);else if(id===3&&mask)drawMaskedWater(ctx,px,py,map,mask,x,y);else drawSolidMaterial(ctx,id,px,py,map.tileSize,map.tileSize,v,x,y);});return;
  }
  for(const id of [1,4]){const mask=buildMask(map,id);ctx.drawImage(tint(mask,COLORS[id]),0,0);}
  pave(ctx,map,buildMask(map,2));
  const waterMask=buildMask(map,3),water=surface(map.width,map.height),g=water.getContext('2d');g.fillStyle='#3f9bb3';g.fillRect(0,0,water.width,water.height);
  for(let i=0;i<4500;i++){const x=seeded(i*23+71)*map.width,y=seeded(i*31+91)*map.height;g.fillStyle=i%3?'rgba(154,225,219,.35)':'rgba(13,82,130,.32)';g.fillRect(Math.floor(x),Math.floor(y),4+i%9,1);}
  g.globalCompositeOperation='destination-in';g.drawImage(waterMask,0,0);ctx.drawImage(water,0,0);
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