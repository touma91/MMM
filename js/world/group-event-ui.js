/* Outings are actual locations on the town map. No dialog or automatic
 * camera teleport. Only an explicit player button centers the map. */
(()=>{
'use strict';
const G=window.GANISASU_GROUP_EVENTS,D=window.GANISASU_GROUP_DISTRICT;
if(!G||!D||new URLSearchParams(location.search).get('boxworld')!=='preview')return;
const doc=document,el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const plaza=doc.getElementById('plazaView'),head=plaza?.querySelector('.plaza-head');if(!head)return;
// The camera moves inside a canvas taller than many phone viewports. A
// player explicitly asking to see a location must also see the map on screen.
function revealMap(){if(!window.V10?.currentInterior)doc.getElementById('plazaMap')?.scrollIntoView?.({block:'start',inline:'nearest',behavior:'auto'});}
function focusDistrict(id){window.V10?.focusDistrict?.(id);revealMap();}
const mapNav=el('div','district-map-nav'),main=el('button','district-map-button','元の広場 ↑'),south=el('button','district-map-button','南のイベント広場 ↓');main.type=south.type='button';
main.onclick=()=>{window.V10?.focusMainPlaza?.();revealMap();};south.onclick=()=>focusDistrict();mapNav.append(main,south);head.after(mapNav);
const dock=el('section','group-event-dock');dock.hidden=true;dock.setAttribute('aria-label','みんなのイベント');mapNav.after(dock);
const state=()=>window.V10?.boxWorldEngine?.groupEvents?.getState();let signature='';
function card(event,live){
 const rule=G.byId(event.ruleId);if(!rule)return null;
 const row=el('div','group-event-row'),icon=el('span','group-event-icon',rule.icon),words=el('div','group-event-words'),label=el('strong','',rule.title),small=el('small','',(event.names||rule.names).join('・')),button=el('button','group-event-watch','場所を見る');
 button.type='button';button.onclick=()=>focusDistrict(event.venueId?D.venueAlias(event.venueId):rule.id);words.append(label,small);row.append(icon,words,button);return row;
}
function refresh(){
 const s=state();if(!s)return;
 const demo=D.previewState?.(),pending=s.pending,active=demo||s.active,spoken=active&&G.streamLine?.(active,Date.now()-active.at),key=[pending?.id,pending?.stage,pending?.entryStarted,pending?.venueId,active?.id,active?.exiting,active?.at,active?.venueId,spoken?.text].join('|');if(key===signature)return;signature=key;
 // History stays internal for scheduling fairness and save migration, but
 // completed events do not take up any screen space on the plaza.
 dock.hidden=!pending&&!active;
 if(dock.hidden){dock.replaceChildren();return;}
 const heading=el('div','group-event-dock-head'),h=el('b','','みんなのイベント'),pill=el('span','pill',demo?'✦ 試遊中':active?(active.exiting?'解散中':'✦ 開催中'):pending?.stage==='travel'?'移動中':'準備中');heading.append(h,pill);
 const fragment=doc.createDocumentFragment();fragment.append(heading);
 if(active){const row=card(active,true);if(row)fragment.append(row);if(spoken)fragment.append(el('p','group-event-pending',spoken.speaker+'「'+spoken.text+'」'));}
 else if(pending){const rule=G.byId(pending.ruleId);if(rule){const row=card({...pending,names:rule.names},false);fragment.append(row);fragment.append(el('p','group-event-pending',pending.entryStarted?'仲間がピザ屋さんの入口から順番に入っています。':pending.stage==='travel'?'住人が広場の施設に歩いて向かっています。':'今の活動を終えて、仲間が集まるのを待っています。'));}}
 dock.replaceChildren(fragment);
}
// Explicit, isolated showcase preview on the actual venue coordinates; it
// does not change route, event, participant, or real-save state.
const showcase=doc.querySelector('.roster-showcase');
if(showcase&&window.GANISASU_ROSTER_DEMO){
 const details=el('details','group-event-demo'),summary=el('summary','','組み合わせイベントを試す'),desc=el('p','','施設の動きを広場の中ですぐ確認（試遊専用）。通常のイベントは住人が実際に歩いて集まります。'),row=el('div','group-event-demo-row'),select=el('select',''),button=el('button','','施設で試す ▶');select.setAttribute('aria-label','おためしイベント');button.type='button';
 for(const rule of G.RULES){const opt=el('option','',rule.title);opt.value=rule.id;select.append(opt);}
 button.onclick=()=>{const rule=G.byId(select.value);if(!rule)return;const demo=D.previewEvent(rule.id,window.V10?.boxWorldEngine?.state);if(!demo){desc.textContent=rule.workplace?'先にだいっちのピザ屋さんを建ててね！':'イベントに必要な場所が見つかりません。';return;}desc.textContent='施設の動きを広場の中ですぐ確認（試遊専用）。通常のイベントは住人が実際に歩いて集まります。';window.showView?.('plaza');focusDistrict(demo.venueId);};
 row.append(select,button);details.append(summary,desc,row);showcase.append(details);
}
window.GANISASU_GROUP_EVENTS_UI={refresh,isOpen:()=>false};
})();
