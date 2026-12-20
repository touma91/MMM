/* GANISASU BOX WORLD — material-aware terrain renderer */
(()=>{
'use strict';
const COLORS={0:'#75b763',1:'#a98258',2:'#cbb995',3:'#4d9eae',4:'#d8c18b'};
function create(options={}){
 const images=options.images||{},seeded=options.seeded||((n)=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);});
 function drawGrass(ctx,x,y,w,h,worldX,worldY){
  const image=images.grassTexture;
  if(image?.complete&&image.naturalWidth>0&&image.naturalHeight>0){
   const sx=Math.floor((worldX*3)%image.naturalWidth),sy=Math.floor((worldY*5)%image.naturalHeight);
   const sw=Math.min(w,image.naturalWidth-sx),sh=Math.min(h,image.naturalHeight-sy);
   if(sw>0&&sh>0)ctx.drawImage(image,sx,sy,sw,sh,x,y,sw,sh);
   if(sw<w||sh<h){ctx.fillStyle=COLORS[0];ctx.fillRect(x+(sw<w?sw:0),y+(sh<h?sh:0),w-(sw<w?sw:0),h-(sh<h?sh:0));}
  }else{ctx.fillStyle=COLORS[0];ctx.fillRect(x,y,w,h);}
  ctx.fillStyle='rgba(49,105,55,.07)';ctx.fillRect(x,y,w,h);
  for(let i=0;i<4;i++){const r=seeded(worldX*7919+worldY*104729+i*313);ctx.fillStyle=i%2?'rgba(230,239,165,.24)':'rgba(30,91,47,.18)';ctx.fillRect(x+Math.floor(r*Math.max(1,w-2)),y+Math.floor(seeded(worldX*3571+worldY*7919+i*919)*Math.max(1,h-2)),1,1);}
 }
 function drawMaterial(ctx,id,x,y,w,h,variation,coverage,worldX,worldY){
  const alpha=coverage>0?Math.max(.18,Math.min(1,coverage)):1;
  ctx.save();ctx.globalAlpha=alpha;
  if(id===1){
   ctx.fillStyle=COLORS[1];ctx.fillRect(x,y,w,h);
   for(let i=0;i<7;i++){const r=seeded(worldX*101+worldY*53+i*17);ctx.fillStyle=i%2?'rgba(83,54,32,.18)':'rgba(237,205,151,.22)';ctx.fillRect(x+Math.floor(r*Math.max(1,w-2)),y+Math.floor(seeded(worldX*71+worldY*89+i*23)*Math.max(1,h-2)),2,1);}
  }else if(id===2){
   ctx.fillStyle='#a98c65';ctx.fillRect(x,y,w,h);ctx.fillStyle='#d9c5a2';ctx.fillRect(x+1,y+1,w-2,h-2);
   const offset=(variation&1)?Math.floor(w/2):0;
   for(let yy=3;yy<h;yy+=10){const start=(yy%20===3)?offset:0;for(let xx=start+2;xx<w;xx+=18){
    const bw=Math.min(16,w-xx-1),bh=Math.min(7,h-yy-1);if(bw<=0||bh<=0)continue;
    ctx.fillStyle=variation&2?'#e4d2b0':'#d4bd96';ctx.fillRect(x+xx,y+yy,bw,bh);
    ctx.strokeStyle='rgba(118,91,61,.28)';ctx.lineWidth=.7;ctx.strokeRect(x+xx+.5,y+yy+.5,bw-1,bh-1);
    ctx.fillStyle='rgba(255,247,222,.32)';ctx.fillRect(x+xx+1,y+yy+1,Math.max(1,bw-3),1);
   }}
  }else if(id===3){
   ctx.fillStyle=COLORS[3];ctx.fillRect(x,y,w,h);
   for(let i=0;i<4;i++){const rx=seeded(worldX*97+worldY*29+i*31),ry=seeded(worldX*47+worldY*71+i*43);ctx.fillStyle=i%2?'rgba(231,255,239,.35)':'rgba(25,91,125,.24)';ctx.fillRect(x+Math.floor(rx*Math.max(1,w-7)),y+Math.floor(ry*Math.max(1,h-2)),5,1);}
  }else if(id===4){
   ctx.fillStyle=COLORS[4];ctx.fillRect(x,y,w,h);
   for(let i=0;i<5;i++){const r=seeded(worldX*43+worldY*61+i*19);ctx.fillStyle='rgba(255,240,190,.25)';ctx.fillRect(x+Math.floor(r*Math.max(1,w-1)),y+Math.floor(seeded(worldX*89+worldY*23+i*37)*Math.max(1,h-1)),1,1);}
  }
  ctx.restore();
 }
 function render(ctx,map){
  if(!map)return;
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.cols;x++){
   const px=x*map.tileSize,py=y*map.tileSize,w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   drawGrass(ctx,px,py,w,h,x*map.tileSize,y*map.tileSize);
  }
  map.forEach((id,x,y,variation,coverage)=>{
   if(id===0)return;
   const px=x*map.tileSize,py=y*map.tileSize,w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   drawMaterial(ctx,id,px,py,w,h,variation,coverage,x,y);
  });
 }
 return {render};
}
window.GANISASU_BOX_TERRAIN_RENDERER={create};
})();