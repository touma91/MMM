/* Preview-only interior layout. Coordinates refer to the original 960×640
   food court composition. Each furniture region owns source pixels and a
   separate floor footprint; the source artwork remains the legacy fallback. */
(()=>{
'use strict';
const P=(x,y)=>({x,y});
const tables=[
 {id:'table-nw',poly:[[174,278],[207,278],[231,280],[264,280],[282,305],[282,350],[256,357],[174,355]],foot:[176,300,282,355],seats:[P(193,344),P(259,344)],approaches:[P(193,365),P(259,365)]},
 {id:'table-ne',poly:[[680,278],[718,278],[740,276],[773,280],[792,304],[791,350],[769,357],[680,355]],foot:[680,300,791,355],seats:[P(703,344),P(769,344)],approaches:[P(703,365),P(769,365)]},
 {id:'table-mid-w',poly:[[273,339],[286,332],[304,326],[332,326],[361,331],[379,352],[379,418],[273,420]],foot:[274,354,379,418],seats:[P(296,408),P(355,408)],approaches:[P(296,429),P(355,429)]},
 {id:'table-mid-e',poly:[[583,339],[598,331],[617,326],[646,326],[673,331],[690,351],[690,418],[583,420]],foot:[583,354,690,418],seats:[P(605,408),P(668,408)],approaches:[P(605,429),P(668,429)]},
 {id:'table-sw',poly:[[220,450],[242,435],[262,433],[286,433],[316,444],[337,461],[337,520],[220,520]],foot:[222,463,337,520],seats:[P(250,460),P(312,510)],approaches:[P(250,447),P(347,493)]},
 {id:'table-se',poly:[[628,450],[650,435],[674,433],[700,435],[725,444],[745,463],[745,520],[628,520]],foot:[628,463,745,520],seats:[P(648,510),P(714,460)],approaches:[P(618,493),P(714,447)]}
];
// Each actual chair's seat surface and tabletop serving spot. The floor
// route endpoints stay unchanged; these are only pose anchors.
const rearTabletop=[[231,472],[276,446],[327,472],[279,500],[273,500]];
const seatArt=[
 [{hip:P(197,331),dish:P(220,311),facing:1},{hip:P(255,331),dish:P(234,311),facing:-1}],
 [{hip:P(707,331),dish:P(730,311),facing:1},{hip:P(766,331),dish:P(744,311),facing:-1}],
 [{hip:P(297,393),dish:P(318,378),facing:1},{hip:P(354,393),dish:P(333,378),facing:-1}],
 [{hip:P(606,393),dish:P(627,378),facing:1},{hip:P(667,393),dish:P(645,378),facing:-1}],
 [{hip:P(255,450),dish:P(263,465),facing:1,tabletop:rearTabletop},{hip:P(310,503),dish:P(295,486),facing:-1}],
 [{hip:P(648,503),dish:P(666,486),facing:1},{hip:P(709,450),dish:P(702,465),facing:-1,tabletop:rearTabletop.map(([x,y])=>[x+407,y])}]
];
// Candidate serving centres on the unobstructed original tabletop. The
// narrow northern tables need central front positions for a lone diner;
// paired diners get separate, staggered plates around the centerpiece.
const serving=[
 {solo:[[226,311],[228,311],[222,312],[232,312]],pair:[[[218,310],[220,312],[221,308],[216,312],[222,312],[223,313],[221,310],[224,312],[222,309]],[[235,312],[234,308],[232,312],[238,310],[233,313],[231,312],[235,310],[237,309],[233,309]]]},
 {solo:[[736,311],[738,311],[732,312],[742,312]],pair:[[[728,310],[730,312],[731,308],[726,312],[732,312],[733,313],[731,310],[734,312],[732,309]],[[745,312],[744,308],[742,312],[748,310],[743,313],[741,312],[745,310],[747,309],[743,309]]]},
 {solo:[[325,372],[326,369],[318,369],[334,369]],pair:[[[312,368],[316,371],[310,364],[318,366],[320,371],[321,373],[322,374],[319,370],[316,378],[318,380],[320,379],[319,376],[321,381]],[[337,368],[333,372],[340,364],[332,367],[333,366],[335,368],[335,370],[331,368],[337,378],[334,380],[332,379],[331,376],[329,381]]]},
 {solo:[[636,372],[637,369],[628,369],[644,369]],pair:[[[623,368],[627,371],[621,364],[629,366],[631,371],[632,373],[633,374],[630,370],[627,378],[629,380],[631,379],[630,376],[632,381]],[[648,368],[644,372],[651,364],[643,367],[644,366],[646,368],[646,370],[642,368],[648,378],[645,380],[643,379],[642,376],[640,381]]]},
 {solo:[[282,484],[287,481],[292,480],[280,480]],pair:[[[253,465],[258,466],[251,470],[260,461]],[[287,480],[282,483],[292,478],[280,479]]]},
 {solo:[[686,484],[680,481],[675,480],[688,480]],pair:[[[682,481],[687,483],[677,478],[690,479]],[[715,465],[710,466],[717,470],[708,461]]]}
];
function frontSeat(a){return !a.tabletop;}
// The source furniture contains backrests and tabletop in one painted region.
// A seated actor belongs in front of its own backrest even in the far row.
// Only the real tabletop (not the chair rail) is reinstated before plates,
// then front-row diners render in front. The original idle art is unchanged.
function seatedDepth(a){return a.table.foot[3]+(frontSeat(a)?1:.2);}
function drawSeatForeground(ctx,p,bg){
 if(!p.tabletop||!bg)return;
 ctx.save();ctx.beginPath();p.tabletop.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();ctx.drawImage(bg,0,0,960,640);ctx.restore();
}
const mealCache=new Map();
function placeMeals(actors,visibility=null){
 const assess=visibility||(()=>1);
 const grouped=new Map(),out=[];
 for(const actor of actors){
  const {r,p}=actor;if(!['sit','eat'].includes(p.pose)||!p.dish||(p.sitProgress??1)<=.8)continue;
  const a=seatAssignment(r.ai),entry={...actor,assignment:a};
  if(!grouped.has(a.table.id))grouped.set(a.table.id,[]);grouped.get(a.table.id).push(entry);
 }
 for(const guests of grouped.values()){
  guests.sort((a,b)=>a.assignment.side-b.assignment.side);
  const table=guests[0].assignment.table,art=serving[tables.indexOf(table)],paired=guests.length>1||guests.some(g=>g.r.ai.sharedSeat);
  const scale=paired?.74:.93,front=guests.filter(g=>frontSeat(g.assignment));
  const key=[table.id,paired,...guests.map(g=>[g.r.name,g.assignment.side,g.p.hip?.x,g.p.hip?.y,g.p.facing].join(':'))].join('|');
  let best=visibility?mealCache.get(key):null;
  if(best){best.forEach((dish,i)=>out.push({...dish,table,guest:guests[i].r.id}));continue;}
  const candidates=guests.map(g=> (paired?art.pair[g.assignment.side]:art.solo).map(([x,y],index)=>{
   const coverage=assess(front,{x,y},scale);
   return {x,y,scale,coverage,score:coverage*100-index*.32};
  }));
  best=[];let score=-Infinity;
  const choose=(i,selected,value)=>{
   if(i===candidates.length){if(value>score){best=selected.slice();score=value;}return;}
   for(const c of candidates[i]){
    if(selected.some(o=>Math.hypot((o.x-c.x)/(17*scale),(o.y-c.y)/(8*scale))<1))continue;
    choose(i+1,[...selected,c],value+c.score);
   }
  };choose(0,[],0);
  // Even if a future custom fixture occupies a table, retain a stable meal
  // instead of letting a plate disappear due to an empty candidate set.
  if(best.length!==guests.length)best=candidates.map(x=>x.slice().sort((a,b)=>b.score-a.score)[0]);
  if(visibility){mealCache.set(key,best);if(mealCache.size>128)mealCache.delete(mealCache.keys().next().value);}
  best.forEach((dish,i)=>out.push({...dish,table,guest:guests[i].r.id}));
 }
 return out;
}
// Teacup uses the same visibility-tested table centres as the existing
// dishes. The seated sprite never changes its foot/hip anchor during a sip.
const teaOrder=a=>a?.cafeOrder==='tea';
function sipAmount(r,stamp){
 if(!teaOrder(r.ai)||r.ai.roomPhase!=='eat')return 0;
 let hash=0;for(const c of String(r.id??r.name))hash=(hash*31+c.charCodeAt(0))>>>0;
 const t=((Math.max(0,stamp-(Number(r.ai.startedAt)||0))+hash%2300)%3700)/3700;
 if(t<.37||t>.83)return 0;
 if(t<.47)return (t-.37)/.10;
 if(t<.70)return 1;
 return ( .83-t)/.13;
}
function sipFrame(r,stamp){const amount=sipAmount(r,stamp);return amount<=0?0:amount<.4?1:amount<.82?2:3;}
function cup(ctx,x,y,scale=1,stamp=0,steam=true){
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(scale,scale);
 ctx.fillStyle='#7e5837';ctx.fillRect(4,-5,5,4);ctx.fillRect(5,-1,3,1);
 ctx.fillStyle='#f2ddae';ctx.fillRect(5,-4,2,3);
 ctx.fillStyle='#816045';ctx.fillRect(-5,-7,11,8);ctx.fillRect(-4,1,9,1);
 ctx.fillStyle='#fff5d5';ctx.fillRect(-4,-6,9,7);ctx.fillStyle='#dac29b';ctx.fillRect(-3,-1,8,2);
 ctx.fillStyle='#9f7842';ctx.fillRect(-4,-6,8,2);ctx.fillStyle='#bd9554';ctx.fillRect(-3,-5,6,1);
 if(steam){for(let i=0;i<2;i++){const yoff=Math.floor((stamp/200+i*3)%6);ctx.fillStyle='rgba(255,250,224,.65)';ctx.fillRect(-2+i*4+(yoff%2),-9-yoff,1,2);}}
 ctx.restore();
}
function teaSetting(ctx,dish,r,stamp){
 ctx.save();ctx.translate(Math.round(dish.x),Math.round(dish.y));ctx.scale(dish.scale,dish.scale);
 ctx.fillStyle='#8d6946';ctx.beginPath();ctx.ellipse(0,1,9,4,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#fff0cd';ctx.beginPath();ctx.ellipse(0,0,8,3,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#ddca9e';ctx.beginPath();ctx.ellipse(0,0,4.5,1.6,0,0,Math.PI*2);ctx.fill();ctx.restore();
 if(sipAmount(r,stamp)<=0)cup(ctx,dish.x,dish.y,dish.scale,stamp);
}
function teaDrink(ctx,dish,r,p,stamp){
 const amount=sipAmount(r,stamp);if(amount<=0||!p.hip)return;
 const ease=amount*amount*(3-2*amount),dir=p.facing<0?-1:1,child=['つむごん','いおっち','ういっち'].includes(r.name),tiny=r.name==='ういっち';
 const targetX=p.hip.x+dir*(tiny?6:child?8:12),targetY=p.hip.y-(tiny?10:child?12:15);
 const x=dish.x+(targetX-dish.x)*ease,y=dish.y+(targetY-dish.y)*ease;
 // Hand follows the cup, rather than letting a floating mug drift alone.
 // Existing character clothing stays untouched; a small two-pixel hand is
 // drawn against the handle in the same front layer as the actual cup.
 cup(ctx,x,y,dish.scale,stamp,false);
 ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dish.scale,dish.scale);
 ctx.fillStyle='#865f46';ctx.fillRect(-6*dir-2,-1,4,4);
 ctx.fillStyle='#edbd96';ctx.fillRect(-6*dir-1,0,3,3);ctx.restore();
}
const extras=[
 {id:'outer-w',poly:[[117,385],[137,373],[157,371],[178,370],[204,379],[227,396],[227,465],[117,465]],foot:[119,396,227,465],depth:465},
 {id:'outer-e',poly:[[735,385],[757,373],[778,370],[800,372],[825,379],[846,396],[847,465],[735,465]],foot:[735,396,846,465],depth:465},
 {id:'planter',poly:[[416,359],[430,335],[452,322],[461,305],[482,304],[497,322],[522,336],[545,359],[546,404],[529,420],[433,424],[415,403]],foot:[416,365,545,422],depth:424},
 // Front rail and awning are foreground pieces. The doorway itself is clear.
 {id:'front-west',poly:[[23,520],[38,502],[61,476],[91,470],[116,480],[142,497],[164,519],[181,505],[199,500],[219,520],[337,520],[347,501],[363,508],[399,528],[399,607],[342,625],[22,607]],depth:625},
 {id:'front-east',poly:[[562,528],[589,508],[613,507],[627,520],[746,520],[763,505],[784,505],[810,514],[833,479],[866,470],[903,482],[936,520],[938,607],[620,625],[562,608]],depth:625},
 {id:'awning',poly:[[355,497],[387,494],[398,475],[560,475],[572,493],[605,497],[605,509],[565,522],[553,523],[553,537],[544,537],[544,524],[416,524],[416,537],[401,537],[401,524],[356,509]],depth:541}
];
const objects=[...tables.map(t=>({...t,depth:t.foot[3]})),...extras];
// Foot-level navigation, not the full visual sprite rectangle. Furniture
// shadows and chair backs may overlap a walker visually without blocking it.
const obstacles=[...tables.map(t=>t.foot),...extras.filter(t=>t.foot).map(t=>t.foot),
 [92,269,178,359],[282,267,351,301],[609,267,680,301],[790,269,870,359],
 [22,472,117,620],[117,520,401,620],[559,520,847,620],[847,472,940,620],
 [0,0,960,229],[0,230,111,273],[849,230,960,273],
 [245,248,255,257],[334,248,344,257],[424,248,434,257],[543,248,553,257],[633,248,643,257]];
const order=[P(218,246),P(291,246),P(385,246),P(492,246),P(681,246),P(731,246)];
const pickup=order.map(p=>P(p.x,p.y+9));
const entry=[P(452,599),P(507,599),P(459,599),P(500,599),P(466,599),P(493,599)];
const exit=entry;
const slotIndex=a=>Math.max(0,Number(a?.slotIndex)||0)%6;
function seatAssignment(a){
 const index=a?.sharedSeat?Math.max(0,Number(a.sharedSeat.slot)||0)%6:slotIndex(a),table=tables[index];
 const side=a?.sharedSeat?(a.sharedSeat.side<0?0:1):1;
 return {table,side,seat:table.seats[side],approach:table.approaches[side],...seatArt[index][side]};
}
function blocked(x,y,pad=4){return x<115||x>845||y<234||y>615||obstacles.some(([l,t,r,b])=>x>l-pad&&x<r+pad&&y>t-pad&&y<b+pad);}
function clear(a,b){const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2));for(let i=0;i<=n;i++)if(blocked(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;return true;}
const step=5,cols=193,rows=129,cache=new Map();
function route(from,to){
 const key=[from.x,from.y,to.x,to.y].join(':');if(cache.has(key))return cache.get(key);
 if(clear(from,to)){const r=[from,to];cache.set(key,r);return r;}
 const nearest=p=>{let best=null,d=Infinity;for(let y=Math.round(p.y/step)-2;y<=Math.round(p.y/step)+2;y++)for(let x=Math.round(p.x/step)-2;x<=Math.round(p.x/step)+2;x++){
  if(x<0||x>=cols||y<0||y>=rows)continue;const q=P(x*step,y*step),s=Math.hypot(q.x-p.x,q.y-p.y);if(s<d&&clear(p,q)){d=s;best=y*cols+x;}}
  return best;};
 const s=nearest(from),e=nearest(to);if(s===null||e===null)throw new Error('Cafe endpoint outside path: '+key);
 const point=i=>P(i%cols*step,Math.floor(i/cols)*step);
 const q=[{i:s,g:0,f:0}],g=new Map([[s,0]]),parents=new Map();let found=false;
 while(q.length){q.sort((a,b)=>b.f-a.f);const cur=q.pop();if(cur.g!==g.get(cur.i))continue;if(cur.i===e){found=true;break;}const p=point(cur.i);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
   const v=P(p.x+dx*step,p.y+dy*step),i=cur.i+dx+dy*cols;if(!clear(p,v))continue;const cost=cur.g+step*Math.hypot(dx,dy);if(cost>=(g.get(i)??Infinity))continue;g.set(i,cost);parents.set(i,cur.i);q.push({i,g:cost,f:cost+Math.hypot(v.x-to.x,v.y-to.y)});
  }
 }
 if(!found)throw new Error('No cafe route: '+key);
 const reversed=[to];for(let i=e;;i=parents.get(i)){reversed.push(point(i));if(i===s)break;}reversed.push(from);const raw=reversed.reverse(),out=[from];let i=0;
 while(i<raw.length-1){let j=raw.length-1;while(j>i+1&&!clear(raw[i],raw[j]))j--;out.push(raw[j]);i=j;}
 cache.set(key,out);return out;
}
function travel(a,phase){
 const s=slotIndex(a),{seat,approach}=seatAssignment(a);
 if(phase==='enter')return route(entry[s],order[s]);
 if(phase==='toPickup')return route(order[s],pickup[s]);
 if(phase==='toSeat')return [...route(pickup[s],approach),seat];
 if(phase==='leave')return [seat,...route(approach,exit[s])];
 return null;
}
function along(path,t){
 const ds=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.y-path[i].y));let d=Math.max(0,Math.min(1,t))*ds.reduce((a,b)=>a+b,0);const travelDistance=d,motion=window.GANISASU_CHARACTER_MOTION;
 for(let i=0;i<ds.length;i++){if(d<=ds[i]||i===ds.length-1){const a=path[i],b=path[i+1],q=ds[i]?Math.min(1,d/ds[i]):1;return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,faceDir:b.x>=a.x?1:-1,visualDirection:motion?.direction(b.x-a.x,b.y-a.y),visualStepDistance:travelDistance};}d-=ds[i];}
 return path[0];
}
function position(a){
 const phase=a.roomPhase,s=slotIndex(a),path=travel(a,phase);
 if(path)return {...along(path,Number(a.roomProgress)||0),pose:'walk'};
 if(phase==='order'||phase==='pickup')return {...(phase==='order'?order:pickup)[s],pose:'stand'};
 const assigned=seatAssignment(a);return {...assigned.seat,pose:phase==='eat'?'eat':'sit',hip:assigned.hip,dish:assigned.dish,facing:assigned.facing,tabletop:assigned.tabletop,sitProgress:phase==='sit'?Math.max(0,Math.min(1,Number(a.roomProgress)||0)):1};
}
const phases=[['enter',5],['order',2],['toPickup',1],['pickup',1],['toSeat',5],['sit',1],['eat',9],['leave',5]];
const layers=window.GANISASU_INTERIOR_ART.create({width:960,height:640,objects,floorPatch:[348,436,24,22]});
window.GANISASU_CAFE_ROOM={tables,objects,phases,seatAssignment,position,travel,route,blocked,clear,layers,placeMeals,frontSeat,seatedDepth,drawSeatForeground,teaOrder,sipAmount,sipFrame,cup,teaSetting,teaDrink};
})();
