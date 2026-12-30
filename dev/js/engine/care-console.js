/* Original pocket-game UI for the care preview. Pure presentation: it observes
 * the authoritative growth state, never changes the save or action rules. */
(()=>{
'use strict';
if(new URLSearchParams(location.search).get('boxworld')!=='preview')return;
const care=document.getElementById('careView'),card=care?.querySelector(':scope > .card'),room=document.getElementById('petstage');
if(!card||!room)return;
card.classList.add('care-console');
const label=document.createElement('div');label.className='console-label';
label.innerHTML='<span class="console-led"></span><b>育成ルーム</b><span class="console-mode">GANISASU ROOM</span>';
card.prepend(label);
const path=document.createElement('div');path.className='growth-journey';path.setAttribute('aria-label','成長段階');
['たまご','幼少期','思春期','最終進化'].forEach((name,i)=>{
 const el=document.createElement('div');el.className='journey-step';el.dataset.step=String(i);
 const icon=document.createElement('span');icon.className='journey-icon';
 const art=window.GANISASU_CARE_STAGE_ART?.[['egg','baby','butchiTeen'][i]];
 if(art){const img=document.createElement('img');img.src=art;img.alt='';icon.append(img);}else icon.textContent='★';
 const text=document.createElement('small');text.textContent=name;el.append(icon,text);path.append(el);
});
card.querySelector('.topline').insertAdjacentElement('afterend',path);
// Reorganize the existing elements, never replacing buttons or changing rules.
const actions=card.querySelector('.actions'),stats=card.querySelector('#stats'),sendArea=card.querySelector('#sendResidentArea');
const actionHeader=document.createElement('div');actionHeader.className='care-action-heading';
actionHeader.innerHTML='<b>お世話をする</b><span>好きなことを選んでね</span>';
actions.before(actionHeader);actions.after(sendArea);sendArea.after(stats);
const picker=document.getElementById('v9EggPicker');if(picker)card.querySelector('#mood').after(picker);
const roomBadge=document.createElement('span');roomBadge.className='care-room-badge';roomBadge.setAttribute('aria-hidden','true');
roomBadge.textContent='そだてる部屋';room.append(roomBadge);
const effect=document.createElement('div');effect.className='growth-celebrate';effect.setAttribute('aria-hidden','true');
effect.innerHTML='<div class="reveal-backdrop"></div><div class="reveal-rays"></div><img class="reveal-before" alt=""><div class="reveal-light"></div><div class="reveal-banner"><small></small><strong></strong></div><span class="reveal-bottom"></span><div class="reveal-particles"></div>';
const colors=['#ffe5a0','#f7b66e','#f1d77c','#fff8d5','#a9cb83'];
for(let i=0;i<16;i++){const particle=document.createElement('i');particle.style.setProperty('--angle',(i*22.5)+'deg');particle.style.setProperty('--delay',(i%4*.04)+'s');particle.style.setProperty('--spark',colors[i%colors.length]);effect.querySelector('.reveal-particles').append(particle);}
room.append(effect);
const announce=document.createElement('span');announce.className='care-a11y-status';announce.setAttribute('role','status');announce.setAttribute('aria-live','polite');card.append(announce);
const resultBadge=document.createElement('div');resultBadge.className='care-result-badge';resultBadge.hidden=true;resultBadge.textContent='図鑑に登録済み';card.querySelector('#petname').after(resultBadge);

// Tiny handcrafted original pixel pictograms: consistent discrete outlines,
// no platform-dependent emoji art in the main care controls.
const palette={D:'#77513f',K:'#493b38',W:'#fff9e4',G:'#637c50',L:'#a7c984',R:'#d86657',P:'#edaaa3',Y:'#edb84d',S:'#d5d5ca',B:'#78a8b4',C:'#bce4e5',N:'#686f9b',O:'#c78754',H:'#e8c9a5',U:'#b55a53',T:'#a18dba'};
const patterns={
 food:["................","................",".......DD.......","......DWWD......",".....DWWWWD.....","....DWWWWWWD....","...DWWWWWWWWD...","..DWWWWWWWWWWD..","..DWWGGGGWWWWD..","..DWWGLLGWWWWD..","..DWWGLLGWWWWD..","..DWWGGGGWWWWD..","...DDDDDDDDDD...",".....SSSSSS.....","................","................"],
 play:["................",".....DDDDD......","...DDRRYRRD.....","..DRRRYWWRRD....",".DRRRYWWRRYRD...",".DRRYWWRRYWWD...",".DYYWWRRYYWRD...",".DYWWRRYYWRRD...",".DWWRRYYWRRRD...","..DRRYYWRRRD....","...DRYRRRRD.....","....DDDDDD......","....SSSSSS......","................","................","................"],
 bath:["................","........C.......","...C..C.W.C.....","..CWC...C.......","...C..W.....C...","..DCCCCCCCCC D..".replace(' ',''),".DWWWWWWWWWWWD..",".DBBBBBBBBBBBD..",".DBBCCCCCCCBBD..","..DBBBBBBBBBD...","...DDDDDDDDD....","....D.....D.....","....D.....D.....","................","................","................"],
 sleep:["................",".........Y......","...DD...YYY.....","..DYYD...Y......",".DYYD...........",".DYYD.....Y.....",".DYYD....YYY....",".DYYYD....Y.....","..DYYYDDD.......","...DYYYYYD......","....DDDDD.......","................","................","................","................","................"],
 chat:["................","................","..DDDDDDDDDD....",".DWWWWWWWWWWD...",".DWWWWWWWWWWD...",".DWWGWWGWWGWD...",".DWWGWWGWWGWD...",".DWWWWWWWWWWD...","..DDWWWWDDDD....","....DWWD........","....DWD.........","....DD..........","................","................","................","................"],
 study:["................",".....D..........","..DDDDDDDDDDDD..",".DRRRRRRRRRRRD..",".DRWWWWWWWWRRD..",".DRWWWWWWWWRRD..",".DDDDDDDDDDDDD..",".DGGGGGGGGGGGD..",".DGWWWWWWWWGGD..",".DGWWWWWWWWGGD..",".DDDDDDDDDDDDD..",".DBBBBBBBBBBBD..",".DBWWWWWWWWBBD..","..DDDDDDDDDDD...","................","................"],
 train:["................","................","....DD....DD....","...DKKD..DKKD...","..DKSKD..DKSKD..","..DKSKDDDDKSKD..","..DKSKSSSSKSKD..","..DKSKDDDDKSKD..","..DKSKD..DKSKD..","...DKKD..DKKD...","....DD....DD....","................","................","................","................","................"],
 warm:["................","................","...DDD...DDD....","..DPRRD.DRRPD...",".DPRRRRDRRRRPD..",".DPRRRRRRRRRPD..",".DPRRRRRRRRRPD..","..DPRRRRRRRPD...","...DPRRRRRPD....","....DPRRRPD.....",".....DRRPD......","......DDD.......",".......D........","................","................","................"],
 voice:["................",".........DDDD...",".........DYYD...",".........DYYD...",".........D..D...",".........D..D...",".........D......","...DDD...D......","..DYYYD..D......","..DYYYDDDD......","...DDDDD........","................","................","................","................","................"]
};
function pictogram(type){
 const rows=patterns[type];if(!rows)return '';
 let pixels='';rows.forEach((line,y)=>[...line].forEach((c,x)=>{if(palette[c])pixels+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+palette[c]+'"/>';}));
 return '<svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">'+pixels+'</svg>';
}
for(const button of card.querySelectorAll('.action')){
 const type=button.dataset.growthAction||button.getAttribute('onclick')?.match(/act\('([^']+)'\)/)?.[1];
 const icon=button.querySelector('span');if(icon&&patterns[type]){icon.innerHTML=pictogram(type);button.dataset.consoleAction=type;}
}
const feedback=document.createElement('div');feedback.className='care-action-feedback';feedback.setAttribute('aria-hidden','true');
feedback.innerHTML='<b></b>';room.append(feedback);
const prop=document.createElement('div');prop.className='care-action-prop';prop.setAttribute('aria-hidden','true');room.append(prop);
const motes=document.createElement('div');motes.className='care-motes';motes.setAttribute('aria-hidden','true');
for(let i=0;i<6;i++){const dot=document.createElement('i');dot.style.setProperty('--i',String(i));dot.style.setProperty('--drift',((i%2?1:-1)*(15+11*i))+'px');dot.style.setProperty('--rise',(-22-i*10)+'px');motes.append(dot);}
room.append(motes);
const reactions={food:'おいしい！',play:'たのしい！',bath:'さっぱり！',sleep:'すやすや',chat:'なかよし！',study:'わかった！',train:'きたえた！',warm:'ぽかぽか',voice:'きこえた！'};
const glyphs={food:'◇',play:'✦',bath:'○',sleep:'z',chat:'♡',study:'!',train:'★',warm:'♡',voice:'♪'};
let feedbackTimer=0,buttonTimer=0;
const takeAction=window.act;
window.act=function(type){
 const before=s.care,phase=s.stage,love=s.stats.love;
 if(room.classList.contains('celebrating')&&s.stage!==3)clearCelebration();
 const result=takeAction.apply(this,arguments);
 if(s.care>before&&s.stage===phase&&reactions[type]){
  clearTimeout(feedbackTimer);clearTimeout(buttonTimer);
  room.classList.remove('care-reacting');void feedback.offsetWidth;
  prop.innerHTML=pictogram(type);
  const gain=Math.max(0,(s.stats.love||0)-(love||0));
  feedback.querySelector('b').textContent=reactions[type]+(gain?' ♡+'+gain:'');
  room.dataset.reaction=type;
  motes.querySelectorAll('i').forEach(dot=>dot.textContent=glyphs[type]);
  room.classList.add('care-reacting');feedbackTimer=setTimeout(()=>room.classList.remove('care-reacting'),1450);
  card.querySelectorAll('.action.just-cared').forEach(b=>b.classList.remove('just-cared'));
  const pressed=card.querySelector('[data-console-action="'+type+'"]');
  if(pressed){pressed.classList.add('just-cared');buttonTimer=setTimeout(()=>pressed.classList.remove('just-cared'),530);}
 }
 return result;
};
let previousStage=s.stage,previousName=s.name,timer=0,pending=null,freshDiscovery=false,seen=new Set(s.discovered);
const isRoomVisible=()=>care.classList.contains('active')&&!document.getElementById('book').classList.contains('active')&&!document.hidden;
function clearCelebration(){
 clearTimeout(timer);room.classList.remove('celebrating');card.classList.remove('revealing-final');delete room.dataset.reveal;
}
function playReveal(data){
 clearCelebration();room.classList.remove('care-reacting');room.dataset.reveal=data.stage===3?'final':'hatch';
 const before=effect.querySelector('.reveal-before');
 const oldArt=window.GANISASU_CARE_STAGE_ART?.[data.stage===3?'baby':'egg'];
 if(oldArt)before.src=oldArt;else before.removeAttribute('src');
 effect.querySelector('.reveal-banner small').textContent=data.stage===3?(data.fresh?'NEW FRIEND!':'GROWTH COMPLETE!'):'HAPPY BIRTHDAY!';
 effect.querySelector('strong').textContent=data.stage===3?data.name+' だ！':'たまごがかえった！';
 effect.querySelector('.reveal-bottom').textContent=data.stage===3?(data.fresh?'新しい仲間を図鑑に登録！':'広場で一緒に暮らそう！'):'ここから幼少期のスタート！';
 announce.textContent=data.stage===3?'最終進化！ '+data.name+' になったよ！':'たまごがかえった！';
 void effect.offsetWidth;room.classList.add('celebrating');
 if(data.stage===3)card.classList.add('revealing-final');
 // Celebration never disables or delays actions, navigation, saves or sending.
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 timer=setTimeout(clearCelebration,reduced?1700:2600);
}
function refresh(){
 const shortJourney=window.GANISASU_CARE_GROWTH?.valid(s)||(s.stage===0&&s.care===0);
 path.style.gridTemplateColumns='repeat('+(shortJourney?3:4)+',minmax(0,1fr))';
 path.querySelector('[data-step="2"]').style.display=shortJourney?'none':'';
 path.querySelectorAll('.journey-step').forEach((node,i)=>{
  node.classList.toggle('done',i<s.stage);node.classList.toggle('current',i===s.stage);
  if(i===s.stage)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
 });
 card.dataset.carePhase=String(s.stage);
 actionHeader.hidden=s.stage===3;
 actionHeader.querySelector('b').textContent=s.stage===0?'たまごのお世話':'お世話をする';
 actionHeader.querySelector('span').textContent=s.stage===0?'やさしく見守ろう':'好きなことを選んでね';
 roomBadge.textContent=s.stage===0?'そだてる部屋':s.stage===3?'成長完了':'すくすく育成中';
 if(s.stage===3){
  card.querySelector('#headline').textContent='新しい仲間が誕生！';
  card.querySelector('#subhead').textContent='おめでとう！ 広場に送り出して一緒に暮らそう。';
  resultBadge.hidden=false;resultBadge.textContent=freshDiscovery?'NEW！ 図鑑に登録':'図鑑に登録済み';
 }else{
  resultBadge.hidden=true;
  card.querySelector('#headline').textContent=s.stage===0?'どんな仲間が生まれるかな？':'どんな仲間に育つかな？';
  card.querySelector('#subhead').textContent=s.stage===0?'あたためたり、声をかけてみよう。':'お世話の組み合わせで、出会える仲間が変わるよ。';
 }
 if(s.stage<previousStage){pending=null;freshDiscovery=false;clearCelebration();room.classList.remove('care-reacting');}
 if(s.stage>previousStage||(s.stage===3&&s.name!==previousName)){
  freshDiscovery=s.stage===3&&!seen.has(s.name);
  pending={stage:s.stage,name:s.name,fresh:freshDiscovery};
 }
 previousStage=s.stage;previousName=s.name;seen=new Set(s.discovered);
 if(pending&&isRoomVisible()){
  if(pending.stage===1||pending.stage===3)playReveal(pending);
  pending=null;
 }
}
const render=window.render;window.render=function(...args){const result=render.apply(this,args);refresh();return result;};refresh();
// A phase completed in another tab or while looking at the plaza is held for
// the next visible care screen in this session, then played once only.
const checkVisible=()=>{if(isRoomVisible()&&pending){refresh();}else if(!isRoomVisible()&&room.classList.contains('celebrating'))clearCelebration();};
new MutationObserver(checkVisible).observe(care,{attributes:true,attributeFilter:['class']});
new MutationObserver(checkVisible).observe(document.getElementById('book'),{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',checkVisible);
})();
