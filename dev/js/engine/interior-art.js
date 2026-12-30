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

// Independent, display-only room nameplates. A walker briefly crossing another
// visitor's label is normal: do not reshuffle names at every animation frame.
// Delay, hysteresis and stable identity order match outdoor label behaviour.
function createNameplates(){
 const histories=new Map();
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const apart=(a,b,m=0)=>a.r+m<b.l||a.l-m>b.r||a.b+m<b.t||a.t-m>b.b;
 const overlap=(a,b)=>Math.min(a.r,b.r)-Math.max(a.l,b.l)>4&&Math.min(a.b,b.b)-Math.max(a.t,b.t)>4;
 function layout(items,{room,width,height,stamp}){
  let history=histories.get(room);if(!history){history=new Map();histories.set(room,history);}
  const reserved=[],out=[];
  for(const item of items.slice().sort((a,b)=>String(a.id).localeCompare(String(b.id)))){
   const id=String(item.id),half=Math.min(width/2-8,Math.max(19,item.w/2+4)); 
   const x0=clamp(item.x,half+4,width-half-4),y0=clamp(item.y,18,height-16);
   const pos=(dx,dy)=>{const x=clamp(x0+dx,half+4,width-half-4),y=clamp(y0+dy,18,height-16);return {x,y,box:{l:x-half,r:x+half,t:y-11,b:y+11}};};
   const clear=(box,margin=0)=>reserved.every(o=>apart(box,o,margin));
   // Downward labels stay below heads where possible. Try lateral fallback
   // as well for guests resting against the southern edge.
   const choose=()=>{for(const dy of [0,25,-25,50,-50,75,-75])for(const dx of [0,-22,22,-44,44,-66,66])if(clear(pos(dx,dy).box))return {dx,dy};return null;};
   let h=history.get(id);
   const gap=h?stamp-h.at:Infinity,teleport=h&&Math.hypot(x0-h.x0,y0-h.y0)>140;
   if(!h||gap<0||gap>1800||teleport){
    const chosen=choose()||{dx:0,dy:0};
    h={dx:chosen.dx,dy:chosen.dy,tx:chosen.dx,ty:chosen.dy,changed:stamp-950,blocked:null,clear:null,at:stamp,x0,y0,leader:false};
    history.set(id,h);
   }
   const dt=clamp(stamp-h.at,0,80);
   if(reserved.some(o=>overlap(pos(h.tx,h.ty).box,o))){if(h.blocked===null)h.blocked=stamp;h.clear=null;}
   else {h.blocked=null;if((h.tx||h.ty)&&clear(pos(0,0).box,7)){if(h.clear===null)h.clear=stamp;}else h.clear=null;}
   if(stamp-h.changed>=950){
    const next=h.blocked!==null&&stamp-h.blocked>=520?choose():h.clear!==null&&stamp-h.clear>=1450?{dx:0,dy:0}:null;
    if(next&&(next.dx!==h.tx||next.dy!==h.ty))Object.assign(h,{tx:next.dx,ty:next.dy,changed:stamp,blocked:null,clear:null});
   }
   const vx=h.tx-h.dx,vy=h.ty-h.dy,d=Math.hypot(vx,vy);
   if(d>0&&dt>0){const step=Math.min(d,.10*dt,d*(1-Math.exp(-dt/190))),f=d<.25?1:step/d;h.dx+=vx*f;h.dy+=vy*f;}
   const p=pos(h.dx,h.dy),shift=Math.hypot(p.x-item.x,p.y-item.y);
   h.leader=h.leader?shift>8:shift>15;
   Object.assign(h,{at:stamp,x0,y0});reserved.push(pos(h.tx,h.ty).box);
   out.push({...item,...p,originX:item.x,originY:item.y,leader:h.leader,offset:{x:p.x-x0,y:p.y-y0}});
  }
  for(const [id,h] of history)if(stamp-h.at>2500)history.delete(id);
  return out;
 }
 function draw(ctx,actors,{room,type,width,height,stamp}){
  ctx.save();ctx.font='bold 19px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const items=actors.filter(({p})=>(p.alpha??1)>.15&&!(type==='onsen'&&p.hideLabel)).map(({r,p})=>({
   id:r.id,name:r.name,x:p.x,y:Math.min(height-19,p.y+(type==='onsen'&&p.zone==='pool'?24:13)),w:ctx.measureText(r.name).width,alpha:p.alpha??1
  }));
  const labels=layout(items,{room,width,height,stamp});
  // Paint short, legible leaders behind names, never on top of name text.
  for(const n of labels){
   if(!n.leader)continue;
   const dx=n.originX-n.x,dy=n.originY-n.y,ratio=Math.min((n.box.r-n.x)/Math.max(.001,Math.abs(dx)),11/Math.max(.001,Math.abs(dy)));
   if(ratio>=1)continue;const sx=n.x+dx*ratio,sy=n.y+dy*ratio;
   if(Math.hypot(n.originX-sx,n.originY-sy)<5)continue;
   ctx.globalAlpha=n.alpha;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(n.originX,n.originY);
   ctx.strokeStyle='#fff9ea';ctx.lineWidth=3.8;ctx.stroke();ctx.strokeStyle='#795d40';ctx.lineWidth=2.1;ctx.stroke();
  }
  for(const n of labels){ctx.globalAlpha=n.alpha;ctx.lineWidth=3;ctx.strokeStyle='rgba(75,54,36,.82)';ctx.strokeText(n.name,n.x,n.y);ctx.fillStyle='#fff7e9';ctx.fillText(n.name,n.x,n.y);}
  ctx.restore();return labels;
 }
 return {layout,draw};
}

window.GANISASU_INTERIOR_ART={create,createNameplates};
})();
