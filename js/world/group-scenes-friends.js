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
// A tiny hand-authored Super Donkey Kong-style jungle platformer. All
// art is drawn here, rather than using a ROM, game screenshot or game audio.
const DK_PALETTE={o:'#3d2820',b:'#795035',a:'#ab7547',d:'#553923',h:'#dca16a',s:'#f5c28a',r:'#c74435',y:'#f2ca54',w:'#f7e4c1'};
const apeRows=[
 '........ooooo..........','.......obbaaao.........','......obaaaaaao........','......obaaahhho........','......obahwsshoo.......','......obahssssho.......','.......obhhhhhoo.......',
 '.....ooobbaaaaaao......','...oobbaaaaaaabroo.....','..obbaaaaabbaaabro.....','.obaaaaaobaaaaaabroo...','.obaaaaoobaaabrrraao...','.obaaaaoobaaaaaabaaao..','.obaaao..obaaaaoaaaao..','.obaaao..obaaaoobaaao..','..obbo...obbao..obbao..','..obbo...oddoo..oddoo..','..oooo..oooooo..oooooo.'
];
const monkeyRows=[
 '......ooooo....','.....orrrrro...','....orrrryro...','....oaaahhho...','....ohwsssho...','.....ohhho.....','.....obrrro....','....obrrrrro...','...oborrrroo...','...oaoaabboo...','..oo.oaaaao....','.oa..oabao.....','.o...odo.odo...','..o.oooo.ooo...','...oo..........'
];
function pixSprite(c,rows,palette,x,y,s=1){for(let i=0;i<rows.length;i++){const r=rows[i];for(let j=0;j<r.length;j++)if(palette[r[j]])R(c,x+j*s,y+i*s,s,s,palette[r[j]]);}}
function banana(c,x,y,k=1){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(k,k);
 poly(c,[[0,0],[3,1],[4,5],[8,8],[13,7],[15,4],[17,5],[16,10],[12,13],[5,13],[1,9],[-1,4]],'#785732');
 poly(c,[[1,1],[3,2],[4,6],[8,9],[12,9],[15,6],[15,9],[11,12],[5,11],[2,8]],'#efc44d');
 R(c,4,7,3,2,'#fff09a');R(c,9,10,4,1,'#f8da6a');R(c,0,-1,3,2,'#647244');R(c,15,4,2,2,'#825a32');c.restore();
}
function bananaBunch(c,x,y,k=1){
 c.save();c.translate(x,y);c.scale(k,k);
 banana(c,-10,2,.9);banana(c,-4,0,1.05);banana(c,3,2,.9);banana(c,9,3,.76);
 R(c,3,-4,3,5,'#617045');R(c,2,-4,7,2,'#7c914d');c.restore();
}
function barrel(c,x,y,k=1,mark=true){
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(k,k);
 oval(c,0,14,17,4,'#4b362954');poly(c,[[-11,-13],[11,-13],[15,-7],[15,8],[11,14],[-11,14],[-15,8],[-15,-7]],'#59402d');
 poly(c,[[-10,-12],[10,-12],[13,-7],[13,8],[10,12],[-10,12],[-13,8],[-13,-7]],'#b67a46');
 for(const [dx,shade] of [[-10,'#8a5c39'],[-6,'#d29558'],[0,'#a97142'],[6,'#d2995e'],[10,'#845133']])R(c,dx,-8,3,18,shade);
 oval(c,0,-11,12,4,'#694b33');oval(c,0,-12,10,3,'#d0a169');R(c,-8,-14,15,1,'#e9bc76');R(c,-14,-6,28,3,'#5b5546');R(c,-14,6,28,3,'#5b5546');R(c,-13,-6,26,1,'#b1a17a');R(c,-13,6,26,1,'#aa9571');
 if(mark){box(c,-9,-3,18,10,'#b74f3d','#754333','#dc7652');smallText(c,'DK',0,2,7,'#ffe389');}
 c.restore();
}
function jungleScreen(c,x,y,w,h,t,empty){
 c.save();c.translate(x,y);c.scale(w/132,h/75);c.beginPath();c.rect(0,0,132,75);c.clip();
 const time=empty?0:t,scroll=time*.025,cycle=mod(time,4000)/4000;
 R(c,0,0,132,75,'#426f61');R(c,0,7,132,49,'#aab98a');
 // Far treetops and silhouettes move at independently layered speeds.
 for(let j=-1;j<9;j++){const xx=mod(j*24-scroll*.23,192)-24,hh=12+(j*j*7%18);poly(c,[[xx,54],[xx+4,28+hh/3],[xx+11,20+hh/2],[xx+20,31],[xx+25,54]],'#527f6d');R(c,xx+11,34,3,25,'#4e7565');R(c,xx+16,40,6,2,'#6d916f');}
 for(let j=-1;j<6;j++){const xx=mod(j*39-scroll*.56,234)-39,hh=18+Math.abs(j%3)*4;R(c,xx+13,1,6,60,'#365a4e');R(c,xx+14,3,2,55,'#55775c');poly(c,[[xx,hh],[xx+6,4],[xx+24,0],[xx+38,5],[xx+31,hh],[xx+23,hh+4],[xx+8,hh+2]],'#416e50');poly(c,[[xx+4,hh-4],[xx+12,7],[xx+22,6],[xx+30,12],[xx+23,hh]],'#688d54');}
 // Dense near leaves frame the screen, without recreating an actual level.
 for(let i=0;i<10;i++){const xx=mod(i*16-scroll*.85,160)-14;poly(c,[[xx,0],[xx+15,0],[xx+11,6],[xx+3,10]],i%2?'#315c44':'#3e6f42');R(c,xx+3,2,4,2,'#76934c');if(i%2===0){R(c,xx+9,7,1,17,'#3a7045');R(c,xx+7,15,5,2,'#79a052');R(c,xx+8,21,3,2,'#5b873e');}}
 R(c,0,64,132,11,'#6d4938');R(c,0,63,132,3,'#3f7346');R(c,0,62,132,2,'#9fb65c');
 for(let j=-1;j<15;j++){const xx=mod(j*11-scroll,165)-11;R(c,xx,67,7,2,'#b88750');R(c,xx+4,71,8,2,'#493d31');R(c,xx+2,61,3,2,'#6b9955');}
 // Three floating bananas pass the duo; disappearance + sparkle marks a catch.
 for(let i=0;i<3;i++){const xx=mod(108+i*18-scroll,184)-15;const yy=39-4*Math.sin(i);if(xx>44||xx<30)banana(c,xx,yy,.42);else star(c,xx+2,yy+3,'#ffe886');}
 const bx=mod(118-scroll,180)-14;if(bx>56||bx<24)barrel(c,bx,54,.47,false);
 if(!empty){
  const jump=Math.max(0,Math.sin(cycle*Math.PI))*13*(cycle>.15&&cycle<.85?1:.45),step=Math.floor(time/150)%2;
  const foot=62-Math.round(jump),foot2=63-Math.round(Math.max(0,jump-4));
  pixSprite(c,apeRows,DK_PALETTE,38,foot-27,1.5);
  pixSprite(c,monkeyRows,DK_PALETTE,17,foot2-18,1.2);
  if(step){R(c,45,foot-3,6,2,'#a87648');R(c,59,foot-2,5,2,'#6e4c35');R(c,21,foot2-2,4,2,'#9d6e44');}
 }
 // Tiny retro-style heads-up elements: counter and life marker only.
 R(c,3,3,26,10,'#253d31');banana(c,5,3,.48);smallText(c,String(10+Math.floor(time/1700)%84).padStart(2,'0'),20,8,8,'#fff2b0');
 R(c,107,3,21,10,'#253d31');R(c,110,5,5,6,'#ac7145');R(c,111,5,3,2,'#dc9e70');smallText(c,'×3',121,8,7,'#f8e6b7');
 c.restore();
}
function crt(c,x,y,t,empty){
 oval(c,x+83,y+112,94,7,'#57483c48');box(c,x-10,y+91,186,15,'#9b6b4b','#725038','#d0a473');R(c,x-4,y+106,8,10,'#795338');R(c,x+162,y+106,8,10,'#795338');
 box(c,x,y,166,91,'#a4aa9e','#4e5147','#d2d2bc');box(c,x+5,y+5,140,80,'#454a43','#676e61','#90958a');R(c,x+10,y+9,132,72,'#34495a');
 jungleScreen(c,x+10,y+9,132,72,t,empty);R(c,x+12,y+10,128,1,'#d2e2bd60');R(c,x+12,y+79,128,1,'#23382c90');
 R(c,x+151,y+9,10,4,'#626d63');for(let i=0;i<6;i++)R(c,x+151,y+18+i*4,10,1,'#697266');
 R(c,x+151,y+72,6,4,!empty?'#d77558':'#6a5d45');
 // Rounded gray 16-bit console with purple switches and a cartridge.
 box(c,x+48,y+92,70,15,'#c9c9bd','#54584e','#ecebd7');R(c,x+50,y+103,66,2,'#8c9488');box(c,x+73,y+87,24,9,'#696c68','#444944','#adb5a6');R(c,x+53,y+96,9,4,'#816798');R(c,x+101,y+96,9,4,'#8c72a6');
}
function controller(c,x,y,on){
 oval(c,x,y,11,5,'#555148');R(c,x-7,y-4,14,8,'#d9d8cb');oval(c,x-7,y,5,4,'#d9d8cb');oval(c,x+7,y,5,4,'#d9d8cb');R(c,x-8,y-1,6,2,'#45453f');R(c,x-6,y-3,2,6,'#45453f');
 R(c,x+5,y-3,2,2,'#b45b53');R(c,x+8,y-1,2,2,'#6377b7');R(c,x+2,y-1,2,2,'#63a36c');R(c,x+5,y+1,2,2,on?'#f1cf6e':'#c5ac55');
}
// Removable hall decor: cloth banners, bunches of bananas and barrels.
// In-world decorations sit within the existing venue and never alter terrain,
// collision shapes or saved entities. Width/height match the current hall.
function retroGameDecor(c,e){
 c.save();c.imageSmoothingEnabled=false;c.translate(e.x,e.y);c.scale(e.w/320,e.h/240);
 // Hanging event sign across the widest part of the roof overhang.
 R(c,93,30,2,19,'#684b36');R(c,225,30,2,19,'#684b36');
 box(c,85,44,150,24,'#365b42','#593f2c','#8da66e');R(c,89,64,142,2,'#a4794d');
 smallText(c,'SUPER DONKEY KONG',160,54,10,'#ffe28b');
 bananaBunch(c,67,53,.88);bananaBunch(c,252,53,.88);
 // Leaf-and-banana garlands hang from each outer eave, not the walking lane.
 for(const side of [-1,1]){
  const x=side<0?15:305;
  line(c,[[x,84],[x+side*-15,91],[x+side*-28,85],[x+side*-42,94]],'#59764a',2);
  for(let j=0;j<4;j++){const green=['#628653','#94a956','#416d49','#a3b36c'][j];const xx=x+side*-j*12,yy=86+j%2*6;poly(c,[[xx,yy],[xx+side*9,yy+1],[xx+side*5,yy+8],[xx,yy+5]],green);}
  bananaBunch(c,x+side*-19,91,.68);bananaBunch(c,x+side*-42,98,.50);
 }
 // Flanking goods on the hall's floor, leaving the central entrance clear.
 barrel(c,20,182,.68);barrel(c,29,206,.82);bananaBunch(c,24,167,.62);
 barrel(c,299,182,.68);barrel(c,290,206,.82);bananaBunch(c,282,192,.65);pixSprite(c,apeRows,DK_PALETTE,293,158,.64);
 c.restore();
}
function retroGame(c,e,t,P){
 c.save();c.imageSmoothingEnabled=false;if(!e.activityOnly)hall(c);
 floorMat(c,31,121,418,170,11,5);crt(c,157,24,t,e.empty);
 // Thirteen spectators in a U. Two players are oriented toward each other
 // and the TV, and retain their seats; no teleport between turns.
 const spots=[[48,135],[105,146],[375,146],[434,135],[45,208],[106,215],[372,216],[435,207],[65,270],[145,274],[232,274],[336,270],[390,273]];
 const adult=e.names.map((n,i)=>({n,i})).filter(({n})=>!['いおっち','つむごん','ういっち'].includes(n)).map(v=>v.i);
 const player=[adult[0]??0,adult[1]??1],spectators=e.names.map((n,i)=>i).filter(i=>!player.includes(i));
 // The two shorter children can see from the forward-middle positions, rather
 // than being hidden behind the older residents.
 spectators.sort((a,b)=>Number(['いおっち','つむごん','ういっち'].includes(e.names[a]))-Number(['いおっち','つむごん','ういっち'].includes(e.names[b])));
 const ui=spectators.findIndex(i=>e.names[i]==='ういっち'),mayu=spectators.findIndex(i=>e.names[i]==='まゆっち');
 if(ui>=0&&mayu>=0){const pair=[spectators[mayu],spectators[ui]];for(const i of pair)spectators.splice(spectators.indexOf(i),1);spectators.push(...pair);}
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
  if(j===4||j===7){stool(c,x,y-19,32);actor(c,e,P,idx,'seat',x,y,t,{hip:y-22,facing:x<240?1:-1,scale:1.08,roomSeat:true});}else actor(c,e,P,idx,'idle',x,y,t,{facing:x<220?1:x>250?-1:0,direction:(j===9||j===10)?'north':x<240?'east':'west',scale:1.08});
  if(!e.empty&&mod(t+j*730,5500)<470&&j!==9&&j!==10)star(c,x+(x<240?13:-13),y-73,'#fbe5a4');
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
Object.assign(scenes,{retroGame,retroGameDecor,pokemonWalk,blocks});
})();
