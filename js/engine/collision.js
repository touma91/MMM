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
function hit(x,y,shape,padding=0){
 if(!shape)return false;
 if(shape.type==='rect')return x>=shape.x-padding&&x<=shape.x+shape.w+padding&&y>=shape.y-padding&&y<=shape.y+shape.h+padding;
 if(shape.type==='circle')return Math.hypot(x-shape.x,y-shape.y)<=shape.r+padding;
 if(shape.type==='poly'){
  const points=(shape.points||[]).map(p=>Array.isArray(p)?{x:p[0],y:p[1]}:p);
  if(pointInPolygon(x,y,points))return true;
  if(padding>0)for(let i=0;i<points.length;i++)if(pointOnSegment(x,y,points[i],points[(i+1)%points.length],padding))return true;
  return false;
 }
 return false;
}
function create(options={}){
 const width=options.width||800,height=options.height||1400,colliders=options.colliders||[];
 function isBlocked(x,y,padding=8){
  if(x<padding||y<padding||x>width-padding||y>height-padding)return true;
  for(const shape of colliders)if(hit(x,y,shape,padding))return true;
  return false;
 }
 function buildGrid(cellSize=20){
  const cols=Math.ceil(width/cellSize),rows=Math.ceil(height/cellSize),grid=new Uint8Array(cols*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const px=x*cellSize+cellSize/2,py=y*cellSize+cellSize/2,p=cellSize*.34;
   grid[y*cols+x]=(isBlocked(px,py,p)||isBlocked(px-p,py-p,0)||isBlocked(px+p,py-p,0)||isBlocked(px-p,py+p,0)||isBlocked(px+p,py+p,0))?1:0;
  }
  return {grid,cols,rows,cellSize};
 }
 return {isBlocked,buildGrid,hit};
}
window.GANISASU_BOX_COLLISION={create,hit};
})();