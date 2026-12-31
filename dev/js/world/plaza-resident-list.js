/* All residents, not a hardcoded subset. Keyed buttons preserve scroll/focus
 * while the simulation updates each resident's current status. */
(()=>{
'use strict';
function describe(r,{facility,now=Date.now()}={}){
 const a=r.ai||{},f=facility?.(a.facilityId),id=a.facilityId||a.activity||'',name=f?.name;
 if(a.workplaceRole){
  const owner=a.workplaceRole==='owner',phase=a.roomPhase;
  if(a.mode==='walk'||a.mode==='queue'||a.roomPending)return {text:owner?'職場へ移動中':'依頼へ移動中',kind:'walk'};
  if(phase==='work')return {text:'お仕事中',kind:'visit'};
  if(phase==='request')return {text:'仕事の依頼中',kind:'chat'};
  if(phase==='enter'||phase==='leave')return {text:phase==='enter'?'施設に入店中':'退店中',kind:'walk'};
 }
 if(a.mode==='group-wait')return {text:'イベント準備中',kind:'wait'};
 if(a.mode==='group-arrived')return {text:'仲間を待ち中',kind:'wait'};
 if(a.mode==='group-retry')return {text:'道が空くのを待つ',kind:'wait'};
 if(a.mode==='walk'&&a.groupToken)return {text:({benchpress:'筋トレへ',golf:'ゴルフへ',sushi:'回転寿司へ',stream:'配信ごっこへ'})[a.groupRuleId]||'イベントへ移動',kind:'walk'};
 if(a.mode==='group-event')return {text:({benchpress:'筋トレ中',golf:'ゴルフ中',sushi:'お寿司中',stream:'配信ごっこ中'})[a.groupRuleId]||'おでかけ中',kind:'play'};

 if(a.dialogue&&now<a.dialogue.until||a.mode==='social'){
  const place=a.dialogue?.place;
  return {text:place==='tea'?'お茶しながら会話':place==='bath'?'湯船でおしゃべり':place==='bath-rest'?'湯上がりの会話':place==='meal'?'食事しながら会話':'おしゃべり中',kind:'chat'};
 }
 if(a.mode==='queue'||a.roomPending)return {text:'順番待ち',kind:'wait'};
 if(a.roomDone||a.mode==='meeting')return {text:'仲間を待ち中',kind:'wait'};
 if(a.roomWaiting)return {text:'道を譲り中',kind:'wait'};
 if(a.mode==='follow')return {text:'まゆっちと一緒',kind:'walk'};
 if(a.mode==='walk')return {text:name?name+'へ':'散歩中',kind:'walk'};
 if(a.mode==='visit'){
  const phase=a.roomPhase;
  const phases={enter:'入店中',order:'注文中',toPickup:'料理の受取へ',pickup:'料理受取中',toSeat:'席へ移動中',sit:'着席中',eat:'食事中',change:'着替え中',toBath:'浴場へ移動中',bath:'入浴中',toRest:'休憩所へ',rest:'休憩中',milk:'牛乳で休憩中',leave:'退店中'};
  if(phase&&phases[phase])return {text:id==='cafe'&&a.cafeOrder==='tea'&&['eat','pickup','toPickup'].includes(phase)?({eat:'お茶中',pickup:'お茶受取中',toPickup:'お茶の受取へ'}[phase]):phases[phase],kind:['eat','order','pickup','toPickup'].includes(phase)?'food':id==='onsen'?'bath':'visit'};
  if(id==='cafe'||id==='picnic'||f?.kind==='eat')return {text:id==='picnic'?'ピクニック':a.cafeOrder==='tea'?'カフェでお茶中':'食事中',kind:'food'};
  if(id==='onsen'||f?.kind==='onsen')return {text:'温泉で休憩',kind:'bath'};
  if(id.startsWith('bench')||f?.kind==='sit')return {text:'ベンチで休憩',kind:'rest'};
  if(id==='carousel'||id==='playground'||f?.kind==='play')return {text:id==='carousel'?'遊具に乗車中':'遊び中',kind:'play'};
  if(id==='ferris')return {text:'観覧車に乗車中',kind:'play'};
  return {text:name?name+'で過ごす':'施設を利用中',kind:'visit'};
 }
 return {text:'のんびり休憩',kind:'rest'};
}
function create({document,host,count,hint,poses,open}){
 const cards=new Map();
 function make(r){
  const button=document.createElement('button');button.type='button';button.className='plaza-resident-card';
  const avatar=document.createElement('span');avatar.className='plaza-resident-avatar';avatar.setAttribute('aria-hidden','true');
  const canvas=document.createElement('canvas');canvas.width=48;canvas.height=48;canvas.hidden=true;
  const fallback=document.createElement('span');fallback.className='plaza-resident-fallback';avatar.append(canvas,fallback);
  const words=document.createElement('span');words.className='plaza-resident-words';
  const name=document.createElement('strong'),status=document.createElement('small');words.append(name,status);
  button.append(avatar,words);
  const card={button,canvas,fallback,name,status,faceName:null,id:r.id};
  button.addEventListener('click',()=>open(card.id));
  return card;
 }
 function render(residents,options={}){
  const ids=new Set(residents.map(r=>String(r.id)));
  for(const [id,c] of cards)if(!ids.has(id)){c.button.remove();cards.delete(id);}
  for(const [i,r] of residents.entries()){
   const id=String(r.id);let c=cards.get(id);
   if(!c){c=make(r);cards.set(id,c);}
   c.id=r.id;
   if(c.name.textContent!==r.name)c.name.textContent=r.name;
   if(c.faceName!==r.name){
    c.fallback.textContent=r.face||'😊';
    const g=c.canvas.getContext?.('2d');
    if(g&&poses?.ready?.(r.name)){g.clearRect(0,0,48,48);if(poses.drawHead(g,r,24,44,44)){c.faceName=r.name;c.canvas.hidden=false;c.fallback.hidden=true;}}
    if(c.faceName!==r.name){c.canvas.hidden=true;c.fallback.hidden=false;}
   }
   const d=describe(r,options),full=options.fullStatus?.(r)||d.text;
   if(c.status.textContent!==d.text)c.status.textContent=d.text;
   if(c.button.dataset.kind!==d.kind)c.button.dataset.kind=d.kind;
   if(c.button.title!==full){c.button.title=full;c.button.setAttribute('aria-label',r.name+'：'+full+'。詳細を見る');}
   if(host.children[i]!==c.button)host.insertBefore(c.button,host.children[i]||null);
  }
  host.hidden=!residents.length;count.hidden=!residents.length;hint.hidden=!residents.length;
  const label='全'+residents.length+'人';if(count.textContent!==label)count.textContent=label;
  const help=residents.length>10?'上下にスクロール・タップで詳細':'タップで詳細';if(hint.textContent!==help)hint.textContent=help;
 }
 return {render};
}
window.GANISASU_PLAZA_RESIDENT_LIST={create,describe};
})();
