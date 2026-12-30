/* Owner exact phrases and no-bubble gesture regression with real sprite art. */
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image}=require('@napi-rs/canvas');
const w={},document={createElement:()=>createCanvas(1,1)},cx=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const f of ['dialogue-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','character-poses','resident-interactions'])vm.runInContext(fs.readFileSync(__dirname+'/../js/engine/'+f+'.js','utf8'),cx,{filename:f+'.js'});
const D=w.GANISASU_DIALOGUE,P=w.GANISASU_CHARACTER_POSES;
const make=(id,name,energy=90)=>({id,name,wx:id==='A'?100:130,wy:200,relationships:{},ai:{mode:'idle',needs:{energy,satiety:80,joy:80}}});
const noon=new Date(2026,11,30,12).getTime();
const ctxFor=(a,b,place=null,stamp=10000)=>D.context(a,b,{clock:{day:2,minutes:730}},place,stamp,noon);
function getChoice(a,b,id,place=null,stamp=10000){const ctx=ctxFor(a,b,place,stamp),history=[{type:'conversation',day:2,realDate:ctx.realDate,pairKey:ctx.key,dialogueId:'daytime'}];for(let i=0;i<2000;i++){const r=D.choose(a,b,ctx,history,()=>i/2000);if(r?.id===id)return r;}return null;}
for(const n of ['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','つむごん']){
 const a=make('A','けつっち'),b=make('B',n);
 for(const [x,y] of [[a,b],[b,a]]){
  const result=getChoice(x,y,'ketsucchi-thanks');
  assert(result);assert.equal(result.turns[0].speaker,n);assert.equal(result.turns[0].text,'ありがとう！');assert.equal(result.turns[1].speaker,'けつっち');assert.equal(result.turns[1].text,'ｼｭｯｼｭｯﾎﾟｯﾎﾟﾏﾃﾞｲｴﾖｰ‼︎');
 }
}
const other=make('B','ぶっち'),kazu=make('A','かずきっち');
assert.equal(getChoice(kazu,other,'kazukicchi-enough').turns[1].text,'その辺にしとけ');
assert.equal(getChoice(kazu,other,'kazukicchi-survived'),null);
kazu.ai.needs.energy=40;assert.equal(getChoice(kazu,other,'kazukicchi-survived').turns[1].text,'ぎり耐えたー');
assert.equal(getChoice(kazu,other,'kazukicchi-hot'),null);
assert.equal(getChoice(kazu,other,'kazukicchi-hot','meal').turns[1].text,'あっちぃー！');
kazu.ai.lastGoodAt=9000;assert(getChoice(kazu,other,'kazukicchi-hot'));assert.equal(getChoice(kazu,other,'kazukicchi-hot',null,40000),null);
assert.equal(getChoice(make('A','たけっち'),other,'ketsucchi-thanks'),null);
const toto=make('A','ととっち'),choice=getChoice(other,toto,'totocchi-face-shake');assert(choice);assert(!getChoice(other,toto,'totocchi-face-shake','meal'));
assert.equal(choice.turns[1].speaker,'ととっち');assert.equal(choice.turns[1].text,'');assert.equal(choice.turns[1].motion,'head-shake');
const event=D.build(choice,ctxFor(other,toto),10000,6500),silent=event.turns[1];
toto.ai.dialogue=event;other.ai.dialogue=event;assert.equal(D.activeMotion(toto,silent.startAt+1).motion,'head-shake');assert.equal(D.activeMotion(other,silent.startAt+1),null);
assert.equal(D.bubbleLayout({},toto,silent.startAt+1),null);assert.equal(D.bubbleLayout({},other,silent.startAt+1),null);
assert.equal(D.activeMotion(toto,silent.until),null);assert.equal(D.activeMotion(JSON.parse(JSON.stringify(toto)),silent.startAt+1).motion,'head-shake');
// The actual interaction scheduler must handle the silent turn and finish.
const aa=make('A','ととっち'),bb=make('B','ぶっち'),realCtx=ctxFor(aa,bb);
const realHistory=[{type:'conversation',day:2,realDate:realCtx.realDate,pairKey:realCtx.key,dialogueId:'daytime'}];
let seed=null;for(let i=0;i<2000;i++){if(D.choose(aa,bb,realCtx,realHistory,()=>i/2000)?.id==='totocchi-face-shake'){seed=i/2000;break;}}
assert.notEqual(seed,null);
const world={residents:new Map([['A',aa],['B',bb]]),clock:{day:2,minutes:730},events:realHistory.slice(),metadata:{},facilities:new Map()};
let call=0;const scheduler=w.GANISASU_BOX_INTERACTIONS.create({world,interval:1,wallNow:()=>noon,random:()=>call++===0?0:seed});
const live=scheduler.update(10000)[0];assert.equal(live.dialogueId,'totocchi-face-shake');
assert.equal(live.turns[1].motion,'head-shake');assert.equal(aa.ai.dialogue.turns[1].motion,'head-shake');
scheduler.finish(16500);assert.equal(live.completed,true);assert.equal(aa.ai.dialogue,null);assert.equal(bb.ai.dialogue,null);
(async()=>{
 await P.prepare();assert(P.ready('ととっち'));
 const c=createCanvas(120,120),g=c.getContext('2d'),frames=[];
 for(const offset of [0,115,460,690]){
  g.clearRect(0,0,120,120);P.draw(g,toto,'idle',60,98,{scale:1,stamp:silent.startAt+offset,direction:'south'});
  frames.push(g.getImageData(0,0,120,120).data); 
 }
 const difference=(a,b,x1,y1,x2,y2)=>{let n=0;for(let y=y1;y<y2;y++)for(let x=x1;x<x2;x++)for(let k=0;k<4;k++){let i=(y*120+x)*4+k;if(a[i]!==b[i])n++;}return n;};
 assert(difference(frames[0],frames[1],30,0,90,70)>20,'left turn changes face');
 assert(difference(frames[1],frames[2],30,0,90,70)>20,'right turn differs');
 for(let i=1;i<frames.length;i++)assert.equal(difference(frames[0],frames[i],0,72,120,120),0,'torso/feet remain stable');
 if(process.env.QA_DIR){
  fs.mkdirSync(process.env.QA_DIR,{recursive:true});const sheet=createCanvas(480,120),sc=sheet.getContext('2d');
  sc.fillStyle='#eadab4';sc.fillRect(0,0,480,120);
  frames.forEach((data,i)=>{const tmp=createCanvas(120,120),tg=tmp.getContext('2d'),pixels=tg.createImageData(120,120);pixels.data.set(data);tg.putImageData(pixels,0,0);sc.drawImage(tmp,i*120,0);});
  fs.writeFileSync(process.env.QA_DIR+'/toto-shake.png',sheet.toBuffer('image/png'));
 }
 console.log('PASS: exact owner phrases, correct role and thanks context, positive activity window, silent turn without bubble, timed save roundtrip, distinct head movement and stable feet');
})().catch(e=>{console.error(e);process.exitCode=1;});
