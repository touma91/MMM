/* Shared depth-layer atlas for authored room art. */
(()=>{'use strict';
// Each artwork pixel has a single owner. Splitting the original high-density
// art at canvas resolution preserves the exact idle appearance while allowing
// actors and furniture to be drawn in a single depth-sorted pass.
function contains(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
function create({width,height,objects,floorPatch}){
 let atlas=null;
 return function layers(img){
 if(atlas?.source===img)return atlas;if(!img?.complete||!img.naturalWidth)return null;
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const base=canvas(width,height),ctx=base.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,width,height);
 const original=ctx.getImageData(0,0,width,height),floor=ctx.getImageData(...floorPatch),pixels=ctx.getImageData(0,0,width,height);
 const owners=new Int16Array(width*height);owners.fill(-1);
 const pieces=objects.map((o,id)=>{
  const xs=o.poly.map(p=>p[0]),ys=o.poly.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+1,h=Math.max(...ys)-y+1;
  for(let py=y;py<y+h;py++)for(let px=x;px<x+w;px++)if(contains(o.poly,px+.5,py+.5))owners[py*width+px]=id;
  return {...o,x,y,w,h};
 });
 for(let i=0;i<pieces.length;i++){
  const o=pieces[i],c=canvas(o.w,o.h),g=c.getContext('2d'),data=g.createImageData(o.w,o.h);
  for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++){const px=o.x+x,py=o.y+y,j=py*width+px;if(owners[j]!==i)continue;const k=j*4,l=(y*o.w+x)*4,f=((py%floorPatch[3])*floorPatch[2]+px%floorPatch[2])*4;
   data.data.set(original.data.subarray(k,k+4),l);pixels.data.set(floor.data.subarray(f,f+4),k);}
  g.putImageData(data,0,0);o.image=c;
 }
 ctx.putImageData(pixels,0,0);atlas={source:img,base,pieces};return atlas;
 };
}
window.GANISASU_INTERIOR_ART={create};
})();
