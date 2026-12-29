/* A device-local game is a single-writer save. Opening a second tab makes
 * the newer copy authoritative; an older tab must not autosave over it.
 * The storage boundary protects both legacy and modular save paths, including
 * their pagehide listeners. Other localStorage keys and sessionStorage retain
 * native behavior. No user data is copied into the ownership key. */
(()=>{
'use strict';
if(window.GANISASU_ROSTER_DEMO)return; // this page has no native save owner
const OWNER='ganisasu_active_save_session_v1';
const GAME_KEYS=new Set(['uchino_minna_tchi_v01','ganisasu_box_world_v1']);
let storage,prototype,originalSet,originalRemove,originalGet,owner,enabled=false,reloading=false;
function owns(){
 if(!enabled)return true;
 try{return originalGet.call(storage,OWNER)===owner;}catch(error){return true;}
}
function resume(){
 if(owns()||reloading)return false;
 reloading=true;location.reload();return true;
}
try{
 storage=window.localStorage;prototype=Storage.prototype;
 originalSet=prototype.setItem;originalRemove=prototype.removeItem;originalGet=prototype.getItem;
 owner=globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const write=function(key,value){
  if(this===storage&&GAME_KEYS.has(String(key))&&!owns())return;
  return originalSet.apply(this,arguments);
 };
 const remove=function(key){
  if(this===storage&&GAME_KEYS.has(String(key))&&!owns())return;
  return originalRemove.apply(this,arguments);
 };
 // If storage or its prototype is unavailable (e.g. restricted browsing),
 // do not install a partially working guard or claim an ownership token.
 prototype.setItem=write;prototype.removeItem=remove;
 if(prototype.setItem!==write||prototype.removeItem!==remove)throw new Error('Storage guard unavailable');
 originalSet.call(storage,OWNER,owner);enabled=true;
}catch(error){
 try{if(prototype&&originalSet)prototype.setItem=originalSet;if(prototype&&originalRemove)prototype.removeItem=originalRemove;}catch(e){}
 return;
}
window.GANISASU_SAVE_SESSION={owns};
window.addEventListener('focus',resume);
window.addEventListener('pageshow',event=>{if(event.persisted)resume();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume();});
// A tab may be visible alongside a newer tab on desktop; discard stale
// in-memory state before accepting a real user interaction or reset.
for(const type of ['pointerdown','touchstart','click','keydown']){
 document.addEventListener(type,event=>{
  if(!owns()){event.preventDefault();event.stopImmediatePropagation();resume();}
 },{capture:true,passive:false});
}
})();
