/* Original reusable pixel activity overlays, on the existing hall or lawn.
   Scene time only controls artwork. The approved whole-body pose atlas owns
   all the actors and their pixels; all small game imagery is original pixel art. */
(()=>{
'use strict';
const scenes=window.GANISASU_GROUP_SCENES=window.GANISASU_GROUP_SCENES||{};
const I='#544536',D='#78563e',W='#bb8a5e',C='#f3dfad',G='#597751',L='#9bb071';
const R=(c,x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const mod=(a,b)=>((a%b)+b)%b, clamp=x=>Math.max(0,Math.min(1,x)), lerp=(a,b,t)=>a+(b-a)*clamp(t), ease=t=>{t=clamp(t);return t*t*(3-2*t)};
function poly(c,p,f){c.fillStyle=f;c.beginPath();c.moveTo(Math.round(p[0][0]),Math.round(p[0][1]));for(const [x,y] of p.slice(1))c.lineTo(Math.round(x),Math.round(y));c.closePath();c.fill();}
function line(c,p,f,w=2){c.strokeStyle=f;c.lineWidth=w;c.lineCap='square';c.beginPath();c.moveTo(...p[0]);for(const q of p.slice(1))c.lineTo(...q);c.stroke();}
function oval(c,x,y,rx,ry,f){c.fillStyle=f;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function box(c,x,y,w,h,f,edge=I,shine=null){R(c,x,y,w,h,edge);R(c,x+2,y+2,w-4,h-4,f);if(shine)R(c,x+2,y+2,w-4,2,shine);}
function smallText(c,s,x,y,size=10,color=I){c.fillStyle=color;c.font='bold '+size+'px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y);}
function star(c,x,y,f='#f6e6a5'){R(c,x-1,y-4,2,9,f);R(c,x-4,y-1,8,2,f);}
function hall(c){R(c,0,0,480,300,'#d9c79d');R(c,0,0,480,11,'#695039');R(c,0,11,480,5,'#ba9265');for(let x=0;x<480;x+=48){R(c,x,16,2,74,'#c6ae82');R(c,x+2,16,1,74,'#e6d3a7');}R(c,0,90,480,5,'#73533b');R(c,0,95,480,205,'#b88556');for(let y=95,i=0;y<300;y+=15,i++){R(c,0,y,480,1,'#93663e');R(c,0,y+1,480,2,'#d4a770');for(let x=(i%2)*28;x<480;x+=65)R(c,x,y+3,1,12,'#a7754a');}}
function lawn(c){R(c,0,0,480,300,'#86ab69');for(let y=0;y<300;y+=8)for(let x=0;x<480;x+=11){const n=(x*31+y*17)%19;if(n<4){R(c,x,y,2,4,'#789757');R(c,x+3,y+2,2,2,'#9ab875');}}}
function grassDetail(c,x,y){for(const [a,b] of [[-12,7],[6,-5],[10,5],[-7,-8]]){R(c,x+a,y+b,2,4,'#678956');R(c,x+a+2,y+b+2,2,2,'#9cb978');}}
const person=(e,i)=>({name:e.names[i],id:String(e.residents?.[i]??e.names[i]),ai:{startedAt:0}});
function actor(c,e,P,i,pose,x,y,t,opt={}){if(e.empty||!e.names[i])return;P.draw(c,person(e,i),pose,x,y,{scale:opt.scale??1.2,stamp:t,direction:opt.direction??(opt.facing<0?'west':'east'),facing:opt.facing??1,hipX:x,hipY:opt.hip??y-17,...opt});}
function stool(c,x,y,w=30){oval(c,x,y+17,w*.58,5,'#5c47374a');R(c,x-w/2+3,y+3,4,15,D);R(c,x+w/2-7,y+3,4,15,D);box(c,x-w/2,y-4,w,9,'#9d7048','#654735','#dfb582');}
function floorMat(c,x,y,w,h,cols=8,rows=4){R(c,x+3,y+4,w,h,'#69564055');box(c,x,y,w,h,'#d5b683','#8d6846','#e5c992');const cw=(w-8)/cols,ch=(h-8)/rows;for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const f=((i+j)%2)?'#d7bc88':'#e6c995';R(c,x+4+j*cw,y+4+i*ch,cw-1,ch-1,f);R(c,x+5+j*cw,y+5+i*ch,cw-4,1,'#f4d8a8');}}
// Original climbing-platform microgame on a CRT: abstract sprites, no
// recreation of the protected game's exact screen, levels or characters.
function crt(c,x,y,t,empty){
 oval(c,x+64,y+108,80,7,'#57483c48');box(c,x-14,y+84,158,17,'#9b6b4b','#725038','#d0a473');R(c,x-8,y+100,8,13,'#795338');R(c,x+130,y+100,8,13,'#795338');
 box(c,x,y,128,84,'#a78f6b','#5c5043','#d4c4a3');box(c,x+5,y+5,100,74,'#494b42','#74664f','#6f7563');R(c,x+10,y+10,90,64,'#34495a');
 c.save();c.beginPath();c.rect(x+10,y+10,90,64);c.clip();
 for(let j=0;j<3;j++){let yy=y+22+j*20,start=x+12+(j%2?13:0);R(c,start,yy,74,3,'#bf8256');R(c,start,yy,74,1,'#edd499');for(let u=0;u<70;u+=11)R(c,start+u,yy+2,1,2,'#7d5743');const lx=x+(j%2?33:79);R(c,lx,yy+3,2,17,'#98b9ad');R(c,lx+8,yy+3,2,17,'#98b9ad');for(let k=0;k<4;k++)R(c,lx,yy+5+k*4,10,1,'#98b9ad');}
 if(!empty){const sec=t/1000,level=Math.floor(sec/4)%3,f=mod(sec,4)/4;const xx=x+15+(level%2?1-f:f)*65,yy=y+62-level*20-3-Math.max(0,Math.sin(f*Math.PI*3))*8;R(c,xx-2,yy-7,5,3,'#efd497');R(c,xx-3,yy-4,7,6,'#6da9aa');R(c,xx-4,yy+1,3,3,'#f1dda4');R(c,xx+2,yy+1,3,3,'#f1dda4');for(let j=0;j<3;j++){const bx=x+16+mod(sec*15+j*28,72),by=y+18+j*20;box(c,bx-3,by-6,7,7,'#e6b86c','#8c633c');}}
 c.restore();R(c,x+110,y+8,12,4,'#5e5346');for(let i=0;i<5;i++)R(c,x+112,y+16+i*4,9,1,'#685b48');R(c,x+114,y+47,5,5,'#705c41');R(c,x+115,y+48,3,3,'#d2ba82');R(c,x+113,y+68,5,4,!empty?'#d77558':'#6a5d45');
 // Original two-tone, wired retro console with cartridge and both ports.
 box(c,x+29,y+88,73,15,'#eee2c4','#594c42','#fff1d0');R(c,x+31,y+99,69,4,'#8d4c41');box(c,x+55,y+83,25,9,'#594b46','#493f38','#9b8e73');R(c,x+34,y+93,10,2,'#b5775b');
}
function controller(c,x,y,on){box(c,x-9,y-4,18,8,'#e3d8bb','#4c4239','#f9e8c3');R(c,x-6,y-1,5,2,'#45453f');R(c,x-4,y-3,1,6,'#45453f');R(c,x+3,y-2,2,2,on?'#f0c370':'#a96657');R(c,x+6,y-2,2,2,'#ab5d55');}
function retroGame(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;if(!e.activityOnly)hall(c);
 floorMat(c,31,121,418,170,11,5);crt(c,176,24,t,e.empty);
 // Eleven spectators in a U. Two players are oriented toward each other
 // and the TV, and retain their seats; no teleport between turns.
 const spots=[[48,135],[105,146],[375,146],[434,135],[45,208],[106,215],[372,216],[435,207],[92,270],[232,279],[396,268]];
 const adult=e.names.map((n,i)=>({n,i})).filter(({n})=>!['いおっち','つむごん'].includes(n)).map(v=>v.i);
 const player=[adult[0]??0,adult[1]??1],spectators=e.names.map((n,i)=>i).filter(i=>!player.includes(i));
 // The two shorter children can see from the forward-middle positions, rather
 // than being hidden behind the older residents.
 spectators.sort((a,b)=>Number(['いおっち','つむごん'].includes(e.names[a]))-Number(['いおっち','つむごん'].includes(e.names[b])));
 for(let j=0;j<4;j++){const [x,y]=spots[j];if(j===0||j===3){stool(c,x,y-17,32);actor(c,e,P,spectators[j],'seat',x,y,t,{hip:y-20,facing:x<240?1:-1,scale:1.08,roomSeat:true});}else actor(c,e,P,spectators[j],'idle',x,y,t,{facing:x<240?1:-1,scale:1.08});}
 const hips=[203,203],xs=[170,310];
 for(let j=0;j<2;j++)stool(c,xs[j],hips[j]+3,42);
 box(c,207,205,66,24,'#ae8050','#795339','#e2b580');R(c,215,229,5,14,D);R(c,260,229,5,14,D);
 const turn=Math.floor(t/4000)%2;
 for(let j=0;j<2;j++){
  const face=j?-1:1,phase=turn===j?(Math.floor(t/480)%3===1?2:1):0;
  const hx=xs[j]+face*(phase===2?26:phase===1?20:15),hy=hips[j]-8;
  // Cords are behind hands; pads rest on actual lap/extended-hand position.
  line(c,[[224+j*12,124],[224+j*12,143],[238+(j?14:-14),174],[hx,hy]],'#584c40',1.5);
  actor(c,e,P,player[j],phase?'eat':'seat',xs[j],hips[j]+25,t,{hip:hips[j],facing:face,scale:1.20,roomSeat:true,mealPhase:phase});
  controller(c,hx,hy,turn===j);
 }
 for(let j=4;j<spots.length;j++){
  const [x,y]=spots[j],idx=spectators[j];if(idx==null)continue;
  if(j===4||j===7){stool(c,x,y-19,32);actor(c,e,P,idx,'seat',x,y,t,{hip:y-22,facing:x<240?1:-1,scale:1.08,roomSeat:true});}else actor(c,e,P,idx,'idle',x,y,t,{facing:x<220?1:x>250?-1:0,direction:j===9?'north':x<240?'east':'west',scale:1.08});
  if(!e.empty&&mod(t+j*730,5500)<470&&j!==9)star(c,x+(x<240?13:-13),y-73,'#fbe5a4');
 }
 if(!e.empty&&mod(t,4000)>3550)star(c,turn?337:142,145,'#f5d57d');
 c.restore();
}
// Mobile hunt: the two friends walk, stop together, check the handset and
// flick an abstract capture token on the phone's original map display.
function phone(c,x,y,active,t){box(c,x-5,y-8,11,17,'#536961','#32463f','#76897b');R(c,x-3,y-5,7,10,'#aac79e');R(c,x-2,y-2,5,2,'#d1e1b6');R(c,x+1,y-3,2,6,'#739a9a');if(active){R(c,x-2,y-5+Math.floor(mod(t/180,5)),3,2,'#d6aa65');R(c,x-1,y+6,3,1,'#a3b6a0');}}
function virtualMarker(c,x,y,t,active){oval(c,x,y,21,7,'#52734a42');c.strokeStyle=active?'#ddd49e':'#8db4a0';c.lineWidth=2;c.beginPath();c.ellipse(x,y-2,18,6,0,0,Math.PI*2);c.stroke();if(active){const dy=Math.sin(t/190)*2;poly(c,[[x-6,y-14+dy],[x-8,y-9+dy],[x,y-5+dy],[x+8,y-9+dy],[x+6,y-14+dy]],'#b8c6a2b0');R(c,x-3,y-12+dy,2,2,'#65846d');R(c,x+2,y-12+dy,2,2,'#65846d');}}
// Original little hand-drawn capture portraits, on a coarse square-pixel
// grid so the three familiar creatures remain distinct at plaza zoom.
const CATCH_AT=5700;
const catches=[
 {name:'ピカチュウ',colors:{o:'#513f32',y:'#f5d55a',s:'#d5a542',h:'#fff0a0',r:'#d9684e',b:'#493e35'},rows:[
  '...oo.........oo....','...oyo.......oyo....','...oyyo.....oyyo....','....oyyo...oyyyo....','....oyyyoooyyyo.....','.....oyyyyyyyo......','....oyhhyyhyyyo.....','...oyyyyyyyyyyyo....','...oyybyyyybyyyo....','...oyrryoyyrryyo....','...oyyyyyyyyyyyo..oo','....oyyyooyyyyo..oyo','.....oyyyyyyyo..oyyo','......oyyyyyo..oyyo.','.....oyyyyyyyooyyo..','.....oyyyyyyyoyyo...','.....oyysssyooyo....','....oyyoosoooyo.....','....oooo..oooo......']},
 {name:'イーブイ',colors:{o:'#554033',a:'#be8c53',d:'#926038',c:'#f0d7a2',h:'#f9e7bf',b:'#4e4137'},rows:[
 '...oo.........oo....','..oado.......oado...','..oadco.....ocdao...','...oadco...ocdao....','...oaaaaoooaaaao....','....oaacaaacaao.....','...oaaaaaaacaaoo....','...oaabaaaaabaaao...','...oaabaaaaabaaao...','...oaaaaobaaaaaao...','....oaaaaaaaaaao....','....occcooccooo.....','...occhccccchcco...o','..occchcccccccco..oa','..occcccccccccco.oa.','...occccaaacccooao..','....oaadaadaaooao...','....oaddoaddooao....','....oooo.oooooo.....']},
 {name:'ゼニガメ',colors:{o:'#46534d',b:'#78b7c5',s:'#599aaa',h:'#a4d6dc',c:'#efdb9d',d:'#bc9f6c',r:'#9c7653',w:'#f6e8cf',e:'#67493c'},rows:[
 '....................','.......oooooo.......','.....oobbbbbboo.....','....obbhhhbbbbbo....','...obbbbbbbbbbbbo...','...obbeebbbeebbo....','...obbwebbbwebbo....','...obbbbbbbbbbbbo...','....obbbobbbbbo.....','.....obbbbbboo......','...oobbboooobrro....','..obboccccorrrrro...','..obocdcdcorrorro...','...oocccccorrrrrro..','....ocdcdcorrrrrro.o','....occccccorrrrooob','...obboooocorooobbs.','...obbo...obbooobo..','...oooo...ooooooo...']}
];
function catchSprite(c,which,x,y){
 const art=catches[which%catches.length];
 for(let row=0;row<art.rows.length;row++){
  const pixels=art.rows[row];
  for(let k=0;k<pixels.length;){const symbol=pixels[k];let j=k+1;while(j<pixels.length&&pixels[j]===symbol)j++;if(art.colors[symbol])R(c,x+k*2,y+row*2,(j-k)*2,2,art.colors[symbol]);k=j;}
 }
}
function caughtBubble(c,x,cy,which){
 // Fixed, high-contrast speech bubble entirely inside the stage. Its tail
 // reaches toward the duo but the portrait remains above their hair.
 const top=Math.max(3,Math.round(cy-166)),left=Math.round(x-59),bottom=top+48;
 box(c,left,top,118,48,'#fff1cf','#65513d','#fff9e6');
 poly(c,[[x-6,bottom-1],[x+6,bottom-1],[x,bottom+7]],'#65513d');
 poly(c,[[x-4,bottom-2],[x+4,bottom-2],[x,bottom+4]],'#fff1cf');
 catchSprite(c,which,left+6,top+4);
 smallText(c,catches[which%catches.length].name,left+80,top+15,12,'#554536');
 smallText(c,'GET!',left+79,top+32,15,'#a46d38');star(c,left+106,top+30,'#d8ae59');
}
// Before the capture, a tiny original screen-thought shows the phone map.
// At successful capture it becomes the recognizable creature portrait.
function huntThought(c,x,y,q){
 box(c,x-23,y-13,46,28,'#f4e7bd','#756c51','#fff4d8');poly(c,[[x-4,y+14],[x+4,y+14],[x,y+20]],'#756c51');poly(c,[[x-2,y+13],[x+2,y+13],[x,y+17]],'#f4e7bd');
 R(c,x-19,y-9,38,18,'#a6ba91');line(c,[[x-18,y+3],[x-8,y-3],[x+3,y-2],[x+9,y+5],[x+18,y+1]],'#d6d8ab',3);
 R(c,x-15,y-5,2,5,'#7b9e83');R(c,x+11,y-7,3,5,'#7b9e83');
 oval(c,x,y-1,7,5,'#73968d');R(c,x-4,y-6,3,4,'#73968d');R(c,x+2,y-6,3,4,'#73968d');R(c,x-3,y-2,2,2,'#fff0be');R(c,x+2,y-2,2,2,'#fff0be');
 const f=clamp((q-4300)/1400);oval(c,x-13+13*f,y+7-9*Math.sin(f*Math.PI),2,2,'#f7de9d');
}
function pokemonWalk(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;if(!e.activityOnly)lawn(c);
 for(const [x,y] of [[105,138],[301,147],[391,219],[86,248],[190,266]])grassDetail(c,x,y);
 const stops=[[129,170],[313,175],[276,250],[129,170]],cycle=8000,n=Math.floor(t/cycle)%3,q=mod(t,cycle),a=stops[n],b=stops[n+1],walk=q<3900,f=ease(q/3900),cx=lerp(a[0],b[0],f),cy=lerp(a[1],b[1],f),face=b[0]<a[0]?-1:1;
 if(e.empty||q<CATCH_AT)virtualMarker(c,b[0]+(face>0?48:-48),b[1]+7,t,!walk&&!e.empty);
 if(!e.empty)for(let j=0;j<2;j++){
  const x=cx+(j?27:-27),y=cy+(j?9:0),direction=walk?(face>0?'east':'west'):(j===0?'east':'west'),look=direction==='east'?1:-1;
  actor(c,e,P,j,walk?'walk':'idle',x,y,t,{scale:1.76,facing:look,direction,stepDistance:Math.hypot(x-a[0],y-a[1])});
  // The phones stay on the front hand at the real full-body pose scale.
  const hx=x+look*10,hy=y-29+((walk&&Math.floor(q/190)%2)?1:0);phone(c,hx,hy,!walk,t);
  if(!walk&&q>=CATCH_AT)star(c,hx+look*16,hy-22,'#f3d78a');
 }
 if(!e.empty&&!walk){if(q>=CATCH_AT){caughtBubble(c,cx,cy,n);const x=b[0]+(face>0?48:-48),y=b[1]-14;star(c,x,y,'#f6e5a1');}else huntThought(c,cx,cy-125,q);}
 c.restore();
}
const blockColors=[['#d68d64','#ad634e','#efd3a1'],['#86a57b','#62815f','#d0d6a5'],['#7199a5','#557983','#adced0'],['#dcb568','#b78a55','#f5deb0']];
function cube(c,x,y,size,k){const [f,side,top]=blockColors[k%4];poly(c,[[x,y-size],[x+size*.65,y-size-4],[x+size*1.3,y-size],[x+size*.65,y-size+4]],top);poly(c,[[x,y-size],[x+size*.65,y-size+4],[x+size*.65,y+3],[x,y-1]],f);poly(c,[[x+size*.65,y-size+4],[x+size*1.3,y-size],[x+size*1.3,y-1],[x+size*.65,y+3]],side);}
function toyTable(c,x,y){oval(c,x+46,y+23,55,6,'#72563f45');R(c,x+9,y+7,5,17,D);R(c,x+78,y+7,5,17,D);poly(c,[[x,y],[x+81,y],[x+92,y+12],[x-9,y+12]],'#b58b5b');R(c,x-9,y+12,101,5,'#896543');R(c,x-5,y+11,92,2,'#ebc68e');}
function blocks(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;if(!e.activityOnly)hall(c);
 floorMat(c,110,111,260,161,9,5);box(c,125,124,49,31,'#ad8157','#79543b','#debb8c');box(c,130,126,39,14,'#c8b58a','#8d6948');for(let i=0;i<3;i++)cube(c,134+i*10,137,7,i);
 const xs=[199,281],hip=183,turn=Math.floor(mod(t,12000)/3000),q=mod(t,3000),active=turn%2,reach=q>650&&q<1920,extended=q>1050&&q<1650;
 // Real seat and reach poses on low cushions. The shared little platform
 // is at reachable height; each placed block appears only after the reach.
 for(let j=0;j<2;j++){oval(c,xs[j],hip+13,30,11,'#86694f54');box(c,xs[j]-27,hip+2,54,11,'#8da47e','#637d5c','#c1cda3');}
 toyTable(c,194,184);
 const count=e.empty?0:turn+(q>1640?1:0);for(let k=0;k<count;k++)cube(c,k%2?246:222,184-Math.floor(k/2)*8,10,k);
 // Waiting blocks sit beside the tower, not behind the children's faces.
 for(let k=count;k<4;k++){const j=k%2;const x=j?259:209,y=188+(k>1?5:0);if(!e.empty&&k===turn&&reach)continue;cube(c,x+(k>1?3:0),y,8,k);}
 for(let j=0;j<2;j++){
  const face=j?-1:1,step=j===active&&reach?(extended?2:1):0;
  actor(c,e,P,j,step?'eat':'seat',xs[j],hip+18,t,{scale:1.95,hip,facing:face,roomSeat:false,mealPhase:step});
  if(!e.empty&&j===active&&reach&&q<1640){const hx=xs[j]+face*(step===2?24:16),y=hip-8;cube(c,hx-4,y+3,8,turn);}
 }
 // The closest edge remains in front of knees; the hand and tower are
 // above it. A brief cheer at completion, followed by the next tower.
 if(!e.empty&&turn===3&&q>2100){star(c,240,143,'#f6eab7');star(c,255,151,'#f6d891');}
 c.restore();
}
Object.assign(scenes,{retroGame,pokemonWalk,blocks});
})();
