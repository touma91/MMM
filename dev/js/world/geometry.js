/* GANISASU TOWN — shared world geometry primitives */
(()=>{
'use strict';
const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v));
function pointInPoly(x,y,pts){
 let inside=false;
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
  const a=pts[i],b=pts[j];
  if(((a[1]>y)!==(b[1]>y))&&(x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]))inside=!inside;
 }
 return inside;
}
function distToSegment(px,py,ax,ay,bx,by){
 const dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
 if(!l)return Math.hypot(px-ax,py-ay);
 const t=clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1);
 return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}
function inRect(x,y,r,pad=0){
 return x>=r.x-pad&&x<=r.x+r.w+pad&&y>=r.y-pad&&y<=r.y+r.h+pad;
}
function pointBlockedByShape(x,y,shape,pad=9){
 if(!shape)return false;
 if(shape.type==='circle')return Math.hypot(x-shape.x,y-shape.y)<shape.r+pad;
 if(shape.type==='rect')return inRect(x,y,shape,pad);
 if(shape.type==='poly'){
  if(shape.gaps&&shape.gaps.some(g=>inRect(x,y,g,-pad*.3)))return false;
  if(pointInPoly(x,y,shape.points))return true;
  for(let i=0;i<shape.points.length;i++){
   const a=shape.points[i],b=shape.points[(i+1)%shape.points.length];
   if(distToSegment(x,y,a[0],a[1],b[0],b[1])<pad)return true;
  }
 }
 return false;
}
window.GANISASU_GEOMETRY={pointInPoly,distToSegment,inRect,pointBlockedByShape};
})();
