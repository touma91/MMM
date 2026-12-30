/* GANISASU BOX WORLD — collision and walkability */
(()=>{
'use strict';
function pointOnSegment(px,py,a,b,pad=0){
 const dx=b.x-a.x,dy=b.y-a.y,len2=dx*dx+dy*dy;if(!len2)return Math.hypot(px-a.x,py-a.y)<=pad;
 const t=Math.max(0,Math.min(1,((px-a.x)*dx+(py-a.y)*dy)/len2));
 return Math.hypot(px-(a.x+t*dx),py-(a.y+t*dy))<=pad;
}
function pointInPolygon(x,y,points){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[i],b=points[j];
  if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))inside=!inside;
 }
 return inside;
}
const shapeCache=new WeakMap();
function shapeInfo(shape){
 let info=shapeCache.get(shape);if(info)return info;
 let points=[];let minX,minY,maxX,maxY;
 if(shape.type==='rect'){minX=shape.x;minY=shape.y;maxX=minX+shape.w;maxY=minY+shape.h;}
 else if(shape.type==='circle'){minX=shape.x-shape.r;minY=shape.y-shape.r;maxX=shape.x+shape.r;maxY=shape.y+shape.r;}
 else if(shape.type==='poly'){points=(shape.points||[]).map(p=>Array.isArray(p)?{x:p[0],y:p[1]}:p);minX=Math.min(...points.map(p=>p.x));maxX=Math.max(...points.map(p=>p.x));minY=Math.min(...points.map(p=>p.y));maxY=Math.max(...points.map(p=>p.y));}
 info={points,minX,minY,maxX,maxY};shapeCache.set(shape,info);return info;
}
function hit(x,y,shape,padding=0){
 if(!shape)return false;
 const info=shapeInfo(shape);if(x<info.minX-padding||x>info.maxX+padding||y<info.minY-padding||y>info.maxY+padding)return false;
 if(shape.type==='rect')return x>=shape.x-padding&&x<=shape.x+shape.w+padding&&y>=shape.y-padding&&y<=shape.y+shape.h+padding;
 if(shape.type==='circle')return Math.hypot(x-shape.x,y-shape.y)<=shape.r+padding;
 if(shape.type==='poly'){
  // Door gaps remain walkable even when the host polygon is otherwise solid.
  for(const gap of shape.gaps||[])if(x>=gap.x+padding&&x<=gap.x+gap.w-padding&&y>=gap.y+padding&&y<=gap.y+gap.h-padding)return false;
  const points=info.points;
  if(pointInPolygon(x,y,points))return true;
  if(padding>0)for(let i=0;i<points.length;i++)if(pointOnSegment(x,y,points[i],points[(i+1)%points.length],padding))return true;
  return false;
 }
 return false;
}
function translate(shape,dx,dy){
 if(!shape)return null;
 const out={...shape};
 if(shape.type==='rect'){out.x=shape.x+dx;out.y=shape.y+dy;}
 else if(shape.type==='circle'){out.x=shape.x+dx;out.y=shape.y+dy;}
 else if(shape.type==='poly'){
  out.points=(shape.points||[]).map(p=>Array.isArray(p)?[p[0]+dx,p[1]+dy]:{x:p.x+dx,y:p.y+dy});
  out.gaps=(shape.gaps||[]).map(g=>({...g,x:g.x+dx,y:g.y+dy}));
 }
 return out;
}
function create(options={}){
 const width=options.width||800,height=options.height||1400,bounds=options.bounds||{left:0,top:0,right:0,bottom:0},colliders=[...(options.colliders||[])];
 let currentGrid=null;
 function isBlocked(x,y,padding=8){
  if(x<bounds.left+padding||y<bounds.top+padding||x>width-bounds.right-padding||y>height-bounds.bottom-padding)return true;
  for(const shape of colliders)if(hit(x,y,shape,padding))return true;
  return false;
 }
 function buildGrid(cellSize=20){
  const cols=Math.ceil(width/cellSize),rows=Math.ceil(height/cellSize),data=new Uint8Array(cols*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const px=x*cellSize+cellSize/2,py=y*cellSize+cellSize/2,p=cellSize*.34;
   data[y*cols+x]=(isBlocked(px,py,p)||isBlocked(px-p,py-p,0)||isBlocked(px+p,py-p,0)||isBlocked(px-p,py+p,0)||isBlocked(px+p,py+p,0))?1:0;
  }
  if(currentGrid&&currentGrid.cellSize===cellSize&&currentGrid.cols===cols&&currentGrid.rows===rows){currentGrid.grid.set(data);return currentGrid;}
  currentGrid={grid:data,cols,rows,cellSize};return currentGrid;
 }
 function refreshGrid(){return buildGrid(currentGrid?.cellSize||20);}
 function add(shape){if(!shape)return false;if(!colliders.includes(shape))colliders.push(shape);refreshGrid();return true;}
 function remove(shape){const i=colliders.indexOf(shape);if(i<0)return false;colliders.splice(i,1);refreshGrid();return true;}
 function setAll(shapes){colliders.splice(0,colliders.length,...(shapes||[]).filter(Boolean));refreshGrid();return colliders.length;}
 return {isBlocked,buildGrid,refreshGrid,add,remove,setAll,translate,hit,colliders};
}
window.GANISASU_BOX_COLLISION={create,hit,translate};
})();