/* Preview-only bridge to the existing local care save. New eggs use hybrid
 * growth; eggs already in progress finish unchanged. */
(()=>{
'use strict';
if(new URLSearchParams(location.search).get('boxworld')!=='preview')return;
const G=window.GANISASU_CARE_GROWTH;
if(!G||typeof s==='undefined')return;
const care=document.getElementById('careView'),actions=care.querySelector('.actions'),statBox=document.getElementById('stats');
const info=document.createElement('div');info.id='growthProgress';info.className='growth-progress';info.hidden=true;
info.innerHTML='<div class="growth-title"><b>次の成長まで</b><span id="growthTime"></span></div><div class="growth-track" role="progressbar" aria-label="時間の進捗"><i id="growthTimeBar"></i></div><div class="growth-label"><span id="growthCare"></span><span id="growthHint"></span></div><div class="growth-track care-track" role="progressbar" aria-label="お世話の進捗"><i id="growthCareBar"></i></div>';
statBox.insertAdjacentElement('beforebegin',info);
const actionNames={food:['🍙','ごはん'],play:['🧸','あそぶ'],bath:['🛁','おふろ'],sleep:['🌙','ねる'],chat:['💬','おしゃべり'],study:['📚','おべんきょう'],warm:['♡','あたためる'],voice:['♪','声をかける']};
for(const type of ['chat','study','warm','voice']){
 const button=document.createElement('button');button.className='action growth-extra';button.type='button';button.hidden=true;button.dataset.growthAction=type;button.setAttribute('onclick',"act('"+type+"')");actions.append(button);
}
for(const button of actions.querySelectorAll('.action')){
 const type=button.dataset.growthAction||button.getAttribute('onclick')?.match(/act\('([^']+)'\)/)?.[1];
 if(!type||!actionNames[type])continue;
 button.dataset.growthAction=type;
 // Keep original icon/label text on legacy buttons so legacy UI is unchanged.
 button.innerHTML='<span>'+actionNames[type][0]+'</span><b>'+actionNames[type][1]+'</b>';
}
const buttons=[...actions.querySelectorAll('[data-growth-action]')];
const oldRender=window.render,oldAct=window.act,oldPassive=window.passive,oldShow=window.showView,oldSend=window.sendToPlaza,oldSelect=window.v9SelectEgg,oldSaveName=window.saveName;
let lastSave=0;
const now=()=>Date.now();
const active=()=>G.valid(s);
const visible=()=>care.classList.contains('active');
function persist(){lastSave=now();window.save();}
function duration(ms){const n=Math.max(0,Math.ceil(ms/1000));return n>=3600?Math.floor(n/3600)+'時間 '+Math.floor(n%3600/60)+'分':n>=60?Math.floor(n/60)+'分 '+n%60+'秒':n+'秒';}
function transition(t){
 if(!t)return;
 const text=t.phase===1?'🥚 たまごがかえった！ 幼少期に成長したよ！':'✨ 最終進化！ '+t.name+' になったよ！ 図鑑に登録された！';
 note(text);window.animatePet('cheer');
}
function feed(stamp,force=false){
 if(!active())return false;
 const result=G.tick(s,stamp,evolutions);
 if(result.transition)transition(result.transition);
 if(force||result.transition||stamp-lastSave>=30_000)persist();
 return result.changed;
}
function enroll(){
 if(active())return true;
 const g=G.adopt(s,now());if(!g)return false;
 persist();return true;
}
function progress(stamp){
 const v=G.view(s,stamp),on=!!v;
 care.classList.toggle('hybrid-care',on);info.hidden=!on||v.finished;
 const stage0=on&&s.stage===0;
 care.classList.toggle('hybrid-egg',stage0);care.classList.toggle('hybrid-finished',on&&s.stage===3);
 if(on)document.getElementById('age').textContent='育成 '+duration(v.elapsed);

 for(const button of buttons){
  const type=button.dataset.growthAction;
  const available=on&&!v.finished?v.actions.includes(type):!on&&['food','play','bath','sleep'].includes(type);
  button.hidden=!available;
  button.disabled=false;
 }
 // Egg care is warmth/voice rather than feeding or bathing an eggshell.
 statBox.hidden=stage0;
 if(stage0)document.getElementById('mood').textContent='あたためたり、声をかけたりして見守ろう。';
 if(on&&!v.finished){
  document.getElementById('growthTime').textContent=v.remaining?duration(v.remaining):'時間クリア ✓';
  document.getElementById('growthCare').textContent='お世話 '+Math.min(v.stageCare,v.required)+' / '+v.required+' 回';
  document.getElementById('growthHint').textContent=v.careProgress===1?'お世話クリア ✓':v.remaining===0?'あと少しお世話しよう':'両方クリアで成長';
  for(const [id,p] of [['growthTimeBar',v.timeProgress],['growthCareBar',v.careProgress]]){
   const bar=document.getElementById(id);bar.style.width=(p*100).toFixed(2)+'%';bar.parentNode.setAttribute('aria-valuenow',String(Math.round(p*100)));bar.parentNode.setAttribute('aria-valuemin','0');bar.parentNode.setAttribute('aria-valuemax','100');
  }
 }
 const picker=document.getElementById('v9EggPicker');
 if(picker&&stage0&&s.growth.egg!==null){picker.querySelectorAll('button').forEach(b=>b.disabled=true);}
 const name=document.getElementById('nickname');if(name)name.disabled=on&&s.stage>=2;
 const saveNameButton=document.querySelector('button[onclick="saveName()"]');if(saveNameButton)saveNameButton.disabled=on&&s.stage>=2;
}
// A common card frame for every discovered and locked character. The two
// authored residents use exactly the same atlas, scale and ground line.
// Never reveal the identity or art of a locked card.
function bookPortrait(card,name,discovered){
 const face=card.querySelector('.face');if(!face)return;
 card.classList.add('book-card');face.classList.add('book-art');
 const badge=document.createElement('span');badge.className='book-card-status';
 badge.textContent=discovered?'発見済み':'未発見';card.insertBefore(badge,face);
 if(!discovered){
  face.textContent='';const mark=document.createElement('span');mark.className='book-locked-mark';mark.textContent='?';mark.setAttribute('aria-hidden','true');face.append(mark);
  face.setAttribute('role','img');face.setAttribute('aria-label','未発見のキャラクター');return;
 }
 const atlas=window.GANISASU_TOWN_SPRITES,frame=atlas?.frames?.[name]?.[0],rect=frame?.rect;
 if(!atlas?.png||!rect)return; // retain legacy icon for unillustrated discoveries
 const header=atob(atlas.png.split(',')[1].slice(0,32));
 const uint32=(i)=>header.charCodeAt(i)*16777216+header.charCodeAt(i+1)*65536+header.charCodeAt(i+2)*256+header.charCodeAt(i+3);
 const [x,y,w,h]=rect,aw=uint32(16),ah=uint32(20),scale=2;
 const sprite=document.createElement('span');sprite.className='book-town-sprite';
 sprite.setAttribute('role','img');sprite.setAttribute('aria-label',name+'の全身ドット絵');
 Object.assign(sprite.style,{width:w*scale+'px',height:h*scale+'px',backgroundImage:'url("'+atlas.png+'")',backgroundSize:aw*scale+'px '+ah*scale+'px',backgroundPosition:-x*scale+'px '+-y*scale+'px',transform:'translateY('+((h-1-(frame.foot?.[1]??h-1))*scale)+'px)'});
 face.textContent='';face.append(sprite);
}
function book(){
 const grid=document.getElementById('evolutions'),counter=document.getElementById('bookcount');if(!grid||!counter)return;
 // The normal future catalog contains only approved people. Old discoveries
 // remain visible, even if their prototypes are no longer eligible.
 const discovered=new Set(s.discovered),include=new Set([...G.OFFICIAL,...discovered]);
 if(s.world?.unlockedEggs?.includes('つむごん'))include.add('つむごん');
 const cards=[...grid.querySelectorAll('.evo')];
 if(cards.length!==evolutions.length)return;
 cards.forEach((card,i)=>{const e=evolutions[i];card.hidden=!include.has(e.name);if(!card.hidden)bookPortrait(card,e.name,discovered.has(e.name));});
 for(const n of discovered)if(!evolutions.some(e=>e.name===n)){
  const card=document.createElement('div');card.className='evo';const title=document.createElement('b');title.textContent=n;const label=document.createElement('small');label.textContent='以前の育成記録';card.append(title,label);grid.append(card);
 }
 const total=[...include].length;
 counter.textContent=[...discovered].filter(x=>include.has(x)).length+' / '+total+' 発見';
 const desc=counter.parentNode?.parentNode?.querySelector('p');if(desc)desc.textContent='育て方によって出会える身内キャラが変わるよ。以前の発見記録もそのまま残るよ。';
}
window.render=function(...args){const r=oldRender.apply(this,args);progress(now());book();return r;};
window.passive=function(){if(active())feed(now());else return oldPassive();};
window.act=function(type){
 if(!enroll())return oldAct(type);
 if(s.stage===3)return oldAct(type);
 const result=G.act(s,type,now(),evolutions);
 if(result.accepted){window.animatePet(({food:'eat',play:'play',bath:'bath',sleep:'sleep',chat:'cheer',study:'look',warm:'cheer',voice:'look'})[type]||'idle');note(result.message);}
 if(result.transition)transition(result.transition);
 if(result.accepted||result.transition){persist();window.render();}else progress(now());
};
window.showView=function(view){
 if(view==='care'){if(enroll())feed(now(),true);}
 const r=oldShow(view);
 if(view==='care'||view==='book')window.render();return r;
};
window.sendToPlaza=function(){
 if(active()&&s.stage===3&&s.growth.result)s.name=s.growth.result;
 const wasFinal=s.stage===3,r=oldSend();
 if(wasFinal&&s.stage===0){delete s.growth;persist();window.render();}
 return r;
};
window.v9SelectEgg=function(type){if(active()&&s.stage===0&&s.growth.egg!==null)return;const r=oldSelect(type);progress(now());return r;};
window.saveName=function(){if(active()&&s.stage>=2)return;return oldSaveName();};
if(active()){feed(now(),true);window.render();}else{progress(now());book();}
setInterval(()=>{
 if(!active())return;
 const changed=feed(now());if(visible()){if(changed)window.render();else progress(now());}
},1000);
document.addEventListener('visibilitychange',()=>{if(active()&&!document.hidden){feed(now(),true);window.render();}});
window.addEventListener('pagehide',()=>{if(active()&&!window.__ganisasuResetting)feed(now(),true);});
})();
