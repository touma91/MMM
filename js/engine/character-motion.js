/* Visual-only orientation and foot cadence. This never changes a target,
   reservation, position, speed, route, game clock or personality. */
(()=>{
'use strict';
const valid=d=>['north','south','east','west'].includes(d);
const STEP_LENGTH=12,CYCLE=STEP_LENGTH*4;
const wrap=(n,m)=>((Number(n)||0)%m+m)%m;
function direction(dx,dy,previous){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.abs(dx)+Math.abs(dy)<.01)return valid(previous)?previous:'south';
 const ax=Math.abs(dx),ay=Math.abs(dy),vertical=ay>ax*1.12?true:ax>ay*1.12?false:valid(previous)?previous==='north'||previous==='south':ay>ax;
 return vertical?(dy<0?'north':'south'):(dx<0?'west':'east');
}
function orient(ai,dx,dy){if(!ai)return;ai.visualDirection=direction(dx,dy,ai.visualDirection);}
function moved(ai,dx,dy){
 if(!ai||!Number.isFinite(dx)||!Number.isFinite(dy))return;
 const length=Math.hypot(dx,dy);if(length<.01)return;
 orient(ai,dx,dy);ai.visualStepDistance=wrap((Number(ai.visualStepDistance)||0)+length,CYCLE);
}
function frame(distance){return Math.floor(wrap(distance,CYCLE)/STEP_LENGTH);}
function pathInfo(path,t,previous){
 const lengths=path.slice(1).map((b,i)=>Math.hypot(b.x-path[i].x,b.y-path[i].y)),total=lengths.reduce((a,b)=>a+b,0);
 const progress=Math.max(0,Math.min(1,Number(t)||0))*total;let left=progress,dir=previous;
 for(let i=0;i<lengths.length;i++){
  const a=path[i],b=path[i+1],length=lengths[i];
  if(length>.001)dir=direction(b.x-a.x,b.y-a.y,dir);
  if(left<=length||i===lengths.length-1)return {visualDirection:valid(dir)?dir:'south',visualStepDistance:progress};
  left-=length;
 }
 return {visualDirection:valid(dir)?dir:'south',visualStepDistance:0};
}
window.GANISASU_CHARACTER_MOTION={direction,orient,moved,frame,pathInfo,valid,STEP_LENGTH,CYCLE};
})();
