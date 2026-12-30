/* Onsen cutaway: upper bathing room and lower changing/rest room.
   The original illustration has no visible connecting staircase. Treat the
   two entrances as a portal; fade out at one, fade in at the other. */
(()=>{
'use strict';
const P=(x,y)=>({x,y});
const objects=[
 {id:'pool-rocks-west',depth:347,poly:[[0,313],[28,280],[63,262],[91,265],[107,246],[157,242],[177,252],[215,260],[248,265],[274,252],[311,267],[336,294],[365,289],[397,306],[410,339],[383,351],[209,344],[0,383]]},
 {id:'pool-front-rail',depth:363,poly:[[405,291],[424,287],[438,309],[499,294],[506,277],[524,279],[533,317],[530,350],[417,365],[406,355]]},
 // Stair treads are walkable ground, not a foreground slab. Only the
 // actual two railings cover a walker where the silhouette intersects.
 {id:'pool-rail-left',depth:323,poly:[[585,257],[596,253],[607,258],[610,269],[608,321],[599,324],[596,270],[591,269],[591,313],[585,313]]},
 {id:'pool-rail-right',depth:330,poly:[[641,253],[649,249],[657,250],[702,277],[709,287],[710,329],[702,330],[701,290],[655,263],[650,263],[650,304],[642,303]]},
 {id:'pool-rocks-east',depth:330,poly:[[688,282],[707,261],[741,260],[770,270],[788,294],[809,293],[807,320],[713,333]]},
 {id:'pool-east-rail',depth:291,poly:[[777,230],[788,222],[815,223],[827,218],[839,227],[835,278],[806,290],[777,280]]},
 {id:'cutaway-wall-cap',depth:420,poly:[[0,381],[224,337],[592,383],[591,354],[899,276],[899,321],[624,397],[899,419],[899,437],[589,419],[224,364],[0,410]]},
 {id:'locker-bank',depth:603,poly:[[73,423],[218,386],[245,399],[247,540],[75,608],[71,586]]},
 {id:'towel-baskets',depth:548,poly:[[289,451],[326,440],[350,440],[366,455],[401,453],[432,468],[432,533],[412,548],[288,525]]},
 {id:'milk-counter',depth:584,poly:[[454,419],[474,400],[592,417],[601,442],[602,584],[454,563]]},
 {id:'bench-north',depth:624,poly:[[148,568],[253,526],[302,540],[303,555],[290,562],[290,586],[279,590],[270,578],[209,601],[207,625],[191,626],[190,610],[163,614],[148,609]]},
 {id:'bench-south',depth:641,poly:[[249,604],[351,564],[401,574],[403,588],[395,593],[395,618],[381,623],[381,608],[319,633],[318,641],[258,641],[251,624]]},
 // At the noren, the foot on the projected threshold (not the
 // fabric's bottom pixel) determines whether the character is behind it.
 {id:'entry-left-post',depth:595,poly:[[600,383],[624,390],[691,406],[689,510],[704,515],[704,585],[665,592],[602,578]]},
 {id:'entry-curtain',depth:570,poly:[[688,406],[699,396],[831,416],[844,426],[843,544],[821,530],[807,535],[785,523],[769,527],[747,514],[725,516],[706,501],[689,505]]},
 {id:'plant-west',depth:618,poly:[[0,404],[34,386],[61,391],[72,449],[69,565],[74,578],[66,607],[44,620],[0,610]]},
 {id:'plant-east',depth:641,poly:[[846,487],[865,462],[894,462],[899,472],[899,641],[853,641],[842,607]]}
];
const layers=window.GANISASU_INTERIOR_ART.create({width:900,height:642,objects,floorPatch:[440,601,28,25]});
const changes=[P(310,550),P(346,555),P(383,557),P(425,556)];
const baths=[P(369,248),P(455,248),P(542,247),P(721,247)];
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
const scale=Object.freeze({lower:1.38,upper:1.24,seat:1.30,head:60});
const clamp01=v=>Math.max(0,Math.min(1,v));
// This line follows the floor plane under the slanted doorway, not the
// lower hem of the fabric. Only walkers on the inside side of this line
// get sorted beneath the curtain. Leave unrelated furniture y-sorting alone.
function doorwaySide(x,y){
 const threshold=594-(x-690)*.31;
 if(x<705||x>836||y>threshold+12)return null;
 return y<=threshold?'behind':'front';
}
function walk(path,t,extra={}){
 const p={...along(path,t),pose:'walk',zone:'lower',alpha:1,...extra};
 p.renderScale=p.zone==='upper'?scale.upper:scale.lower;p.contactSpacing=p.zone==='upper'?34:26;
 if(p.zone==='lower'){
  const side=doorwaySide(p.x,p.y);
  if(side){p.depth=side==='behind'?Math.min(569,p.y):Math.max(571,p.y);p.hideLabel=side==='behind';}
 }
 return p;
}
function water(path,t){
 const p={...along(path,t),pose:'wade',zone:'pool',alpha:1,renderScale:scale.upper,contactSpacing:34};
 // Lower into the water gradually while on the center of the real stairs.
 // Once submerged, a head and a waterline replace the clothed walker.
 p.immersion=clamp01((310-p.y)/24);
 return p;
}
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
 if(phase==='change')return {...changes[i],pose:'stand',zone:'lower',alpha:1,renderScale:scale.lower,contactSpacing:26};
 if(phase==='toBath'){
  if(t<.48)return walk(p.changeToPortal,t/.48,{alpha:1-fade(t,.40,.48)});
  if(t<.72)return walk(p.upperToPool,(t-.48)/.24,{zone:'upper',alpha:fade(t,.48,.54)});
  return water(p.water,(t-.72)/.28);
 }
 if(phase==='bath')return {...baths[i],pose:'bath',zone:'pool',alpha:1,renderScale:scale.upper,immersion:1,contactSpacing:34};
 if(phase==='toRest'){
  if(t<.28)return water(reverse(p.water),t/.28);
  if(t<.52)return walk(reverse(p.upperToPool),(t-.28)/.24,{zone:'upper',alpha:1-fade(t,.46,.52)});
  return walk(p.portalToRest,(t-.52)/.48,{alpha:fade(t,.52,.60)});
 }
 if(phase==='leave')return walk(p.leave,t);
 if(phase==='milk'||phase==='rest')return {...rests[i],pose:'sit',zone:'lower',alpha:1,renderScale:scale.seat,contactSpacing:26,depth:i<2?625:642};
 return {...changes[i],pose:'stand',zone:'lower',alpha:1,renderScale:scale.lower,contactSpacing:26};
}
// Draw the approved resident sprite atlas at room scale. This same renderer
// is called by the live game and canvas regression tests.
function drawBath(ctx,r,x,y,poses,stamp){
 const ratio=scale.head/38,t=stamp/430+(r.wx||0);
 // Water effects are contained to the actual pool. The head projects
 // above that surface; the stone treads and wooden rail stay dry.
 const waterEdge=[[215,244],[270,228],[332,222],[414,219],[497,224],[570,225],[628,230],[694,230],[759,242],[777,252],[765,259],[713,265],[687,276],[651,285],[608,291],[574,295],[511,304],[426,312],[375,306],[345,289],[310,277],[272,277],[230,268]];
 const clip=()=>{ctx.beginPath();waterEdge.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();ctx.clip();};
 ctx.save();clip();
 ctx.fillStyle='rgba(24,125,145,.62)';ctx.beginPath();ctx.ellipse(x,y+13*ratio,25*ratio,13*ratio,0,0,Math.PI*2);ctx.fill();ctx.restore();
 poses.drawHead(ctx,r,x,y+5*ratio,scale.head);
 ctx.save();clip();ctx.strokeStyle='rgba(235,255,250,.72)';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(x,y+(13+Math.sin(t)*1.4)*ratio,28*ratio,14*ratio,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.38)';ctx.beginPath();ctx.ellipse(x-4*ratio,y+10*ratio,16*ratio,6*ratio,0,0,Math.PI*2);ctx.stroke();
 ctx.restore();
}
function drawActor(ctx,r,p,{poses=window.GANISASU_CHARACTER_POSES,stamp=Date.now()}={}){
 if(!poses?.ready(r.name))return false;
 if(p.alpha===0)return true;
 const x=p.x,y=p.y,renderScale=p.renderScale??scale.lower;
 const options={scale:renderScale,facing:p.faceDir,direction:p.visualDirection,stepDistance:p.visualStepDistance,stamp,tone:'onsen'};
 if(p.pose==='bath'||p.immersion>0){
  const immersion=p.immersion??1,transition=clamp01((immersion-.52)/.48);
  if(immersion<1){
   // As feet descend the steps, lower the body below a local water line.
   // Cross-fade the final few frames to the submerged front-facing head.
   ctx.save();ctx.beginPath();ctx.rect(0,0,900,y+4);ctx.clip();ctx.globalAlpha*=1-transition;
   poses.draw(ctx,r,r.ai.roomWaiting?'idle':'walk',x,y+36*immersion,options);ctx.restore();
  }
  if(transition>0){ctx.save();ctx.globalAlpha*=transition;drawBath(ctx,r,x,y+Math.sin(stamp/500+(r.ai.slotIndex||0))*1.4,poses,stamp);ctx.restore();}
  return true;
 }
 if(p.pose==='sit'){
  poses.draw(ctx,r,'seat',x,y,{...options,hipX:p.hip?.x,hipY:p.hip?.y,facing:p.facing,sitProgress:p.sitProgress,roomSeat:true});
  if(r.ai.roomPhase==='milk'){
   const lift=(.5+.5*Math.sin(stamp/1000*3.5+(r.ai.slotIndex||0)))*15;
   ctx.save();ctx.translate(Math.round(x+19-lift*.22),Math.round(y-24-lift));ctx.rotate(-lift*.025);ctx.scale(1.3,1.3);
   ctx.fillStyle='#806b50';ctx.fillRect(-5,-12,10,15);ctx.fillStyle='#fff8e7';ctx.fillRect(-4,-11,8,13);ctx.fillStyle='#d9edf0';ctx.fillRect(-4,-6,8,4);
   ctx.fillStyle='#587e9e';ctx.fillRect(-3,-14,6,3);ctx.fillStyle='#e9b78b';ctx.fillRect(1,-2,5,5);ctx.restore();
  }
  return true;
 }
 return poses.draw(ctx,r,p.pose==='walk'||p.pose==='wade'?'walk':'idle',x,y,options);
}
window.GANISASU_ONSEN_ROOM={objects,phases,layers,position,routes,baths,rests,changes,entries,portalLower,portalUpper,scale,doorwaySide,drawActor};
})();
