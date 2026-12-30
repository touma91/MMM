/* Original pixel-room scenes. 480 x 300 logical pixels; stateless from time.
 * The characters' approved sprite atlas remains the sole source of resident art.
 */
(()=>{'use strict';
const scenes=window.GANISASU_GROUP_SCENES||(window.GANISASU_GROUP_SCENES={});
const I='#493c32',C='#f9e7b9',W='#b98555',D='#765339',G='#466651',L='#8a9d72';
const rect=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
function poly(c,pts,f){c.fillStyle=f;c.beginPath();c.moveTo(Math.round(pts[0][0]),Math.round(pts[0][1]));for(let k=1;k<pts.length;k++)c.lineTo(Math.round(pts[k][0]),Math.round(pts[k][1]));c.closePath();c.fill();}
function box(c,x,y,w,h,f,edge=I,shine=null){rect(c,x,y,w,h,edge);rect(c,x+2,y+2,w-4,h-4,f);if(shine)rect(c,x+2,y+2,w-4,2,shine);}
function text(c,s,x,y,size=11,color=I,align='center'){c.fillStyle=color;c.font=`bold ${size}px sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function line(c,x,y,X,Y,f,w=2){c.strokeStyle=f;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();}
function oval(c,x,y,rx,ry,f){c.fillStyle=f;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function sparkle(c,x,y,f='#fff2b7'){rect(c,x-1,y-4,2,8,f);rect(c,x-4,y-1,8,2,f);}
function wood(c,x,y,w,h,step=14){rect(c,x,y,w,h,'#ae7b50');for(let row=0;row<Math.ceil(h/step);row++){let yy=y+row*step;rect(c,x,yy,w,Math.min(step-1,h-row*step),['#bc8b59','#c49360','#af7c50'][row%3]);rect(c,x,yy,w,1,'#dfaf76');for(let xx=x+((row%2)*30);xx<x+w;xx+=64){rect(c,xx,yy+2,1,Math.min(step-3,h-row*step-2),'#9c6e4a');if(xx+16<x+w)rect(c,xx+7,yy+5,17,1,'#d2a16b');}}}
function plant(c,x,y,s=1){const r=(a,b,w,h,f)=>rect(c,x+a*s,y+b*s,w*s,h*s,f);r(-10,-3,20,3,'#80533b');r(-8,0,16,13,'#ad6548');r(-6,1,3,10,'#d68a59');r(6,1,2,11,'#744a37');r(-4,-22,2,20,'#54664a');r(-13,-18,9,5,'#527854');r(-17,-15,9,4,'#7b995c');r(-9,-27,7,6,'#688a52');r(-5,-32,6,7,'#b8bc71');r(0,-25,11,7,'#5d8753');r(4,-19,10,5,'#819b59');r(10,-21,7,4,'#b1bd71');r(-4,-15,10,5,'#526d4b');}
function panel(c,title,x,y,w){box(c,x,y,w,22,'#4b6851','#314c39','#80916a');text(c,title,x+w/2,y+12,12,'#fff1c8');}
// Force an authored reach/bite phase without changing shared renderer code.
// Each frame follows the exact sprite hand, never a fabricated head/body pose.
function resident(c,event,i,pose,x,y,hipY,elapsed,P,facing=1,scale=1.8,phase=null){
 const name=event.names[i],id=String(event.residents?.[i]??`${name}-${i}`),r={name,id,ai:{startedAt:0}};
 let stamp=Math.max(0,elapsed);if(phase!==null&&typeof P.mealPhase==='function')stamp+=270*((phase-P.mealPhase(r,stamp)+8)%8);
 return P.draw(c,r,pose,x,y,{scale,stamp,direction:pose==='idle'?'south':facing>0?'east':'west',facing,hipX:x,hipY,roomSeat:pose!=='idle',tone:'cafe'});
}
const rim=['#b55c47','#627f85','#d0ad59','#7a9466','#a27882'],fish=['#d77958','#cb5148','#edcb66','#78533e','#e8a08a'];
function nigiri(c,x,y,kind=0,size=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(size,size);rect(c,-3,-3,7,5,'#f5ead2');rect(c,-2,1,5,1,'#e1cca2');rect(c,-4,-5,9,3,fish[kind%5]);rect(c,-3,-5,5,1,'#ffe5b3');if(kind%5===2)rect(c,0,-5,2,6,'#425e42');if(kind%5===3)rect(c,-3,-4,7,1,'#ae8662');c.restore();}
function plate(c,x,y,kind=0,empty=false,scale=1,pieces=2){c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);poly(c,[[-13,0],[-10,-5],[10,-5],[13,0],[10,6],[-10,6]],'#674c39');poly(c,[[-11,-1],[-9,-4],[9,-4],[11,-1],[9,4],[-9,4]],rim[kind%5]);rect(c,-6,-3,12,1,'#f5dfba');if(!empty){for(let k of pieces===1?[0]:[-5,4])nigiri(c,k,-2,kind,.9);}c.restore();}
function tea(c,x,y){oval(c,x,y+5,7,3,'#75573e');box(c,x-5,y-10,10,14,'#799064','#48634f','#d4d9a3');rect(c,x-3,y-9,6,2,'#5c724a');rect(c,x-2,y-7,2,8,'#9bb073');}
function lantern(c,x,y){rect(c,x-1,0,2,y,'#856949');box(c,x-13,y,26,23,'#d38557','#8c4b38','#f9ca7d');for(let i=0;i<3;i++)rect(c,x-11,y+6+i*5,22,1,'#ac6447');rect(c,x-12,y-3,24,4,'#694b37');rect(c,x-9,y+22,18,3,'#694b37');}
function chair(c,x,hip,child=false){const h=child?23:30,y=hip-h,w=child?43:54;box(c,x-w/2,y,w,h+11,'#805b45','#604534','#ad835a');box(c,x-w/2+3,y+3,w-6,h-2,'#c98c58','#956244','#e6b479');rect(c,x-w/2+3,y+h-1,w-6,7,'#ce9e67');rect(c,x-w/2+6,hip+11,5,28,'#795538');rect(c,x+w/2-11,hip+11,5,28,'#795538');if(child)box(c,x-18,hip+5,36,7,'#c89b61','#816043','#eed295');}
function sushi(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;
 // A map-panel caller already supplies the independently rendered room.
 if(!e.activityOnly){
 // Cream shop wall, faux timber beams, tiled kitchen window and menu art.
 rect(c,0,0,480,300,'#e5cda2');rect(c,0,0,480,9,'#795439');rect(c,0,9,480,3,'#cf9f67');
 for(let y=18;y<94;y+=16){rect(c,0,y,480,1,'#d9bf90');for(let x=(y/16%2)*35;x<480;x+=72)rect(c,x,y+2,1,9,'#dac299');}
 for(let x of [0,470]){rect(c,x,8,10,110,'#93633f');rect(c,x+1,8,2,110,'#bb8754');}
 lantern(c,35,20);lantern(c,445,20);
 box(c,68,18,89,58,'#67856d','#725338','#d0d9ae');rect(c,74,24,75,43,'#aec3a9');rect(c,109,23,4,47,'#725338');rect(c,74,43,75,3,'#725338');rect(c,76,26,29,15,'#dce0b9');rect(c,115,48,32,17,'#d3d5a2');
 // Menu sign and little sushi illustrations.
 panel(c,'回 転 寿 司',169,15,142);
 box(c,175,41,130,44,'#fbefca','#ad8051','#fffae2');for(let i=0;i<4;i++){let x=192+i*31;plate(c,x,58,i,false,.75);rect(c,x-9,72,18,2,'#b08a63');rect(c,x-6,76,12,1,'#c39c72');}
 box(c,323,18,89,63,'#a57147','#694936','#d2a06c');rect(c,329,23,77,52,'#d8ba8b');for(let i=0;i<3;i++){rect(c,329,39+i*16,77,3,'#79573b');for(let j=0;j<4;j++){let x=335+j*18,y=25+i*16;box(c,x,y,13,13,['#f1ddae','#e6bd92','#b5ba9b'][i],'#917555','#fff5d2');rect(c,x+4,y+3,5,2,'#bf9b75');}}
 rect(c,0,89,480,7,'#8e5e3e');rect(c,0,90,480,2,'#c89155');
 for(let y=98;y<156;y+=13){rect(c,0,y,480,12,y%2?'#c5ac83':'#cbb58d');for(let x=(y%2)*32;x<480;x+=64)rect(c,x,y,1,12,'#b29b78');}
 plant(c,44,101,.8);plant(c,435,101,.8);
 // Chairs and actual reach geometry: the belt is one hand-length away.
 wood(c,0,151,480,149,16);rect(c,0,151,480,3,'#9d714d');
 }
 const xs=[120,239,358],hips=[178,178,176],faces=[1,-1,-1],scales=[1.72,1.72,1.85];
 // Atlas hand anchors (in scene px, relative to each hip): reach and bite.
 const reach=[[40,-19],[37,-20],[26,-16]],bite=[[26,-17],[25,-17],[17,-14]],short=[[32,-10],[29,-10],[22,-9]];
 const empty=e.empty===true,now=empty?0:Math.max(0,t),cycle=6000,speed=18;
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 const mod=(n,d)=>((n%d)+d)%d;
 const beltX=(stamp,i)=>mod(i*52+Math.floor(stamp/speed),572)-26;
 const target=i=>Math.round(xs[i]+faces[i]*reach[i][0]);
 // Compute an actual upcoming plate arrival, not a nearest-plate teleport.
 // Removed plates remain missing until their belt slot wraps offscreen.
 const plans=[],taken=new Map();
 if(!empty)for(let k=0;k<=Math.floor(now/cycle);k++){
  const i=k%3,minimum=k*cycle+300,px=target(i);let best=null;
  for(let id=0;id<11;id++){
   const required=mod(px+26-id*52,572),start=Math.ceil(Math.max(minimum,taken.get(id)||0)/speed),wait=mod(required-mod(start,572),572),at=(start+wait)*speed;
   if(!best||at<best.at)best={id,i,at,px};
  }
  if(best.at>=(k+1)*cycle-2400)continue;
  best.returnAt=best.at+(572-(px+26))*speed;
  taken.set(best.id,best.returnAt);plans.push(best);
 }
 const plan=plans.find(p=>now>=p.at-210&&now<p.at+2350),d=plan?now-plan.at:-10000;
 const phaseFor=()=>d<-90?1:d<330?2:d<525?1:d<760?0:d<920?1:d<1090?2:d<1350?3:d<1610?1:d<1740?2:d<2000?3:0;
 for(let i=0;i<3;i++)chair(c,xs[i],hips[i],i===2);
 // The rear countertop is narrow in perspective, with enough clearance
 // for hands and plates. Its front lip covers laps, never heads or arms.
 poly(c,[[18,165],[462,165],[471,192],[9,192]],'#684b37');poly(c,[[22,163],[458,163],[468,189],[12,189]],'#e3b57a');
 poly(c,[[22,165],[458,165],[462,170],[18,170]],'#f0cc96');
 for(let x=34;x<451;x+=30)rect(c,x,172,17,1,'#ce9b64');
 if(!empty)for(let i=0;i<3;i++){
  const phase=plan?.i===i?phaseFor():0;
  // A small forward lean rotates about the seated hip, not the chair. It
  // lowers the reaching palm onto the arriving plate without sliding feet.
  const tilt=plan?.i===i&&d>=-210&&d<525?faces[i]*.30*ease((d+210)/210)*(1-ease(Math.max(0,d-120)/405)):0;
  c.save();c.translate(xs[i],hips[i]);c.rotate(tilt);c.translate(-xs[i],-hips[i]);
  resident(c,e,i,phase?'eat':'seat',xs[i],hips[i]+30,hips[i],now,P,faces[i],scales[i],phase);c.restore();
 }
 // Foreground countertop lip is drawn after the actors, hiding laps only.
 poly(c,[[18,183],[462,183],[468,189],[12,189]],'#e3b57a');rect(c,18,183,444,2,'#f4ca93');
 for(let i=0;i<3;i++){
  const x=xs[i],f=faces[i];tea(c,x-f*44,177);
  // Resting chopsticks stay clear of the reaching hand and the child's cup.
  const sx=x-f*20;rect(c,sx-10,179,20,2,'#77553c');rect(c,sx-10,181,20,1,'#ba8f64');
  const count=plans.filter(p=>p.i===i&&now>=p.at+2350).length;
  for(let k=0;k<Math.min(4,count);k++)plate(c,x-f*29,181-k*3,k+i,true,.68);
 }
 // Actual continuous circulation, with absent picked slots till offscreen reset.
 rect(c,0,188,480,58,'#684934');rect(c,0,188,480,2,'#9b7959');rect(c,0,190,480,30,'#35483e');rect(c,0,192,480,24,'#65796c');
 c.save();c.beginPath();c.rect(0,188,480,31);c.clip();const beltOffset=Math.floor(now/speed)%26;
 for(let x=-26-beltOffset;x<506;x+=26){rect(c,x,192,2,24,'#4b6157');rect(c,x+3,193,1,21,'#809184');}
 for(let i=0;i<11;i++){if(plans.some(p=>p.id===i&&now>=p.at&&now<p.returnAt))continue;plate(c,beltX(now,i),197,i%5,false,.88);}c.restore();
 rect(c,0,218,480,4,'#c2ceaf');rect(c,0,223,480,5,'#a8a995');rect(c,0,228,480,59,'#795235');rect(c,0,228,480,3,'#c39155');
 for(let x=9;x<480;x+=47){box(c,x,235,36,35,'#a3764b','#65452f','#bb8f5b');rect(c,x+12,242,12,2,'#cba574');}
 rect(c,0,287,480,13,'#5b493b');for(let x=16;x<480;x+=40)rect(c,x,290,22,2,'#7e6850');
 // The plate is picked up precisely at its belt crossing. The reach pose
 // already touches the plate's destination; it slides straight towards the
 // diner, then the sushi moves from plate to the actual hand and mouth.
 if(plan&&d>=0){
  const i=plan.i,x=xs[i],f=faces[i],h=hips[i],px=plan.px,size=i===2?.68:.84;
  const lift=ease(d/330),plateY=197-25*lift;
  const stored=ease((d-2070)/280),sx=px+(x-f*29-px)*stored,sy=plateY+(181-plateY)*stored;
  const pieces=d<1090?2:d<1740?1:0;
  plate(c,sx,sy,plan.id,pieces===0,.88+(size-.88)*lift,pieces);
  // A single small bite rides the original hand. Once at the mouth it
  // disappears; the child gets a properly scaled bite instead of a full plate.
  if((d>=1060&&d<1170)||(d>=1710&&d<1820)){const hnd=phaseFor()===2?reach[i]:bite[i],hx=x+f*hnd[0],hy=h+hnd[1];
   nigiri(c,hx+f*2,hy-2,plan.id,i===2?.47:.57);
  }
 }
 // Streaming/sushi backgrounds remain identical when their venue is empty.

 c.restore();
}
function shelf(c,x,y,w){box(c,x,y,w,7,'#a7794c','#69513b','#d2a06b');for(let j=0;j<4;j++)box(c,x+5+j*14,y-22+(j%2)*4,10,22-(j%2)*4,['#a36a58','#9dad7a','#d5ae72','#758d83'][j],'#5e523d','#e6cb9b');plant(c,x+w-14,y-4,.58);}
function foam(c,x,y,w,h){box(c,x,y,w,h,'#778779','#556358','#98a58c');for(let yy=y+4;yy<y+h-4;yy+=8)for(let xx=x+4;xx<x+w-3;xx+=8){const f=((xx-x)+(yy-y))%16?'#879384':'#63766a';rect(c,xx,yy,6,6,f);rect(c,xx,yy,6,1,'#97a38f');}}
function microphone(c,x,y,active,face=1){c.save();c.translate(x,y);c.scale(-face,1);rect(c,-1,-23,3,23,'#6d5c4d');rect(c,-7,-2,14,3,'#695844');line(c,0,-23,6,-32,'#4b4740',3);box(c,1,-38,12,8,'#43534d','#3f4139','#89978b');rect(c,10,-35,2,2,active?'#e49a70':'#698675');c.restore();}
function ring(c,x,y){line(c,x,y+21,x,y+74,'#544d41',3);line(c,x,y+65,x-13,y+81,'#544d41',3);line(c,x,y+65,x+13,y+81,'#544d41',3);oval(c,x,y,23,27,'#5d594c');oval(c,x,y,19,23,'#fff5c7');oval(c,x,y,13,17,'#d9d5a6');oval(c,x,y,11,15,'#a8b393');rect(c,x-3,y+26,6,5,'#6b6252');}
function stream(c,e,t,P){
 const empty=e.empty===true;t=empty?0:Math.max(0,t);
 c.save();c.imageSmoothingEnabled=false;
 // Intimate imitation studio, wooden floor, cream painted walls, cozy green accent.
 if(!e.activityOnly){
 rect(c,0,0,480,300,'#d5d6b6');rect(c,0,0,480,9,'#755a45');rect(c,0,9,480,2,'#bca67e');
 for(let x=0;x<480;x+=24){rect(c,x,13,1,126,'#c7c9a8');rect(c,x+2,14,1,126,'#dde0be');}
 rect(c,0,126,480,8,'#775b40');rect(c,0,127,480,2,'#b68d5e');wood(c,0,134,480,166,18);
 // Rug with contrasting border and fabric pattern.
 poly(c,[[78,145],[408,145],[463,290],[14,290]],'#886c50');poly(c,[[84,148],[402,148],[453,284],[24,284]],'#9eaf8b');poly(c,[[91,155],[395,155],[438,277],[38,277]],'#718c73');
 for(let y=161;y<277;y+=12)for(let x=58;x<424;x+=16){if(x>82-(y-154)*.28&&x<400+(y-154)*.28)rect(c,x,y,4,2,'#84977c');}
 shelf(c,20,64,107);shelf(c,351,64,107);
 foam(c,140,19,52,72);foam(c,288,19,52,72);
 // Framed fictitious streaming channel sign (no real channel/account).
 box(c,200,22,80,28,'#435c49','#5e513d','#7e956c');rect(c,208,31,8,8,empty?'#778479':'#c26a50');rect(c,210,33,4,4,empty?'#a2a998':'#f6d79d');text(c,empty?'STUDIO':'ON AIR',247,37,12,'#f3e4ab');
 box(c,212,59,58,36,'#ece3bc','#7b694f','#fff2ce');rect(c,218,65,46,23,'#c2c9a0');poly(c,[[220,86],[234,70],[244,81],[252,73],[262,86]],'#79916f');rect(c,216,90,46,2,'#ac986f');
 // Hanging lights and studio recording lamps.
 for(let j=0;j<9;j++){let x=135+j*26,y=8+Math.round(Math.sin(j*Math.PI/8)*10);rect(c,x,y,19,1,'#9e815e');rect(c,x+8,y,2,4,'#867452');rect(c,x+6,y+3,6,5,j%3===0?'#deb875':'#f5d99f');}
 plant(c,443,165,1.1);box(c,11,173,53,43,'#90734f','#72583d','#be9465');rect(c,17,181,41,4,'#d0b67f');rect(c,17,197,41,4,'#d0b67f');
 }
 // Freestanding ring light is activity equipment, not wall decoration.
 ring(c,48,111);
 const spoken=window.GANISASU_GROUP_EVENTS?.streamLine(e,t);const active=spoken?.index??Math.floor(t/3600)%2,phase=spoken?(t%4000)/4000:(t%3600)/3600;const xs=[170,298],hy=172;
 for(let i=0;i<2;i++)chair(c,xs[i],hy,false);
 // Desk top behind actors so the arm/face remains visible above the foreground edge.
 poly(c,[[96,174],[382,174],[405,210],[75,210]],'#6e503a');poly(c,[[100,172],[378,172],[400,204],[80,204]],'#d5a56b');poly(c,[[102,175],[376,175],[382,179],[98,179]],'#ebc48d');
 if(!empty)for(let i=0;i<2;i++){
  const isActive=i===active,face=i===0?1:-1;
  // Authored open hand reaches (phases 1 & 2) read as speaking; deliberately
  // exclude phases 3/4, which bring the hand to the mouth like eating.
  const gestures=[0,1,2,2,1,0,1,0,2,1,0,0];
  const gesture=isActive?gestures[Math.floor(phase*gestures.length)]:phase>.77&&phase<.86?1:0;
  resident(c,e,i,gesture?'eat':'seat',xs[i],hy+30,hy,t,P,face,1.88,gesture);
  // Small level signal near the microphone, not unexplained flying particles.
  if(isActive&&phase>.08&&phase<.9){const off=Math.floor(t/160)%4;for(let j=0;j<3;j++)rect(c,xs[i]+face*(34+4*j),116-j*4,2,3+((off+j)%3)*3,['#edc373','#90a675','#ead6a1'][j]);}
 }
 // Foreground surface occludes the hosts' laps. Their hands stay above it.
 poly(c,[[94,183],[384,183],[400,204],[80,204]],'#d5a56b');rect(c,94,183,290,2,'#ebc48d');
 for(let i=0;i<2;i++)microphone(c,xs[i]+(i===0?1:-1)*46,191,!empty&&i===active,i===0?1:-1);
 // The laptop is facing the characters, camera stands on the viewer side.
 poly(c,[[211,170],[254,170],[260,191],[205,191]],'#534f45');poly(c,[[214,173],[251,173],[255,188],[209,188]],'#7e8c7b');rect(c,221,176,23,2,'#b3bc9d');rect(c,229,181,8,5,'#4d6c52');poly(c,[[205,191],[260,191],[270,198],[195,198]],'#79766b');rect(c,205,194,50,2,'#b5b2a3');
 // Tea, note cards and playful streaming-room light indicators.
 tea(c,113,194);tea(c,367,194);box(c,326,194,24,9,'#f4e4bd','#bb9c6c','#fff2d2');rect(c,330,197,12,1,'#a5916b');
 rect(c,76,205,329,6,'#b28554');rect(c,76,211,329,11,'#89643f');rect(c,80,211,321,3,'#ae8050');rect(c,93,222,9,40,'#75543c');rect(c,377,222,9,40,'#75543c');rect(c,95,224,3,37,'#ab8156');rect(c,379,224,3,37,'#ab8156');
 // Foreground small filming camera aimed at the hosts. Its recording lamp
 // blinks while the on-screen level meters respond to whichever host speaks.
 const cx=240,cy=235;poly(c,[[cx-4,cy+17],[cx+4,cy+17],[cx+25,287],[cx+18,287]],'#534a3d');poly(c,[[cx-4,cy+17],[cx+1,cy+17],[cx-23,287],[cx-30,287]],'#534a3d');rect(c,cx-2,cy+12,4,49,'#594e40');rect(c,cx-10,cy+13,20,5,'#776955');
 box(c,cx-21,cy-6,42,24,'#54685d','#3f4b43','#8e9a86');box(c,cx-13,cy-16,26,10,'#4e6257','#3d493e','#91a28e');box(c,cx+20,cy-2,25,16,'#334b40','#414a3e','#9fb095');rect(c,cx+24,cy+2,17,8,'#829987');
 if(!empty)for(let j=0;j<4;j++){let h=2+(Math.floor(t/160+j*2)%5);rect(c,cx+25+j*3,cy+10-h,2,h,'#d4dca5');}
 rect(c,cx-14,cy-2,5,5,!empty&&Math.floor(t/520)%2?'#dc795b':'#8d6855');rect(c,cx-6,cy+7,13,4,'#8c9e89');
 // The fictional mini broadcast reacts visibly: two discrete cut-in symbols.
 if(!empty&&phase>.70&&phase<.97){const px=xs[active]+(active?37:-38),py=79;sparkle(c,px,py,'#f8e6a7');sparkle(c,px+8,py+8,'#f6c975');}
 c.restore();
}
scenes.sushi=sushi;scenes.stream=stream;
})();
