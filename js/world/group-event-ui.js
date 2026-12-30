/* Read-only outing viewer. Live, replay and showcase presentations have
 * no ability to start or reward events; the actual engine owns scheduling. */
(()=>{
'use strict';
const G=window.GANISASU_GROUP_EVENTS;
if(!G||new URLSearchParams(location.search).get('boxworld')!=='preview')return;
const doc=document,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const plaza=doc.getElementById('plazaView'),head=plaza?.querySelector('.plaza-head');if(!head)return;
const dock=el('section','group-event-dock');dock.hidden=true;dock.setAttribute('aria-label','みんなのおでかけ');head.after(dock);
const screen=el('div','group-event-screen');screen.hidden=true;screen.setAttribute('role','dialog');screen.setAttribute('aria-modal','true');screen.setAttribute('aria-labelledby','groupEventTitle');
const panel=el('section','group-event-panel'),header=el('div','group-event-header'),top=el('div','group-event-heading'),badge=el('span','group-event-badge'),title=el('h2','group-event-title');title.id='groupEventTitle';
const close=el('button','group-event-close','閉じる ✕');close.type='button';top.append(badge,title);header.append(top,close);
const names=el('div','group-event-names'),canvas=el('canvas','group-event-canvas');canvas.width=480;canvas.height=300;canvas.setAttribute('aria-label','おでかけイベントのドット絵アニメーション');
const status=el('div','group-event-status'),statusText=el('span','group-event-status-text'),time=el('span','group-event-time'),track=el('div','group-event-track'),fill=el('i');track.append(fill);status.append(statusText,time);
const controls=el('div','group-event-controls'),replay=el('button','group-event-replay','最初から見る'),back=el('button','group-event-back','広場に戻る');replay.type=back.type='button';controls.append(replay,back);
const detail=el('p','group-event-detail');panel.append(header,names,canvas,status,track,detail,controls);screen.append(panel);doc.body.append(screen);
let selected=null,mode='replay',replayAt=0,raf=0,lastFrame=0,lastSecond=-1,previousFocus=null,signature='';
const now=()=>Date.now(),state=()=>window.V10?.boxWorldEngine?.groupEvents?.getState();
function setNames(list){names.replaceChildren(...list.map(n=>el('span','group-event-person',n)));}
function open(event,kind){
 if(!event||!G.byId(event.ruleId)||!window.GANISASU_GROUP_SCENES?.[event.ruleId])return;
 previousFocus=doc.activeElement;selected={...event,names:[...event.names],residents:[...event.residents]};mode=kind;replayAt=now();lastFrame=0;lastSecond=-1;
 title.textContent=G.byId(event.ruleId).title;setNames(event.names);detail.textContent=G.byId(event.ruleId).description;
 badge.textContent=kind==='live'?'LIVE / おでかけ中':kind==='demo'?'TRY / おためし':'REPLAY / おでかけ記録';
 screen.hidden=false;close.focus({preventScroll:true});cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);
}
function dismiss(){if(screen.hidden)return;screen.hidden=true;cancelAnimationFrame(raf);selected=null;try{previousFocus?.focus({preventScroll:true});}catch(_){}previousFocus=null;}
close.onclick=dismiss;back.onclick=()=>{dismiss();window.showView?.('plaza');};screen.addEventListener('click',e=>{if(e.target===screen)dismiss();});
doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&!screen.hidden){e.preventDefault();dismiss();}});
replay.onclick=()=>{if(!selected)return;mode=mode==='demo'?'demo':'replay';replayAt=now();lastSecond=-1;badge.textContent=mode==='demo'?'TRY / おためし':'REPLAY / おでかけ記録';cancelAnimationFrame(raf);raf=requestAnimationFrame(tick);};
function tick(ts){
 if(!selected||screen.hidden)return;
 if(lastFrame&&ts-lastFrame<31){raf=requestAnimationFrame(tick);return;}lastFrame=ts;
 const elapsed=Math.min(selected.duration,Math.max(0,now()-(mode==='live'?selected.at:replayAt))),done=elapsed>=selected.duration;
 const seconds=Math.ceil(Math.max(0,selected.duration-elapsed)/1000),P=window.GANISASU_CHARACTER_POSES,C=canvas.getContext('2d'),scene=window.GANISASU_GROUP_SCENES?.[selected.ruleId];
 C.setTransform(1,0,0,1,0,0);C.imageSmoothingEnabled=false;C.clearRect(0,0,480,300);
 try{if(P&&scene&&selected.names.every(n=>P.ready(n)))scene(C,selected,Math.min(elapsed,selected.duration-1),P);
 else{C.fillStyle='#f1e2bf';C.fillRect(0,0,480,300);C.fillStyle='#40513c';C.font='bold 22px sans-serif';C.textAlign='center';C.fillText('おでかけの準備中…',240,145);}}
 catch(error){C.fillStyle='#f1e2bf';C.fillRect(0,0,480,300);C.fillStyle='#40513c';C.font='bold 18px sans-serif';C.textAlign='center';C.fillText('イベントをもう一度開いてね',240,145);console.warn('group event scene draw',error);}
 fill.style.width=(100*elapsed/selected.duration).toFixed(1)+'%';
 if(seconds!==lastSecond){lastSecond=seconds;time.textContent=done?'おしまい！':'あと '+seconds+' 秒';statusText.textContent=done?'みんな楽しかったね！':mode==='live'?'みんなでおでかけ中':mode==='demo'?'セーブに影響しないおためし':'おでかけ記録を再生中';}
 if(done){badge.textContent='FINISH / イベント終了';replay.textContent='もう一度見る';return;}
 replay.textContent='最初から見る';raf=requestAnimationFrame(tick);
}
function card(event,live){
 const rule=G.byId(event.ruleId);if(!rule)return null;
 const row=el('div','group-event-row'),icon=el('span','group-event-icon',rule.icon),words=el('div','group-event-words'),label=el('strong','',rule.title),small=el('small','',event.names.join('・')),button=el('button','group-event-watch',live?'見る ▶':'再生 ▶');
 button.type='button';button.onclick=()=>open(event,live?'live':'replay');words.append(label,small);row.append(icon,words,button);return row;
}
function refresh(){
 const s=state();if(!s)return;
 const pending=s.pending,active=s.active,history=s.history||[],key=[pending?.id,active?.id,history.map(e=>e.id).join(',')].join('|');if(key===signature)return;signature=key;
 dock.hidden=!pending&&!active&&!history.length;
 const heading=el('div','group-event-dock-head'),h=el('b','','みんなのおでかけ'),pill=el('span','pill',active?'✦ 開催中':pending?'準備中':'おでかけ記録');heading.append(h,pill);
 const fragment=doc.createDocumentFragment();fragment.append(heading);
 if(active){const row=card(active,true);if(row)fragment.append(row);}
 else if(pending){const rule=G.byId(pending.ruleId);fragment.append(el('p','group-event-pending',rule?rule.title+'の仲間が集まるのを待っています…':'おでかけの準備中…'));}
 if(history.length){
  const details=el('details','group-event-history'),summary=el('summary','','おでかけの記録（'+history.length+'件）');details.append(summary);
  details.open=!!dock.querySelector('details')?.open||!active&&!pending;
  for(const e of history){const r=card(e,false);if(r)details.append(r);}
  fragment.append(details);
 }
 dock.replaceChildren(fragment);
}
// Showcase controls only; this does not mutate group state, participants or save.
const showcase=doc.querySelector('.roster-showcase');
if(showcase&&window.GANISASU_ROSTER_DEMO){
 const d=el('details','group-event-demo'),summary=el('summary','','組み合わせイベントを試す'),desc=el('p','','4つのイベントをすぐ再生できます（通常セーブには影響しません）。'),row=el('div','group-event-demo-row'),select=el('select',''),button=el('button','','イベントを見る ▶');select.setAttribute('aria-label','おためしイベント');button.type='button';
 for(const rule of G.RULES){const opt=el('option','',rule.title);opt.value=rule.id;select.append(opt);}
 button.onclick=()=>{const rule=G.byId(select.value);if(!rule)return;open({ruleId:rule.id,names:[...rule.names],residents:rule.names.map(n=>'showcase:'+n),duration:24000,at:now()},'demo');};
 row.append(select,button);d.append(summary,desc,row);showcase.append(d);
}
window.GANISASU_GROUP_EVENTS_UI={refresh,isOpen:()=>!screen.hidden};
})();
