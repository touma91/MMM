/* GANISASU BOX WORLD — editable terrain grid */
(()=>{
'use strict';
const TERRAIN=Object.freeze({GRASS:0,SOIL:1,STONE:2,WATER:3,SAND:4});
const VALID=new Set(Object.values(TERRAIN));
function create(options={}){
 const width=Number(options.width)||800,height=Number(options.height)||1400,size=Number(options.tileSize)||40;
 const cols=Math.ceil(width/size),rows=Math.ceil(height/size),cells=new Uint8Array(cols*rows),variation=new Uint8Array(cols*rows),coverage=new Float32Array(cols*rows);
 const seed=typeof options.seeded==='function'?options.seeded:(n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);});
 for(let i=0;i<cells.length;i++)variation[i]=Math.floor(seed(i+4401)*4);
 const inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<cols&&y<rows;
 const index=(x,y)=>y*cols+x;
 function get(x,y){return inside(x,y)?cells[index(x,y)]:null;}
 function set(x,y,id){if(!inside(x,y)||!VALID.has(id))return false;cells[index(x,y)]=id;coverage[index(x,y)]=1;return true;}
 function fillRect(x,y,w,h,id){
  if(!VALID.has(id)||![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)return 0;
  const x0=Math.max(0,Math.floor(x)),y0=Math.max(0,Math.floor(y)),x1=Math.min(cols,Math.ceil(x+w)),y1=Math.min(rows,Math.ceil(y+h));
  let changed=0;for(let cy=y0;cy<y1;cy++)for(let cx=x0;cx<x1;cx++){if(cells[index(cx,cy)]!==id){cells[index(cx,cy)]=id;coverage[index(cx,cy)]=1;changed++;}}return changed;
 }
 function paintMask(canvas,id,threshold=.2,alphaThreshold=32){
  if(!canvas||!VALID.has(id))throw new TypeError('A mask canvas and valid terrain id are required');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});if(!ctx)throw new Error('2D mask context unavailable');
  const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;let painted=0;
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   let hits=0,total=0;
   for(let py=y*size;py<Math.min(canvas.height,(y+1)*size);py+=4)for(let px=x*size;px<Math.min(canvas.width,(x+1)*size);px+=4){if(data[(py*canvas.width+px)*4+3]>alphaThreshold)hits++;total++;}
   const i=y*cols+x,ratio=total?hits/total:0;coverage[i]=ratio;if(ratio>=threshold){cells[i]=id;painted++;}
  }
  return {painted,total:cols*rows};
 }
 function forEach(fn){for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)fn(cells[index(x,y)],x,y,variation[index(x,y)],coverage[index(x,y)]);}
 function serialize(){return {width,height,tileSize:size,cols,rows,cells:Array.from(cells),variation:Array.from(variation),coverage:Array.from(coverage)};}
 function load(data){
  if(!data||data.width!==width||data.height!==height||data.tileSize!==size||!Array.isArray(data.cells)||data.cells.length!==cells.length)throw new Error('Terrain save does not match this map');
  data.cells.forEach((v,i)=>{cells[i]=VALID.has(v)?v:TERRAIN.GRASS;});
  if(Array.isArray(data.variation)&&data.variation.length===variation.length)data.variation.forEach((v,i)=>variation[i]=Number(v)&3);
  if(Array.isArray(data.coverage)&&data.coverage.length===coverage.length)data.coverage.forEach((v,i)=>coverage[i]=Math.max(0,Math.min(1,Number(v)||0)));
 }
 return {width,height,tileSize:size,cols,rows,cells,variation,coverage,get,set,fillRect,paintMask,forEach,serialize,load};
}
window.GANISASU_BOX_TILE_MAP={TERRAIN,create};
})();