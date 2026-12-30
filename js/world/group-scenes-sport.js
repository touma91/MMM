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
  R(c,x,y-29,8,32,'#3f4b47');R(c,x+2,y-29,2,29,'#7b897e');
  R(c,x-13,y+3,33,5,'#414e48');R(c,x-12,y+3,31,1,'#8d9b8c');
 }
 line(c,170,229,280,234,'#536259',5);
 // Rear rack upright and hooks are behind the lying resident.
 for(const x of [157,294]){
  R(c,x,171,9,66,'#424f49');R(c,x+2,172,2,63,'#98a497');
  for(let i=0;i<5;i++)R(c,x+5,180+i*8,2,2,'#293631');
  R(c,x-5,235,18,5,'#56645c');R(c,x-4,235,17,1,'#a0ab99');
  R(c,x-4,178,16,5,'#424f49');R(c,x-3,177,14,2,'#98a497');
 }
 // The bench pad is rendered behind the character so the feet land on it.
 R(c,159,202,127,12,'#2e3b39');R(c,159,202,127,3,'#789080');R(c,163,205,119,6,'#4d655b');
 R(c,162,214,120,3,'#33423d');
}
function actor(c,P,event,idx,pose,x,y,scale,elapsed,direction='south',extra={}){
 const r={name:event.names[idx],id:event.residents?.[idx]??event.names[idx],ai:{}};
 return P.draw(c,r,pose,x,y,{scale,stamp:elapsed,direction,facing:direction==='west'?-1:1,...extra});
}
function pill(c,x,y,w,text){
 R(c,x+2,y+2,w,18,'#473c3530');R(c,x,y,w,18,'#644f37');R(c,x+1,y+1,w-2,16,'#fff4d7');
 c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#554c3e';c.fillText(text,x+w/2,y+9,w-4);
}
function barbell(c,x,y){
 // Weight bar is held over the chest; collars and thick plates have depth.
 line(c,x-53,y+4,x+53,y-4,'#31403b',5);line(c,x-53,y+3,x+53,y-5,'#c4c8b4',2);
 for(const [side,yy] of [[-1,y+4],[1,y-4]]){
  const px=x+side*46;
  for(let i=0;i<2;i++){
   const p=px+side*i*5;oval(c,p,yy,5,14,'#303d39');oval(c,p-side*1,yy-1,4,11,'#718279');
   R(c,p-side*1,yy-10,2,4,'#adbaab');
  }
  R(c,px-side*7,yy-4,4,8,'#a6af9f');
 }
}
const wrap=(t,d)=>Math.max(0,Math.min(t,d-1));
scenes.benchpress=(c,event,elapsed,P)=>{
 c.save();c.imageSmoothingEnabled=false;
 background(c,'gym',gymPaint);
 const dur=Math.max(3000,Number(event.duration)||24000),step=dur/3,t=wrap(elapsed,dur),turn=Math.min(2,Math.floor(t/step)),u=(t-turn*step)/step;
 const lifter=turn,spot=(turn+1)%3,wait=(turn+2)%3;
 // A short handoff lets the three residents exchange roles without leaving
 // the station. Active lifter settles before starting the first repetition.
 const settle=ease(Math.min(u/.17,(1-u)/.13)),lay=ease(Math.min(u/.12,(1-u)/.10)),phase=clamp((u-.17)/.70),pulses=phase*3;
 const rep=(1-Math.cos(2*Math.PI*pulses))/2;
 const pressY=Math.round(lerp(177,179-22*rep,lay));
 // Spectator and spotter: silhouettes retain the authored clothing.
 actor(c,P,event,spot,'idle',174,174,1.05,elapsed,'east');
 const waitingX=lerp(385,355,settle);
 actor(c,P,event,wait,u<.15||u>.89?'walk':'idle',waitingX,248,1.02,elapsed,'west');
 // Towel and bottle near the waiting friend.
 R(c,370,257,23,9,'#e8e7d2');R(c,373,259,20,2,'#b8c7b4');R(c,375,261,14,1,'#d2d6c6');
 R(c,402,240,8,17,'#5b8179');R(c,403,242,6,13,'#9eb8aa');R(c,403,236,6,4,'#e7e2cf');
 benchBack(c);
 // Lay the existing full-body sprite along the padded bench. Rotation is
 // centred at the feet and the torso remains on its own authored silhouette.
 c.save();c.translate(lerp(285,273,lay),lerp(239,200,lay));c.rotate(-Math.PI/2*lay);
 actor(c,P,event,lifter,'idle',0,0,1.42,elapsed,'east');c.restore();
 // Pixel arms pivot at the chest and follow the visible bar. They're drawn
 // in outline first, then skin/trim to read at phone scale.
 const bx=222,by=pressY;
 const shoulders=[[216,193],[230,193]],hands=[[203,by+2],[241,by-2]];
 if(lay>.90){
 shoulders.forEach(([sx,sy],i)=>{
   const [hx,hy]=hands[i],ex=lerp(sx,hx,.62)+(i?5:-5)*(1-rep),ey=lerp(sy,hy,.62)+3;
   line(c,sx,sy,ex,ey,'#8f674e',6);line(c,ex,ey,hx,hy,'#91694f',6);
   line(c,sx,sy,ex,ey,'#e2be98',4);line(c,ex,ey,hx,hy,'#edc7a1',4);
 });
 }
 barbell(c,bx,by);
 if(lay>.90)for(const [hx,hy] of hands){R(c,hx-2,hy-3,5,6,'#eac4a1');R(c,hx,hy+1,3,2,'#a9785e')}
 // Authentic repetitions are represented visually by three lamps. Minimal
 // nameplates appear only within the scene, no artificial spoken lines.
 for(let i=0;i<3;i++){R(c,240+i*18,110,12,7,'#65644d');R(c,241+i*18,111,10,5,i<Math.floor(pulses+1e-4)?'#c5df87':'#87937a')}
 pill(c,169,252,106,event.names[lifter]);pill(c,128,92,94,event.names[spot]);pill(c,321,263,96,event.names[wait]);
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
function bag(c,x,y){
 oval(c,x,y+3,14,5,'#4d63394a');line(c,x-6,y-42,x+3,y-3,'#abbaa7',3);
 line(c,x+1,y-46,x+7,y-5,'#a4aba2',3);R(c,x-8,y-45,12,4,'#515b50');R(c,x-1,y-49,10,4,'#55665a');
 poly(c,[[x-9,y-34],[x+9,y-34],[x+13,y],[x-13,y]],'#4e6555');
 R(c,x-8,y-34,17,5,'#d4bd8c');R(c,x-10,y-13,22,9,'#819584');R(c,x-4,y-12,8,3,'#b5c0aa');
}
function club(c,x,y,angle){
 const lx=Math.cos(angle),ly=Math.sin(angle),length=46;
 const ex=x+lx*length,ey=y+ly*length;
 line(c,x,y,ex,ey,'#555b4f',3);line(c,x,y,ex,ey,'#d1d2b8',1);
 line(c,ex,ey,ex+ly*10,ey-lx*10,'#46534b',5);line(c,ex,ey,ex+ly*9,ey-lx*9,'#98a594',2);
}
scenes.golf=(c,event,elapsed,P)=>{
 c.save();c.imageSmoothingEnabled=false;background(c,'golf',golfPaint);
 const dur=Math.max(2000,Number(event.duration)||24000),step=dur/2,t=wrap(elapsed,dur),turn=Math.min(1,Math.floor(t/step)),u=(t-turn*step)/step;
 const swingAt=.43,wind=ease((u-.14)/.24),follow=ease((u-swingAt)/.12),returnToRest=ease((u-.62)/.19);
 const lean=(-.13*wind+.32*follow)*(1-returnToRest);
 // Distinct tee time: buddy watches each drive, then characters exchange.
 bag(c,72,246);
 actor(c,P,event,1-turn,u<.10||u>.91?'walk':'idle',88+8*ease(u/.14),241,1.03,elapsed,'east');
 // Golfer keeps their feet planted; torso turns only during the swing.
 c.save();c.translate(167,247);c.rotate(lean);
 actor(c,P,event,turn,'idle',0,0,1.35,elapsed,'east');c.restore();
 // Club rotates from address at the ball to backswing and follow-through.
 const a0=.80,back=-2.40,forward=-.75;
 let angle=u<swingAt?lerp(a0,back,wind):lerp(back,forward,follow);
 angle=lerp(angle,a0,returnToRest);
 const hx=184+lean*10,hy=214-6*Math.abs(Math.sin(angle));
 line(c,176,209,hx,hy,'#996f54',6);line(c,176,209,hx,hy,'#e0b996',4);
 club(c,hx,hy,angle);R(c,hx-2,hy-3,5,5,'#e9c39e');
 const bx=218,by=250;
 if(u<swingAt){
  R(c,bx-1,by+2,2,4,'#d5bc87');oval(c,bx,by,3,3,'#e6eee1');R(c,bx-1,by-2,2,1,'#fff');
 }else{
  const flight=clamp((u-swingAt)/.38),q=ease(flight);
  const x=lerp(bx,348,q),base=lerp(by,153,q),y=base-80*Math.sin(Math.PI*flight);
  if(flight>0&&flight<.98){
   for(let i=1;i<=3;i++){const p=Math.max(0,flight-i*.025),px=lerp(bx,348,ease(p)),py=lerp(by,153,ease(p))-80*Math.sin(Math.PI*p);R(c,px,py,2,2,'#f6f3dc90')}
   oval(c,x,base,4,1.6,'#63835444');
  }
  oval(c,x,y,flight>=1?2:3,flight>=1?2:3,'#f7f3d7');R(c,x-1,y-2,2,1,'#fff');
 }
 if(u>.37&&u<.58){
  // A brief accent at contact (not a spoken bubble).
  const flare=Math.max(0,1-Math.abs(u-swingAt)/.08);
  if(flare>0){c.globalAlpha=flare;for(const [dx,dy] of [[8,-6],[12,-1],[-6,-9]])line(c,218+dx,250+dy,218+dx*1.5,250+dy*1.5,'#fff1a1',2);c.globalAlpha=1}
 }
 pill(c,128,260,81,event.names[turn]);pill(c,49,156,88,event.names[1-turn]);
 c.restore();
};
})();
