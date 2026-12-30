/* Original pocket-game UI for the care preview. Pure presentation: it observes
 * the authoritative growth state, never changes the save or action rules. */
(()=>{
'use strict';
if(new URLSearchParams(location.search).get('boxworld')!=='preview')return;
const care=document.getElementById('careView'),card=care?.querySelector(':scope > .card'),room=document.getElementById('petstage');
if(!card||!room)return;
card.classList.add('care-console');
const label=document.createElement('div');label.className='console-label';
label.innerHTML='<span class="console-led"></span><b>GANISASU ROOM</b><span class="console-mode">育成モード</span>';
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
const effect=document.createElement('div');effect.className='growth-celebrate';effect.setAttribute('aria-hidden','true');effect.innerHTML='<i>✦</i><i>✧</i><strong>成長したよ！</strong><i>✦</i><i>✧</i>';room.append(effect);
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
 feedback.innerHTML='<span class="feedback-icon"></span><b></b>';room.append(feedback);
 const reactions={food:'おいしい！',play:'たのしい！',bath:'さっぱり！',sleep:'すやすや',chat:'なかよし！',study:'わかった！',train:'きたえた！',warm:'ぽかぽか',voice:'きこえた！'};
 let feedbackTimer=0;
 const takeAction=window.act;
 window.act=function(type){
  const before=s.care,phase=s.stage,love=s.stats.love;const result=takeAction.apply(this,arguments);
  if(s.care>before&&s.stage===phase&&reactions[type]){
   clearTimeout(feedbackTimer);room.classList.remove('care-reacting');void feedback.offsetWidth;
   feedback.querySelector('.feedback-icon').innerHTML=pictogram(type);
   const gain=Math.max(0,(s.stats.love||0)-(love||0));
   feedback.querySelector('b').textContent=reactions[type]+(gain?' ♡+'+gain:'');
   room.classList.add('care-reacting');feedbackTimer=setTimeout(()=>room.classList.remove('care-reacting'),1350);
  }
  return result;
 };
 let previousStage=s.stage,timer=0;
function refresh(){
 const shortJourney=window.GANISASU_CARE_GROWTH?.valid(s)||(s.stage===0&&s.care===0);
 path.style.gridTemplateColumns='repeat('+(shortJourney?3:4)+',minmax(0,1fr))';
 path.querySelector('[data-step="2"]').style.display=shortJourney?'none':'';
 path.querySelectorAll('.journey-step').forEach((node,i)=>{
  node.classList.toggle('done',i<s.stage);node.classList.toggle('current',i===s.stage);
  if(i===s.stage)node.setAttribute('aria-current','step');else node.removeAttribute('aria-current');
 });
 if(s.stage>previousStage){
  clearTimeout(timer);room.classList.remove('celebrating');void effect.offsetWidth;
  effect.querySelector('strong').textContent=s.stage===3?'最終進化！':s.stage===1?'誕生したよ！':s.growth?.identity?s.growth.identity+' だ！':'成長したよ！';
  room.classList.add('celebrating');timer=setTimeout(()=>room.classList.remove('celebrating'),1800);
 }
 previousStage=s.stage;
}
const render=window.render;window.render=function(...args){const result=render.apply(this,args);refresh();return result;};refresh();
})();
