/* Construction milestones use the same access rules as the build menu.
 * The small read/queue record lives in the normal game save, so a reload
 * cannot lose a message or replay an acknowledged one. */
(()=>{
'use strict';
const ns=window;
const copy={
 architectOffice:['街づくりの第一歩','建築士事務所ができると、発見した仲間の施設も建てられるようになるよ。','建物をタップして中に入ると、ぶっちが設計の仕事を始めるよ。仲間が家づくりの相談に訪れることも！'],
 sportsClub:['みんなで運動しよう','けつっちのスポーツクラブで運動の相談やトレーニングを楽しめるよ。','中に入ると、けつっちが仕事に戻って仲間の運動をサポートするよ。'],
 library:['クイズに挑戦！','おふうっちの小さな学校では、プレイヤーもクイズに挑戦できるよ。','建物に入ってクイズに正解するとポイントを獲得！ お洋服屋さんで使えるよ。'],
 flowerShop:['おしゃれを楽しもう','つむごんのお洋服屋さんで、仲間の着せ替えができるようになるよ。','学校で集めたポイントで衣装を手に入れて、好きな仲間に着せてみよう。'],
 gameCorner:['焼きたてピザを楽しもう','だいっちのピザ屋さんがオープン！ 仲間がピザを注文しに来るよ。','仲良しのメンバーが揃うと、みんなでピザを焼く特別イベントも発生するよ。']
};
const types=Object.keys(copy);
const game=()=>typeof s!=='undefined'?s:ns.s;
const data=()=>ns.GANISASU_WORLD_DATA;
const eligible=(g,type)=>!!data()?.buildingAccess(type,g.residents||[],g.world||{},g.discovered||[]).allowed;
const has=(g,type)=>(g.world?.builtBuildings||[]).some(b=>b.type===type);
function clean(g){
 const old=g.constructionColumns;
 if(old&&Array.isArray(old.read)&&Array.isArray(old.pending))return old;
 // Existing progress is not treated as a newly earned milestone, but all
 // currently accessible guides remain available from the plaza.
 const read=types.filter(t=>eligible(g,t)||has(g,t)).map(t=>'unlock:'+t);
 if(g.world?.expansionUnlocked||(g.residents||[]).length>=3)read.push('expansion');
 return g.constructionColumns={read,pending:[]};
}
function collect(g,completed=[]){
 const existed=!!g.constructionColumns, st=clean(g);
 let changed=!existed;
 const queue=(id,kind,items)=>{
  if(st.read.includes(id)||st.pending.some(p=>p.id===id))return;
  st.pending.push({id,kind,items});changed=true;
 };
 for(const b of completed){
  if(!types.includes(b.type))continue;
  const id='complete:'+b.type+':'+b.lotId+':'+b.builtAt;
  queue(id,'complete',[b.type]);
 }
 if(!g.world?.expansionUnlocked&&(g.residents||[]).length>=3)queue('expansion','expansion',[]);
 // One compact card for a simultaneous unlock (e.g. office completion).
 const newly=types.filter(t=>eligible(g,t)&&!st.read.includes('unlock:'+t)&&!st.pending.some(p=>p.kind==='unlock'&&p.items.includes(t)));
 if(newly.length){
  st.pending.push({id:'unlocks:'+newly.join(','),kind:'unlock',items:newly});changed=true;
 }
 return changed;
}
function acknowledge(g,id){
 const st=clean(g),i=st.pending.findIndex(p=>p.id===id);
 if(i<0)return false;
 const [p]=st.pending.splice(i,1);
 // Repeated builds each deserve a completion column, but only a pending
 // completion is needed for deduplication; don't accumulate old build IDs.
 if(p.kind==='unlock')for(const t of p.items){const k='unlock:'+t;if(!st.read.includes(k))st.read.push(k);}
 else if(p.kind==='expansion'&&!st.read.includes(id))st.read.push(id);
 return true;
}
ns.GANISASU_CONSTRUCTION_COLUMNS=Object.freeze({collect,acknowledge,copy,eligible});
if(typeof document==='undefined')return;
let dialog,body,title,kicker,close,guide,showing=null,previousFocus;
function el(tag,cls,txt){const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;}
function create(){
 const host=document.getElementById('plazaView')?.querySelector('.plaza-head');
 if(!host)return false;
 guide=el('button','town-column-link','📖 建築コラム');guide.type='button';guide.hidden=true;
 guide.addEventListener('click',()=>present({kind:'guide',items:types.filter(t=>eligible(game(),t)||has(game(),t))}));
 host.append(guide);
 dialog=el('dialog','town-column');dialog.id='constructionColumn';
 dialog.setAttribute('aria-labelledby','constructionColumnTitle');
 const sheet=el('div','town-column-sheet');
 kicker=el('div','town-column-kicker');title=el('h2','');title.id='constructionColumnTitle';
 body=el('div','town-column-body');close=el('button','town-column-close','わかった！');close.type='button';
 close.addEventListener('click',dismiss);
 dialog.addEventListener('cancel',e=>{e.preventDefault();dismiss();});
 sheet.append(kicker,title,body,close);dialog.append(sheet);document.body.append(dialog);return true;
}
function item(type,kind){
 const meta=data().buildingMeta[type], text=copy[type], row=el('article','town-column-item');
 const art=el('div','town-column-art'),src=ns.GANISASU_ASSETS?.['build56_'+type];
 if(src){const image=el('img');image.src=src;image.alt='';art.append(image);}else art.textContent=meta.icon;
 const detail=el('div','town-column-detail');detail.append(el('b','',meta.name),el('span','town-column-label',text[0]));
 detail.append(el('p','',kind==='unlock'?text[1]:text[2]));row.append(art,detail);return row;
}
function present(p){
 if(!dialog||dialog.open)return;
 showing=p;previousFocus=document.activeElement;body.replaceChildren();
 const names=p.items||[];
 if(p.kind==='expansion'){
  kicker.textContent='条件達成！';title.textContent='広場を広げられるよ！';
  const steps=el('div','town-column-expansion');for(const t of ['🌳','🏡','🌿'])steps.append(el('span','',t));body.append(steps,el('p','','住人が3人になったよ！ 広場の南側をタップして新しいエリアを開放しよう。'),el('p','','エリアを開放したら、空き区画から建物を建てられるよ。最初の施設は建築士事務所！'));
 }else{
  kicker.textContent=p.kind==='complete'?'完成おめでとう！':p.kind==='unlock'?'建築条件達成！':'街づくりの手引き';
  title.textContent=p.kind==='complete'?'新しい楽しみが増えたよ！':p.kind==='unlock'?'建てられる施設が増えたよ！':'建築コラム';
  if(p.kind==='unlock')body.append(el('p','town-column-intro','空き区画をタップして、次の施設を建てよう。'));
  for(const type of names)if(types.includes(type))body.append(item(type,p.kind==='guide'?(has(game(),type)?'complete':'unlock'):p.kind));
  if(p.kind==='complete'&&names.includes('architectOffice'))body.append(el('p','town-column-note','ほかの仲間を発見すると、その仲間の施設も建てられるよ。'));
  if(p.kind==='guide'&&!names.length)body.append(el('p','',game().world.expansionUnlocked?'まずはぶっちを発見して建築士事務所を建てよう！':(game().residents||[]).length>=3?'条件達成！ 広場の南側をタップして新しいエリアを開放しよう。':'住人が3人になると、新しいエリアを開放できるよ。'));
 }
 close.textContent=p.kind==='guide'?'閉じる':'わかった！';
 if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
 close.focus({preventScroll:true});
}
function persist(){if(!ns.__ganisasuResetting&&ns.GANISASU_SAVE_SESSION?.owns()!==false)ns.save?.();}
function dismiss(){
 if(!dialog?.open)return;
 if(showing?.id&&acknowledge(game(),showing.id))persist();
 showing=null;if(typeof dialog.close==='function')dialog.close();else dialog.removeAttribute('open');
 previousFocus?.focus?.({preventScroll:true});previousFocus=null;
}
function tick(){
 if(ns.__ganisasuResetting||ns.GANISASU_SAVE_SESSION?.owns()===false||!game()?.world)return;
 if(!dialog&&!create())return;
 const g=game();if(collect(g))persist();
 guide.hidden=!(g.world.expansionUnlocked||g.residents?.length>=3);
 if(document.hidden||dialog.open||document.querySelector('.v9-modal.open,.modal-backdrop.open,#interiorScreen.open,dialog[open]'))return;
 const p=clean(g).pending[0];if(p)present(p);
}
// A successful build is identified by a newly inserted object, not by a
// click, so blocked choices, duplicate clicks and failed builds never notify.
const build=ns.v9Build;
if(typeof build==='function')ns.v9Build=function(...args){
 const g=game(),before=new Set(g?.world?.builtBuildings||[]);
 const result=build.apply(this,args);
 const fresh=(g?.world?.builtBuildings||[]).filter(b=>!before.has(b));
 if(fresh.length&&collect(g,fresh))persist();
 tick();return result;
};
tick();setInterval(tick,500);
document.addEventListener('visibilitychange',tick);
})();
