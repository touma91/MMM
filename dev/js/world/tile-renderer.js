/* GANISASU TOWN — tile-based terrain renderer
 * Each ground cell is rendered from a material definition. The canvas is only a cache;
 * the editable map remains a grid of tile IDs in GANISASU_TILE_MAP.
 */
(()=>{
'use strict';
function createTileRenderer({images,seeded}){
 const TILE=window.GANISASU_TILE_MAP.TILE;
 const materials={
  [TILE.GRASS]:{base:'#75b763',overlay:['rgba(220,235,151,.12)','rgba(34,100,48,.10)','rgba(243,224,157,.10)','rgba(72,135,66,.08)']},
  [TILE.SOIL]:{base:'#a98258',overlay:['rgba(224,187,132,.16)','rgba(91,58,34,.12)','rgba(196,145,91,.13)','rgba(240,207,157,.10)']},
  [TILE.STONE]:{base:'#cbb995',overlay:['rgba(255,246,221,.18)','rgba(105,88,66,.10)','rgba(224,207,174,.14)','rgba(151,126,91,.10)']},
  [TILE.WATER]:{base:'#4d9eae',overlay:['rgba(174,231,224,.22)','rgba(24,91,126,.16)','rgba(117,197,205,.18)','rgba(26,113,137,.12)']},
  [TILE.SAND]:{base:'#d8c18b',overlay:['rgba(255,238,184,.18)','rgba(151,117,66,.10)','rgba(239,215,155,.14)','rgba(190,155,94,.10)']}
 };
 function drawMaterial(ctx,id,x,y,w,h,v,grass){
  const m=materials[id]||materials[TILE.GRASS];
  if(id===TILE.GRASS&&grass&&grass.complete&&grass.naturalWidth){
   const sx=(x*3)%grass.naturalWidth,sy=(y*5)%grass.naturalHeight;
   const sw=Math.min(w,grass.naturalWidth-sx),sh=Math.min(h,grass.naturalHeight-sy);
   ctx.drawImage(grass,sx,sy,sw,sh,x,y,sw,sh);
   if(sw<w||sh<h){ctx.fillStyle=m.base;ctx.fillRect(x+(sw<w?sw:0),y+(sh<h?sh:0),w-(sw<w?sw:0),h-(sh<h?sh:0));}
  }else{ctx.fillStyle=m.base;ctx.fillRect(x,y,w,h);}
  ctx.fillStyle=m.overlay[v]||m.overlay[0];ctx.fillRect(x,y,w,h);
  // Material-specific details are deterministic, so rebuilding a cache never changes the map.
  const count=id===TILE.WATER?5: id===TILE.STONE?9:7;
  for(let n=0;n<count;n++){
   const r=seeded(x*7919+y*104729+n*313+id*997+77);
   if(id===TILE.WATER){
    ctx.fillStyle=n%2?'rgba(220,250,239,.22)':'rgba(25,91,125,.20)';
    ctx.fillRect(x+Math.floor(r*Math.max(1,w-5)),y+Math.floor(seeded(x*3571+y*7919+n*919)*Math.max(1,h-2)),3,1);
   }else if(id===TILE.STONE){
    ctx.fillStyle='rgba(112,91,66,.22)';
    ctx.fillRect(x+Math.floor(r*Math.max(1,w-2)),y+Math.floor(seeded(x*3571+y*7919+n*919)*Math.max(1,h-2)),2,1);
   }else{
    ctx.fillStyle=n%3===0?'rgba(255,235,180,.24)':'rgba(73,57,36,.13)';
    ctx.fillRect(x+Math.floor(r*Math.max(1,w-2)),y+Math.floor(seeded(x*3571+y*7919+n*919)*Math.max(1,h-2)),1,1);
   }
  }
  if(id===TILE.STONE){
   ctx.strokeStyle='rgba(104,86,64,.20)';ctx.lineWidth=1;
   ctx.strokeRect(x+.5,y+.5,w-1,h-1);
  }
 }
 function render(map){
  const canvas=document.createElement('canvas');canvas.width=map.width;canvas.height=map.height;
  const ctx=canvas.getContext('2d'),grass=images.grassTexture;
  ctx.imageSmoothingEnabled=false;
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.cols;x++){
   const id=map.get(x,y),px=x*map.tileSize,py=y*map.tileSize;
   const w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py);
   drawMaterial(ctx,id,px,py,w,h,map.getVariation(x,y),grass);
  }
  return canvas;
 }
 return {render,materials};
}
window.GANISASU_TILE_RENDERER={create:createTileRenderer};
})();