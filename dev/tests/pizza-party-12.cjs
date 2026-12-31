/* Real pizza shop, six approved character sprites, all action phases. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const {createCanvas,Image,GlobalFonts}=require('@napi-rs/canvas');
for(const style of ['Regular','Bold']){const font='/usr/share/fonts/opentype/noto/NotoSansCJK-'+style+'.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'sans-serif');}
const cwd=process.cwd(),w={},document={createElement(name){assert.equal(name,'canvas');return createCanvas(1,1);}};
const ctx=vm.createContext({window:w,document,Image,Math,Date,URLSearchParams,console});
for(const f of ['character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','interior-art','workplace-art']){
 vm.runInContext(fs.readFileSync(path.join(cwd,'js/engine',f+'.js'),'utf8'),ctx,{filename:f+'.js'});
}
const P=w.GANISASU_CHARACTER_POSES,A=w.GANISASU_WORKPLACE_ART;
const names=['まゆっち','だいっち','けつっち','たけっち','かずきっち','おふうっち'];
const residents=names.map((name,i)=>({id:'person-'+i,name,ai:{mode:'group-event',groupRuleId:'pizzaParty'}}));
const event={ruleId:'pizzaParty',names,residents:residents.map(r=>r.id),at:10000,duration:32000,venueId:'test-pizza'};
(async()=>{
 await Promise.all([P.prepare(),A.prepareHD()]);
 assert.ok(A.hdReady('game'));assert.ok(names.every(n=>P.ready(n)&&P.mealReady(n)));
 const sheet=createCanvas(960*2,640*2),g=sheet.getContext('2d');g.imageSmoothingEnabled=false;
 const canvas=createCanvas(960,640),c=canvas.getContext('2d');let frames=0,previous=null;
 for(let t=0;t<=32000;t+=100){
  const stamp=event.at+t;
  const actors=A.pizzaPartyPositions(event,residents,stamp);
  assert.equal(actors.length,6);assert.deepEqual(Array.from(actors,a=>a.r.name),names);
  if(previous){for(let i=0;i<6;i++){assert.ok(Math.hypot(actors[i].p.x-previous[i].p.x,actors[i].p.y-previous[i].p.y)<6);}}
  for(let i=0;i<6;i++){assert.ok(actors[i].p.x>180&&actors[i].p.x<780);assert.ok(actors[i].p.y>260&&actors[i].p.y<540);assert.equal(actors[i].p.alpha,1);
    for(let j=0;j<i;j++)assert.ok(Math.hypot(actors[i].p.x-actors[j].p.x,actors[i].p.y-actors[j].p.y)>=70);}
  previous=actors;
  if(t%500===0){c.clearRect(0,0,960,640);assert.equal(A.drawPizzaParty(c,event,residents,{poses:P,stamp,names:false}).length,6);frames++;}
  if([1000,2200,5000,7300].includes(t)){c.clearRect(0,0,960,640);A.drawPizzaParty(c,event,residents,{poses:P,stamp,names:false});const i=[1000,2200,5000,7300].indexOf(t);g.drawImage(canvas,(i%2)*960,Math.floor(i/2)*640);}
 }
 assert.equal(A.pizzaPartyPositions(event,residents.slice(0,5),12000).length,0);
 assert.equal(A.drawPizzaParty(c,{...event,ruleId:'golf'},residents,{poses:P}),false);
 assert.equal(A.drawPizzaParty(c,event,residents.filter(r=>r.name!=='だいっち'),{poses:P}),false);
 // The ordinary pizza room and its resident behavior must remain intact.
 assert.equal(A.draw(c,'game',[{r:{name:'だいっち',id:'owner',ai:{workplaceRole:'owner',roomPhase:'work'}}}],{poses:P,names:false}).length,1);
 const dir=process.env.QA_DIR||'/tmp';fs.writeFileSync(path.join(dir,'pizza-party-review.png'),sheet.toBuffer('image/png'));
 console.log('PASS '+frames+' real six-resident pizza party frames, 321 time samples separated, incomplete roster rejected, normal pizza room preserved.');
})().catch(e=>{console.error(e);process.exit(1)});
