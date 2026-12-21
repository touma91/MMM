/* Onsen cutaway: upper bathing room and lower changing/rest room.
   The original illustration has no visible connecting staircase. Treat the
   two entrances as a portal; fade out at one, fade in at the other. */
(()=>{
'use strict';
const P=(x,y)=>({x,y});
const objects=[
 {id:'pool-rocks-west',depth:347,poly:[[0,313],[28,280],[63,262],[91,265],[107,246],[157,242],[177,252],[215,260],[248,265],[274,252],[311,267],[336,294],[365,289],[397,306],[410,339],[383,351],[209,344],[0,383]]},
 {id:'pool-front-rail',depth:363,poly:[[405,291],[424,287],[438,309],[499,294],[506,277],[524,279],[533,317],[530,350],[417,365],[406,355]]},
 {id:'pool-stairs',depth:345,poly:[[521,294],[581,285],[586,255],[607,254],[616,270],[639,271],[642,249],[661,250],[706,280],[709,319],[676,333],[617,345],[524,350]]},
 {id:'pool-rocks-east',depth:330,poly:[[688,282],[707,261],[741,260],[770,270],[788,294],[809,293],[807,320],[713,333]]},
 {id:'pool-east-rail',depth:307,poly:[[777,230],[788,222],[815,223],[827,218],[839,227],[835,278],[806,290],[777,280]]},
 {id:'cutaway-wall-cap',depth:420,poly:[[0,381],[224,337],[592,383],[591,354],[899,276],[899,321],[624,397],[899,419],[899,437],[589,419],[224,364],[0,410]]},
 {id:'locker-bank',depth:603,poly:[[73,423],[218,386],[245,399],[247,540],[75,608],[71,586]]},
 {id:'towel-baskets',depth:548,poly:[[289,451],[326,440],[350,440],[366,455],[401,453],[432,468],[432,533],[412,548],[288,525]]},
 {id:'milk-counter',depth:584,poly:[[454,419],[474,400],[592,417],[601,442],[602,584],[454,563]]},
 {id:'bench-north',depth:624,poly:[[148,568],[253,526],[302,540],[303,555],[290,562],[290,586],[279,590],[270,578],[209,601],[207,625],[191,626],[190,610],[163,614],[148,609]]},
 {id:'bench-south',depth:641,poly:[[249,604],[351,564],[401,574],[403,588],[395,593],[395,618],[381,623],[381,608],[319,633],[318,641],[258,641],[251,624]]},
 {id:'entry-curtain',depth:551,poly:[[688,406],[699,396],[831,416],[844,426],[843,544],[821,530],[807,535],[785,523],[769,527],[747,514],[725,516],[706,501],[689,505]]},
 {id:'plant-west',depth:618,poly:[[0,404],[34,386],[61,391],[72,449],[69,565],[74,578],[66,607],[44,620],[0,610]]},
 {id:'plant-east',depth:641,poly:[[846,487],[865,462],[894,462],[899,472],[899,641],[853,641],[842,607]]}
];
const layers=window.GANISASU_INTERIOR_ART.create({width:900,height:642,objects,floorPatch:[440,601,28,25]});
const changes=[P(310,550),P(346,555),P(383,557),P(425,556)];
const baths=[P(333,270),P(438,270),P(535,265),P(659,265)];
const rests=[P(190,605),P(256,580),P(290,635),P(362,609)];
const entries=[P(760,619),P(783,618),P(806,616),P(829,615)];
const portalLower=P(767,552),portalUpper=P(861,280);
const lowerJunction=P(435,573);
const lowerDoorPath=[portalLower,P(759,590),P(710,620),P(633,630),P(474,617),lowerJunction];
const upperPath=[portalUpper,P(843,291),P(780,315),P(722,332),P(665,343),P(650,333),P(628,312)];
const poolDoor=P(628,283);
const changePaths=changes.map(p=>[lowerJunction,P(435,556),p]);
const restPaths=[
 [lowerJunction,P(397,555),P(320,557),P(310,568),P(280,579),P(245,593),P(220,604),rests[0]],
 [lowerJunction,P(397,555),P(320,557),P(310,568),P(280,579),rests[1]],
 [lowerJunction,P(422,585),P(410,602),P(410,625),P(373,635),rests[2]],
 [lowerJunction,P(422,585),P(410,602),rests[3]]
];
const reverse=p=>[...p].reverse(),join=(a,b)=>[...a,...b.slice(1)];
const index=a=>Math.max(0,Number(a.slotIndex)||0)%4;
const phases=[['enter',4],['change',3],['toBath',8],['bath',11],['toRest',8],['rest',3],['milk',4],['leave',4]];
function along(path,t){
 const ds=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.y-path[i].y));let d=Math.max(0,Math.min(1,t))*ds.reduce((a,b)=>a+b,0);const travelDistance=d,motion=window.GANISASU_CHARACTER_MOTION;
 for(let i=0;i<ds.length;i++){if(d<=ds[i]||i===ds.length-1){const a=path[i],b=path[i+1],q=ds[i]?Math.min(1,d/ds[i]):1;return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,faceDir:b.x>=a.x?1:-1,visualDirection:motion?.direction(b.x-a.x,b.y-a.y),visualStepDistance:travelDistance};}d-=ds[i];}
 return path[0];
}
const walk=(path,t,extra={})=>({...along(path,t),pose:'walk',zone:'lower',alpha:1,...extra});
const water=(path,t)=>({...along(path,t),pose:'wade',zone:'pool',alpha:1});
const fade=(t,from,to)=>Math.max(0,Math.min(1,(t-from)/(to-from)));
// All walk segments are authored in the visible floor corridors. Phase paths
// expose the geometry to tests; the cutaway transition never creates a line
// between the two room coordinate systems.
function routes(slot){
 const i=slot%4,fromEntry=[entries[i],P(735,623),P(633,630),P(474,617),lowerJunction];
 const toExit=reverse(fromEntry);
 const bath=[poolDoor,P(628,270),baths[i]];
 return {
  enter:join(fromEntry,changePaths[i]),
  changeToPortal:join(reverse(changePaths[i]),reverse(lowerDoorPath)),
  upperToPool:upperPath,
  water:join([upperPath.at(-1),poolDoor],bath),
  portalToRest:join(lowerDoorPath,restPaths[i]),
  leave:join(reverse(restPaths[i]),toExit),
 };
}
function position(a){
 const i=index(a),raw=Math.max(0,Math.min(1,Number(a.roomProgress)||0)),delay=i*.04,t=Math.max(0,Math.min(1,(raw-delay)/(1-delay))),phase=a.roomPhase,p=routes(i);
 if(phase==='enter')return walk(p.enter,t);
 if(phase==='change')return {...changes[i],pose:'stand',zone:'lower',alpha:1};
 if(phase==='toBath'){
  if(t<.48)return walk(p.changeToPortal,t/.48,{alpha:1-fade(t,.40,.48)});
  if(t<.72)return walk(p.upperToPool,(t-.48)/.24,{zone:'upper',alpha:fade(t,.48,.54)});
  return water(p.water,(t-.72)/.28);
 }
 if(phase==='bath')return {...baths[i],pose:'bath',zone:'pool',alpha:1};
 if(phase==='toRest'){
  if(t<.28)return water(reverse(p.water),t/.28);
  if(t<.52)return walk(reverse(p.upperToPool),(t-.28)/.24,{zone:'upper',alpha:1-fade(t,.46,.52)});
  return walk(p.portalToRest,(t-.52)/.48,{alpha:fade(t,.52,.60)});
 }
 if(phase==='leave')return walk(p.leave,t);
 if(phase==='milk'||phase==='rest')return {...rests[i],pose:'sit',zone:'lower',alpha:1,depth:i<2?625:642};
 return {...changes[i],pose:'stand',zone:'lower',alpha:1};
}
window.GANISASU_ONSEN_ROOM={objects,phases,layers,position,routes,baths,rests,changes,entries,portalLower,portalUpper};
})();
