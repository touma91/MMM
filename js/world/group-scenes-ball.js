/* Reusable sports equipment and original pixel animations. All positions
 * are local to an existing grass venue; no world state or terrain is changed.
 * Scene time determines the pose, contact geometry, and projectile together. */
(()=>{'use strict';
const scenes=window.GANISASU_GROUP_SCENES||(window.GANISASU_GROUP_SCENES={});
const W=480,H=300,clamp=t=>Math.max(0,Math.min(t,1)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const pt=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const R=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
const poly=(c,pts,col)=>{c.fillStyle=col;c.beginPath();c.moveTo(...pts[0]);pts.slice(1).forEach(p=>c.lineTo(...p));c.closePath();c.fill()};
const oval=(c,x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill()};
function line(c,a,b,col,w=1){const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))||1;for(let i=0;i<=n;i++)R(c,a[0]+dx*i/n-w/2,a[1]+dy*i/n-w/2,w,w,col)}
const names=(e,i)=>e.names[i],r=(e,i)=>({name:names(e,i),id:e.residents?.[i]||names(e,i),ai:{}});
function label(c,e,i,p){const x=p[0],y=Math.min(277,p[1]+9),w=78;R(c,x-w/2+2,y+2,w,18,'#423f3366');R(c,x-w/2,y,w,18,'#716045');R(c,x-w/2+1,y+1,w-2,16,'#fff5d6');c.fillStyle='#514533';c.font='bold 11px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(names(e,i),x,y+9,w-4)}
function grass(c){
 R(c,0,0,W,H,'#8cab6b');
 for(let y=0;y<H;y+=17){R(c,0,y,W,8,'#91ae70');for(let x=(y*17)%23;x<W;x+=23){R(c,x,y+3,3,1,'#73945e');R(c,x+9,y+10,5,1,'#a5be82')}}
 for(let x=10;x<W;x+=29){oval(c,x,17,18,12,'#577953');oval(c,x-2,14,14,10,'#73995e');R(c,x-6,9,9,3,'#97b477')}
}
const cachedFields=new Map();
function field(c,id,activityOnly,draw){
 const k=id+(activityOnly?':overlay':':full');
 if(typeof document==='undefined'){if(!activityOnly)grass(c);draw(c);return;}
 let a=cachedFields.get(k);if(!a){a=document.createElement('canvas');a.width=W;a.height=H;const g=a.getContext('2d');g.imageSmoothingEnabled=false;if(!activityOnly)grass(g);draw(g);cachedFields.set(k,a)}
 c.drawImage(a,0,0);
}
function soccerField(c){
 const corners=[[55,84],[425,84],[459,261],[21,261]];
 poly(c,corners,'#6c985f');poly(c,[[59,88],[421,88],[454,257],[26,257]],'#a3be79');
 for(let x=42;x<453;x+=57){const a=(x-21)/438,b=Math.min(1,a+.065);poly(c,[[mix(55,425,a),88],[mix(55,425,b),88],[mix(21,459,b),257],[mix(21,459,a),257]],'#94b173')}
 for(let y=96;y<255;y+=9)for(let x=37+(y%13);x<444;x+=19)if(x>mix(54,28,(y-88)/169)&&x<mix(425,454,(y-88)/169))R(c,x,y,3,1,(x+y)%3?'#b5c98c':'#83a365');
 corners.forEach((p,i)=>line(c,p,corners[(i+1)%4],'#f0edca',2));
 line(c,[240,84],[240,261],'#f0edca',2);
 c.strokeStyle='#f0edca';c.lineWidth=2;c.beginPath();c.ellipse(240,174,43,27,0,0,Math.PI*2);c.stroke();oval(c,240,174,3,2,'#e9e6c3');
 // Compact penalty markings and two portable, visibly netted goals.
 for(const side of [-1,1]){
  const x=side<0?53:427,dx=-side;line(c,[x,124],[x+dx*58,124],'#f0edca',2);line(c,[x+dx*58,124],[x+dx*71,222],'#f0edca',2);line(c,[x+dx*71,222],[x-side*11,222],'#f0edca',2);
  const front=x+side*10,back=front+side*15,top=128,base=194;
  poly(c,[[front,top],[back,top+7],[back,base+3],[front,base+16]],'#567f5d44');
  for(let y=top+8;y<=base;y+=7)line(c,[front,y],[back,y+7],'#dbe4c7a5');
  for(let v=0;v<=15;v+=5)line(c,[front+side*v,top+v*.45],[front+side*v,base+16-v*.85],'#e2ebd2a0');
  for(const [a,b] of [[[front,top],[front,base+16]],[[front,top],[back,top+7]],[[back,top+7],[back,base+3]],[[front,base+16],[back,base+3]]]){line(c,a,b,'#657966',4);line(c,a,b,'#faf0d8',2)}
 }
}
function football(c,x,y,z=0,spin=0){oval(c,x,y+4,7,2.5,'#506b4566');y-=z;oval(c,x,y,6,6,'#546451');oval(c,x,y,5,5,'#f8f0d7');const a=spin*.003;poly(c,Array.from({length:5},(_,i)=>[x+2.7*Math.cos(a+i*Math.PI*2/5),y+2.7*Math.sin(a+i*Math.PI*2/5)]),'#404c46');for(let i=0;i<3;i++){let p=a+i*2.094;R(c,x+4*Math.cos(p)-1,y+4*Math.sin(p)-1,2,2,'#798379')}R(c,x-2,y-3,2,1,'#fffdf1')}
const soccerPos=i=>i%2===0?[[116,183],[365,213]]:[[126,216],[353,180]];
const soccerContact=(positions,idx)=>[positions[idx][0]+(idx===0?1:-1)*22,positions[idx][1]-4];
function soccerState(e,elapsed){
 const duration=Math.max(8000,Number(e.duration)||24000),period=duration/6,t=Math.max(0,Math.min(duration-.001,elapsed)),hit=Math.floor(t/period),p=(t-hit*period)/period,from=hit%2,to=1-from;
 const start=soccerPos(hit),end=soccerPos(hit+1),positions=start.map((a,i)=>pt(a,end[i],smooth((p-(i===from?.30:.05))/(i===from?.58:.78))));
 // The passer's planted foot stays at impact until followthrough finishes.
 const ballStart=soccerContact(start,from),ballEnd=soccerContact(end,to),flight=clamp(p/.84),ball=pt(ballStart,ballEnd,flight),height=6*Math.sin(Math.PI*flight)*Math.sin(Math.PI*flight);
 // Near-side foot is the authored running frame with a toe extended.
 const kick=p<.14||p>.94,run=positions.map((_,i)=>i===from?p>.30&&p<.88:p>.05&&p<.83);
 const receive=p>=.84;
 return {hit,p,from,to,positions,ball,ballStart,ballEnd,height,kick,run,receive};
}
function actor(c,P,e,i,pose,p,t,dir,scale=1.18,stepDistance){return P.draw(c,r(e,i),pose,p[0],p[1],{scale,stamp:t,direction:dir,facing:dir==='west'?-1:1,stepDistance})}
// Use the actual full-body running sprite as a small, grounded soccer
// strike. No extra legs, large vector limbs, or change to the original face.
function soccerKick(c,P,e,i,p,side,t,force){
 const dir=side===1?'east':'west',frame=P.createFrame?.(names(e,i),'walk',3,side,1,dir);
 if(!frame){actor(c,P,e,i,'walk',p,t,dir);return}
 const k=1.18*1.5/(frame.height/48),w=frame.width*k,h=frame.height*k;
 oval(c,p[0],p[1],13,3,'#516d4660');
 // Rotate slightly around the planted foot for weight transfer on the kick.
 c.save();c.translate(p[0],p[1]);c.rotate(side*.085*force);c.drawImage(frame,-w/2,-h+1,w,h);c.restore();
}
scenes.soccer=(c,e,t,P)=>{
 c.save();c.imageSmoothingEnabled=false;field(c,'soccer',e.activityOnly,soccerField);
 if(!e.empty){
  const st=soccerState(e,t);
  // Players keep their own lane and alternate passes, with the receiver moving
  // to meet the ball before the next strike. Draw by foot depth.
  const sorted=[0,1].sort((i,j)=>st.positions[i][1]-st.positions[j][1]);
  for(const i of sorted){
   const side=i===0?1:-1,force=i===st.from&&st.p<.18?1-st.p/.18:0;
   if(force>0)soccerKick(c,P,e,i,st.positions[i],side,t,force);
   else actor(c,P,e,i,st.run[i]?'walk':'idle',st.positions[i],t,side===1?'east':'west',1.18,st.run[i]?Math.floor(t/35)*4:undefined);
  }
  football(c,...st.ball,st.height,t);
  if(!e.hideLabels)for(let i=0;i<2;i++)label(c,e,i,st.positions[i]);
 }
 c.restore();
};

function tennisCourt(c){
 // Free-standing portable court is a temporary green practice surface.
 const corners=[[57,72],[423,72],[455,270],[25,270]];
 poly(c,corners,'#557c61');poly(c,[[61,76],[419,76],[450,265],[30,265]],'#8baf81');
 poly(c,[[82,91],[398,91],[424,250],[56,250]],'#779e77');
 for(let y=93;y<250;y+=9)for(let x=63+(y%8);x<417;x+=15)if(x>=mix(82,56,(y-91)/159)&&x<=mix(398,424,(y-91)/159))R(c,x,y,4,1,'#9ab689');
 const outline=[[82,91],[398,91],[424,250],[56,250]];outline.forEach((p,i)=>line(c,p,outline[(i+1)%4],'#e9e7c5',2));
 for(const x of [159,321])line(c,[x,91],[240+(x-240)*1.16,250],'#e9e7c5',2);
 line(c,[240,92],[240,250],'#e9e7c5',2);line(c,[159,171],[321,171],'#e9e7c5',2);
 for(let y=100;y<256;y+=13){R(c,28,y,3,1,'#6a8f62');R(c,448,y,3,1,'#6a8f62')}
}
function net(c){
 // The net runs in depth, perpendicular to the side-on rally.
 poly(c,[[230,66],[251,66],[251,248],[230,248]],'#506e5c35');
 for(let y=72;y<247;y+=7)line(c,[236,y],[245,y+2],'#cad5bcaa',1);
 for(let x=236;x<246;x+=3)line(c,[x,65],[x,251],'#dce2c6ab',1);
 line(c,[235,67],[245,67],'#f1e6cc',3);line(c,[235,249],[245,249],'#e4dac0',3);
 line(c,[235,67],[235,249],'#e8e7c8',2);line(c,[245,67],[245,249],'#6f8170',2);
 R(c,233,64,5,18,'#616a5e');R(c,234,64,3,14,'#c1b8a5');R(c,242,239,6,20,'#586858');R(c,243,239,3,17,'#b4bea8');
}
const tennisColors={ 'かずきっち':['#302d2d','#49403d','#6c6057'],'とりごん':['#2b2b2d','#3c3839','#645d59'],'ととっち':['#65554a','#c3b097','#e1c9aa'],'くろっち':['#211c20','#3d353b','#5c5055'] };
const armCache=new WeakMap();
function trimmed(P,name){
 let map=armCache.get(P);if(!map){map=new Map;armCache.set(P,map)}if(map.has(name))return map.get(name);
 const art=P.createFrame?.(name,'idle',0,1,1,'east');if(!art||typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=art.width;c.height=art.height;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(art,0,0);
 // East view's near arm is on the left. Preserve the original face, collar,
 // far sleeve, torso, and both legs while replacing this one active sleeve.
 const sx=c.width/80,sy=c.height/96;
 g.clearRect(0,55*sy,35*sx,22*sy);
 map.set(name,c);return c;
}
const SCALE=1.14,px=SCALE*1.5/2;
function tennisSwing(p,side,phase){
 // Compact forehand, from backswing to contact to upward followthrough.
 const d=clamp(phase),amp=Math.sin(Math.PI*d),ready=phase<0,angle=ready?-.33:mix(2.00,-1.40,d),
 shoulder=[p[0]-side*4,p[1]-32],
 grip=[shoulder[0]+side*(ready?10:5+13*amp),shoulder[1]+(ready?10:8-4*amp)],
 elbow=[mix(shoulder[0],grip[0],.43)-side*1.8,mix(shoulder[1],grip[1],.5)+6],
 tip=[grip[0]+side*27*Math.cos(angle),grip[1]+27*Math.sin(angle)],
 contact=[tip[0]+side*6*Math.cos(angle),tip[1]+6*Math.sin(angle)];
 return {shoulder,grip,elbow,tip,contact,angle};
}
const contactPhase=.72;
const hitSequence=[0,1,3,2,0,2,3,1];
const sideFor=i=>i===0||i===3?1:-1;
const pos=hit=>{
 const n=((hit%8)+8)%8, striker=hitSequence[n];
 // Four players have two distinct lanes per side, with a small grounded
 // approach on the next strike. Keep the opposite side of the net clear.
 const lanes=[[118,153],[355,153],[355,231],[118,231]];
 return lanes.map((p,i)=>[p[0]+(i===striker?sideFor(i)*12:0),p[1]+(i===striker?(i===0||i===1?7:-7):0)]);
};
function tennisHeight(t){const bounce=.72;if(t<=bounce){const u=t/bounce;return 30*(1-u)+110*u*(1-u)}const u=(t-bounce)/(1-bounce);return 30*u+34*u*(1-u)}
function tennisImpact(hit){const idx=hitSequence[((hit%8)+8)%8],position=pos(hit)[idx],side=sideFor(idx),sw=tennisSwing(position,side,contactPhase);return sw.contact;}
function tennisState(e,elapsed){
 const duration=Math.max(8000,Number(e.duration)||24000),period=duration/8,t=Math.max(0,Math.min(duration-.001,elapsed)),hit=Math.floor(t/period),p=(t-hit*period)/period,from=hitSequence[hit],to=hitSequence[(hit+1)%8];
 const before=pos(hit),after=pos(hit+1),positions=before.map((q,i)=>pt(q,after[i],smooth((p-(i===from?.20:.05))/(i===from?.61:.78))));
 const a=tennisImpact(hit),b=tennisImpact(hit+1),flight=clamp(p),ball=pt(a,b,flight),
 // The ball travels spatially above the net; landing shadow follows court
 // depth and remains on the ground. No artificial stop at the net.
 height=tennisHeight(flight),ballDraw=[ball[0],ball[1]+30-height],swings=positions.map((q,i)=>{
   const side=sideFor(i),ready=tennisSwing(q,side,-1);let phase=-1,blend=1;
   if(i===from&&p<.22){phase=mix(contactPhase,1,smooth(p/.17));blend=1-smooth((p-.12)/.10);}
   else if(i===to&&p>.62){phase=mix(.04,contactPhase,smooth((p-.72)/.28));blend=smooth((p-.62)/.10);}
   if(phase<0)return ready;const hit=tennisSwing(q,side,phase);
   if(blend>=1)return hit;
   const shoulder=pt(ready.shoulder,hit.shoulder,blend),grip=pt(ready.grip,hit.grip,blend),elbow=pt(ready.elbow,hit.elbow,blend),angle=mix(ready.angle,hit.angle,blend),tip=[grip[0]+side*27*Math.cos(angle),grip[1]+27*Math.sin(angle)],contact=[tip[0]+side*6*Math.cos(angle),tip[1]+6*Math.sin(angle)];return {shoulder,grip,elbow,angle,tip,contact};
 });
 const run=positions.map((_,i)=>Math.hypot(after[i][0]-before[i][0],after[i][1]-before[i][1])>1&&(i===from?p>.2&&p<.81:p>.05&&p<.83));
 return {hit,p,from,to,positions,ball,ballDraw,height,swings,a,b,run};
}
function racket(c,s,side){
 const g=s.grip,o=s.tip,a=s.angle,ax=side*Math.cos(a),ay=Math.sin(a),nx=-ay*side,ny=Math.cos(a);
 line(c,g,[o[0]-ax*6,o[1]-ay*6],'#496253',3);
 line(c,g,[g[0]+ax*8,g[1]+ay*8],'#745a46',4);
 line(c,[g[0]+ax*2,g[1]+ay*2],[g[0]+ax*8,g[1]+ay*8],'#b8926a',1);
 const shape=Array.from({length:12},(_,i)=>{const t=i*Math.PI/6;return [o[0]+ax*Math.cos(t)*10+nx*Math.sin(t)*6,o[1]+ay*Math.cos(t)*10+ny*Math.sin(t)*6]});
 poly(c,shape,'#5d735e');poly(c,shape.map(q=>pt(q,o,.19)),'#f0e5c3');poly(c,shape.map(q=>pt(q,o,.33)),'#8a9d82');
 for(let j=-2;j<=2;j++){const a0=[o[0]+nx*j*1.4-ax*6,o[1]+ny*j*1.4-ay*6],a1=[o[0]+nx*j*1.4+ax*6,o[1]+ny*j*1.4+ay*6];line(c,a0,a1,'#d7ddc5',1);}
 for(let j=-2;j<=2;j++)line(c,[o[0]+ax*j*2.2-nx*3.4,o[1]+ay*j*2.2-ny*3.4],[o[0]+ax*j*2.2+nx*3.4,o[1]+ay*j*2.2+ny*3.4],'#d7ddc5',1);
}
function tennisPlayer(c,P,e,i,p,s,side,t,walking){
 const arm=trimmed(P,names(e,i)),col=tennisColors[names(e,i)]||tennisColors['かずきっち'];
 if(arm){
  oval(c,p[0],p[1],13,3,'#54734c66');
  c.save();c.translate(...p);c.scale(side,1);const k=SCALE*1.5/(arm.height/48);
  if(walking){
   const step=P.createFrame?.(names(e,i),'walk',Math.floor(t/155)%4,1,1,'east'),cut=Math.round(arm.height*73/96),top=-arm.height*k+1;
   if(step){c.drawImage(arm,0,0,arm.width,cut,-arm.width*k/2,top,arm.width*k,cut*k);c.drawImage(step,0,cut,step.width,step.height-cut,-step.width*k/2,top+cut*k,step.width*k,(step.height-cut)*k);}
   else c.drawImage(arm,-arm.width*k/2,top,arm.width*k,arm.height*k);
  }else c.drawImage(arm,-arm.width*k/2,-arm.height*k+1,arm.width*k,arm.height*k);
  c.restore();
 }else actor(c,P,e,i,walking?'walk':'idle',p,t,side===1?'east':'west',SCALE);
 // Forearm length follows the compact, jointed grip; only one active arm.
 for(const [w,co] of [[6,col[0]],[4,col[1]],[1.5,col[2]]]){line(c,s.shoulder,s.elbow,co,w);line(c,s.elbow,s.grip,co,w)}
 racket(c,s,side);R(c,s.grip[0]-2,s.grip[1]-2,5,5,'#946d4c');R(c,s.grip[0]-1,s.grip[1]-1,3,3,names(e,i)==='くろっち'?'#d79a70':'#ebba93');
}
function tennisBall(c,st){
 const [x,y]=st.ballDraw;oval(c,st.ball[0],st.ball[1]+30,4,2,'#51684e70');
 oval(c,x,y,4,4,'#5b7043');oval(c,x,y,3.3,3.3,'#e2e781');R(c,x-1,y-2,3,1,'#ffffca');
 if(st.height>8){const p=Math.max(0,st.p-.03),q=pt(st.a,st.b,p);line(c,[q[0],q[1]+30-tennisHeight(p)],[x,y],'#fff7c766',1)}
 if(Math.abs(st.p-.72)<.018){for(const dx of [-1,1])line(c,[x+dx*5,y+2],[x+dx*9,y-2],'#e0e696',1)}
}
scenes.tennis=(c,e,t,P)=>{
 c.save();c.imageSmoothingEnabled=false;field(c,'tennis',e.activityOnly,tennisCourt);
 if(e.empty){net(c);c.restore();return}
 const st=tennisState(e,t);
 for(const i of [1,2].sort((a,b)=>st.positions[a][1]-st.positions[b][1]))tennisPlayer(c,P,e,i,st.positions[i],st.swings[i],-1,t,st.run[i]);
 net(c);
 for(const i of [0,3].sort((a,b)=>st.positions[a][1]-st.positions[b][1]))tennisPlayer(c,P,e,i,st.positions[i],st.swings[i],1,t,st.run[i]);
 tennisBall(c,st);
 if(!e.hideLabels)for(let i=0;i<4;i++)label(c,e,i,st.positions[i]);
 c.restore();
};
// Keep geometry exported only for deterministic regression tests.
scenes.ballGeometry={soccerState,tennisState,tennisSwing,tennisImpact};
})();
