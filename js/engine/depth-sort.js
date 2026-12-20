/* GANISASU BOX WORLD — deterministic depth ordering */
(()=>{
'use strict';
function key(entity){
 const base=Number.isFinite(entity.depth)?entity.depth:
  Number.isFinite(entity.groundY)?entity.groundY:
  Number(entity.y||0)+Number(entity.h||0);
 const layer=entity.layer==='object-front'?5:entity.layer==='resident'?4:entity.layer==='object-back'?3:2;
 return {depth:base,layer,order:Number(entity.order)||0,id:String(entity.id||'')};
}
function sort(entities){
 return entities.slice().sort((a,b)=>{const x=key(a),y=key(b);return x.depth-y.depth||x.layer-y.layer||x.order-y.order||x.id.localeCompare(y.id);});
}
window.GANISASU_BOX_DEPTH={key,sort};
})();