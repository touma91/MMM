const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const f='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(f))GlobalFonts.registerFromPath(f,'sans-serif');}
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const path of ['engine/roster-catalog','engine/character-motion','engine/character-sprites','engine/character-direction-sprites','engine/character-meal-sprites','engine/character-play-sprites','engine/roster-pose-atlas','engine/character-poses','world/group-scenes-friends'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+path+'.js','utf8'),cx,{filename:path+'.js'});
(async()=>{
 const P=w.GANISASU_CHARACTER_POSES;await P.prepare();
 const groups={retroGame:w.GANISASU_ROSTER.allNames,pokemonWalk:['かずきっち','けつっち'],blocks:['いおっち','つむごん']};
 const montage=createCanvas(1440,900),mg=montage.getContext('2d');let row=0;
 for(const [rule,names] of Object.entries(groups)){
  const c=createCanvas(480,300),g=c.getContext('2d'),event={ruleId:rule,names:Array.from(names),residents:names.map((n,i)=>'test'+i),duration:24000};
  const scene=w.GANISASU_GROUP_SCENES[rule],rendered=new Set(),drawn=[];
  for(const n of names)assert(P.ready(n),n);
  const orig=P.draw,track={...P,draw(ctx,r,...args){drawn.push(r.name);return orig(ctx,r,...args);}};
  for(let t=0;t<24000;t+=200){g.clearRect(0,0,480,300);drawn.length=0;scene(g,event,t,track);assert.equal(g.getImageData(0,0,1,1).data[3],255,rule);
   assert.deepEqual([...drawn].sort(),[...names].sort(),`${rule} actor set at ${t}`);if(t%2000===0)rendered.add(c.toBuffer('image/png').toString('base64'));
  }
  assert(rendered.size>=4,rule+' distinct frames');
  for(let i=0;i<3;i++){g.clearRect(0,0,480,300);scene(g,event,[1000,5700,9000][i],P);mg.drawImage(c,480*i,300*row);}
  g.clearRect(0,0,480,300);drawn.length=0;scene(g,{...event,activityOnly:true},5300,track);assert.equal(g.getImageData(0,0,1,1).data[3],0,rule+' transparent overlay');assert.equal(drawn.length,names.length);
  g.clearRect(0,0,480,300);drawn.length=0;scene(g,{...event,activityOnly:true,empty:true},5300,track);assert.equal(drawn.length,0,rule+' no cast when empty');
  console.log('PASS',rule,names.length,'actors; 120 frames;',rendered.size,'distinct samples; transparent overlay and empty');row++;
 }
 fs.writeFileSync('/tmp/ganisasu-friends-v12.png',montage.toBuffer('image/png'));
})().catch(e=>{console.error(e);process.exitCode=1;});
