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
 // Render each successful catch with the actual roster at logical and
 // actual outdoor world scale. Catch-specific colors must only appear
 // after success, and the portrait is entirely within the stage.
 const hunt=w.GANISASU_GROUP_SCENES.pokemonWalk,cast=groups.pokemonWalk,event={ruleId:'pokemonWalk',names:cast,residents:['catch-a','catch-b'],duration:24000,activityOnly:true};
 const c=createCanvas(480,300),g=c.getContext('2d'),out=createCanvas(1440,500),og=out.getContext('2d');og.imageSmoothingEnabled=false;
 const caught=[{x:313,y:175,color:[245,213,90]},{x:276,y:250,color:[190,140,83]},{x:129,y:170,color:[120,183,197]}];
 const countColor=(pixels,color)=>{let n=0;for(let i=0;i<pixels.length;i+=4)if(pixels[i]===color[0]&&pixels[i+1]===color[1]&&pixels[i+2]===color[2]&&pixels[i+3]===255)n++;return n;};
 for(const [i,entry] of caught.entries()){
  const x=entry.x-59,y=Math.max(3,entry.y-166),w=118,h=48;
  assert(x>=0&&x+w<=480&&y>=0&&y+h+7<=300,'catch bubble fully inside stage');
  for(const [stamp,expected] of [[i*8000+5500,false],[i*8000+5700,true],[i*8000+7100,true],[i*8000+7900,true]]){
   g.clearRect(0,0,480,300);hunt(g,event,stamp,P);const data=g.getImageData(x,y,w,h).data,n=countColor(data,entry.color);
   assert(expected?n>=120:n===0,`caught portrait ${i} at ${stamp}: ${n} pixels`);
  }
  g.clearRect(0,0,480,300);hunt(g,{...event,activityOnly:false},i*8000+7100,P);og.drawImage(c,i*480,0);og.drawImage(c,i*480+80,300,320,200);
 }
 fs.writeFileSync('/tmp/ganisasu-catches-v12.png',out.toBuffer('image/png'));
 console.log('PASS three distinct successful-catch portraits for 2.3 seconds, no premature portraits or clipped bubbles');
})().catch(e=>{console.error(e);process.exitCode=1;});
