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
 const table=tables[(a?.sharedSeat?Math.max(0,Number(a.sharedSeat.slot)||0)%6:slotIndex(a))];
 const side=a?.sharedSeat?(a.sharedSeat.side<0?0:1):1;
 return {table,side,seat:table.seats[side],approach:table.approaches[side]};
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
 const ds=path.slice(1).map((p,i)=>Math.hypot(p.x-path[i].x,p.y-path[i].y));let d=Math.max(0,Math.min(1,t))*ds.reduce((a,b)=>a+b,0);
 for(let i=0;i<ds.length;i++){if(d<=ds[i]||i===ds.length-1){const a=path[i],b=path[i+1],q=ds[i]?Math.min(1,d/ds[i]):1;return {x:a.x+(b.x-a.x)*q,y:a.y+(b.y-a.y)*q,faceDir:b.x>=a.x?1:-1};}d-=ds[i];}
 return path[0];
}
function position(a){
 const phase=a.roomPhase,s=slotIndex(a),path=travel(a,phase);
 if(path)return {...along(path,Number(a.roomProgress)||0),pose:'walk'};
 if(phase==='order'||phase==='pickup')return {...(phase==='order'?order:pickup)[s],pose:'stand'};
 return {...seatAssignment(a).seat,pose:phase==='eat'?'eat':'sit'};
}
const phases=[['enter',5],['order',2],['toPickup',1],['pickup',1],['toSeat',5],['sit',1],['eat',9],['leave',5]];
// Each artwork pixel has a single owner. Splitting the original high-density
// art at canvas resolution preserves the exact idle appearance while allowing
// actors and furniture to be drawn in a single depth-sorted pass.
function contains(poly,x,y){let inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
let atlas=null;
function layers(img){
 if(atlas?.source===img)return atlas;if(!img?.complete||!img.naturalWidth)return null;
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 const base=canvas(960,640),ctx=base.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,960,640);
 const original=ctx.getImageData(0,0,960,640),floor=ctx.getImageData(348,436,24,22),pixels=ctx.getImageData(0,0,960,640);
 const owners=new Int16Array(960*640);owners.fill(-1);
 const pieces=objects.map((o,id)=>{
  const xs=o.poly.map(p=>p[0]),ys=o.poly.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x+1,h=Math.max(...ys)-y+1;
  for(let py=y;py<y+h;py++)for(let px=x;px<x+w;px++)if(contains(o.poly,px+.5,py+.5))owners[py*960+px]=id;
  return {...o,x,y,w,h};
 });
 for(let i=0;i<pieces.length;i++){
  const o=pieces[i],c=canvas(o.w,o.h),g=c.getContext('2d'),data=g.createImageData(o.w,o.h);
  for(let y=0;y<o.h;y++)for(let x=0;x<o.w;x++){const px=o.x+x,py=o.y+y,j=py*960+px;if(owners[j]!==i)continue;const k=j*4,l=(y*o.w+x)*4,f=((py%22)*24+px%24)*4;
   data.data.set(original.data.subarray(k,k+4),l);pixels.data.set(floor.data.subarray(f,f+4),k);}
  g.putImageData(data,0,0);o.image=c;
 }
 ctx.putImageData(pixels,0,0);atlas={source:img,base,pieces};return atlas;
}
window.GANISASU_CAFE_ROOM={tables,objects,phases,seatAssignment,position,travel,route,blocked,clear,layers};
})();
