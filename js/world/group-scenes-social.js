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
function resident(c,event,i,pose,x,y,hipY,elapsed,P,facing=1,scale=1.8){const name=event.names[i],id=String(event.residents?.[i]??`${name}-${i}`);return P.draw(c,{name,id,ai:{startedAt:0}},pose,x,y,{scale,stamp:elapsed,direction:pose==='idle'?'south':facing>0?'east':'west',facing,hipX:x,hipY,roomSeat:pose!=='idle',tone:'cafe'});}
function plate(c,x,y,kind=0,empty=false,scale=1){c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);const rim=['#b55c47','#627f85','#d0ad59','#7a9466','#a27882'][kind%5];poly(c,[[-13,0],[-10,-5],[10,-5],[13,0],[10,6],[-10,6]],'#674c39');poly(c,[[-11,-1],[-9,-4],[9,-4],[11,-1],[9,4],[-9,4]],rim);rect(c,-6,-3,12,1,'#f5dfba');if(!empty){for(let k of [-5,4]){rect(c,k-3,-5,7,5,'#f5ead2');rect(c,k-2,-1,5,1,'#e1cca2');const top=['#d77958','#cb5148','#edcb66','#78533e','#e8a08a'][kind%5];rect(c,k-4,-7,9,3,top);rect(c,k-3,-7,5,1,'#ffe5b3');if(kind%5===2)rect(c,k,-7,2,6,'#425e42');if(kind%5===3)rect(c,k-3,-6,7,1,'#ae8662');}}c.restore();}
function tea(c,x,y){oval(c,x,y+5,7,3,'#75573e');box(c,x-5,y-10,10,14,'#799064','#48634f','#d4d9a3');rect(c,x-3,y-9,6,2,'#5c724a');rect(c,x-2,y-7,2,8,'#9bb073');}
function lantern(c,x,y){rect(c,x-1,0,2,y,'#856949');box(c,x-13,y,26,23,'#d38557','#8c4b38','#f9ca7d');for(let i=0;i<3;i++)rect(c,x-11,y+6+i*5,22,1,'#ac6447');rect(c,x-12,y-3,24,4,'#694b37');rect(c,x-9,y+22,18,3,'#694b37');}
function chair(c,x,hip,child=false){const h=child?23:30,y=hip-h,w=child?43:54;box(c,x-w/2,y,w,h+11,'#805b45','#604534','#ad835a');box(c,x-w/2+3,y+3,w-6,h-2,'#c98c58','#956244','#e6b479');rect(c,x-w/2+3,y+h-1,w-6,7,'#ce9e67');rect(c,x-w/2+6,hip+11,5,28,'#795538');rect(c,x+w/2-11,hip+11,5,28,'#795538');if(child)box(c,x-18,hip+5,36,7,'#c89b61','#816043','#eed295');}
function sushi(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;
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
 // Floor behind chairs. Shared counter (seen from conveyor side).
 wood(c,0,151,480,149,16);rect(c,0,151,480,3,'#9d714d');
 const xs=[120,239,358],hips=[180,180,177];
 for(let i=0;i<3;i++)chair(c,xs[i],hips[i],i===2);
 // Far counter top and tea nook, all individual places.
 poly(c,[[18,173],[462,173],[477,218],[3,218]],'#684b37');poly(c,[[22,171],[458,171],[471,214],[9,214]],'#e3b57a');
 poly(c,[[22,174],[458,174],[464,180],[16,180]],'#f0cc96');
 for(let x=34;x<451;x+=30)rect(c,x,185,17,1,'#ce9b64');
 // Moving dishes on the belt; a serving is lifted onto the matching tray.
 const cycle=4800,idx=Math.floor(t/cycle)%3,q=(t%cycle)/cycle,beltOffset=Math.floor(t/38)%52;
 const tx=xs[idx]+(idx===1?-39:38),launch=Math.floor(t/cycle)*cycle+cycle*.14;
 const beltX=(stamp,i)=>((i*52+Math.floor(stamp/38))%572+572)%572-26;
 let pickId=0;for(let i=1;i<11;i++)if(Math.abs(beltX(launch,i)-tx)<Math.abs(beltX(launch,pickId)-tx))pickId=i;
 // Three diners, one picking each cycle, staggered bites using authored poses.
 for(let i=0;i<3;i++){
  const face=i===1?-1:1,pick=i===idx&&q>.12&&q<.84,eat=pick&&q>.36;
  const bx=xs[i],hy=hips[i];resident(c,e,i,eat?'eat':'seat',bx,hy+32,hy,t,P,face,i===2?1.85:1.72);
 }
 // Front counter occludes legs and seat, leaving hands, shoulders and faces.
 poly(c,[[18,183],[462,183],[471,214],[9,214]],'#e3b57a');rect(c,18,183,444,2,'#f4ca93');
 for(let x=34;x<451;x+=30)rect(c,x,201,17,1,'#ce9b64');
 for(let i=0;i<3;i++){const x=xs[i];rect(c,x-48,210,96,2,'#c99a64');tea(c,x-46,192);rect(c,x+20,198,26,2,'#77553c');rect(c,x+20,200,26,1,'#ba8f64');}
 for(let i=0;i<3;i++){const face=i===1?-1:1,eat=i===idx&&q>.36&&q<.84,bx=xs[i];const dx=bx+(face===1?38:-39),dy=193;
  const orderCount=Math.floor((Math.floor(t/cycle)+3-i)/3);
  const stack=Math.min(4,Math.max(0,orderCount-1));for(let k=0;k<stack;k++)plate(c,bx-29,205-k*3,k+i,true,.72);
  if(i!==idx||q>=.35){plate(c,dx,dy,i===idx?pickId:i+Math.floor(t/cycle),i===idx&&q>.82,.86);}
  if(eat&&q>.54&&q<.74){let k=Math.floor(t/180)%3;for(let j=0;j<=k;j++)sparkle(c,bx+20+j*5,121-j*5,'#eebd68');}
 }
 // Belt has deliberate layering so plates remain visible, with return band.
 rect(c,0,217,480,48,'#684934');rect(c,0,219,480,3,'#9b7959');rect(c,0,223,480,32,'#35483e');rect(c,0,225,480,26,'#65796c');
 c.save();c.beginPath();c.rect(0,224,480,28);c.clip();for(let x=-52-beltOffset;x<530;x+=26){rect(c,x,225,2,26,'#4b6157');rect(c,x+3,226,1,23,'#809184');}for(let i=0;i<11;i++){if(i===pickId&&q>.14&&q<.35)continue;plate(c,beltX(t,i),237,i%5,i===pickId&&q>=.35,1.03);}c.restore();
 rect(c,0,252,480,4,'#c2ceaf');rect(c,0,257,480,5,'#a8a995');rect(c,0,262,480,25,'#795235');rect(c,0,262,480,3,'#c39155');for(let x=9;x<480;x+=47){box(c,x,268,36,15,'#a3764b','#65452f','#bb8f5b');}
 rect(c,0,287,480,13,'#5b493b');for(let x=16;x<480;x+=40)rect(c,x,290,22,2,'#7e6850');
 // The selected plate visibly travels out of the moving belt onto the counter.
 if(q>.14&&q<.35){const v=(q-.14)/.21,py=237-44*v,px=beltX(launch,pickId)*(1-v)+tx*v;plate(c,px,py,pickId,false,.86);if(v>.5)sparkle(c,px+13,py-9,'#fff0c7');}
 // Plates at service positions, face names kept as part of existing UI rather than overlays.
 c.restore();
}
function shelf(c,x,y,w){box(c,x,y,w,7,'#a7794c','#69513b','#d2a06b');for(let j=0;j<4;j++)box(c,x+5+j*14,y-22+(j%2)*4,10,22-(j%2)*4,['#a36a58','#9dad7a','#d5ae72','#758d83'][j],'#5e523d','#e6cb9b');plant(c,x+w-14,y-4,.58);}
function foam(c,x,y,w,h){box(c,x,y,w,h,'#778779','#556358','#98a58c');for(let yy=y+4;yy<y+h-4;yy+=8)for(let xx=x+4;xx<x+w-3;xx+=8){const f=((xx-x)+(yy-y))%16?'#879384':'#63766a';rect(c,xx,yy,6,6,f);rect(c,xx,yy,6,1,'#97a38f');}}
function microphone(c,x,y,active){rect(c,x-1,y-16,3,16,'#6d5c4d');rect(c,x-7,y-2,14,3,'#695844');line(c,x,y-16,x+6,y-24,'#4b4740',3);box(c,x+1,y-30,12,8,'#43534d','#3f4139','#89978b');rect(c,x+10,y-27,2,2,active?'#e49a70':'#698675');}
function ring(c,x,y){line(c,x,y+21,x,y+74,'#544d41',3);line(c,x,y+65,x-13,y+81,'#544d41',3);line(c,x,y+65,x+13,y+81,'#544d41',3);oval(c,x,y,23,27,'#5d594c');oval(c,x,y,19,23,'#fff5c7');oval(c,x,y,13,17,'#d9d5a6');oval(c,x,y,11,15,'#a8b393');rect(c,x-3,y+26,6,5,'#6b6252');}
function stream(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;
 // Intimate imitation studio, wooden floor, cream painted walls, cozy green accent.
 rect(c,0,0,480,300,'#d5d6b6');rect(c,0,0,480,9,'#755a45');rect(c,0,9,480,2,'#bca67e');
 for(let x=0;x<480;x+=24){rect(c,x,13,1,126,'#c7c9a8');rect(c,x+2,14,1,126,'#dde0be');}
 rect(c,0,126,480,8,'#775b40');rect(c,0,127,480,2,'#b68d5e');wood(c,0,134,480,166,18);
 // Rug with contrasting border and fabric pattern.
 poly(c,[[78,145],[408,145],[463,290],[14,290]],'#886c50');poly(c,[[84,148],[402,148],[453,284],[24,284]],'#9eaf8b');poly(c,[[91,155],[395,155],[438,277],[38,277]],'#718c73');
 for(let y=161;y<277;y+=12)for(let x=58;x<424;x+=16){if(x>82-(y-154)*.28&&x<400+(y-154)*.28)rect(c,x,y,4,2,'#84977c');}
 shelf(c,20,64,107);shelf(c,351,64,107);
 foam(c,140,19,52,72);foam(c,288,19,52,72);
 // Framed fictitious streaming channel sign (no real channel/account).
 box(c,200,22,80,28,'#435c49','#5e513d','#7e956c');rect(c,208,31,8,8,'#c26a50');rect(c,210,33,4,4,'#f6d79d');text(c,'ON AIR',247,37,12,'#f3e4ab');
 box(c,212,59,58,36,'#ece3bc','#7b694f','#fff2ce');rect(c,218,65,46,23,'#c2c9a0');poly(c,[[220,86],[234,70],[244,81],[252,73],[262,86]],'#79916f');rect(c,216,90,46,2,'#ac986f');
 // Hanging lights and studio recording lamps.
 for(let j=0;j<9;j++){let x=135+j*26,y=8+Math.round(Math.sin(j*Math.PI/8)*10);rect(c,x,y,19,1,'#9e815e');rect(c,x+8,y,2,4,'#867452');rect(c,x+6,y+3,6,5,j%3===0?'#deb875':'#f5d99f');}
 ring(c,48,111);plant(c,443,165,1.1);box(c,11,173,53,43,'#90734f','#72583d','#be9465');rect(c,17,181,41,4,'#d0b67f');rect(c,17,197,41,4,'#d0b67f');
 const active=Math.floor(t/3600)%2,phase=(t%3600)/3600;const xs=[170,298],hy=172;
 for(let i=0;i<2;i++)chair(c,xs[i],hy,false);
 // Desk top behind actors so the arm/face remains visible above the foreground edge.
 poly(c,[[96,174],[382,174],[405,210],[75,210]],'#6e503a');poly(c,[[100,172],[378,172],[400,204],[80,204]],'#d5a56b');poly(c,[[102,175],[376,175],[382,179],[98,179]],'#ebc48d');
 for(let i=0;i<2;i++){
  let isActive=i===active,face=i===0?1:-1;
  // The approved reach pose doubles as a seated speaking gesture with a
  // stationary microphone stand. The listening host remains seated.
  resident(c,e,i,isActive&&phase>.12&&phase<.85?'eat':'seat',xs[i],hy+30,hy,t+(i*170),P,face,1.88);
  if(isActive&&phase>.09&&phase<.9){let off=Math.floor(t/160)%4;for(let j=0;j<3;j++)rect(c,xs[i]+face*(30+5*j),91-j*5,3,5+((off+j)%3)*4,['#edc373','#90a675','#ead6a1'][j]);}
 }
 // Foreground surface occludes the hosts' laps. Their hands stay above it.
 poly(c,[[94,183],[384,183],[400,204],[80,204]],'#d5a56b');rect(c,94,183,290,2,'#ebc48d');
 for(let i=0;i<2;i++)microphone(c,xs[i]+(i===0?1:-1)*38,191,i===active);
 // The laptop is facing the characters, camera stands on the viewer side.
 poly(c,[[211,170],[254,170],[260,191],[205,191]],'#534f45');poly(c,[[214,173],[251,173],[255,188],[209,188]],'#7e8c7b');rect(c,221,176,23,2,'#b3bc9d');rect(c,229,181,8,5,'#4d6c52');poly(c,[[205,191],[260,191],[270,198],[195,198]],'#79766b');rect(c,205,194,50,2,'#b5b2a3');
 // Tea, note cards and playful streaming-room light indicators.
 tea(c,113,194);tea(c,367,194);box(c,326,194,24,9,'#f4e4bd','#bb9c6c','#fff2d2');rect(c,330,197,12,1,'#a5916b');
 rect(c,76,205,329,6,'#b28554');rect(c,76,211,329,11,'#89643f');rect(c,80,211,321,3,'#ae8050');rect(c,93,222,9,40,'#75543c');rect(c,377,222,9,40,'#75543c');rect(c,95,224,3,37,'#ab8156');rect(c,379,224,3,37,'#ab8156');
 // Foreground small filming camera aimed at the hosts. Its recording lamp
 // blinks while the on-screen level meters respond to whichever host speaks.
 const cx=240,cy=235;poly(c,[[cx-4,cy+17],[cx+4,cy+17],[cx+25,287],[cx+18,287]],'#534a3d');poly(c,[[cx-4,cy+17],[cx+1,cy+17],[cx-23,287],[cx-30,287]],'#534a3d');rect(c,cx-2,cy+12,4,49,'#594e40');rect(c,cx-10,cy+13,20,5,'#776955');
 box(c,cx-21,cy-6,42,24,'#54685d','#3f4b43','#8e9a86');box(c,cx-13,cy-16,26,10,'#4e6257','#3d493e','#91a28e');box(c,cx+20,cy-2,25,16,'#334b40','#414a3e','#9fb095');rect(c,cx+24,cy+2,17,8,'#829987');
 for(let j=0;j<4;j++){let h=2+(Math.floor(t/160+j*2)%5);rect(c,cx+25+j*3,cy+10-h,2,h,'#d4dca5');}
 rect(c,cx-14,cy-2,5,5,Math.floor(t/520)%2?'#dc795b':'#8d6855');rect(c,cx-6,cy+7,13,4,'#8c9e89');
 // The fictional mini broadcast reacts visibly: two discrete cut-in symbols.
 if(phase>.70&&phase<.97){const px=xs[active]+(active?37:-38),py=79;sparkle(c,px,py,'#f8e6a7');sparkle(c,px+8,py+8,'#f6c975');}
 c.restore();
}
scenes.sushi=sushi;scenes.stream=stream;
})();
