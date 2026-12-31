/* Original character assets, real Canvas, deterministic sports contact. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
const font='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const path of ['engine/roster-catalog','engine/character-motion','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','world/group-scenes-ball'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+path+'.js','utf8'),cx,{filename:path+'.js'});
(async()=>{
 const P=w.GANISASU_CHARACTER_POSES;await P.prepare();
 const S=w.GANISASU_GROUP_SCENES,G=S.ballGeometry,events=[['soccer',['けつっち','たけっち']],['tennis',['かずきっち','とりごん','ととっち','くろっち']]];
 for(const [ruleId,names] of events){
  names.forEach(n=>assert(P.ready(n),n));const E={ruleId,names,residents:names.map((n,i)=>'test'+i),duration:24000,hideLabels:true};
  const c=createCanvas(480,300),g=c.getContext('2d'),samples=new Set();
  const sheet=createCanvas(960,900),sg=sheet.getContext('2d');let idx=0;
  let last,far=0,players=new Set();
  for(let t=0;t<24000;t+=40){
   g.clearRect(0,0,480,300);S[ruleId](g,{...E,activityOnly:true},t,P);
   assert.equal(g.getImageData(0,0,1,1).data[3],0,'transparent margin');
   if(t%400===0)samples.add(c.toBuffer('image/png').toString('base64'));
   const st=G[ruleId+'State'](E,t);
   assert(st.positions.every(q=>q.every(Number.isFinite)));players.add(st.from);
   if(last){far=Math.max(far,Math.hypot(st.ball[0]-last.ball[0],st.ball[1]-last.ball[1]));assert(st.positions.every((p,i)=>Math.hypot(p[0]-last.positions[i][0],p[1]-last.positions[i][1])<8),'continuous actor positions')}
   if(ruleId==='tennis'){assert.equal(st.positions.length,4);assert(st.positions.every((a,i)=>st.positions.every((b,j)=>i===j||Math.hypot(a[0]-b[0],a[1]-b[1])>=58)));for(const s of st.swings)assert(Math.hypot(s.grip[0]-s.shoulder[0],s.grip[1]-s.shoulder[1])<21,'arm reach');if(st.p===0)assert(Math.hypot(st.ball[0]-st.swings[st.from].contact[0],st.ball[1]-st.swings[st.from].contact[1])<1e-4,'actual racket contact');}
   last=st;
   if(t===0||t===1200||t===2800||t===4000||t===6000||t===9200){g.clearRect(0,0,480,300);S[ruleId](g,{...E,activityOnly:false},t,P);sg.drawImage(c,idx%2*480,Math.floor(idx/2)*300);idx++}
  }
  assert.equal(players.size,names.length,'all residents take turns');assert(samples.size>=50);assert(far<10,'continuous ball');
  g.clearRect(0,0,480,300);S[ruleId](g,{...E,activityOnly:true,empty:true},0,P);assert.equal(g.getImageData(0,0,1,1).data[3],0);
  fs.writeFileSync('/tmp/personality-'+ruleId+'-sheet.png',sheet.toBuffer('image/png'));
  console.log('PASS',ruleId,600,'frames',samples.size,'distinct renders; max ball step',far.toFixed(2),'players taking turns',players.size);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
