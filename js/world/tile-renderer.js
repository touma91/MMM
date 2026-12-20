/* GANISASU TOWN — tile-based terrain renderer
 * Each ground cell is rendered from a material definition. The canvas is only a cache;
 * the editable map remains a grid of tile IDs in GANISASU_TILE_MAP.
 */
(()=>{'use strict';
function createTileRenderer({images,seeded}){
 const materials={
  0:{base:'#75b763',overlay:['rgba(220,235,151,.12)','rgba(34,100,48,.10)','rgba(243,224,157,.10)','rgba(72,135,66,.08)']}
 };
 function render(map){
  const canvas=document.createElement('canvas');canvas.width=map.width;canvas.height=map.height;
  const ctx=canvas.getContext('2d'),grass=images.grassTexture;
  ctx.imageSmoothingEnabled=false;
  for(let y=0;y<map.rows;y++)for(let x=0;x<map.cols;x++){
   const id=map.get(x,y),m=materials[id]||materials[0],px=x*map.tileSize,py=y*map.tileSize;
   const w=Math.min(map.tileSize,map.width-px),h=Math.min(map.tileSize,map.height-py),v=map.getVariation(x,y);
   if(grass&&grass.complete&&grass.naturalWidth){
    const sx=(x*map.tileSize)%grass.naturalWidth,sy=(y*map.tileSize)%grass.naturalHeight;
    const sw=Math.min(w,grass.naturalWidth-sx),sh=Math.min(h,grass.naturalHeight-sy);
    ctx.drawImage(grass,sx,sy,sw,sh,px,py,sw,sh);
    if(sw<w||sh<h){ctx.fillStyle=m.base;ctx.fillRect(px+(sw<w?sw:0),py+(sh<h?sh:0),w-(sw<w?sw:0),h-(sh<h?sh:0));}
   }else{ctx.fillStyle=m.base;ctx.fillRect(px,py,w,h);}
   ctx.fillStyle=m.overlay[v]||m.overlay[0];ctx.fillRect(px,py,w,h);
   // Fine per-cell flecks avoid visible large-scale repetition while preserving tile editability.
   for(let n=0;n<7;n++){
    const r=seeded(x*7919+y*104729+n*313+77);
    ctx.fillStyle=n%3===0?'rgba(230,239,164,.30)':'rgba(42,104,54,.18)';
    ctx.fillRect(px+Math.floor(r*Math.max(1,w-2)),py+Math.floor(seeded(x*3571+y*7919+n*919)*Math.max(1,h-2)),1,1);
   }
  }
  return canvas;
 }
 return {render};
}
window.GANISASU_TILE_RENDERER={create:createTileRenderer};
})();