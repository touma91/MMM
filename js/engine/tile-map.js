/* GANISASU BOX WORLD — editable terrain grid with sub-cell edge masks */
(()=>{
'use strict';
const TERRAIN=Object.freeze({GRASS:0,SOIL:1,STONE:2,WATER:3,SAND:4});
const VALID=new Set(Object.values(TERRAIN));
function create(options={}){
 const width=Number(options.width)||800,height=Number(options.height)||1400,size=Number(options.tileSize)||40;
 const sampleSize=4,subCols=Math.ceil(size/sampleSize),subRows=subCols,maskStride=subCols*subRows;
 const cols=Math.ceil(width/size),rows=Math.ceil(height/size),cells=new Uint8Array(cols*rows),variation=new Uint8Array(cols*rows),coverage=new Float32Array(cols*rows),maskBits=new Uint8Array(cols*rows*maskStride);
 const seed=typeof options.seeded==='function'?options.seeded:(n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);});
 for(let i=0;i<cells.length;i++)variation[i]=Math.floor(seed(i+4401)*4);
 const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<cols&&y<rows;
 const index=(x,y)=>y*cols+x;
 function get(x,y){return inside(x,y)?cells[index(x,y)]:null;}
 function getMask(x,y){if(!inside(x,y))return null;const i=index(x,y)*maskStride;return maskBits.subarray(i,i+maskStride);}
 function set(x,y,id){
  if(!inside(x,y)||!VALID.has(id))return false;
  const i=index(x,y);cells[i]=id;coverage[i]=1;maskBits.fill(1,i*maskStride,(i+1)*maskStride);return true;
 }
 function fillRect(x,y,w,h,id){
  if(!VALID.has(id)||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return 0;
  const x0=Math.max(0,Math.floor(x)),y0=Math.max(0,Math.floor(y)),x1=Math.min(cols,Math.ceil(x+w)),y1=Math.min(rows,Math.ceil(y+h));
  let changed=0;
  for(let cy=y0;cy<y1;cy++)for(let cx=x0;cx<x1;cx++){
   const i=index(cx,cy);if(cells[i]!==id)changed++;
   cells[i]=id;coverage[i]=1;maskBits.fill(1,i*maskStride,(i+1)*maskStride);
  }
  return changed;
 }
 function paintMask(canvas,id,threshold=.02,alphaThreshold=32){
  if(!canvas||!VALID.has(id))throw new TypeError('A mask canvas and valid terrain id are required');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('2D mask context unavailable');
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let painted=0,covered=0;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const i=index(x,y),maskOffset=i*maskStride;maskBits.fill(0,maskOffset,maskOffset+maskStride);
   let hits=0,total=0;
   for(let py=y*size,sy=0;py<Math.min(canvas.height,(y+1)*size);py+=sampleSize,sy++){
    for(let px=x*size,sx=0;px<Math.min(canvas.width,(x+1)*size);px+=sampleSize,sx++){
     const occupied=data[(py*canvas.width+px)*4+3]>alphaThreshold;
     const bit=sy*subCols+sx;if(occupied&&bit<maskStride){maskBits[maskOffset+bit]=1;hits++;}
     total++;
    }
   }
   const ratio=total?hits/total:0;coverage[i]=ratio;
   if(ratio>=threshold){cells[i]=id;painted++;}
   if(ratio>0)covered++;
  }
  return {painted,covered,total:cols*rows,sampleSize};
 }
 function paintColorMask(canvas,id,predicate,threshold=.15,alphaThreshold=32){
  if(!canvas||!VALID.has(id)||typeof predicate!=='function')throw new TypeError('A canvas, terrain id, and color predicate are required');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('2D color-mask context unavailable');
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let painted=0;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   let hits=0,total=0;
   for(let py=y*size;py<Math.min(canvas.height,(y+1)*size);py+=3)for(let px=x*size;px<Math.min(canvas.width,(x+1)*size);px+=3){
    const p=(py*canvas.width+px)*4,r=data[p],g=data[p+1],b=data[p+2],a=data[p+3];total++;
    if(a>alphaThreshold&&predicate(r,g,b,a))hits++;
   }
   const i=index(x,y),ratio=total?hits/total:0;
   coverage[i]=ratio;if(ratio>=threshold){cells[i]=id;painted++;}
  }
  return {painted,total:cols*rows};
 }
 function paintColorMask(canvas,id,predicate,threshold=.02,alphaThreshold=24){
  if(!canvas||!VALID.has(id)||typeof predicate!=='function')throw new TypeError('A color mask, valid terrain id and pixel predicate are required');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('2D mask context unavailable');
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let painted=0,covered=0;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const i=index(x,y),maskOffset=i*maskStride;maskBits.fill(0,maskOffset,maskOffset+maskStride);
   let hits=0,total=0;
   for(let py=y*size,sy=0;py<Math.min(canvas.height,(y+1)*size);py+=sampleSize,sy++){
    for(let px=x*size,sx=0;px<Math.min(canvas.width,(x+1)*size);px+=sampleSize,sx++){
     const p=(py*canvas.width+px)*4,alpha=data[p+3],occupied=alpha>alphaThreshold&&predicate(data[p],data[p+1],data[p+2],alpha,px,py);
     const bit=sy*subCols+sx;if(occupied&&bit<maskStride){maskBits[maskOffset+bit]=1;hits++;}
     total++;
    }
   }
   const ratio=total?hits/total:0;coverage[i]=ratio;
   if(ratio>=threshold){cells[i]=id;painted++;}
   if(ratio>0)covered++;
  }
  return {painted,covered,total:cols*rows,sampleSize};
 }
 function forEach(fn){for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=index(x,y);fn(cells[i],x,y,variation[i],coverage[i],getMask(x,y));}}
 function serialize(){return {width,height,tileSize:size,sampleSize,cols,rows,cells:Array.from(cells),variation:Array.from(variation),coverage:Array.from(coverage),maskBits:Array.from(maskBits)};}
 function load(data){
  if(!data||data.width!==width||data.height!==height||data.tileSize!==size||!Array.isArray(data.cells)||data.cells.length!==cells.length)throw new Error('Terrain save does not match this map');
  data.cells.forEach((v,i)=>{cells[i]=VALID.has(v)?v:TERRAIN.GRASS;});
  if(Array.isArray(data.variation)&&data.variation.length===variation.length)data.variation.forEach((v,i)=>variation[i]=Number(v)&3);
  if(Array.isArray(data.coverage)&&data.coverage.length===coverage.length)data.coverage.forEach((v,i)=>coverage[i]=Math.max(0,Math.min(1,Number(v)||0)));
  if(Array.isArray(data.maskBits)&&data.maskBits.length===maskBits.length)data.maskBits.forEach((v,i)=>maskBits[i]=v?1:0);
  else for(let i=0;i<cells.length;i++)if(cells[i]!==TERRAIN.GRASS)maskBits.fill(1,i*maskStride,(i+1)*maskStride);
 }
 return {width,height,tileSize:size,sampleSize,subCols,subRows,maskStride,cols,rows,cells,variation,coverage,maskBits,get,getMask,set,fillRect,paintMask,paintColorMask,forEach,serialize,load};
}
window.GANISASU_BOX_TILE_MAP={TERRAIN,create};
})();