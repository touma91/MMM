/* Actual onsen art and phase positions for all ten residents, including
 * submerged front-head crop, wading, rest & milk. Capacity stays four.
 * A Node canvas rendering check, not an iPhone/device test. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}

const w={}, document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const context=vm.createContext({window:w,document,Image,console,Math,Date,URLSearchParams});
for(let i=1;i<=7;i++)vm.runInContext(fs.readFileSync(__dirname+'/../js/assets/world-v10-assets-'+i+'.js','utf8'),context);
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','onsen-room','room-traffic'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),context,{filename:f+'.js'});
const R=w.GANISASU_ROSTER,P=w.GANISASU_CHARACTER_POSES,O=w.GANISASU_ONSEN_ROOM;
const out=process.env.QA_DIR||'../qa-world-canvas';fs.mkdirSync(out,{recursive:true});
const stamp=1000;
function make(name,i){return {name,id:'demo-'+i,ai:{slotIndex:i}};}
function drawOnsen(g,r,p){
 if(p.alpha===0)return;
 g.save();g.globalAlpha=p.alpha??1;
 assert.ok(O.drawActor(g,r,p,{poses:P,stamp}));
 g.restore();
}
function render(g,image,actors,labels=true){
 const m=O.layers(image);assert.ok(m);g.drawImage(m.base,0,0);
 const scene=actors.map(({r,p})=>({r,p,depth:p.depth??p.y}));m.pieces.forEach(piece=>scene.push({piece,depth:piece.depth}));
 scene.sort((a,b)=>a.depth-b.depth).forEach(({piece,r,p})=>piece?g.drawImage(piece.image,piece.x,piece.y):drawOnsen(g,r,p));
 if(labels)for(const {r,p} of actors){if(p.hideLabel||p.alpha===0)continue;g.save();g.globalAlpha=p.alpha??1;g.font='bold 18px sans-serif';g.textAlign='center';g.fillStyle='#fff3df';g.strokeStyle='#4d3b2a';g.lineWidth=3;g.strokeText(r.name,p.x,Math.min(621,p.y+(p.zone==='pool'?24:13)));g.fillText(r.name,p.x,Math.min(621,p.y+(p.zone==='pool'?24:13)));g.restore();}
}
(async()=>{
 const image=new Image(),decoded=new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=w.GANISASU_ASSETS.onsenInterior;});
 await Promise.all([P.prepare(),decoded]);
 const heads=new Set();
 for(const n of R.allNames){const c=createCanvas(70,70);assert.ok(P.drawHead(c.getContext('2d'),make(n,0),35,55,O.scale.head));heads.add(c.toDataURL());}
 assert.equal(heads.size,R.allNames.length,'bath heads must remain character-specific');
 const phases=[['enter',.6],['change',.4],['toBath',.2],['toBath',.65],['toBath',.95],['bath',.5],['toRest',.2],['toRest',.8],['rest',.5],['milk',.5],['leave',.5]];
 let count=0;
 for(const n of R.allNames)for(const [phase,progress] of phases){
  const r=make(n,0);Object.assign(r.ai,{roomPhase:phase,roomProgress:progress});
  const c=createCanvas(900,642);drawOnsen(c.getContext('2d'),r,O.position(r.ai));count++;
 }
 for(let batch=0;batch<Math.ceil(R.allNames.length/4);batch++)for(const phase of ['bath','milk','toBath']){
  const c=createCanvas(900,642),g=c.getContext('2d');
  const actors=R.allNames.slice(batch*4,(batch+1)*4).map((name,i)=>{const r=make(name,i);Object.assign(r.ai,{roomPhase:phase,roomProgress:phase==='toBath'?.93:.7});return {r,p:O.position(r.ai)}});
  render(g,image,actors);
  fs.writeFileSync(out+'/onsen-'+phase+'-'+batch+'.png',c.toBuffer('image/png'));
 }
 // Check the real door's projected floor plane in both travel directions.
 const curtain=O.objects.find(x=>x.id==='entry-curtain'),counts={behind:0,front:0};
 for(const phase of ['toBath','toRest'])for(let slot=0;slot<4;slot++){
  const r=make(R.allNames[slot],slot);
  const shot={};
  for(let i=0;i<=2000;i++){
   Object.assign(r.ai,{roomPhase:phase,roomProgress:i/2000});
   const p=O.position(r.ai);if(p.zone!=='lower')continue;
   const side=O.doorwaySide(p.x,p.y);if(!side)continue;
   counts[side]++;
   const depth=p.depth??p.y;
   assert.ok(side==='behind'?depth<curtain.depth:depth>curtain.depth,'noren must hide residents on the inside side');
   assert.equal(Boolean(p.hideLabel),side==='behind');
   if(slot===0&&p.alpha>.08&&p.x>=748&&p.x<=800&&(!shot[side]||p.alpha>shot[side].p.alpha))shot[side]={r:{...r,ai:{...r.ai}},p};
  }
  for(const [side,data] of Object.entries(shot)){const c=createCanvas(900,642);render(c.getContext('2d'),image,[data]);fs.writeFileSync(out+'/onsen-'+phase+'-'+side+'.png',c.toBuffer('image/png'));}
 }
 assert.ok(counts.behind>0&&counts.front>0);
 // Check four real walking, seated and bathing silhouettes at new scale.
 for(const phase of ['enter','change','toBath','bath','toRest','rest','milk','leave']){
  for(const progress of [.03,.17,.38,.45,.51,.7,.73,.78,.94]){
   const actors=[0,1,2,3].map(i=>{const r=make(R.allNames[i],i);Object.assign(r.ai,{roomPhase:phase,roomProgress:progress});return {r,p:O.position(r.ai)}});
   for(const {p} of actors){assert.ok(p.renderScale>=1.24);assert.ok(p.alpha>=0&&p.alpha<=1);}
   if(phase==='toBath'||phase==='toRest'||phase==='enter'||phase==='rest'){
    const c=createCanvas(900,642);render(c.getContext('2d'),image,actors);fs.writeFileSync(out+'/onsen-'+phase+'-'+Math.round(progress*100)+'.png',c.toBuffer('image/png'));
   }
  }
 }
 // Representative single walker traversing the rail opening, not an
 // artificial same-phase crowd. The production room planner is tested below.
 for(const progress of [.70,.719,.735,.755,.80]){
  const r=make(R.allNames[0],0);Object.assign(r.ai,{roomPhase:'toBath',roomProgress:progress});
  const p=O.position(r.ai),c=createCanvas(900,642);render(c.getContext('2d'),image,[{r,p}]);fs.writeFileSync(out+'/onsen-stairs-'+Math.round(progress*1000)+'.png',c.toBuffer('image/png'));
 }
 // Actual staggered four-person visit using engine reservation schedules.
 // Keep the production separation and mark labels only if the visitor is
 // truly at a visible location, not the middle of a hidden portal.
 const T=w.GANISASU_ROOM_TRAFFIC,group=[];
 for(let i=0;i<4;i++){const r=make(R.allNames[i],i);r.ai.roomPlan=T.plan('onsen',r.ai,group.map(r=>r.ai),1000,30000);group.push(r);}
 let max=0,min=Infinity,poolMin=Infinity,simultaneousShot=false;
 const end=Math.max(...group.map(r=>T.endAt(r.ai.roomPlan)));
 for(let t=1000;t<end;t+=20){
  const actors=group.map(r=>({r,p:T.actualAt('onsen',r.ai,t)})).filter(a=>a.p&&(a.p.alpha??1)>.35);
  max=Math.max(max,actors.length);
  for(let i=0;i<actors.length;i++)for(let j=i+1;j<actors.length;j++){
   const p=actors[i].p,q=actors[j].p,d=Math.hypot(p.x-q.x,p.y-q.y);min=Math.min(min,d);if(p.zone!=='lower'&&q.zone!=='lower')poolMin=Math.min(poolMin,d);
  }
  if(actors.length===4&&!simultaneousShot){simultaneousShot=true;const c=createCanvas(900,642);render(c.getContext('2d'),image,actors,false);fs.writeFileSync(out+'/onsen-four-scheduled.png',c.toBuffer('image/png'));}
 }
 assert.equal(max,4);assert.ok(min>=18&&poolMin>=32);
 console.log('PASS actual scheduled 4-person occupancy, minimum clearance',min.toFixed(2),'upper/pool',poolMin.toFixed(2));
 console.log('PASS door threshold depth/labels,',counts.behind+counts.front,'actual route samples; onsen render scale',O.scale);
 console.log('PASS onsen actual artwork:',heads.size,'distinct character heads;',count,'phase renders; four-person batches, room-scale walk/wade/bath/rest/milk/leave rendering');
})().catch(e=>{console.error(e);process.exit(1)});
