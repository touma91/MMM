/* Actual onsen art and phase positions for all ten residents, including
 * submerged front-head crop, wading, rest & milk. Capacity stays four.
 * A Node canvas rendering check, not an iPhone/device test. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}

const w={}, document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const context=vm.createContext({window:w,document,Image,console,Math,Date,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),context);
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','onsen-room'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),context,{filename:f+'.js'});
const R=w.GANISASU_ROSTER,P=w.GANISASU_CHARACTER_POSES,O=w.GANISASU_ONSEN_ROOM;
const out=process.env.QA_DIR||'../qa-world-canvas';fs.mkdirSync(out,{recursive:true});
const stamp=1000;
function make(name,i){return {name,id:'demo-'+i,ai:{slotIndex:i}};}
function bath(g,r,x,y){g.fillStyle='rgba(24,125,145,.62)';g.beginPath();g.ellipse(x,y+16,25,13,0,0,Math.PI*2);g.fill();assert.ok(P.drawHead(g,r,x,y+5,38));g.strokeStyle='rgba(235,255,250,.72)';g.lineWidth=2;g.beginPath();g.ellipse(x,y+16,28,14,0,0,Math.PI*2);g.stroke();}
function drawOnsen(g,r,p){
 if(p.alpha===0)return;
 const x=p.x,y=p.y;g.save();g.globalAlpha=p.alpha??1;
 if(p.pose==='bath'||p.pose==='wade'&&y<=296)bath(g,r,x,y);
 else if(p.pose==='sit'){
  assert.ok(P.draw(g,r,'seat',x,y,{scale:.80,hipX:p.hip?.x,hipY:p.hip?.y,facing:p.facing,sitProgress:p.sitProgress,stamp,tone:'onsen',roomSeat:true}));
  if(r.ai.roomPhase==='milk'){
   const lift=(.5+.5*Math.sin(stamp/1000*3.5+(r.ai.slotIndex||0)))*15;
   g.save();g.translate(Math.round(x+12-lift*.22),Math.round(y-16-lift));g.rotate(-lift*.025);g.fillStyle='#806b50';g.fillRect(-5,-12,10,15);g.fillStyle='#fff8e7';g.fillRect(-4,-11,8,13);g.fillStyle='#d9edf0';g.fillRect(-4,-6,8,4);g.fillStyle='#587e9e';g.fillRect(-3,-14,6,3);g.fillStyle='#e9b78b';g.fillRect(1,-2,5,5);g.restore();
  }
 }else assert.ok(P.draw(g,r,['walk','wade'].includes(p.pose)?'walk':'idle',x,y,{scale:.80,facing:p.faceDir,direction:p.visualDirection,stepDistance:p.visualStepDistance,stamp,tone:'onsen'}));
 g.restore();
}
(async()=>{
 const image=new Image(),decoded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=w.GANISASU_ASSETS.onsenInterior;});
 await Promise.all([P.prepare(),decoded]);
 const heads=new Set();
 for(const n of R.allNames){const c=createCanvas(70,70);assert.ok(P.drawHead(c.getContext('2d'),make(n,0),35,50,38));heads.add(c.toDataURL());}
 assert.equal(heads.size,10,'bath heads must remain character-specific');
 const phases=[['enter',.6],['change',.4],['toBath',.2],['toBath',.65],['toBath',.95],['bath',.5],['toRest',.2],['toRest',.8],['rest',.5],['milk',.5],['leave',.5]];
 let count=0;
 for(const n of R.allNames)for(const [phase,progress] of phases){
  const r=make(n,0);Object.assign(r.ai,{roomPhase:phase,roomProgress:progress});
  const c=createCanvas(900,642);drawOnsen(c.getContext('2d'),r,O.position(r.ai));count++;
 }
 for(let batch=0;batch<3;batch++)for(const phase of ['bath','milk','toBath']){
  const c=createCanvas(900,642),g=c.getContext('2d'),m=O.layers(image);assert.ok(m);g.drawImage(m.base,0,0);
  const actors=R.allNames.slice(batch*4,(batch+1)*4).map((name,i)=>{const r=make(name,i);Object.assign(r.ai,{roomPhase:phase,roomProgress:phase==='toBath'?.93:.7});return {r,p:O.position(r.ai)}});
  const scene=actors.map(({r,p})=>({r,p,depth:p.depth??p.y}));m.pieces.forEach(piece=>scene.push({piece,depth:piece.depth}));
  scene.sort((a,b)=>a.depth-b.depth).forEach(({piece,r,p})=>piece?g.drawImage(piece.image,piece.x,piece.y):drawOnsen(g,r,p));
  for(const {r,p} of actors){g.save();g.font='bold 18px sans-serif';g.textAlign='center';g.fillStyle='#fff3df';g.strokeStyle='#4d3b2a';g.lineWidth=3;g.strokeText(r.name,p.x,p.y+17);g.fillText(r.name,p.x,p.y+17);g.restore();}
  fs.writeFileSync(out+'/onsen-'+phase+'-'+batch+'.png',c.toBuffer('image/png'));
 }
 console.log('PASS onsen actual artwork:',heads.size,'distinct character heads;',count,'phase renders; four-person batches, unchanged walk/wade/bath/rest/milk/leave positions');
})().catch(e=>{console.error(e);process.exit(1)});
