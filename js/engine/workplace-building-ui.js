/* Ver.58: in-room construction management. Never remove an occupied or
 * displayed workplace without an explicit, in-game second confirmation. */
(()=>{
'use strict';
const ns=window;
let current=null,queued=null,controls=null,prompt=null,status=null,confirmText=null;
const state=()=>typeof s!=='undefined'?s:ns.s;
const data=()=>ns.GANISASU_WORLD_DATA;
const find=id=>state()?.world?.builtBuildings?.find(b=>String(b.id)===String(id));
const create=(tag,cls,text)=>{
 const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;
};
function make(){
 if(controls)return true;
 const room=document.getElementById('interiorScreen'),header=room?.querySelector('.v9-room-header');
 if(!header)return false;
 const styles=create('style');styles.textContent=`
#workplaceBuildingControls[hidden],#workplaceDemolitionPrompt[hidden],#workplaceOwnerHint[hidden]{display:none!important}
#workplaceBuildingControls{display:flex;align-items:center;justify-content:flex-end;gap:9px;padding:5px 12px;background:#f2e9cb;border-bottom:1px solid #b6a47b}
#workplaceOwnerHint{flex:1;min-width:0;color:#70523d;font-size:11px;line-height:1.4;overflow-wrap:anywhere}
#workplaceDemolish{font-size:12px;min-height:38px;padding:6px 11px;white-space:nowrap;color:#8e4f3b;background:#f9f0dd;border:1px solid #b68d72;border-radius:5px}
#workplaceDemolitionPrompt{display:flex;position:absolute;inset:0;z-index:100;align-items:center;justify-content:center;padding:20px;background:#332d22a8}
#workplaceDemolitionPrompt .workplace-confirm-card{max-width:360px;width:100%;padding:17px;border-radius:10px;background:#fff3d5;border:3px solid #826849;box-shadow:0 5px 12px #332d2266;text-align:left}
#workplaceDemolitionPrompt h3{margin:0 0 8px;color:#664831;font-size:17px}
#workplaceDemolitionPrompt p{margin:8px 0;color:#6c563d;font-size:13px;line-height:1.6}
#workplaceDemolitionPrompt .workplace-confirm-buttons{display:flex;gap:8px;margin-top:13px}
#workplaceDemolitionPrompt .workplace-confirm-buttons button{flex:1;min-height:44px;font-size:12px}
#workplaceDemolitionConfirm{background:#a05641;color:#fff4da;border:1px solid #754232;border-radius:5px;font-weight:700}
`;
 document.head?.appendChild(styles);
 controls=create('div');controls.id='workplaceBuildingControls';controls.hidden=true;
 status=create('span');status.id='workplaceOwnerHint';status.hidden=true;
 const button=create('button','secondary','建物を取り壊す');button.id='workplaceDemolish';button.type='button';
 button.onclick=()=>requestDemolition(current);
 controls.append(status,button);header.after(controls);
 prompt=create('div');prompt.id='workplaceDemolitionPrompt';prompt.hidden=true;
 prompt.setAttribute('role','alertdialog');prompt.setAttribute('aria-modal','true');prompt.setAttribute('aria-labelledby','workplaceDemolitionTitle');
 const card=create('div','workplace-confirm-card');
 const title=create('h3','', '建物を取り壊しますか？');title.id='workplaceDemolitionTitle';
 confirmText=create('p');
 const help=create('p','','施設だけが取り壊され、空き区画に戻ります。住人・育成記録・ほかの施設はそのまま。条件を満たしていればいつでも建て直せます。');
 const choices=create('div','workplace-confirm-buttons');
 const cancel=create('button','secondary','やめる');cancel.type='button';cancel.id='workplaceDemolitionCancel';
 cancel.onclick=()=>cancelDemolition();
 const remove=create('button','','取り壊す');remove.type='button';remove.id='workplaceDemolitionConfirm';remove.onclick=()=>commitDemolition();
 choices.append(cancel,remove);card.append(title,confirmText,help,choices);prompt.append(card);room.append(prompt);
 return true;
}
function hide(){
 cancelDemolition();current=null;if(controls)controls.hidden=true;
}
function show(id){
 hide();const building=find(id);if(!building||!make())return false;
 current=String(id);controls.hidden=false;
 const owner=data()?.buildingMeta?.[building.type]?.owner;
 if(owner&&!(state().residents||[]).some(r=>r.name===owner)){
  status.textContent=owner+'を広場に送り出すと仕事を始めるよ';status.hidden=false;
 }else{status.textContent='';status.hidden=true;}
 return true;
}
function requestDemolition(id){
 const building=find(id);if(!building||String(id)!==current||!make())return false;
 // Keep the precise object identity so a replaced building is never accidentally demolished.
 queued=building;confirmText.textContent=(data()?.buildingMeta?.[building.type]?.name||'この建物')+' を無料で取り壊します。';
 prompt.hidden=false;document.getElementById('workplaceDemolitionCancel')?.focus?.();
 return true;
}
function cancelDemolition(){queued=null;if(prompt)prompt.hidden=true;}
function resetLegacyResidents(game,building){
 const id=String(building.id);
 for(const resident of game.residents||[]){
  const a=resident.ai;
  if(!a||!(String(a.facilityId)===id||String(a.targetFacility)===id||String(a.workplaceId)===id))continue;
  if(a.inside){resident.wx=building.x;resident.wy=building.y+70;resident.x=resident.wx/8;resident.y=resident.wy/10;}
  Object.assign(a,{mode:'idle',path:[],pathCells:[],destination:null,facilityId:null,targetFacility:null,activity:null,slotIndex:null,reserved:false,inside:false,roomPlan:null,roomPhase:null,roomProgress:0,doorTransit:null,roomWaiting:false,roomPending:false,roomDone:false,pairTripId:null,pairPeerId:null,meetingUntil:0,sharedSeat:null,dialogue:null,bubble:'',bubbleUntil:0,nextThinkAt:Date.now()+800,workplaceId:null,workplaceRole:null});
  resident.moving=false;
 }
}
function commitDemolition(){
 const building=queued,game=state(),world=game?.world;
 if(!building||!world||find(building.id)!==building||String(building.id)!==current){cancelDemolition();return false;}
 // Preserve the once-unlocked office gate even for older saves lacking the flag.
 if(data()?.hasArchitectUnlock?.(world))world.architectUnlocked=true;
 resetLegacyResidents(game,building);
 const index=world.builtBuildings.indexOf(building);
 if(index<0){cancelDemolition();return false;}
 // The legacy synchronizer releases simulation appointments before removing
 // the corresponding entity/collider and revokes reserved facility slots.
 world.builtBuildings.splice(index,1);
 const announcement=(data()?.buildingMeta?.[building.type]?.name||'建物')+' を取り壊して、空き区画に戻したよ。';
 hide();
 if(ns.V10){ns.V10.lastMessage=announcement;ns.V10.boxWorldSync?.sync({residents:game.residents||[],world});}
 ns.v9AnnounceBuild?.(announcement);
 if(typeof ns.v10CloseInterior==='function')ns.v10CloseInterior();else{ns.closeInterior?.();ns.save?.();ns.drawPlazaWorld?.();}
 return true;
}
ns.GANISASU_WORKPLACE_BUILDING_UI=Object.freeze({show,hide,requestDemolition,cancelDemolition});
})();
