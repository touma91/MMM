/* Ganisasu Town — original pixel-room sports episodes.
   Scene times are presentation-only; no state mutations. Logical 480x300. */
(()=>{
'use strict';
const scenes=window.GANISASU_GROUP_SCENES=window.GANISASU_GROUP_SCENES||{};
const W=480,H=300;
const clamp=v=>Math.max(0,Math.min(1,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const R=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function poly(c,points,col){c.fillStyle=col;c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);c.closePath();c.fill()}
function line(c,x1,y1,x2,y2,col,w=2){c.strokeStyle=col;c.lineWidth=w;c.lineCap='square';c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
function oval(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()}
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const cache={};
function background(c,key,paint){
 if(!cache[key]&&typeof document!=='undefined'){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;paint(ctx);cache[key]=canvas;
 }
 if(cache[key])c.drawImage(cache[key],0,0);else paint(c);
}
const edge='#655241',wood='#9c6e45';
function frame(c,x,y,w,h,fill){
 R(c,x+3,y+3,w,h,'#62574460');R(c,x,y,w,h,edge);R(c,x+2,y+2,w-4,h-4,'#e0c695');R(c,x+5,y+5,w-10,h-10,fill);
}
function leafPlant(c,x,y,s=1){
 oval(c,x,y+4,15*s,5*s,'#8063414a');
 poly(c,[[x-11*s,y-15*s],[x+11*s,y-15*s],[x+8*s,y+4*s],[x-8*s,y+4*s]],'#845b40');
 R(c,x-12*s,y-17*s,24*s,5*s,'#be9060');
 line(c,x,y-15*s,x,y-48*s,'#57734e',2*s);
 for(const [dx,dy,ww,hh] of [[-14,-34,14,10],[11,-42,13,10],[-10,-50,13,11],[7,-60,12,13]]){
  oval(c,x+dx*s,y+dy*s,ww*s/2,hh*s/2,'#5b8757');oval(c,x+(dx-2)*s,y+(dy-2)*s,ww*s/3,hh*s/3,'#91af67');
 }
}
function gymWindow(c,x,y,w,h){
 frame(c,x,y,w,h,'#b5d0ce');
 const l=x+5,t=y+5;
 R(c,l,t,w-10,h-10,'#b7d9db');R(c,l,t+h*.44,w-10,h*.44,'#b6c18c');
 poly(c,[[l,t+h*.53],[l+w*.24,t+h*.35],[l+w*.57,t+h*.56],[l+w*.79,t+h*.39],[x+w-5,t+h*.59],[x+w-5,y+h-5],[l,y+h-5]],'#78926d');
 for(let i=0;i<3;i++){R(c,l+6+i*20,y+h-14,10,4,'#8c9b70')}
 R(c,x+w/2-2,y+3,4,h-6,'#a08a66');R(c,x+3,y+h*.52, w-6,4,'#a08a66');
 R(c,x-3,y+h-1,w+6,5,'#846649');R(c,x,y+h-1,w,2,'#e6c48e');
}
function gymPaint(c){
 R(c,0,0,W,126,'#c9d4b1');
 R(c,0,0,W,12,'#68805c');R(c,0,12,W,3,'#e0e4c4');
 for(let x=0;x<W;x+=48){R(c,x,15,1,109,'#a7bb97');R(c,x+1,15,2,109,'#d9e0c0')}
 R(c,0,113,W,28,'#977451');
 for(let x=0;x<W;x+=28){R(c,x,114,3,25,'#73593e');R(c,x+3,114,2,25,'#b29265')}
 R(c,0,110,W,5,'#b5986d');R(c,0,139,W,6,'#654b37');
 R(c,0,145,W,H-145,'#c69862');
 for(let y=145,i=0;y<H;y+=14,i++){
   R(c,0,y,W,1,'#9d764c');R(c,0,y+1,W,1,'#e1b980');
   for(let x=(i%2)*27;x<W;x+=59){R(c,x,y+2,1,12,'#ae814f')}
 }
 const rnd=rng(73);for(let i=0;i<240;i++){const x=Math.floor(rnd()*W),y=148+Math.floor(rnd()*149);R(c,x,y,3+Math.floor(rnd()*9),1,i%2?'#ca9e68':'#d4a772')}
 gymWindow(c,30,26,96,69);gymWindow(c,351,26,96,69);
 // Framed mirror with understated light reflections.
 frame(c,156,29,168,70,'#9fb8a9');
 R(c,162,35,156,54,'#b9cfbd');
 poly(c,[[162,35],[190,35],[236,89],[211,89]],'#d1dfc9');
 poly(c,[[240,35],[253,35],[298,89],[285,89]],'#cbdbcb');
 R(c,237,35,2,54,'#a1b6a1');R(c,156,96,168,3,'#74624c');
 // Little original fitness mark.
 R(c,216,18,48,9,'#526948');R(c,229,21,22,3,'#e9e9ce');
 R(c,225,20,5,5,'#dde1b8');R(c,250,20,5,5,'#dde1b8');
 // Exercise equipment tucked against wall: racks and neatly stacked disks.
 oval(c,83,159,53,8,'#7a5e424a');
 for(const x of [44,119]){R(c,x,112,5,47,'#4c5149');R(c,x-5,157,15,4,'#545047')}
 R(c,42,125,85,6,'#6b7161');R(c,42,145,85,6,'#646b60');
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const x=50+i*19,y=117+j*10; if(j===1)continue;
  R(c,x,y,13,4,'#b0b4a7');R(c,x-2,y-3,4,10,'#4c5b52');R(c,x+11,y-3,4,10,'#4c5b52');
 }
 oval(c,402,159,38,8,'#7a5e424a');
 R(c,399,104,5,52,'#525b52');R(c,375,154,53,5,'#525b52');
 for(let i=0;i<3;i++){
  oval(c,402,144-i*13,18-i*2,8-i,'#424c47');oval(c,400,142-i*13,15-i*2,6-i,'#718076');oval(c,402,142-i*13,4,2,'#464945');
 }
 leafPlant(c,457,147,.8);
 gymMat(c);
}
function gymMat(c){
 // Inlaid mat for the central training station, coloured to match town.
 poly(c,[[135,167],[343,167],[373,285],[102,285]],'#6b614e');
 poly(c,[[139,171],[339,171],[366,280],[109,280]],'#6d8973');
 poly(c,[[145,177],[333,177],[356,273],[119,273]],'#819984');
 for(let y=188;y<273;y+=15)R(c,136-(y-188)*.15,y,210+(y-188)*.3,1,'#78927d');
}
function benchBack(c){
 // Black powder-coated frame, rails and cushioned padded board.
 oval(c,230,250,100,12,'#594d3748');
 for(const [x,y] of [[167,233],[276,237]]){
  R(c,x,y-9,8,12,'#3f4b47');R(c,x+2,y-9,2,10,'#7b897e');
  R(c,x-13,y+3,33,5,'#414e48');R(c,x-12,y+3,31,1,'#8d9b8c');
 }
 line(c,170,229,280,234,'#536259',5);
 // A transverse rack: the bar crosses the chest in projected depth,
 // rather than running along the length of the bed above the face.
 for(const [x,hook,bottom] of [[203,175,220],[257,199,244]]){
  R(c,x-4,hook-3,8,bottom-hook+3,'#424f49');R(c,x-2,hook-2,2,bottom-hook,'#98a497');
  for(let y=hook+10;y<bottom-8;y+=8)R(c,x+1,y,2,2,'#293631');
  R(c,x-8,bottom,17,5,'#56645c');R(c,x-7,bottom,15,1,'#a0ab99');
  R(c,x-5,hook+1,12,5,'#424f49');R(c,x-4,hook,10,2,'#98a497');
 }
 // The bench pad is rendered behind the character so the feet land on it.
 R(c,159,214,127,11,'#2e3b39');R(c,159,214,127,3,'#789080');R(c,163,217,119,6,'#4d655b');
 R(c,162,225,120,3,'#33423d');
 // Small foot platform so shorter characters can plant both shoes while
 // their bent knees stay in scale with the torso.
 R(c,248,231,35,7,'#394942');R(c,248,231,35,2,'#819588');R(c,252,238,27,2,'#516359');
}
function actor(c,P,event,idx,pose,x,y,scale,elapsed,direction='south',extra={}){
 const r={name:event.names[idx],id:event.residents?.[idx]??event.names[idx],ai:{}};
 return P.draw(c,r,pose,x,y,{scale,stamp:elapsed,direction,facing:direction==='west'?-1:1,...extra});
}
function pill(c,x,y,w,text){
 R(c,x+2,y+2,w,18,'#473c3530');R(c,x,y,w,18,'#644f37');R(c,x+1,y+1,w-2,16,'#fff4d7');
 c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#554c3e';c.fillText(text,x+w/2,y+9,w-4);
}
// Fixed-length, two-segment sleeves: the joint is solved from both
// endpoints so the hands cannot leave the visible bar or club grip.
const palette={
 'ぶっち':{outline:'#70594b',dark:'#9c7964',light:'#c5a78b',cuff:'#8d6b55'},
 'たけっち':{outline:'#68574c',dark:'#8e796a',light:'#b6a08b',cuff:'#796657'},
 'けつっち':{outline:'#332e31',dark:'#433c43',light:'#5c5359',cuff:'#3a3238'},
 'かずきっち':{outline:'#332e2d',dark:'#483e3d',light:'#675952',cuff:'#392e2d'}
};
const shirt=n=>palette[n]||palette['ぶっち'];
const norm=(x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d]};
function elbow(s,h,upper,lower,side){
 const dx=h[0]-s[0],dy=h[1]-s[1],d=Math.max(.01,Math.hypot(dx,dy)),u=dx/d,v=dy/d;
 const clamped=Math.min(upper+lower-.001,Math.max(Math.abs(upper-lower)+.001,d));
 const along=(upper*upper-lower*lower+clamped*clamped)/(2*clamped),perp=Math.sqrt(Math.max(0,upper*upper-along*along))*side;
 return [s[0]+u*along-v*perp,s[1]+v*along+u*perp];
}
// The arms are pixel-width strokes, not thick vector polygons. Projected
// bones shorten naturally when pointing toward the camera; never create a
// large square elbow just because the hands are close to the shoulders.
function pixelStroke(c,a,b,col,width){
 const dx=b[0]-a[0],dy=b[1]-a[1],steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))));
 const radius=(width-1)/2;c.fillStyle=col;
 for(let i=0;i<=steps;i++){
  const x=Math.round(a[0]+dx*i/steps),y=Math.round(a[1]+dy*i/steps);
  for(let yy=-Math.ceil(radius);yy<=Math.ceil(radius);yy++)for(let xx=-Math.ceil(radius);xx<=Math.ceil(radius);xx++)if(xx*xx+yy*yy<=(radius+.38)**2)c.fillRect(x+xx,y+yy,1,1);
 }
}
function compactElbow(s,h,side=1,upper=11,lower=12){
 const dx=h[0]-s[0],dy=h[1]-s[1],distance=Math.hypot(dx,dy);
 if(distance<.01)return [s[0],s[1]+Math.min(4,upper)];
 const d=Math.min(distance,upper+lower),projected=Math.min(upper+lower,Math.max(d,Math.min(upper+lower,d+7)));
 const a=projected*upper/(upper+lower),b=projected-a;
 const along=(a*a-b*b+d*d)/(2*d),perp=Math.min(6,Math.sqrt(Math.max(0,a*a-along*along)))*side;
 const u=dx/distance,v=dy/distance;
 return [s[0]+u*along-v*perp,s[1]+v*along+u*perp];
}
function sleeve(c,name,s,h,side=1,upper=11,lower=12,far=false){
 const color=shirt(name),e=compactElbow(s,h,side,upper,lower);
 const [ux,uy]=norm(h[0]-e[0],h[1]-e[1]);const cuff=[h[0]-ux*2,h[1]-uy*2];
 const outer=far?4.5:5.5,inner=far?2.8:3.7;
 // Connected shoulder, elbow, and cuff, at the same grain as the original
 // clothes. Shade with the actual outfit palette; the body hides the far arm.
 pixelStroke(c,s,e,color.outline,outer);pixelStroke(c,e,cuff,color.outline,outer);
 pixelStroke(c,s,e,color.dark,inner);pixelStroke(c,e,cuff,color.dark,inner);
 if(!far){
  pixelStroke(c,[s[0]-.7,s[1]-.7],[e[0]-.7,e[1]-.7],color.light,1.2);
  pixelStroke(c,[e[0]-.7,e[1]-.7],[cuff[0]-.7,cuff[1]-.7],color.light,1.2);
 }
 pixelStroke(c,[cuff[0]-uy*1.4,cuff[1]+ux*1.4],[cuff[0]+uy*1.4,cuff[1]-ux*1.4],color.cuff,1.5);
}
function grip(c,h,ux=1,uy=0){
 // Single compact pixel hand; no skin colored tube over the clothing.
 const x=Math.round(h[0]),y=Math.round(h[1]);R(c,x-2,y-1,5,3,'#90664c');R(c,x-1,y-2,3,5,'#90664c');
 R(c,x-1,y-1,3,3,'#e4b892');R(c,x-1,y-1,1,1,'#f3cba7');
}
const spriteCache=new WeakMap();
function limbFrame(P,name,direction='east'){
 if(typeof document==='undefined'||!P.createFrame)return null;
 let frames=spriteCache.get(P);if(!frames){frames=new Map();spriteCache.set(P,frames)}
 const key=name+'|'+direction;if(frames.has(key))return frames.get(key);
 const art=P.createFrame(name,'idle',0,1,1,direction);if(!art)return null;
 const out=document.createElement('canvas');out.width=art.width;out.height=art.height;
 const g=out.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(art,0,0);
 // Trim only the two original resting arms; the original head, torso,
 // legs and clothing details remain. Active sleeves replace that area.
 const sx=art.width/80,sy=art.height/96,color=shirt(name);
 g.clearRect(0,54*sy,35*sx,21*sy);g.clearRect(51*sx,54*sy,29*sx,21*sy);
 g.fillStyle=color.outline;g.fillRect(35*sx,58*sy,sx,13*sy);g.fillRect(50*sx,58*sy,sx,12*sy);
 frames.set(key,out);return out;
}
function route(points,t){
 t=clamp(t);const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0);let left=total*ease(t);
 for(let i=0;i<lengths.length;i++){if(left<=lengths[i]||i===lengths.length-1){const q=lengths[i]?left/lengths[i]:0;return [lerp(points[i][0],points[i+1][0],q),lerp(points[i][1],points[i+1][1],q)]}left-=lengths[i]}
 return points[points.length-1];
}
function barbell(c,x,y){
 const slope=12/27,point=dx=>[x+dx,y+dx*slope],left=point(-27),right=point(27);
 pixelStroke(c,left,right,'#31403b',3.8);pixelStroke(c,left,right,'#c4c8b4',1.5);
 // Plates are across the bench, behind/front in depth. Their centers are
 // on the exact same shaft that defines both resident hand anchors.
 for(const side of [-1,1]){
  for(let i=0;i<2;i++){
   const [px,py]=point(side*(23+i*4));oval(c,px,py,4.7,8.7,'#303d39');oval(c,px-side,py-.6,3.4,7.1,'#718279');R(c,px-side,py-6,1.8,3,'#adbaab');
  }
  const [ax,ay]=point(side*17);R(c,ax-2,ay-3,4,6,'#a6af9f');
 }
}
const wrap=(t,d)=>Math.max(0,Math.min(t,d-1));
const benchRoles=[[284,240],[174,168],[355,248]];
function benchProps(c){
 R(c,370,257,23,9,'#e8e7d2');R(c,373,259,20,2,'#b8c7b4');R(c,375,261,14,1,'#d2d6c6');
 R(c,402,240,8,17,'#5b8179');R(c,403,242,6,13,'#9eb8aa');R(c,403,236,6,4,'#e7e2cf');
}
function repLamps(c,pulses){for(let i=0;i<3;i++){R(c,240+i*18,110,12,7,'#65644d');R(c,241+i*18,111,10,5,i<Math.floor(pulses+1e-4)?'#c5df87':'#87937a')}}
function benchState(event,elapsed){
 const dur=Math.max(3000,Number(event.duration)||24000),step=dur/3,t=wrap(elapsed,dur),turn=Math.min(2,Math.floor(t/step)),u=(t-turn*step)/step,lifter=turn,spot=(turn+1)%3,wait=(turn+2)%3;
 // A real role exchange. Each new role starts at the exact endpoint of its
 // previous role and walks by separate lanes around the station.
 const transition=turn>0&&u<.26,positions=[];
 positions[lifter]=transition?route([benchRoles[1],[310,168],[316,230],benchRoles[0]],u/.26):benchRoles[0].slice();
 positions[spot]=transition?route([benchRoles[2],[350,152],[174,152],benchRoles[1]],u/.26):benchRoles[1].slice();
 positions[wait]=transition?route([benchRoles[0],[314,260],benchRoles[2]],u/.26):benchRoles[2].slice();
 const lay=Math.min(ease((u-.26)/.095),ease((1-u)/.105)),phase=clamp((u-.38)/.49),pulses=phase*3;
 const rep=(1-Math.cos(2*Math.PI*pulses))/2;
 const pressY=187+8*rep,bx=231,by=lay>.96?pressY:187;
 const handXs=[238,225],hands=handXs.map(x=>[x,by+(x-bx)*12/27]);
 const rotation=-Math.PI/2*ease((lay-.20)/.80),hip=[lerp(positions[lifter][0],246,ease(lay/.7)),lerp(positions[lifter][1]-19,207,ease(lay/.7))];
 const pixel=1.14*1.5/2,transform=(x,y)=>[hip[0]+Math.cos(rotation)*(x-40)*pixel-Math.sin(rotation)*(y-73)*pixel,hip[1]+Math.sin(rotation)*(x-40)*pixel+Math.cos(rotation)*(y-73)*pixel];
 const shoulders=[transform(35,55),transform(48,56)],restHands=[transform(31,72),transform(50,72)],reach=ease((lay-.70)/.26),grips=hands.map((h,i)=>[lerp(restHands[i][0],h[0],reach),lerp(restHands[i][1],h[1],reach)]);
 const bent=ease(lay/.65),feetY=lerp(positions[lifter][1],231,bent),feetX=lerp(positions[lifter][0],263,bent);
 const knees=[[lerp(positions[lifter][0]-5,256,bent),lerp(positions[lifter][1]-9,215,bent)],[lerp(positions[lifter][0]+5,269,bent),lerp(positions[lifter][1]-8,216,bent)]];
 const ankles=[[feetX-5,feetY-4],[feetX+5,feetY-4]];
 return {turn,u,lifter,spot,wait,transition,positions,lay,phase,pulses,foot:[feetX,feetY],hip,rotation,reach,grips,knees,ankles,pressY,bx,by,hands,shoulders};

}
const pantsPalette={
 'ぶっち':{outline:'#29313d',dark:'#34465d',light:'#526886'},
 'たけっち':{outline:'#322c2d',dark:'#403536',light:'#5c4d4e'},
 'けつっち':{outline:'#282e3c',dark:'#394963',light:'#536c88'}
};
function drawBenchBody(c,P,event,idx,st){
 const name=event.names[idx],source=P.createFrame?.(name,'idle',0,1,1,'east'),art=st.reach>0?limbFrame(P,name):source;
 if(!art||!source)return;
 const pixel=1.14*1.5/2,cut=73,hip=st.hip,color=pantsPalette[name]||pantsPalette['ぶっち'];
 const hipPoints=[[hip[0]-3,hip[1]-1],[hip[0]+3,hip[1]+2]];
 for(let i=0;i<2;i++){
  const points=[hipPoints[i],st.knees[i],st.ankles[i]];
  for(let j=0;j<2;j++)pixelStroke(c,points[j],points[j+1],color.outline,i?7:6);
  for(let j=0;j<2;j++)pixelStroke(c,points[j],points[j+1],color.dark,i?5:4);
  if(i)for(let j=0;j<2;j++)pixelStroke(c,[points[j][0]-.9,points[j][1]-.8],[points[j+1][0]-.9,points[j+1][1]-.8],color.light,1.2);
 }
 // Keep the approved sprite's shoes and their planted floor coordinate.
 c.drawImage(source,0,88,80,8,st.foot[0]-40*pixel,st.foot[1]-8*pixel,80*pixel,8*pixel);
 c.save();c.translate(...hip);c.rotate(st.rotation);c.imageSmoothingEnabled=false;
 c.drawImage(art,0,0,80,cut,-40*pixel,-cut*pixel,80*pixel,cut*pixel);
 c.restore();
}
scenes.benchpress=(c,event,elapsed,P)=>{
 c.save();c.imageSmoothingEnabled=false;if(event.activityOnly)gymMat(c);else background(c,'gym',gymPaint);
 if(event.empty){benchProps(c);benchBack(c);barbell(c,231,187);if(!event.activityOnly)repLamps(c,0);c.restore();return;}
 const st=benchState(event,elapsed),{lifter,spot,wait,transition,positions,lay,pulses,bx,by,hands,shoulders,foot}=st;
 const drawMember=(idx,dir)=>actor(c,P,event,idx,transition?'walk':'idle',positions[idx][0],positions[idx][1],1.05,elapsed,dir);
 // Rear members and equipment; all positions are feet anchors.
 drawMember(spot,'east');
 benchProps(c);
 benchBack(c);
 if(lay<.04){
  barbell(c,bx,by);drawMember(lifter,transition?'east':'west');
 }else{
  const name=event.names[lifter],grips=st.grips;
  // Sit/lie against the bench with bent knees and planted feet, then reach
  // the bar continuously. The upper sprite pivots around the true hip.
  if(st.reach<=0)barbell(c,bx,by);
  if(st.reach>0)sleeve(c,name,shoulders[1],grips[1],-1,11,12,true);
  drawBenchBody(c,P,event,lifter,st);
  if(st.reach>0)sleeve(c,name,shoulders[0],grips[0],1,12,13);
  if(st.reach>0){barbell(c,bx,by);for(const h of grips)grip(c,h);}
 }
 drawMember(wait,'west');
 // A three-lamp rep indicator is integrated into the room, not a dialogue card.
 if(!event.activityOnly)repLamps(c,pulses);
 const labels=positions.map((p,i)=>i===lifter&&lay>.45?[226,252]:i===spot?[p[0],p[1]-76]:i===lifter?[p[0],p[1]+1]:[p[0],p[1]+19]);
 if(!event.hideLabels)for(let i=0;i<labels.length;i++){const [x,y]=labels[i];pill(c,x-42,Math.min(278,y),84,event.names[i])}
 c.restore();
};
function tree(c,x,y,scale){
 // Angular pixel-block trunk and layered crowns.
 const s=scale;R(c,x-3*s,y-30*s,6*s,30*s,'#7b6043');R(c,x-1*s,y-29*s,2*s,26*s,'#aa875a');
 const layers=[[-12,-31,22,16],[-19,-48,38,22],[-24,-66,45,27],[-12,-83,25,22]];
 for(const [dx,dy,w,h] of layers){
  poly(c,[[x+(dx+4)*s,y+(dy-3)*s],[x+(dx+w-5)*s,y+(dy-3)*s],[x+(dx+w)*s,y+(dy+3)*s],[x+(dx+w+2)*s,y+(dy+h-6)*s],[x+(dx+w-4)*s,y+(dy+h)*s],[x+(dx+2)*s,y+(dy+h)*s],[x+dx*s,y+(dy+h-5)*s],[x+dx*s,y+(dy+3)*s]],'#5c8257');
  R(c,x+(dx+6)*s,y+(dy+1)*s,(w-13)*s,3*s,'#8ba66a');
 }
}
function golfPaint(c){
 R(c,0,0,W,124,'#c2dbdf');
 for(const [x,y] of [[48,21],[247,37],[390,13]]){
  R(c,x,y+5,66,10,'#edf1df');R(c,x+10,y+1,42,15,'#edf1df');R(c,x+25,y-4,21,18,'#f5f1e3');
 }
 poly(c,[[0,92],[50,60],[100,78],[151,44],[215,75],[255,56],[313,82],[359,46],[414,64],[480,50],[480,142],[0,142]],'#a6bab0');
 poly(c,[[0,106],[75,77],[145,98],[223,71],[282,89],[339,77],[414,102],[480,75],[480,150],[0,150]],'#8aa78d');
 R(c,0,117,W,H-117,'#90aa66');
 for(let i=0;i<19;i++){
  const x=10+i*27,y=124+(i%3)*4;
  tree(c,x,y,.41+(i%4)*.07);
 }
 // Perspective fairway from tee to the distant putting area, cut in stripes.
 poly(c,[[164,117],[335,117],[398,178],[429,300],[47,300],[90,209],[126,158]],'#b4c987');
 const stripes=[
  [[164,117],[335,117],[350,132],[149,132]],
  [[137,145],[364,145],[380,164],[119,164]],
  [[107,182],[389,182],[400,202],[94,202]],
  [[84,223],[409,223],[419,252],[68,252]],
  [[58,278],[424,278],[429,300],[47,300]]
 ];
 for(const points of stripes)poly(c,points,'#a8c184');
 // Greens and fringe, pin line and little sand bunker.
 oval(c,354,159,62,24,'#7b9b68');oval(c,353,154,58,20,'#b8cf90');oval(c,351,151,43,14,'#c8d99f');
 oval(c,404,172,32,12,'#a8946b');oval(c,404,170,29,10,'#e5d2a0');R(c,391,166,13,1,'#f5e6b8');R(c,410,173,12,1,'#d4b77e');
 oval(c,348,153,6,2,'#495644');
 line(c,348,153,348,106,'#77664c',2);line(c,348,149,348,106,'#e2dfc4',1);
 poly(c,[[349,108],[373,114],[349,123]],'#ad6651');R(c,350,109,8,2,'#e6ad7b');
 // Shrubs frame the golf course while maintaining open view of the green.
 for(const [x,y,s] of [[30,192,.75],[449,195,.8],[466,183,.65],[15,230,.7]])tree(c,x,y,s);
 // Tee box with subtle outline and two engraved markers.
 poly(c,[[100,212],[257,212],[277,271],[77,271]],'#668858');
 poly(c,[[104,216],[253,216],[271,267],[84,267]],'#b6ca85');
 R(c,107,252,8,5,'#ac7456');R(c,108,252,6,1,'#e0aa7d');R(c,246,252,8,5,'#ac7456');R(c,247,252,6,1,'#e0aa7d');
 const rnd=rng(231);for(let i=0;i<300;i++){
  let x=Math.floor(rnd()*W),y=128+Math.floor(rnd()*170);
  if(y<170&&x>285&&x<433)continue;
  R(c,x,y,i%4===0?3:2,1,i%2?'#ffffff15':'#527d4b20');
 }
 // Small golf-bag rack and course sign on the fringe.
 R(c,48,220,3,27,'#775a41');R(c,33,205,33,17,'#65523d');R(c,35,207,29,13,'#eadcc0');
 c.fillStyle='#5c7653';c.font='bold 9px sans-serif';c.textAlign='center';c.fillText('GOLF',49,216);
}
function golfForeground(c){
 // Local green with pin, a small sand target, and tee markings only.
 // All other pixels remain transparent to show the separately authored lawn.
 oval(c,354,159,62,24,'#7b9b68');oval(c,353,154,58,20,'#b8cf90');oval(c,351,151,43,14,'#c8d99f');
 oval(c,404,172,32,12,'#a8946b');oval(c,404,170,29,10,'#e5d2a0');R(c,391,166,13,1,'#f5e6b8');R(c,410,173,12,1,'#d4b77e');
 oval(c,348,153,6,2,'#495644');
 line(c,348,153,348,106,'#77664c',2);line(c,348,149,348,106,'#e2dfc4',1);
 poly(c,[[349,108],[373,114],[349,123]],'#ad6651');R(c,350,109,8,2,'#e6ad7b');
 poly(c,[[100,212],[257,212],[277,271],[77,271]],'#668858');
 poly(c,[[104,216],[253,216],[271,267],[84,267]],'#b6ca85');
 R(c,107,252,8,5,'#ac7456');R(c,108,252,6,1,'#e0aa7d');R(c,246,252,8,5,'#ac7456');R(c,247,252,6,1,'#e0aa7d');
}
function bag(c,x,y){
 oval(c,x,y+3,14,5,'#4d63394a');line(c,x-6,y-42,x+3,y-3,'#abbaa7',3);
 line(c,x+1,y-46,x+7,y-5,'#a4aba2',3);R(c,x-8,y-45,12,4,'#515b50');R(c,x-1,y-49,10,4,'#55665a');
 poly(c,[[x-9,y-34],[x+9,y-34],[x+13,y],[x-13,y]],'#4e6555');
 R(c,x-8,y-34,17,5,'#d4bd8c');R(c,x-10,y-13,22,9,'#819584');R(c,x-4,y-12,8,3,'#b5c0aa');
}
function plazaGolfPaint(c){
 golfPaint(c);
 // No sky in the embedded plaza practice green. A hedge-framed miniature
 // lawn replaces the distant backdrop while the tee and green stay fixed.
 R(c,0,0,W,134,'#89a764');
 R(c,0,0,W,8,'#6e8c55');
 for(let y=10;y<134;y+=12)R(c,0,y,W,6,'#94af6e');
 for(let i=0;i<15;i++){
  const x=12+i*33;oval(c,x,19,19,13,'#52754e');oval(c,x-2,15,17,12,'#789a5f');oval(c,x-5,11,8,4,'#a1b77c');
  R(c,x-5,25,12,3,'#557c50');
 }
 for(const [x,y] of [[24,52],[456,52],[18,89],[462,89]]){
  oval(c,x,y,16,12,'#587e50');oval(c,x-2,y-3,13,10,'#8ba76a');
  for(let i=0;i<4;i++){R(c,x-6+i*4,y-4+(i%2)*6,2,2,'#f4d79b')}
 }
 poly(c,[[168,86],[315,86],[352,134],[147,134]],'#b5c987');
 R(c,173,91,136,5,'#a7c184');
 poly(c,[[160,121],[342,121],[352,134],[147,134]],'#a7c184');
 // Restore the pin so its upper part matches regular scene coordinates.
 line(c,348,153,348,106,'#77664c',2);line(c,348,149,348,106,'#e2dfc4',1);
 poly(c,[[349,108],[373,114],[349,123]],'#ad6651');R(c,350,109,8,2,'#e6ad7b');
}
/* Golf v55: an entirely new side-on swing. The authored path is the club
 * HEAD's projected sweep, not an angle spinning the club like a hammer.
 * Its 3D depth foreshortens the shaft while it travels behind the golfer.
 * Near the ball the path is a shallow horizontal arc with an exact tangent. */
const GOLF_SCALE=1.06,golfRoles=[[167,247],[88,241]],BALL=[218,249],IMPACT=.50;
const ADDRESS=[181,227],SWEEP_START=.465,SWEEP_END=.519;
const lerpPt=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
const sweepY=x=>BALL[1]-.0028*(x-BALL[0])**2;
function swingPoint(u){
 const keys=[
  // u, head, hands, body lean, hip shift, knee compression, shoulder turn.
  [0, BALL, ADDRESS, .12,-1,1.8,0],
  [.22,BALL,ADDRESS,.12,-1,1.8,0],
  [.285,[194,248],[172,226],.08,-1.6,1.5,-.25],
  [.335,[154,244],[166,223],.00,-2.8,.9,-.56],
  [.385,[121,210],[158,210],-.08,-3.1,.5,-.85],
  [.425,[126,180],[161,202],-.10,-3.4,.3,-1],
  [.445,[126,180],[161,202],-.07,-2.2,.6,-1],
  [.457,[129,216],[157,212],-.02,-.8,1,-.78],
  [SWEEP_START,[150,sweepY(150)],[159,218],.025,0,1.2,-.48],
  [.480,[177,sweepY(177)],[169,223],.09,1.4,1.7,-.12],
  [IMPACT,BALL,ADDRESS,.14,2.8,1.7,.42],
  [SWEEP_END,[232,sweepY(232)],[190,226],.22,4,1.25,.70],
  [.550,[229,204],[187,209],.17,4.2,.55,.93],
  [.585,[152,174],[165,205],.07,4.1,.15,1],
  [.685,[152,174],[165,205],.07,4.1,.15,1],
  [.770,[176,198],[170,216],.09,2.3,.75,.7],
  [.900,BALL,ADDRESS,.12,-1,1.8,0],
  [1,BALL,ADDRESS,.12,-1,1.8,0]
 ];
 let a=keys[0],b=keys[1];for(let i=1;i<keys.length;i++)if(u<=keys[i][0]){a=keys[i-1];b=keys[i];break;}
 const q=clamp((u-a[0])/(b[0]-a[0]));
 // Body/hand key poses soften their starts. The moving club tip has no
 // stop at the ball: the low swing is one continuous sweep, not a blow.
 const k=(u>=.457&&u<=SWEEP_END)?q:ease(q);
 let head=lerpPt(a[1],b[1],k),hand=lerpPt(a[2],b[2],k);
 if(u>=SWEEP_START&&u<=SWEEP_END){
  const x=u<=IMPACT?lerp(150,218,((u-SWEEP_START)/(IMPACT-SWEEP_START))**1.18):
    lerp(218,232,1-(1-(u-IMPACT)/(SWEEP_END-IMPACT))**1.35);
  head=[x,sweepY(x)];
 }
 const lean=lerp(a[3],b[3],k),hipShift=lerp(a[4],b[4],k),hipDrop=lerp(a[5],b[5],k),twist=lerp(a[6],b[6],k);
 const shaft=norm(head[0]-hand[0],head[1]-hand[1]),second=[hand[0]+shaft[0]*3,hand[1]+shaft[1]*3];
 const basePivot=[167,229],pivot=[basePivot[0]+hipShift,basePivot[1]+hipDrop];
 const transform=(x,y)=>[pivot[0]+Math.cos(lean)*(x-basePivot[0])-Math.sin(lean)*(y-basePivot[1]),pivot[1]+Math.sin(lean)*(x-basePivot[0])+Math.cos(lean)*(y-basePivot[1])];
 // The shoulders follow the torso's actual turn; shoulder art comes from the
 // corresponding original east/north/south sprite, never a fabricated torso.
 const shoulders=[transform(163+twist*1.6,215),transform(173+twist*1.6,216)];
 return {head,hand,second,shaft,shoulders,lean,basePivot,pivot,hipShift,hipDrop,twist,direction:twist<-.52?'north':twist>.58?'south':'east',sweep:u>=SWEEP_START&&u<=SWEEP_END};
}
function golfState(event,elapsed){
 const dur=Math.max(2000,Number(event.duration)||24000),step=dur/2,t=wrap(elapsed,dur),turn=Math.min(1,Math.floor(t/step)),u=(t-turn*step)/step;
 const swap=turn>0&&u<.20;
 const golfer=swap?route([golfRoles[1],[113,219],[167,223],golfRoles[0]],u/.20):golfRoles[0].slice();
 const buddy=swap?route([golfRoles[0],[162,268],[103,268],golfRoles[1]],u/.20):golfRoles[1].slice();
 const movement=swingPoint(u);
 let ball=BALL.slice(),base=BALL[1],flight=0;
 if(u>=IMPACT){flight=clamp((u-IMPACT)/.13);const q=ease(flight);base=lerp(BALL[1],153,q);ball=[lerp(BALL[0],348,q),base-38*Math.sin(Math.PI*flight)]}
 return {turn,u,swap,golfer,buddy,...movement,ball,base,flight,impact:Math.abs(u-IMPACT)<1e-6};
}
function drawGolfBody(c,P,event,idx,st,elapsed){
 const name=event.names[idx],east=limbFrame(P,name,'east'),turned=limbFrame(P,name,st.direction)||east;
 if(!east||!turned){actor(c,P,event,idx,'idle',...st.golfer,GOLF_SCALE,elapsed,'east');return}
 const pixel=GOLF_SCALE*1.5/2,x=167-40*pixel,y=247-95*pixel,cut=73,shoeTop=89;
 oval(c,167,247,15,3,'#4b66394a');
 // Separate the two original shoe/leg regions into a wider golf stance.
 // At the hip they meet seamlessly, and both sole contacts remain planted.
 for(let row=cut;row<96;row++){
  const w0=Math.max(0,(shoeTop-row)/(shoeTop-cut)),w1=Math.max(0,(shoeTop-row-1)/(shoeTop-cut)),spread=2.8*(1-w0);
  const y0=y+row*pixel+st.hipDrop*w0,y1=y+(row+1)*pixel+st.hipDrop*w1,h=Math.max(.3,y1-y0);
  c.drawImage(east,0,row,40,1,x+st.hipShift*w0-spread,y0,40*pixel,h);
  c.drawImage(east,40,row,40,1,x+40*pixel+st.hipShift*w0+spread,y0,40*pixel,h);
 }
 // Turn the torso using the original direction atlas (back at top, front
 // at release). The original face faces the ball and stays recognizable.
 c.save();c.translate(...st.pivot);c.rotate(st.lean);c.imageSmoothingEnabled=false;
 c.drawImage(turned,0,51,80,cut-51,x-st.basePivot[0],y+51*pixel-st.basePivot[1],80*pixel,(cut-51)*pixel);
 c.drawImage(east,0,0,80,52,x-st.basePivot[0],y-st.basePivot[1],80*pixel,52*pixel);
 c.restore();
}
function club(c,st){
 const [ux,uy]=st.shaft,[x,y]=st.hand,[ex,ey]=st.head;
 // Projected length changes naturally as the club travels around the
 // player. Grip is always at the hands; the head is always the swept tip.
 pixelStroke(c,[x,y],[ex,ey],'#515b51',3);pixelStroke(c,[x,y],[ex,ey],'#d4d7c4',1);
 // Small asymmetric iron blade (not a symmetric mallet). The sole reads
 // horizontally beside the ball during the low sweep and follows the shaft
 // in the lifted poses.
 if(ey>=244){
  const x=Math.round(ex),y=Math.round(ey);
  poly(c,[[x-6,y-2],[x-3,y-4],[x+1,y-3],[x+2,y],[x+1,y+1],[x-6,y+1]],'#3d4a41');
  R(c,x-4,y-2,5,1,'#94a498');R(c,x-5,y,6,1,'#607268');
 }else{
  const heel=[ex-uy*1.5,ey+ux*1.5],toe=[ex+uy*4,ey-ux*4];
  pixelStroke(c,heel,toe,'#3e4c43',3.6);pixelStroke(c,[heel[0]-.5,heel[1]-.5],[toe[0]-.5,toe[1]-.5],'#85958a',1.3);
 }
}
scenes.golf=(c,event,elapsed,P)=>{
 c.save();c.imageSmoothingEnabled=false;if(event.activityOnly)golfForeground(c);else background(c,event.inPlaza?'golfPlaza':'golf',event.inPlaza?plazaGolfPaint:golfPaint);
 bag(c,72,246);
 if(event.empty){c.restore();return;}
 const st=golfState(event,elapsed),{turn,u,swap,golfer,buddy,hand,second,shoulders,shaft,flight,ball,base}=st;
 actor(c,P,event,1-turn,swap?'walk':'idle',...buddy,1.03,elapsed,'east');
 if(swap){actor(c,P,event,turn,'walk',...golfer,GOLF_SCALE,elapsed,'east')}
 else{
  const name=event.names[turn];
  // Back sleeve, the actual body, near sleeve, then club and gripping hands.
  const behindShoulder=st.twist<-.52||st.twist>.86;
  if(behindShoulder)club(c,st);
  sleeve(c,name,shoulders[1],second,1,10.5,11.5,true);
  drawGolfBody(c,P,event,turn,st,elapsed);
  sleeve(c,name,shoulders[0],hand,1,11.5,12.5);
  if(!behindShoulder)club(c,st);
  grip(c,second,...shaft);grip(c,hand,...shaft);
  const [bx,by]=BALL;
  if(u<IMPACT){R(c,bx-1,by+2,2,4,'#d5bc87');oval(c,bx,by,3,3,'#e6eee1');R(c,bx-1,by-2,2,1,'#fff')}
  else{
   if(flight>0&&flight<.98){
    for(let i=1;i<=3;i++){const p=Math.max(0,flight-i*.025),px=lerp(bx,348,ease(p)),py=lerp(by,153,ease(p))-63*Math.sin(Math.PI*p);R(c,px,py,2,2,'#f6f3dc90')}
    oval(c,ball[0],base,4,1.6,'#63835444');
   }
   oval(c,...ball,flight>=1?2:3,flight>=1?2:3,'#f7f3d7');R(c,ball[0]-1,ball[1]-2,2,1,'#fff');
  }
  if(u>=IMPACT&&u<IMPACT+.022){const flare=Math.max(0,1-(u-IMPACT)/.022);if(flare>0){c.globalAlpha=flare;for(const [dx,dy] of [[8,-6],[12,-1],[-6,-9]])line(c,bx+dx,by+dy,bx+dx*1.5,by+dy*1.5,'#fff1a1',2);c.globalAlpha=1}}
 }
 if(!event.hideLabels){pill(c,golfer[0]-41,Math.min(278,golfer[1]+9),82,event.names[turn]);pill(c,buddy[0]-44,buddy[1]-76,88,event.names[1-turn])}
 c.restore();
};
// Pure geometry for deterministic contact and handoff regression tests.
scenes.sportGeometry={benchState,golfState,swingPoint,elbow,compactElbow};
})();
