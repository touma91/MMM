const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createCanvas,Image,loadImage}=require('@napi-rs/canvas');
const w={},document={createElement:()=>createCanvas(1,1)};
const c=vm.createContext({window:w,document,Image,console,Math,Date,Uint8ClampedArray,URLSearchParams});
for(const f of ['roster-catalog','character-motion','character-sprites','character-direction-sprites','character-meal-sprites','character-play-sprites','roster-pose-atlas','wardrobe-masks-59','wardrobe','character-poses'])vm.runInContext(fs.readFileSync('js/engine/'+f+'.js','utf8'),c);
const W=w.GANISASU_WARDROBE,P=w.GANISASU_CHARACTER_POSES,R=w.GANISASU_ROSTER,all=R.allNames,atlas=w.GANISASU_ROSTER_POSES;
const pixels=a=>a.getContext('2d').getImageData(0,0,a.width,a.height).data;
(async()=>{
 await P.prepare();
 let changed=0,frames=0,outside=0,alpha=0;
 const review=createCanvas(4*120,all.length*132),g=review.getContext('2d');g.fillStyle='#ece1c9';g.fillRect(0,0,review.width,review.height);
 for(const [key,a] of Object.entries(atlas)){
  const im=await loadImage(a.png);
  for(const [name,fs] of Object.entries(a.frames))for(const [index,f] of fs.entries()){
   const [x,y,wid,h]=f.rect,src=createCanvas(wid,h),g=src.getContext('2d');g.drawImage(im,x,y,wid,h,0,0,wid,h);const frame={...f,art:src,wardrobeIndex:index,wardrobeGroup:key};
   assert.equal(W.art(name,frame,'original'),src);
   const base=pixels(src),list=w.GANISASU_WARDROBE_MASKS[key][name][index],mask=new Set();
   for(let i=0;i<list.length;i+=2)for(let n=list[i];n<list[i]+list[i+1];n++)mask.add(n);
   for(const style of W.styles.filter(s=>s.rgb)){
    const v=W.art(name,frame,style.id),b=pixels(v);let changes=0;
    for(let i=0;i<base.length;i+=4){
     if(base[i+3]!==b[i+3])alpha++;
     for(let n=0;n<3;n++)if(base[i+n]!==b[i+n]){
      if(mask.has(i/4))changes++;
      else outside++;
     }
    }
    assert.ok(changes>20,name+' '+key+' '+index);changed+=changes;frames++;
   }
  }
 }
 assert.equal(alpha,0,'silhouette alpha unchanged');assert.equal(outside,0,'pixels outside garment mask unchanged');
 all.forEach((name,row)=>W.styles.filter(s=>!s.reward).forEach((style,col)=>P.draw(g,{name,id:name},'idle',col*120+60,row*132+118,{scale:1.8,direction:'south',stamp:1,outfit:style.id})));
 fs.writeFileSync('/tmp/wardrobe-front-review.png',review.toBuffer('image/png'));
 let saves=0,game={discovered:all.slice(0,4),residents:[]},world={totalVisits:0,metadata:{groupOutings:{history:[],last:{}}}};
 W.configure(game,()=>world,()=>saves++);assert.equal(W.selected(all[0]),'original');assert.equal(W.equip(all[0],'moss'),false);assert.equal(saves,0);
 game.discovered.push(all[4]);assert.equal(W.refresh(),true);assert.equal(W.refresh(),false);assert.equal(saves,1);
 assert.ok(W.equip(all[0],'moss'));assert.equal(W.selected(all[0]),'moss');assert.equal(W.selected(all[1]),'original');
 const naked=P.createFrame(all[1],'idle',0,1,1,'south').toDataURL();assert.ok(W.equip(all[1],'moss'));assert.notEqual(P.createFrame(all[1],'idle',0,1,1,'south').toDataURL(),naked);
 const reload=JSON.parse(JSON.stringify(game));W.configure(reload,()=>world,()=>saves++);assert.equal(W.selected(all[0]),'moss');
 assert.ok(W.equip(all[0],'original'));assert.equal(W.selected(all[0]),'original');
 world.metadata.groupOutings.history=[{completed:false}];assert.equal(W.unlocked('indigo'),false);
 world.metadata.groupOutings.history=[{completed:true}];assert.equal(W.unlocked('indigo'),true);W.refresh();
 world.metadata.groupOutings.history=[];assert.equal(W.unlocked('indigo'),true,'earned clothes remain unlocked');
 const demo={discovered:all,residents:[]};W.configure(demo,()=>({totalVisits:100}),()=>{});W.refresh();assert.ok(W.equip(all[0],'brick'));assert.equal(reload.wardrobe.equipped[all[0]],undefined);
 console.log('PASS wardrobe',JSON.stringify({recoloredFrames:frames,changedChannels:changed,alphaChanges:alpha,outsideChanges:outside,saves}));
})().catch(e=>{console.error(e);process.exit(1)});
