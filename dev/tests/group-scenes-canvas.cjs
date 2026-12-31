/* Actual original roster art + all nine standalone outing scenes (workplace pizza covered by pizza-party-12), sampled throughout. */
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const path of ['engine/roster-catalog','engine/character-motion','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','engine/group-events','world/group-scenes-sport','world/group-scenes-social','world/group-scenes-friends','world/group-scenes-ball'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+path+'.js','utf8'),cx,{filename:path+'.js'});
(async()=>{
 const P=w.GANISASU_CHARACTER_POSES;await P.prepare();
 for(const rule of w.GANISASU_GROUP_EVENTS.RULES.filter(r=>!r.workplace)){
  rule.names.forEach(n=>assert(P.ready(n),n));const E={ruleId:rule.id,names:[...rule.names],residents:rule.names.map((n,i)=>'test'+i),duration:24000};
  const scene=w.GANISASU_GROUP_SCENES[rule.id];assert.equal(typeof scene,'function');const samples=new Set(),c=createCanvas(480,300),g=c.getContext('2d');
  for(let t=0;t<24000;t+=250){g.clearRect(0,0,480,300);scene(g,E,t,P);assert.equal(g.getImageData(0,0,1,1).data[3],255);if(t%2000===0)samples.add(c.toBuffer('image/png').toString('base64'));}
  assert(samples.size>=4,rule.id+' animation must visibly change');console.log('PASS',rule.id,rule.names.join('・'),'96 frames, distinct render samples',samples.size);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
