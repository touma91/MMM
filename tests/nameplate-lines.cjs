const assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm');
const W={}, cx=vm.createContext({window:W,Math,Date});
for(const f of ['engine/depth-sort','engine/dialogue-catalog','world/resident-renderer','engine/world-renderer'])
 vm.runInContext(fs.readFileSync('js/'+f+'.js','utf8'),cx);
const names=['ぶっち','たけっち','ととっち','かずきっち','あさかっち','おふうっち','だいっち','まゆっち','けつっち'];
const labels=[],bubbles=[],lines=[],strokes=[],order=[];
const world={width:800,height:1400,entities:new Map(),residents:new Map(names.map((name,i)=>[i,{id:String(i),name,wx:349+i%3*8,wy:862+Math.floor(i/3)*8,ai:{}}])),clock:{minutes:480}};
const R=W.GANISASU_RESIDENT_RENDERER.create({getFacility:()=>null,now:()=>1000,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),WORLD_W:800,WORLD_H:1400});
const D=W.GANISASU_DIALOGUE;const rs=[...world.residents.values()];
// Four simultaneous dialogue speakers simulate the crowded cafe entrance.
for(let i=0;i<8;i+=2){const a=rs[i],b=rs[i+1],c=D.context(a,b,world,'passing'),d=D.build(D.choose(a,b,c,[],()=>.8),c,1000);a.ai.dialogue=d;b.ai.dialogue=d;}
const renderer=W.GANISASU_BOX_RENDERER.create({drawResident(){},drawResidentLabel(ctx,r){labels.push(r);order.push("name");R.drawLabel(ctx,r);},drawResidentBubble(ctx,r){bubbles.push(r);order.push("bubble");R.drawBubble(ctx,r);}});
const ctx={canvas:{width:800,height:1400},measureText(x){return{width:[...x].length*14}},save(){},restore(){},setTransform(){},clearRect(){},beginPath(){},arc(){},roundRect(){},fill(){},closePath(){},fillText(){},moveTo(x,y){lines.push(['move',x,y,this.strokeStyle]);},lineTo(x,y){lines.push(['line',x,y,this.strokeStyle]);},stroke(){strokes.push({color:this.strokeStyle,w:this.lineWidth});if(this.strokeStyle==="#795d40"||this.strokeStyle==="#fff9ea")order.push("leader");}};
renderer.render(ctx,world,{stamp:1001});
assert.equal(labels.length,9);assert.equal(new Set(labels.map(r=>r.name)).size,9);
assert.ok(labels.some(r=>Math.abs(r.visualLabelY-(r.wy-72))>8||Math.abs(r.visualLabelX-r.wx)>8),'crowded labels actually displaced');
assert.ok(bubbles.length>0,'speech bubbles still drawn');
assert.ok(strokes.some(x=>x.color==='#795d40'&&x.w===2.1),'intentional thicker leader')
assert.ok(strokes.some(x=>x.color==='#fff9ea'&&x.w===3.8),'cream keyline')
assert.ok(order.lastIndexOf('leader')<order.indexOf('name'),'all leaders behind all annotations')
assert.ok(!lines.some(x=>x[3]==='rgba(100,80,59,.63)'),'no hairline annotation leaders')
console.log('PASS nine crowded labels, speech bubbles, thick outlined leaders behind text');
