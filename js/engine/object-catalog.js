/* GANISASU BOX WORLD — reusable sprite/object catalog */
(()=>{
'use strict';
const definitions={
 ferris:{category:'facility',name:'観覧車',width:224,height:250,layer:'object-back',splitAt:.82,depth:'ground'},
 wisteria:{category:'facility',name:'藤棚',width:180,height:142,layer:'object-back',splitAt:.82,depth:'ground'},
 pond_small:{category:'nature',name:'滝の池',width:190,height:146,layer:'object-back',depth:'ground'},
 carousel:{category:'facility',name:'メリーゴーラウンド',width:184,height:188,layer:'object-back',depth:'ground'},
 onsen:{category:'facility',name:'温泉',width:278,height:250,layer:'object-back',splitAt:.82,depth:'ground'},
 foodcourt:{category:'facility',name:'フードコート',width:292,height:230,layer:'object-back',splitAt:.82,depth:'ground'},
 fountain:{category:'facility',name:'噴水',width:160,height:136,layer:'object-back',depth:'ground'},
 playground:{category:'facility',name:'遊具エリア',width:230,height:205,layer:'object-back',depth:'ground'},
 tree_round:{category:'plant',name:'広葉樹',width:100,height:118,layer:'object-back',splitAt:.76,depth:'ground'},
 tree_autumn:{category:'plant',name:'紅葉樹',width:88,height:112,layer:'object-back',splitAt:.76,depth:'ground'},
 extCherryWest:{category:'plant',name:'桜の木',width:138,height:164,layer:'object-back',splitAt:.76,depth:'ground'},
 extCherryEast:{category:'plant',name:'桜の木',width:142,height:164,layer:'object-back',splitAt:.76,depth:'ground'},
 bench:{category:'furniture',name:'ベンチ',width:82,height:58,layer:'object-back',splitAt:.8,depth:'ground'},
 picnic_table:{category:'furniture',name:'ピクニックテーブル',width:150,height:78,layer:'object-back',depth:'ground'},
 flowerbed:{category:'plant',name:'花壇',width:92,height:64,layer:'object-front',depth:'ground'},
 flowerbox_red:{category:'plant',name:'赤い花箱',width:72,height:58,layer:'object-front',depth:'ground'},
 flowerbox_purple:{category:'plant',name:'紫の花箱',width:72,height:58,layer:'object-front',depth:'ground'},
 flower_strip:{category:'plant',name:'花の植え込み',width:150,height:46,layer:'object-front',depth:'ground'},
 hedge:{category:'plant',name:'生垣',width:100,height:50,layer:'object-front',depth:'ground'},
 fence_wood:{category:'furniture',name:'木柵',width:42,height:54,layer:'object-front',depth:'ground'},
 fence_iron:{category:'furniture',name:'鉄柵',width:42,height:54,layer:'object-front',depth:'ground'},
 lamp_single:{category:'furniture',name:'街灯',width:34,height:62,layer:'object-back',depth:'ground'},
 lamp_double:{category:'furniture',name:'二灯街灯',width:42,height:72,layer:'object-back',depth:'ground'},
 lamp_tall:{category:'furniture',name:'背の高い街灯',width:28,height:64,layer:'object-back',depth:'ground'},
 flag:{category:'decoration',name:'フラッグ',width:26,height:58,layer:'object-front',depth:'ground'},
 signboard:{category:'decoration',name:'案内看板',width:76,height:70,layer:'object-front',depth:'ground'},
 architectOffice:{category:'building',name:'ぶっち建築事務所',width:160,height:135,layer:'object-back',splitAt:.82,depth:'ground'},
 sportsClub:{category:'building',name:'たけっちスポーツクラブ',width:160,height:135,layer:'object-back',splitAt:.82,depth:'ground'},
 library:{category:'building',name:'ちいさな図書館',width:160,height:135,layer:'object-back',splitAt:.82,depth:'ground'},
 flowerShop:{category:'building',name:'お花屋さん',width:160,height:135,layer:'object-back',splitAt:.82,depth:'ground'},
 gameCorner:{category:'building',name:'ゲームコーナー',width:160,height:135,layer:'object-back',splitAt:.82,depth:'ground'}
};
function defaultCollider(type,x,y,w,h){
 const rect=(rx,ry,rw,rh)=>({type:'rect',x:x+rx*w,y:y+ry*h,w:rw*w,h:rh*h});
 const circle=(cx,cy,r)=>({type:'circle',x:x+cx*w,y:y+cy*h,r:r*Math.min(w,h)});
 if(type==='flowerbed')return rect(.13,.43,.74,.45);
 if(type==='flowerbox_red'||type==='flowerbox_purple')return rect(.18,.55,.64,.30);
 if(type==='flower_strip')return rect(.03,.55,.94,.32);
 if(type==='hedge')return rect(.12,.48,.76,.38);
 if(type==='lamp_single'||type==='lamp_double'||type==='lamp_tall')return circle(.5,.91,.13);
 if(type==='flag')return circle(.5,.93,.10);
 if(type==='signboard')return rect(.32,.82,.36,.15);
 if(type==='picnic_table')return rect(.24,.38,.52,.50);
 if(type==='fence_wood'||type==='fence_iron')return rect(.12,.66,.76,.25);
 return null;
}
function get(type){return definitions[type]||null;}
function list(category){return Object.entries(definitions).filter(([,d])=>!category||d.category===category).map(([type,d])=>({type,...d}));}
function create(type,placement={}){
 const d=get(type);if(!d)throw new Error('Unknown world object type: '+type);
 const x=Number(placement.x)||0,y=Number(placement.y)||0,w=Number(placement.w)||d.width,h=Number(placement.h)||d.height;
 const entity={id:String(placement.id||type+'_'+Math.random().toString(36).slice(2,9)),type,asset:d.asset||type,
  kind:d.category==='building'?'building':'object',category:d.category,layer:placement.layer||d.layer,
  x,y,w,h,anchor:placement.anchor||{x:w/2,y:h},depth:Number.isFinite(placement.depth)?placement.depth:y+h,
  collider:placement.collider||defaultCollider(type,x,y,w,h)};
 // Slice tall sprites into depth bands so residents can pass naturally behind and in front.
 const bands=Number(placement.bands)||Number(d.bands)||(h>=200?5:h>=140?4:h>=72?3:(d.splitAt?2:1));
 if(bands>1){
  entity.renderParts=Array.from({length:bands},(_,index)=>{
   const y0=index/bands,y1=(index+1)/bands;
   const layer=index===bands-1&&d.splitAt?'object-front':(placement.layer||d.layer||'object-back');
   return {name:'band_'+index,sourceRect:{x:0,y:y0,w:1,h:y1-y0},destRect:{x:0,y:y0,w:1,h:y1-y0},layer,depth:y+h*y1+.01};
  });
 }
 return entity;
}
window.GANISASU_BOX_CATALOG={definitions,get,list,create};
})();