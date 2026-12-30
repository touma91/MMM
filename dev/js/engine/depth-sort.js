/* GANISASU BOX WORLD — ground contact, tile occupancy and deterministic depth ordering.
 * Contact is distinct from the sprite (roofs/canopies can overhang).
 * Existing facility animation/depth anchors are retained; plants use their true base. */
(()=> {
'use strict';
const finite=Number.isFinite;
function colliderBounds(c){
 if(!c)return null;
 if(c.type==='rect')return {x:c.x,y:c.y,w:c.w,h:c.h};
 if(c.type==='circle')return {x:c.x-c.r,y:c.y-c.r,w:c.r*2,h:c.r*2};
 if(c.type==='poly'&&c.points?.length){const xs=c.points.map(p=>Array.isArray(p)?p[0]:p.x),ys=c.points.map(p=>Array.isArray(p)?p[1]:p.y);const x=Math.min(...xs),y=Math.min(...ys);return{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y}}
 return null;
}
function contact(e){
 const {x,y,w,h}=e,plant=e.category==='plant',tree=plant&&/tree|cherry/i.test(e.type||e.asset||'');
 let box=colliderBounds(e.collider);
 if(!box){
  if(tree){const r=Math.max(9,Math.round(w*.12));box={x:x+w*.5-r,y:y+h*.88-r,w:r*2,h:r*2}}
  else if(plant)box={x:x+w*.18,y:y+h*.76,w:w*.64,h:h*.22};
  else box={x:x+w*.05,y:y+h*.58,w:w*.90,h:h*.40};
 }
 const anchor={x:box.x+box.w/2,y:tree?box.y+box.h/2:box.y+box.h};
 return {box,anchor,depth:plant?anchor.y:(finite(e.depth)?e.depth:anchor.y),rule:tree?'trunk':plant?'plant-base':'authored'};
}
function cells(box,size=40,width=800,height=1400){
 const out=[];for(let row=Math.max(0,Math.floor(box.y/size));row<Math.min(Math.ceil(height/size),Math.ceil((box.y+box.h)/size));row++)
 for(let col=Math.max(0,Math.floor(box.x/size));col<Math.min(Math.ceil(width/size),Math.ceil((box.x+box.w)/size));col++)out.push({col,row});
 return out;
}
function key(entity){
 const base=finite(entity.depth)?entity.depth:finite(entity.groundY)?entity.groundY:Number(entity.y||0)+Number(entity.h||0);
 const layer=entity.layer==='object-front'?5:entity.layer==='resident'?4:entity.layer==='object-back'?3:2;
 return {depth:base,layer,order:Number(entity.order)||0,id:String(entity.id||'')};
}
function sort(entities){return entities.slice().sort((a,b)=>{const x=key(a),y=key(b);return x.depth-y.depth||x.layer-y.layer||x.order-y.order||x.id.localeCompare(y.id)})}
window.GANISASU_BOX_DEPTH={key,sort,contact,cells};
})();
