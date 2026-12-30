/* Actual residents inside each building: distinguish a reserved slot or a
 * person approaching the entry from a physical interior visit. */
(()=>{'use strict';
function layout(world){
 const counts=new Map();
 for(const r of world?.residents?.values?.()||[]){
  if(r.ai?.inside===true&&r.ai.mode==='visit'&&r.ai.facilityId!=null){
   const id=String(r.ai.facilityId);counts.set(id,(counts.get(id)||0)+1);
  }
 }
 const result=[];
 for(const f of world?.facilities?.values?.()||[]){
  if(!f.interior||!Number.isFinite(f.capacity)||f.capacity<1)continue;
  // Buildable facilities store their hit box on the independently placed
  // entity, unlike the two original indoor facilities.
  const entity=world.entities?.get?.(String(f.id)),hit=f.hit||entity?.hit||entity;
  if(!hit||!Number.isFinite(hit.x)||!Number.isFinite(hit.y))continue;
  const n=counts.get(String(f.id))||0,w=48,h=24,x=hit.x+8,y=hit.y+8;
  result.push({id:String(f.id),n,capacity:f.capacity,text:n+'/'+f.capacity,x,y,w,h,box:{l:x-2,r:x+w+2,t:y-2,b:y+h+2}});
 }
 return result;
}
function paint(ctx,badges){
 ctx.save();ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
 for(const b of badges){ctx.fillStyle=b.n?'#3f624c':'#544a3b';ctx.strokeStyle='#fff1c8';ctx.lineWidth=1.4;ctx.beginPath();ctx.roundRect(b.x,b.y,b.w,b.h,6);ctx.fill();ctx.stroke();ctx.fillStyle='#fff7df';ctx.fillText(b.text,b.x+b.w/2,b.y+b.h/2+.5);}
 ctx.restore();
}
window.GANISASU_INDOOR_OCCUPANCY={layout,paint};
})();
