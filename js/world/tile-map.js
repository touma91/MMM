/* GANISASU TOWN — logical tile map
 * Terrain is authored as cells, never as a flattened background illustration.
 * Render caches are disposable; tile IDs and per-cell variation remain the source of truth.
 */
(()=>{
'use strict';
const TILE=Object.freeze({GRASS:0,SOIL:1,STONE:2,WATER:3,SAND:4});
const VALID=new Set(Object.values(TILE));
function createTileMap({width,height,tileSize=40,seeded}){
 const cols=Math.ceil(width/tileSize),rows=Math.ceil(height/tileSize);
 const cells=new Uint8Array(cols*rows);
 const variation=new Uint8Array(cols*rows);
 const coverage=new Float32Array(cols*rows);
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  const i=y*cols+x;
  cells[i]=TILE.GRASS;
  variation[i]=Math.floor(seeded(i+4401)*4);
 }
 function inBounds(x,y){return Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<cols&&y<rows;}
 function get(x,y){if(!inBounds(x,y))return null;return cells[y*cols+x];}
 function set(x,y,tileId){if(!inBounds(x,y)||!VALID.has(tileId))return false;cells[y*cols+x]=tileId;return true;}
 function fillRect(x,y,w,h,tileId){
  if(!VALID.has(tileId)||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return false;
  const x0=Math.max(0,Math.floor(x)),y0=Math.max(0,Math.floor(y));
  const x1=Math.min(cols,Math.ceil(x+w)),y1=Math.min(rows,Math.ceil(y+h));
  for(let cy=y0;cy<y1;cy++)for(let cx=x0;cx<x1;cx++)cells[cy*cols+cx]=tileId;
  return true;
 }
 function getVariation(x,y){if(!inBounds(x,y))return 0;return variation[y*cols+x];}
 function getCoverage(x,y){if(!inBounds(x,y))return 0;return coverage[y*cols+x];}
 // Classify semantic terrain from a transparent raster mask. The source mask is
 // retained as its own render layer, so this conversion does not alter appearance.
 function paintFromMask(maskCanvas,tileId,threshold=.2){
  if(!maskCanvas||!VALID.has(tileId)||!Number.isFinite(threshold))return {painted:0,total:cols*rows};
  const ctx=maskCanvas.getContext('2d');if(!ctx)return {painted:0,total:cols*rows};
  const mw=maskCanvas.width,mh=maskCanvas.height;
  let pixels;
  try{pixels=ctx.getImageData(0,0,mw,mh).data;}catch(e){return {painted:0,total:cols*rows,error:'mask-unreadable'};}
  let painted=0;
  for(let cy=0;cy<rows;cy++)for(let cx=0;cx<cols;cx++){
   const x0=cx*tileSize,y0=cy*tileSize;
   const x1=Math.min(mw,x0+tileSize),y1=Math.min(mh,y0+tileSize);
   let solid=0,samples=0;
   for(let py=y0;py<y1;py+=4)for(let px=x0;px<x1;px+=4){
    const p=(py*mw+px)*4;samples++;
    if(pixels[p+3]>32)solid++;
   }
   const i=cy*cols+cx,ratio=samples?solid/samples:0;
   coverage[i]=ratio;
   if(ratio>=threshold){cells[i]=tileId;painted++;}
  }
  return {painted,total:cols*rows};
 }
 function forEach(callback){for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)callback(cells[y*cols+x],x,y,getVariation(x,y));}
 return {width,height,tileSize,cols,rows,cells,variation,coverage,get,set,fillRect,getVariation,getCoverage,paintFromMask,forEach};
}
window.GANISASU_TILE_MAP={TILE,create:createTileMap};
})();